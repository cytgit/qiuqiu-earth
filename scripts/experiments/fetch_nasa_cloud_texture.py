#!/usr/bin/env python3
"""Build the offline cloud texture from NASA GIBS cloud products.

Cloud fraction supplies the horizontal cloud coverage. Cloud top height supplies
the visible cloud relief and tonal variation, so the cloud layer is no longer a
flat white overlay. The runtime reads only the generated local PNG and metadata.
"""

from __future__ import annotations

import gzip
import json
import os
import struct
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zlib
from array import array
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable

ROOT = Path(__file__).resolve().parents[2]
EXPERIMENT_ROOT = ROOT / "experiments" / "nasa-cloud"
TEXTURE_OUTPUT = EXPERIMENT_ROOT / "earth-clouds-topography.png"
METADATA_OUTPUT = EXPERIMENT_ROOT / "cloud-observation.json"

FRACTION_LAYER = "MODIS_Aqua_Cloud_Fraction_Day"
HEIGHT_LAYER = "MODIS_Aqua_Cloud_Top_Height_Day"
FRACTION_COLORMAP_URL = "https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_Cloud_Fraction.xml"
HEIGHT_COLORMAP_URL = "https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_VIIRS_Cloud_Top_Height.xml"
WMS_URL = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
WMTS_CAPABILITIES_URL = (
    "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/wmts.cgi"
    "?service=WMTS&request=GetCapabilities&version=1.0.0"
)
TEXTURE_WIDTH = 1536
TEXTURE_HEIGHT = 768
MAX_CANDIDATE_DAYS = 5
COMPOSITE_DAYS = 3
MIN_DAILY_FRACTION_COVERAGE = 0.90
MIN_DAILY_HEIGHT_COVERAGE = 0.70
MIN_COMPOSITE_FRACTION_COVERAGE = 0.98
MIN_COMPOSITE_HEIGHT_COVERAGE = 0.95
MAX_UNKNOWN_COLOR_RATIO = 0.001
MAX_HEIGHT_METERS = 12_000
SEAM_FEATHER_RADIUS_PIXELS = 2
MISSING_HEIGHT = 65_535
USER_AGENT = "qiuqiu-earth/0.3.3 (NASA GIBS cloud texture, educational use)"


class CloudTextureError(RuntimeError):
    """Raised when NASA data cannot produce a reliable cloud texture."""


@dataclass
class CloudDay:
    day: date
    width: int
    height: int
    fraction: bytearray
    cloud_top_height: array
    fraction_coverage: float
    height_coverage: float
    fraction_unknown: int
    height_unknown: int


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
                    raise CloudTextureError("NASA returned an empty response")
                return payload
        except Exception as error:  # Network failures are retried with bounded backoff.
            last_error = error
            if attempt + 1 < attempts:
                time.sleep(2**attempt)
    raise CloudTextureError(f"unable to fetch {url}: {last_error}") from last_error


def parse_latest_available_date(capabilities_xml: bytes, layer_id: str) -> date:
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
            raise CloudTextureError(f"no Time dimension found for {layer_id}")
        return latest
    raise CloudTextureError(f"{layer_id} is missing from GIBS capabilities")


def parse_value_range(spec: str) -> tuple[float, float]:
    lower, upper = spec.strip("[]()").split(",")
    high = float("inf") if upper == "+INF" else float(upper)
    return float(lower), high


