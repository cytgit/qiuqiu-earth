#!/usr/bin/env python3
"""Generate a visual wind field aligned to the bundled cloud texture.

The static cloud image has no meteorological vector data. This script estimates
the dominant tangent of cloud bands with a structure tensor, then uses the GFS
700 hPa vector only to resolve the 180-degree direction ambiguity and as a
fallback in low-texture regions. The result is an offline teaching visualization,
not a real wind observation.
"""

from __future__ import annotations

import json
import math
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CLOUD_TEXTURE = ROOT / "public" / "textures" / "earth-clouds-2k.jpg"
GFS_SNAPSHOT = ROOT / "public" / "earth" / "gfs-wind-snapshot.json"
OUTPUT = ROOT / "public" / "earth" / "visual-wind-field.json"

ANALYSIS_WIDTH = 512
ANALYSIS_HEIGHT = 256
GRID_NX = 144
GRID_NY = 72
GRID_LON0 = -180.0
GRID_LAT0 = 87.5
GRID_DX = 2.5
GRID_DY = -2.5
GRID_SCALE = 100
WINDOW_RADIUS = 7


class VisualWindError(RuntimeError):
    pass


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


def decode_png_rgb(payload: bytes) -> tuple[int, int, list[float]]:
    if not payload.startswith(b"\x89PNG\r\n\x1a\n"):
        raise VisualWindError("cloud texture conversion did not produce PNG")
    position = 8
    image_data: list[bytes] = []
    width = height = bit_depth = color_type = interlace = -1
    while position < len(payload):
        chunk_length = struct.unpack(">I", payload[position : position + 4])[0]
        chunk_type = payload[position + 4 : position + 8]
        chunk_start = position + 8
        chunk_end = chunk_start + chunk_length
        if chunk_end + 4 > len(payload):
            raise VisualWindError("truncated cloud PNG")
        chunk = payload[chunk_start:chunk_end]
        position = chunk_end + 4
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
        elif chunk_type == b"IDAT":
            image_data.append(chunk)
        elif chunk_type == b"IEND":
            break
    if bit_depth != 8 or color_type not in (2, 6) or interlace != 0:
        raise VisualWindError(
            f"unsupported cloud PNG: depth={bit_depth}, color={color_type}, interlace={interlace}"
        )
    channels = 3 if color_type == 2 else 4
    inflated = zlib.decompress(b"".join(image_data))
    stride = width * channels
    expected = height * (stride + 1)
    if len(inflated) != expected:
        raise VisualWindError(f"unexpected cloud PNG length: {len(inflated)} != {expected}")
    gray = [0.0] * (width * height)
    previous = bytearray(stride)
    cursor = 0
    for y in range(height):
        filter_type = inflated[cursor]
        cursor += 1
        row = bytearray(inflated[cursor : cursor + stride])
        cursor += stride
        for x in range(stride):
            left = row[x - channels] if x >= channels else 0
            up = previous[x]
            upper_left = previous[x - channels] if x >= channels else 0
            if filter_type == 1:
                row[x] = (row[x] + left) & 0xFF
            elif filter_type == 2:
                row[x] = (row[x] + up) & 0xFF
            elif filter_type == 3:
                row[x] = (row[x] + ((left + up) // 2)) & 0xFF
            elif filter_type == 4:
                row[x] = (row[x] + paeth(left, up, upper_left)) & 0xFF
            elif filter_type != 0:
                raise VisualWindError(f"unsupported cloud PNG filter: {filter_type}")
        for x in range(width):
            base = x * channels
            red, green, blue = row[base], row[base + 1], row[base + 2]
            gray[y * width + x] = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255.0
        previous = row
    return width, height, gray


def decode_cloud_texture() -> tuple[int, int, list[float]]:
    if not CLOUD_TEXTURE.exists():
        raise VisualWindError(f"cloud texture not found: {CLOUD_TEXTURE}")
    with tempfile.TemporaryDirectory(prefix="qiuqiu-cloud-visual.", dir="/private/tmp") as directory:
        converted = Path(directory) / "cloud.png"
        try:
            subprocess.run(
                [
                    "sips",
                    "-z",
                    str(ANALYSIS_HEIGHT),
                    str(ANALYSIS_WIDTH),
                    "-s",
                    "format",
                    "png",
                    str(CLOUD_TEXTURE),
                    "--out",
                    str(converted),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                timeout=45,
            )
        except Exception as error:
            raise VisualWindError(f"unable to convert cloud texture: {error}") from error
        return decode_png_rgb(converted.read_bytes())


def sample_gfs(grid: dict, lat: float, lng: float) -> tuple[float, float]:
    nx = int(grid["nx"])
    ny = int(grid["ny"])
    dx = float(grid["dx"])
    dy = float(grid["dy"])
    lon0 = float(grid["lon0"])
    lat0 = float(grid["lat0"])
    scale = float(grid["scale"])
    normalized_lng = ((((lng - lon0) % 360) + 360) % 360) + lon0
    x = (normalized_lng - lon0) / dx
    y = (max(-90.0, min(90.0, lat)) - lat0) / dy
    x0 = math.floor(x)
    y0 = max(0, min(ny - 1, math.floor(y)))
    y1 = min(ny - 1, y0 + 1)
    wrapped_x0 = ((x0 % nx) + nx) % nx
    x1 = (x0 + 1) % nx
    tx = x - math.floor(x)
    ty = y - math.floor(y)

    def interpolate(values: list[int]) -> float:
        top_left = values[y0 * nx + wrapped_x0]
        top_right = values[y0 * nx + x1]
        bottom_left = values[y1 * nx + wrapped_x0]
        bottom_right = values[y1 * nx + x1]
        top = top_left + (top_right - top_left) * tx
        bottom = bottom_left + (bottom_right - bottom_left) * tx
        return (top + (bottom - top) * ty) / scale

    return interpolate(grid["u"]), interpolate(grid["v"])


def box_blur(values: list[float], width: int, height: int, radius: int) -> list[float]:
    # Separable blur keeps structure-tensor and final-vector smoothing inexpensive.
    horizontal = [0.0] * (width * height)
    for y in range(height):
        row = y * width
        for x in range(width):
            total = 0.0
            count = 0
            for offset in range(-radius, radius + 1):
                xx = x + offset
                if 0 <= xx < width:
                    total += values[row + xx]
                    count += 1
            horizontal[row + x] = total / count
    output = [0.0] * (width * height)
    for y in range(height):
        for x in range(width):
            total = 0.0
            count = 0
            for offset in range(-radius, radius + 1):
                yy = y + offset
                if 0 <= yy < height:
                    total += horizontal[yy * width + x]
                    count += 1
            output[y * width + x] = total / count
    return output


def build_vector_field(gray: list[float], width: int, height: int, gfs_grid: dict) -> tuple[list[int], list[int], dict]:
    gx = [0.0] * (width * height)
    gy = [0.0] * (width * height)
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            index = y * width + x
            gx[index] = (
                -gray[index - width - 1]
                + gray[index - width + 1]
                - 2 * gray[index - 1]
                + 2 * gray[index + 1]
                - gray[index + width - 1]
                + gray[index + width + 1]
            ) / 8.0
            gy[index] = (
                -gray[index - width - 1]
                - 2 * gray[index - width]
                - gray[index - width + 1]
                + gray[index + width - 1]
                + 2 * gray[index + width]
                + gray[index + width + 1]
            ) / 8.0

    tensor_xx = box_blur([value * value for value in gx], width, height, WINDOW_RADIUS)
    tensor_yy = box_blur([value * value for value in gy], width, height, WINDOW_RADIUS)
    tensor_xy = box_blur([gx[i] * gy[i] for i in range(width * height)], width, height, WINDOW_RADIUS)
    luma = box_blur(gray, width, height, WINDOW_RADIUS)

    u_values: list[int] = []
    v_values: list[int] = []
    coherence_values: list[float] = []
    tangent_weights: list[float] = []
    for row in range(GRID_NY):
        lat = GRID_LAT0 + row * GRID_DY
        image_y = (90.0 - lat) / 180.0 * (height - 1)
        y = max(0, min(height - 1, round(image_y)))
        for column in range(GRID_NX):
            lng = GRID_LON0 + column * GRID_DX
            image_x = (lng + 180.0) / 360.0 * (width - 1)
            x = max(0, min(width - 1, round(image_x)))
            index = y * width + x
            gfs_u, gfs_v = sample_gfs(gfs_grid, lat, lng)
            gfs_speed = math.hypot(gfs_u, gfs_v)
            if gfs_speed < 1e-6:
                gfs_direction = (1.0, 0.0)
            else:
                gfs_direction = (gfs_u / gfs_speed, gfs_v / gfs_speed)

            a = tensor_xx[index]
            b = tensor_xy[index]
            c = tensor_yy[index]
            root = math.sqrt((a - c) * (a - c) + 4.0 * b * b)
            lambda_high = (a + c + root) / 2.0
            lambda_low = (a + c - root) / 2.0
            coherence = (lambda_high - lambda_low) / (lambda_high + lambda_low + 1e-8)
            gradient_x = math.sqrt(max(0.0, lambda_high - lambda_low))
            cloud_weight = max(0.0, min(1.0, (luma[index] - 0.04) / 0.30))
            texture_weight = max(0.0, min(1.0, (gradient_x - 0.008) / 0.10))
            tangent_weight = max(0.0, min(1.0, (coherence - 0.03) / 0.30)) * cloud_weight * texture_weight

            # The principal eigenvector is the gradient direction. Its tangent is
            # perpendicular in image coordinates; image +y points south.
            if root > 1e-10:
                if abs(b) > 1e-10:
                    gradient_x = b
                    gradient_y = lambda_high - a
                elif a >= c:
                    gradient_x, gradient_y = 1.0, 0.0
                else:
                    gradient_x, gradient_y = 0.0, 1.0
                tangent_x = gradient_y
                tangent_y = -gradient_x
            else:
                tangent_x, tangent_y = 1.0, 0.0
            tangent_length = math.hypot(tangent_x, tangent_y)
            tangent_x /= tangent_length
            tangent_y /= tangent_length
            world_tangent = (tangent_x, -tangent_y)
            if world_tangent[0] * gfs_direction[0] + world_tangent[1] * gfs_direction[1] < 0:
                world_tangent = (-world_tangent[0], -world_tangent[1])

            blend = min(0.98, tangent_weight * 1.25)
            direction_x = gfs_direction[0] * (1.0 - blend) + world_tangent[0] * blend
            direction_y = gfs_direction[1] * (1.0 - blend) + world_tangent[1] * blend
            direction_length = math.hypot(direction_x, direction_y)
            if direction_length < 1e-8:
                direction_x, direction_y = gfs_direction
            else:
                direction_x /= direction_length
                direction_y /= direction_length
            speed = min(25.0, max(1.0, gfs_speed))
            u_values.append(round(direction_x * speed * GRID_SCALE))
            v_values.append(round(direction_y * speed * GRID_SCALE))
            coherence_values.append(coherence)
            tangent_weights.append(blend)

    # Smooth the finalized vector field once more so neighboring particles do not
    # snap to unrelated cloud bands.
    u_smoothed = box_blur([value / GRID_SCALE for value in u_values], GRID_NX, GRID_NY, 1)
    v_smoothed = box_blur([value / GRID_SCALE for value in v_values], GRID_NX, GRID_NY, 1)
    final_u = [round(value * GRID_SCALE) for value in u_smoothed]
    final_v = [round(value * GRID_SCALE) for value in v_smoothed]
    stats = {
        "meanCoherence": round(sum(coherence_values) / len(coherence_values), 4),
        "meanTangentWeight": round(sum(tangent_weights) / len(tangent_weights), 4),
        "tangentDominantRatio": round(sum(value >= 0.5 for value in tangent_weights) / len(tangent_weights), 4),
    }
    return final_u, final_v, stats


def main() -> None:
    width, height, gray = decode_cloud_texture()
    snapshot = json.loads(GFS_SNAPSHOT.read_text())
    level = next((item for item in snapshot["levels"] if item["levelHpa"] == 700), None)
    if level is None:
        raise VisualWindError("GFS snapshot is missing 700 hPa grid")
    u_values, v_values, stats = build_vector_field(gray, width, height, level["grid"])
    payload = {
        "version": 1,
        "source": "qiuqiu-cloud-structure-tensor",
        "description": "Visual wind direction derived from the bundled cloud texture tangent; GFS 700 hPa resolves direction sign and weak-texture fallback.",
        "cloudTexture": "/textures/earth-clouds-2k.jpg",
        "gfsSnapshot": "/earth/gfs-wind-snapshot.json",
        "sampleDate": snapshot["sampleDate"],
        "levelHpa": 700,
        "analysisResolution": [width, height],
        "grid": {
            "nx": GRID_NX,
            "ny": GRID_NY,
            "lon0": GRID_LON0,
            "lat0": GRID_LAT0,
            "dx": GRID_DX,
            "dy": GRID_DY,
            "scale": GRID_SCALE,
            "u": u_values,
            "v": v_values,
        },
        "stats": stats,
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"wrote {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size} bytes), stats={stats}")


if __name__ == "__main__":
    main()
