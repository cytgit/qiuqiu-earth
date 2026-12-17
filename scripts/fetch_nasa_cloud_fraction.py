#!/usr/bin/env python3
"""Build an offline cloud-content texture from NASA GIBS MODIS cloud fraction.

The script reads the official GIBS WMTS capabilities, fetches recent daily cloud
fraction images through WMS, converts the scientific palette back to 0-100%
cloud fraction values, and composites the latest complete day with the previous
two days so orbital gaps are filled by the newest available observation.

The output texture is a black-to-white grayscale PNG: black means no cloud and
white means full cloud cover. The runtime never calls NASA directly.
"""

from __future__ import annotations

import gzip
import json
import math
import os
import struct
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parents[1]
TEXTURE_OUTPUT = ROOT / "public" / "textures" / "earth-clouds-observed-2k.png"
METADATA_OUTPUT = ROOT / "public" / "earth" / "cloud-observation.json"

layer_id = "MODIS_Aqua_Cloud_Fraction_Day"
WMS_URL = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
WMTS_CAPABILITIES_URL = (
    "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/wmts.cgi"
    "?service=WMTS&request=GetCapabilities&version=1.0.0"
)
COLORMAP_URL = "https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_Cloud_Fraction.xml"
TEXTURE_WIDTH = 2048
TEXTURE_HEIGHT = 1024
MAX_CANDIDATE_DAYS = 5
COMPOSITE_DAYS = 3
MIN_DAILY_COVERAGE = 0.90
MIN_COMPOSITE_COVERAGE = 0.98
MAX_UNKNOWN_COLOR_RATIO = 0.001
USER_AGENT = "qiuqiu-earth/0.3.3 (NASA GIBS cloud content, educational use)"


class CloudFractionError(RuntimeError):
    """Raised when NASA data cannot be converted into a reliable cloud texture."""


@dataclass(frozen=True)
class CloudDay:
    day: date
    width: int
    height: int
    coverage: float
    cloud_fraction: bytearray
    unknown_colors: int


def fetch_bytes(url: str, *, attempts: int = 4, timeout: int = 75) -> bytes:
    last_error: Exception | None = None
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(
                url,
                headers={
                    "Accept-Encoding": "gzip",
                    "User-Agent": USER_AGENT,
                },
            )
            with urllib.request.urlopen(request, timeout=timeout) as response:
                payload = response.read()
                if response.headers.get("Content-Encoding") == "gzip":
                    payload = gzip.decompress(payload)
                if not payload:
                    raise CloudFractionError("NASA returned an empty response")
                return payload
        except Exception as error:  # Network failures are retried with bounded backoff.
            last_error = error
            if attempt + 1 < attempts:
                time.sleep(2**attempt)
    raise CloudFractionError(f"unable to fetch {url}: {last_error}") from last_error


def parse_latest_available_date(capabilities_xml: bytes) -> date:
    namespaces = {
        "wmts": "http://www.opengis.net/wmts/1.0",
        "ows": "http://www.opengis.net/ows/1.1",
    }
    root = ET.fromstring(capabilities_xml)
    for layer in root.findall(".//wmts:Layer", namespaces):
        if layer.findtext("ows:Identifier", default="", namespaces=namespaces) != layer_id:
            continue
        latest: date | None = None
        for dimension in layer.findall("wmts:Dimension", namespaces):
            if dimension.findtext("ows:Identifier", default="", namespaces=namespaces) != "Time":
                continue
            for value in dimension.findall("wmts:Value", namespaces):
                if not value.text:
                    continue
                parts = value.text.split("/")
                if len(parts) != 3:
                    continue
                try:
                    end = date.fromisoformat(parts[1])
                except ValueError:
                    continue
                latest = end if latest is None else max(latest, end)
        if latest is None:
            raise CloudFractionError(f"no Time dimension found for {layer_id}")
        return latest
    raise CloudFractionError(f"{layer_id} is missing from GIBS capabilities")


def fetch_colormap() -> dict[tuple[int, int, int], int]:
    payload = fetch_bytes(COLORMAP_URL)
    root = ET.fromstring(payload)
    mapping: dict[tuple[int, int, int], int] = {}
    for entry in root.iter("ColorMapEntry"):
        if entry.get("nodata") == "true" or entry.get("sourceValue") is None:
            continue
        rgb = tuple(int(channel) for channel in entry.attrib["rgb"].split(","))
        if len(rgb) != 3 or any(channel < 0 or channel > 255 for channel in rgb):
            raise CloudFractionError(f"invalid colormap RGB: {entry.attrib['rgb']}")
        mapping[rgb] = int(entry.attrib["sourceValue"])
    if len(mapping) < 100:
        raise CloudFractionError(f"cloud colormap is incomplete: {len(mapping)} entries")
    return mapping