def fetch_colormap(url: str, *, height_values: bool) -> dict[tuple[int, int, int], float]:
    root = ET.fromstring(fetch_bytes(url))
    mapping: dict[tuple[int, int, int], float] = {}
    for color_map in root.findall("ColorMap"):
        title = color_map.attrib.get("title", "")
        if height_values and title != "Cloud Top Height":
            continue
        if not height_values and title != "Cloud Fraction":
            continue
        for entry in color_map.findall("./Entries/ColorMapEntry"):
            if entry.get("nodata") == "true":
                continue
            rgb = tuple(int(channel) for channel in entry.attrib["rgb"].split(","))
            if len(rgb) != 3 or any(channel < 0 or channel > 255 for channel in rgb):
                raise CloudTextureError(f"invalid colormap RGB: {entry.attrib['rgb']}")
            source_value = entry.attrib.get("sourceValue")
            if source_value is None:
                continue
            if height_values:
                lower, upper = parse_value_range(source_value)
                value = MAX_HEIGHT_METERS if upper == float("inf") else (lower + upper) / 2
            else:
                value = float(source_value)
            mapping[rgb] = value
    minimum_entries = 200 if height_values else 100
    if len(mapping) < minimum_entries:
        raise CloudTextureError(f"colormap is incomplete: {len(mapping)} entries")
    return mapping


def wms_url(layer_id: str, day: date) -> str:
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
        raise CloudTextureError("NASA response is not a PNG image")
    position = 8
    image_data: list[bytes] = []
    width = height = bit_depth = color_type = interlace = -1
    while position < len(payload):
        if position + 12 > len(payload):
            raise CloudTextureError("truncated PNG chunk")
        chunk_length = struct.unpack(">I", payload[position : position + 4])[0]
        chunk_type = payload[position + 4 : position + 8]
        chunk_start = position + 8
        chunk_end = chunk_start + chunk_length
        if chunk_end + 4 > len(payload):
            raise CloudTextureError("truncated PNG payload")
        chunk = payload[chunk_start:chunk_end]
        position = chunk_end + 4
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
        elif chunk_type == b"IDAT":
            image_data.append(chunk)
        elif chunk_type == b"IEND":
            break
    if bit_depth != 8 or color_type != 6 or interlace != 0:
        raise CloudTextureError(
            f"unsupported NASA PNG format: depth={bit_depth}, color={color_type}, interlace={interlace}"
        )
    if width <= 0 or height <= 0 or not image_data:
        raise CloudTextureError("PNG has no image data")
    inflated = zlib.decompress(b"".join(image_data))
    bytes_per_pixel = 4
    stride = width * bytes_per_pixel
    expected = height * (stride + 1)
    if len(inflated) != expected:
        raise CloudTextureError(f"unexpected PNG data length: {len(inflated)} != {expected}")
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
                raise CloudTextureError(f"unsupported PNG filter: {filter_type}")
        output[row_index * stride : (row_index + 1) * stride] = row
        previous = row
    return width, height, bytes(output)


def convert_cloud_day(
    day: date,
    fraction_png: bytes,
    height_png: bytes,
    fraction_colormap: dict[tuple[int, int, int], float],
    height_colormap: dict[tuple[int, int, int], float],
) -> CloudDay:
    width, height, fraction_pixels = decode_png_rgba(fraction_png)
    height_width, height_height, height_pixels = decode_png_rgba(height_png)
    if (width, height) != (TEXTURE_WIDTH, TEXTURE_HEIGHT) or (height_width, height_height) != (
        TEXTURE_WIDTH,
        TEXTURE_HEIGHT,
    ):
        raise CloudTextureError(f"unexpected WMS image size for {day}: {width}x{height} / {height_width}x{height_height}")

    total_pixels = width * height
    fraction_values = bytearray([255]) * total_pixels
    height_values = array("H", [MISSING_HEIGHT]) * total_pixels
    fraction_valid = 0
    height_valid = 0
    fraction_unknown = 0
    height_unknown = 0

    for pixel_index in range(total_pixels):
        source_index = pixel_index * 4
        if fraction_pixels[source_index + 3] != 0:
            fraction_valid += 1
            value = fraction_colormap.get(
                (
                    fraction_pixels[source_index],
                    fraction_pixels[source_index + 1],
                    fraction_pixels[source_index + 2],
                )
            )
            if value is None:
                fraction_unknown += 1
            else:
                fraction_values[pixel_index] = round(max(0, min(100, value)))
        if height_pixels[source_index + 3] != 0:
            height_valid += 1
            value = height_colormap.get(
                (
                    height_pixels[source_index],
                    height_pixels[source_index + 1],
                    height_pixels[source_index + 2],
                )
            )
            if value is None:
                height_unknown += 1
            else:
                height_values[pixel_index] = round(max(0, min(MAX_HEIGHT_METERS, value)))

    return CloudDay(
        day=day,
        width=width,
        height=height,
        fraction=fraction_values,
        cloud_top_height=height_values,
        fraction_coverage=fraction_valid / total_pixels,
        height_coverage=height_valid / total_pixels,
        fraction_unknown=fraction_unknown,
        height_unknown=height_unknown,
    )


def composite_values(days: Iterable[CloudDay]) -> tuple[bytearray, array, float, float]:
    ordered = list(days)
    if not ordered:
        raise CloudTextureError("no cloud days are available")
    width = ordered[0].width
    height = ordered[0].height
    total_pixels = width * height
    fraction_composite = bytearray([255]) * total_pixels
    height_composite = array("H", [MISSING_HEIGHT]) * total_pixels
    fraction_known = 0
    height_known = 0
    weights = (1.0, 0.75, 0.5)
    for day in ordered:
        if (day.width, day.height) != (width, height):
            raise CloudTextureError("cloud day dimensions do not match")
    for index in range(total_pixels):
        fraction_total = 0.0
        fraction_weight = 0.0
        height_total = 0.0
        height_weight = 0.0
        for day, weight in zip(ordered, weights):
            fraction = day.fraction[index]
            if fraction != 255:
                fraction_total += fraction * weight
                fraction_weight += weight
            cloud_height = day.cloud_top_height[index]
            if cloud_height != MISSING_HEIGHT:
                height_total += cloud_height * weight
                height_weight += weight
        if fraction_weight:
            fraction_composite[index] = round(fraction_total / fraction_weight)
            fraction_known += 1
        if height_weight:
            height_composite[index] = round(height_total / height_weight)
            height_known += 1
    return fraction_composite, height_composite, fraction_known / total_pixels, height_known / total_pixels


def blur_byte(values: bytearray, width: int, height: int, radius: int) -> bytearray:
    output = bytearray([255]) * (width * height)
    for y in range(height):
        row_offset = y * width
        y_start = max(0, y - radius)
        y_end = min(height, y + radius + 1)
        for x in range(width):
            total = 0
            count = 0
            for source_y in range(y_start, y_end):
                source_row = source_y * width
                for offset_x in range(-radius, radius + 1):
                    value = values[source_row + ((x + offset_x) % width)]
                    if value != 255:
                        total += value
                        count += 1
            if count:
                output[row_offset + x] = round(total / count)
    return output


def blur_height(values: array, width: int, height: int, radius: int) -> array:
    output = array("H", [MISSING_HEIGHT]) * (width * height)
    for y in range(height):
        row_offset = y * width
        y_start = max(0, y - radius)
        y_end = min(height, y + radius + 1)
        for x in range(width):
            total = 0
            count = 0
            for source_y in range(y_start, y_end):
                source_row = source_y * width
                for offset_x in range(-radius, radius + 1):
                    value = values[source_row + ((x + offset_x) % width)]
                    if value != MISSING_HEIGHT:
                        total += value
                        count += 1
            if count:
                output[row_offset + x] = round(total / count)
    return output