def wms_url(day: date) -> str:
    params = {
        "SERVICE": "WMS",
        "REQUEST": "GetMap",
        "VERSION": "1.1.1",
        "LAYERS": layer_id,
        "STYLES": "",
        "FORMAT": "image/png",
        "TRANSPARENT": "TRUE",
        "SRS": "EPSG:4326",
        "BBOX": "-180,-90,180,90",
        "WIDTH": str(TEXTURE_WIDTH),
        "HEIGHT": str(TEXTURE_HEIGHT),
        "TIME": day.isoformat(),
    }
    return f"{WMS_URL}?{urllib.parse.urlencode(params)}"


def paeth(a: int, b: int, c: int) -> int:
    prediction = a + b - c
    distance_a = abs(prediction - a)
    distance_b = abs(prediction - b)
    distance_c = abs(prediction - c)
    if distance_a <= distance_b and distance_a <= distance_c:
        return a
    if distance_b <= distance_c:
        return b
    return c


def decode_png_rgba(payload: bytes) -> tuple[int, int, bytes]:
    if not payload.startswith(b"\x89PNG\r\n\x1a\n"):
        raise CloudFractionError("NASA response is not a PNG image")
    position = 8
    image_data: list[bytes] = []
    width = height = bit_depth = color_type = interlace = -1
    while position < len(payload):
        if position + 12 > len(payload):
            raise CloudFractionError("truncated PNG chunk")
        chunk_length = struct.unpack(">I", payload[position : position + 4])[0]
        chunk_type = payload[position + 4 : position + 8]
        chunk_start = position + 8
        chunk_end = chunk_start + chunk_length
        if chunk_end + 4 > len(payload):
            raise CloudFractionError("truncated PNG payload")
        chunk = payload[chunk_start:chunk_end]
        position = chunk_end + 4
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
        elif chunk_type == b"IDAT":
            image_data.append(chunk)
        elif chunk_type == b"IEND":
            break
    if bit_depth != 8 or color_type != 6 or interlace != 0:
        raise CloudFractionError(
            f"unsupported NASA PNG format: depth={bit_depth}, color={color_type}, interlace={interlace}"
        )
    if width <= 0 or height <= 0 or not image_data:
        raise CloudFractionError("PNG has no image data")
    inflated = zlib.decompress(b"".join(image_data))
    bytes_per_pixel = 4
    stride = width * bytes_per_pixel
    expected = height * (stride + 1)
    if len(inflated) != expected:
        raise CloudFractionError(f"unexpected PNG data length: {len(inflated)} != {expected}")
    output = bytearray(height * stride)
    previous = bytearray(stride)
    cursor = 0
    for row_index in range(height):
        filter_type = inflated[cursor]
        cursor += 1
        row = bytearray(inflated[cursor : cursor + stride])
        cursor += stride
        for x in range(stride):
            left = row[x - bytes_per_pixel] if x >= bytes_per_pixel else 0
            up = previous[x]
            upper_left = previous[x - bytes_per_pixel] if x >= bytes_per_pixel else 0
            if filter_type == 1:
                row[x] = (row[x] + left) & 0xFF
            elif filter_type == 2:
                row[x] = (row[x] + up) & 0xFF
            elif filter_type == 3:
                row[x] = (row[x] + ((left + up) // 2)) & 0xFF
            elif filter_type == 4:
                row[x] = (row[x] + paeth(left, up, upper_left)) & 0xFF
            elif filter_type != 0:
                raise CloudFractionError(f"unsupported PNG filter: {filter_type}")
        output[row_index * stride : (row_index + 1) * stride] = row
        previous = row
    return width, height, bytes(output)


def convert_cloud_day(day: date, png: bytes, colormap: dict[tuple[int, int, int], int]) -> CloudDay:
    width, height, rgba = decode_png_rgba(png)
    if (width, height) != (TEXTURE_WIDTH, TEXTURE_HEIGHT):
        raise CloudFractionError(f"unexpected WMS image size: {width}x{height}")
    cloud_fraction = bytearray([255]) * (width * height)
    valid_pixels = 0
    unknown_colors = 0
    for pixel_index in range(width * height):
        source_index = pixel_index * 4
        if rgba[source_index + 3] == 0:
            continue
        valid_pixels += 1
        value = colormap.get((rgba[source_index], rgba[source_index + 1], rgba[source_index + 2]))
        if value is None:
            unknown_colors += 1
            continue
        if value < 0 or value > 100:
            raise CloudFractionError(f"cloud fraction outside 0-100: {value}")
        cloud_fraction[pixel_index] = value
    coverage = valid_pixels / (width * height)
    return CloudDay(day, width, height, coverage, cloud_fraction, unknown_colors)


def composite_days(days: Iterable[CloudDay]) -> tuple[bytearray, float, int, int]:
    ordered = list(days)
    if not ordered:
        raise CloudFractionError("no cloud days are available")
    width = ordered[0].width
    height = ordered[0].height
    total_pixels = width * height
    composite = bytearray([255]) * total_pixels
    known_pixels = 0
    unknown_colors = 0
    for day in ordered:
        if (day.width, day.height) != (width, height):
            raise CloudFractionError("cloud day dimensions do not match")
        unknown_colors += day.unknown_colors
        for index, value in enumerate(day.cloud_fraction):
            if value == 255 or composite[index] != 255:
                continue
            composite[index] = value
            known_pixels += 1
    coverage = known_pixels / total_pixels
    return composite, coverage, known_pixels, unknown_colors


def encode_png_gray(cloud_fraction: bytearray, width: int, height: int) -> bytes:
    if len(cloud_fraction) != width * height:
        raise CloudFractionError("cloud fraction length does not match image dimensions")
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        for value in cloud_fraction[y * width : (y + 1) * width]:
            gray = 0 if value == 255 else round((value / 100) * 255)
            raw.extend((gray, gray, gray))

    def chunk(chunk_type: bytes, data: bytes) -> bytes:
        checksum = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + chunk_type + data + struct.pack(">I", checksum)

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )


def atomic_write(path: Path, payload: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.tmp")
    temporary.write_bytes(payload)
    os.replace(temporary, path)


def load_cloud_days(latest: date, colormap: dict[tuple[int, int, int], int]) -> tuple[date, list[CloudDay]]:
    cached: dict[date, CloudDay] = {}

    def load_day(day: date) -> CloudDay:
        if day not in cached:
            print(f"fetching {day.isoformat()}...")
            cached[day] = convert_cloud_day(day, fetch_bytes(wms_url(day)), colormap)
            item = cached[day]
            print(f"  coverage={item.coverage:.2%}, unknown={item.unknown_colors}")
        return cached[day]

    primary_day: date | None = None
    for offset in range(MAX_CANDIDATE_DAYS):
        candidate = latest - timedelta(days=offset)
        item = load_day(candidate)
        if item.coverage >= MIN_DAILY_COVERAGE:
            primary_day = candidate
            break
    if primary_day is None:
        raise CloudFractionError("no recent daily cloud image has enough coverage")

    selected = [load_day(primary_day - timedelta(days=offset)) for offset in range(COMPOSITE_DAYS)]
    for item in selected:
        if item.coverage < 0.5:
            raise CloudFractionError(f"composite source {item.day} has insufficient coverage")
    return primary_day, selected


def build_metadata(
    primary_day: date,
    selected: list[CloudDay],
    coverage: float,
    known_pixels: int,
    unknown_colors: int,
) -> dict:
    if unknown_colors / max(known_pixels, 1) > MAX_UNKNOWN_COLOR_RATIO:
        raise CloudFractionError(f"too many unknown cloud colors: {unknown_colors}")
    if coverage < MIN_COMPOSITE_COVERAGE:
        raise CloudFractionError(f"composite coverage is too low: {coverage:.2%}")
    dates = [item.day for item in selected]
    oldest = min(dates)
    newest = max(dates)
    return {
        "version": 1,
        "source": "NASA EOSDIS GIBS",
        "product": layer_id,
        "attribution": "NASA EOSDIS GIBS / MODIS Aqua",
        "attributionUrl": "https://gibs.earthdata.nasa.gov/",
        "license": "NASA Media Usage Guidelines",
        "licenseUrl": "https://www.nasa.gov/nasa-brand-center/images-and-media/",
        "primaryDate": primary_day.isoformat(),
        "observationDates": [item.isoformat() for item in dates],
        "dateRange": f"{oldest.isoformat()}/{newest.isoformat()}",
        "compositeDays": len(selected),
        "compositeMode": "latest-valid-pixel",
        "units": "cloud-fraction",
        "coverage": round(coverage, 6),
        "dailyCoverage": {item.day.isoformat(): round(item.coverage, 6) for item in selected},
        "textureUrl": "/textures/earth-clouds-observed-2k.png",
        "width": TEXTURE_WIDTH,
        "height": TEXTURE_HEIGHT,
        "sourceResolution": "2km",
        "retrievedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
    }


def main() -> None:
    capabilities = fetch_bytes(WMTS_CAPABILITIES_URL)
    latest = parse_latest_available_date(capabilities)
    colormap = fetch_colormap()
    primary_day, selected = load_cloud_days(latest, colormap)
    composite, coverage, known_pixels, unknown_colors = composite_days(selected)
    metadata = build_metadata(primary_day, selected, coverage, known_pixels, unknown_colors)
    texture = encode_png_gray(composite, TEXTURE_WIDTH, TEXTURE_HEIGHT)
    atomic_write(TEXTURE_OUTPUT, texture)
    atomic_write(
        METADATA_OUTPUT,
        (json.dumps(metadata, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
    )
    print(
        f"wrote {TEXTURE_OUTPUT.relative_to(ROOT)} ({len(texture)} bytes), "
        f"primary={metadata['primaryDate']}, coverage={metadata['coverage']:.2%}"
    )
    print(f"wrote {METADATA_OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