def encode_png_rgb(fraction: bytearray, height_values: array, width: int, height: int) -> bytes:
    total_pixels = width * height
    if len(fraction) != total_pixels or len(height_values) != total_pixels:
        raise CloudTextureError("cloud channel length does not match image dimensions")
    raw = bytearray()
    for index in range(total_pixels):
        coverage = 0 if fraction[index] == 255 else round((fraction[index] / 100) * 255)
        cloud_height = (
            102
            if height_values[index] == MISSING_HEIGHT
            else round((height_values[index] / MAX_HEIGHT_METERS) * 255)
        )
        raw.extend((coverage, cloud_height, 128))
    stride = width * 3
    previous = bytes(stride)
    scanlines = bytearray()
    for y in range(height):
        row = raw[y * stride : (y + 1) * stride]
        candidates = [bytes(row)]
        candidates.append(bytes((value - (row[index - 4] if index >= 4 else 0)) & 0xFF for index, value in enumerate(row)))
        candidates.append(bytes((value - previous[index]) & 0xFF for index, value in enumerate(row)))

        def score(candidate: bytes) -> int:
            return sum(min(value, 256 - value) for value in candidate)

        filter_type = min(range(len(candidates)), key=lambda index: score(candidates[index]))
        scanlines.append(filter_type)
        scanlines.extend(candidates[filter_type])
        previous = bytes(row)

    def chunk(chunk_type: bytes, data: bytes) -> bytes:
        checksum = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + chunk_type + data + struct.pack(">I", checksum)

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(bytes(scanlines), 9))
        + chunk(b"IEND", b"")
    )


def atomic_write(path: Path, payload: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.tmp")
    temporary.write_bytes(payload)
    os.replace(temporary, path)


def load_cloud_days(
    latest: date,
    fraction_colormap: dict[tuple[int, int, int], float],
    height_colormap: dict[tuple[int, int, int], float],
) -> tuple[date, list[CloudDay]]:
    cached: dict[date, CloudDay] = {}

    def load_day(day: date) -> CloudDay:
        if day not in cached:
            print(f"fetching {day.isoformat()}...")
            fraction_png = fetch_bytes(wms_url(FRACTION_LAYER, day))
            height_png = fetch_bytes(wms_url(HEIGHT_LAYER, day))
            cached[day] = convert_cloud_day(
                day,
                fraction_png,
                height_png,
                fraction_colormap,
                height_colormap,
            )
            item = cached[day]
            print(
                f"  fraction={item.fraction_coverage:.2%}, height={item.height_coverage:.2%}, "
                f"unknown={item.fraction_unknown}/{item.height_unknown}"
            )
        return cached[day]

    primary_day: date | None = None
    for offset in range(MAX_CANDIDATE_DAYS):
        candidate = latest - timedelta(days=offset)
        item = load_day(candidate)
        if (
            item.fraction_coverage >= MIN_DAILY_FRACTION_COVERAGE
            and item.height_coverage >= MIN_DAILY_HEIGHT_COVERAGE
        ):
            primary_day = candidate
            break
    if primary_day is None:
        raise CloudTextureError("no recent day has enough cloud fraction and cloud top height coverage")

    selected = [load_day(primary_day - timedelta(days=offset)) for offset in range(COMPOSITE_DAYS)]
    if any(item.fraction_coverage < 0.5 or item.height_coverage < 0.5 for item in selected):
        raise CloudTextureError("one selected cloud day has insufficient coverage")
    return primary_day, selected


def build_metadata(
    primary_day: date,
    selected: list[CloudDay],
    fraction_coverage: float,
    height_coverage: float,
) -> dict:
    total_fraction_unknown = sum(item.fraction_unknown for item in selected)
    total_height_unknown = sum(item.height_unknown for item in selected)
    valid_pixels = max(1, round(fraction_coverage * TEXTURE_WIDTH * TEXTURE_HEIGHT))
    if total_fraction_unknown / valid_pixels > MAX_UNKNOWN_COLOR_RATIO:
        raise CloudTextureError(f"too many unknown cloud-fraction colors: {total_fraction_unknown}")
    if total_height_unknown / valid_pixels > MAX_UNKNOWN_COLOR_RATIO:
        raise CloudTextureError(f"too many unknown cloud-height colors: {total_height_unknown}")
    if fraction_coverage < MIN_COMPOSITE_FRACTION_COVERAGE:
        raise CloudTextureError(f"cloud fraction coverage is too low: {fraction_coverage:.2%}")
    if height_coverage < MIN_COMPOSITE_HEIGHT_COVERAGE:
        raise CloudTextureError(f"cloud top height coverage is too low: {height_coverage:.2%}")

    dates = [item.day for item in selected]
    oldest = min(dates)
    newest = max(dates)
    return {
        "version": 4,
        "source": "NASA EOSDIS GIBS",
        "product": f"{FRACTION_LAYER} + {HEIGHT_LAYER}",
        "cloudFractionProduct": FRACTION_LAYER,
        "cloudTopHeightProduct": HEIGHT_LAYER,
        "attribution": "NASA EOSDIS GIBS / MODIS Aqua",
        "attributionUrl": "https://gibs.earthdata.nasa.gov/",
        "license": "NASA Media Usage Guidelines",
        "licenseUrl": "https://www.nasa.gov/nasa-brand-center/images-and-media/",
        "primaryDate": primary_day.isoformat(),
        "observationDates": [item.isoformat() for item in dates],
        "dateRange": f"{oldest.isoformat()}/{newest.isoformat()}",
        "compositeDays": len(selected),
        "compositeMode": "weighted-average",
        "coverage": round(fraction_coverage, 6),
        "cloudTopHeightCoverage": round(height_coverage, 6),
        "dailyCoverage": {
            item.day.isoformat(): {
                "cloudFraction": round(item.fraction_coverage, 6),
                "cloudTopHeight": round(item.height_coverage, 6),
            }
            for item in selected
        },
        "textureUrl": "experiments/nasa-cloud/earth-clouds-topography.png",
        "width": TEXTURE_WIDTH,
        "height": TEXTURE_HEIGHT,
        "cloudTopHeightRangeMeters": [0, MAX_HEIGHT_METERS],
        "channels": {
            "r": "cloud-fraction",
            "g": "cloud-top-height",
            "b": "reserved-neutral",
        },
        "reliefFilter": "disabled",
        "seamFeatherRadiusPixels": SEAM_FEATHER_RADIUS_PIXELS,
        "blendMode": "weighted-temporal-and-spatial",
        "sourceResolution": "2km",
        "retrievedAt": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
    }


def main() -> None:
    capabilities = fetch_bytes(WMTS_CAPABILITIES_URL)
    latest = min(
        parse_latest_available_date(capabilities, FRACTION_LAYER),
        parse_latest_available_date(capabilities, HEIGHT_LAYER),
    )
    fraction_colormap = fetch_colormap(FRACTION_COLORMAP_URL, height_values=False)
    height_colormap = fetch_colormap(HEIGHT_COLORMAP_URL, height_values=True)
    primary_day, selected = load_cloud_days(latest, fraction_colormap, height_colormap)
    fraction, height_values, fraction_coverage, height_coverage = composite_values(selected)
    fraction = blur_byte(fraction, TEXTURE_WIDTH, TEXTURE_HEIGHT, SEAM_FEATHER_RADIUS_PIXELS)
    height_values = blur_height(height_values, TEXTURE_WIDTH, TEXTURE_HEIGHT, SEAM_FEATHER_RADIUS_PIXELS)
    metadata = build_metadata(primary_day, selected, fraction_coverage, height_coverage)
    texture = encode_png_rgb(fraction, height_values, TEXTURE_WIDTH, TEXTURE_HEIGHT)
    atomic_write(TEXTURE_OUTPUT, texture)
    atomic_write(
        METADATA_OUTPUT,
        (json.dumps(metadata, ensure_ascii=False, indent=2) + "\n").encode("utf-8"),
    )
    print(
        f"wrote {TEXTURE_OUTPUT.relative_to(ROOT)} ({len(texture)} bytes), "
        f"primary={metadata['primaryDate']}, fraction={metadata['coverage']:.2%}, "
        f"height={metadata['cloudTopHeightCoverage']:.2%}"
    )
    print(f"wrote {METADATA_OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
