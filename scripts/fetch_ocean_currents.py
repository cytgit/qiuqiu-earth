#!/usr/bin/env python3
"""Build the bundled GLORYS12V1 surface-current snapshot from CMEMS.

This script only reads the two surface velocity fields with HTTP range requests, so
the 1.2 GB monthly NetCDF file never has to be downloaded in full. The generated
JSON is intentionally minified because the browser loads it as a local asset.

Development dependencies (install in an isolated environment):
  python3 -m venv /private/tmp/qiuqiu-ocean-venv
  /private/tmp/qiuqiu-ocean-venv/bin/pip install fsspec aiohttp requests h5py numpy

Example:
  /private/tmp/qiuqiu-ocean-venv/bin/python scripts/fetch_ocean_currents.py \
    --date 2026-10 --resolution 0.5
"""

from __future__ import annotations

import argparse
import json
import math
import os
import time
import urllib.error
from pathlib import Path

import fsspec
import h5py
import numpy as np

CMEMS_BASE = (
    "https://s3.waw3-1.cloudferro.com/mdl-native-14/native/"
    "GLOBAL_MULTIYEAR_PHY_001_030/"
    "cmems_mod_glo_phy_my_0.083deg_P1M-m_202311"
)
PRODUCT_URL = "https://data.marine.copernicus.eu/product/GLOBAL_MULTIYEAR_PHY_001_030/description"
LICENSE_URL = "https://marine.copernicus.eu/user-corner/service-commitments-and-licence"
SOURCE_RESOLUTION = 1 / 12
FILL_VALUE = -32767
OUTPUT_SCALE = 1000


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", default="2026-10", help="Monthly snapshot in YYYY-MM format.")
    parser.add_argument("--resolution", type=float, choices=(1.0, 0.5), default=0.5)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("public/earth/ocean-currents.json"),
        help="Output JSON path.",
    )
    parser.add_argument("--cache", type=Path, help="Optional NPZ cache for the raw surface fields.")
    parser.add_argument("--retries", type=int, default=3)
    return parser.parse_args()


def source_url(sample_date: str) -> str:
    year, month = sample_date.split("-", 1)
    if len(year) != 4 or len(month) != 2:
        raise ValueError("--date must use YYYY-MM")
    filename = f"mercatorglorys12v1_gl12_mean_{year}{month}.nc"
    return f"{CMEMS_BASE}/{year}/{filename}"


def with_retries(action, retries: int):
    last_error: Exception | None = None
    for attempt in range(max(1, retries)):
        try:
            return action()
        except (OSError, TimeoutError, urllib.error.URLError, urllib.error.HTTPError) as error:
            last_error = error
            if attempt + 1 < max(1, retries):
                time.sleep(1.5 * (attempt + 1))
    if last_error is None:
        raise RuntimeError("CMEMS request failed without an error")
    raise last_error


def read_surface(url: str, cache: Path | None, retries: int) -> dict[str, np.ndarray | float]:
    if cache and cache.exists():
        cached = np.load(cache)
        return {
            "u": cached["u"],
            "v": cached["v"],
            "lat": cached["lat"],
            "lon": cached["lon"],
            "scale": float(cached["scale"]),
            "offset": float(cached["offset"]),
        }

    def read() -> dict[str, np.ndarray | float]:
        with fsspec.open(url, "rb", block_size=8 * 1024 * 1024).open() as remote_file:
            with h5py.File(remote_file, "r") as dataset:
                surface_u = dataset["uo"][0, 0, :, :]
                surface_v = dataset["vo"][0, 0, :, :]
                latitude = dataset["latitude"][:]
                longitude = dataset["longitude"][:]
                scale = float(dataset["uo"].attrs["scale_factor"][0])
                offset = float(dataset["uo"].attrs["add_offset"][0])
        return {
            "u": surface_u,
            "v": surface_v,
            "lat": latitude,
            "lon": longitude,
            "scale": scale,
            "offset": offset,
        }

    result = with_retries(read, retries)
    if cache:
        cache.parent.mkdir(parents=True, exist_ok=True)
        np.savez_compressed(cache, **result)
    return result


def build_grid(source: dict[str, np.ndarray | float], resolution: float) -> dict:
    raw_u = np.asarray(source["u"])
    raw_v = np.asarray(source["v"])
    latitude = np.asarray(source["lat"], dtype=np.float64)
    longitude = np.asarray(source["lon"], dtype=np.float64)
    velocity_scale = float(source["scale"])
    velocity_offset = float(source["offset"])
    u = raw_u.astype(np.float64) * velocity_scale + velocity_offset
    v = raw_v.astype(np.float64) * velocity_scale + velocity_offset
    valid = (raw_u > -30000) & (raw_v > -30000) & np.isfinite(u) & np.isfinite(v)
    u = np.where(valid, u, np.nan)
    v = np.where(valid, v, np.nan)

    half_window = round(resolution / SOURCE_RESOLUTION / 2)
    ny = round(170 / resolution)
    nx = round(360 / resolution)
    latitude_centers = np.linspace(90 - resolution / 2, -80 + resolution / 2, ny)
    longitude_centers = np.linspace(-180 + resolution / 2, 180 - resolution / 2, nx)
    output_u = np.full((ny, nx), FILL_VALUE, dtype=np.int16)
    output_v = np.full((ny, nx), FILL_VALUE, dtype=np.int16)
    speeds: list[float] = []

    for row, center_lat in enumerate(latitude_centers):
        # CMEMS netCDF latitude coordinates are ascending (-80 → 90). Use the
        # nearest actual coordinate instead of assuming a north-to-south grid.
        source_row = int(np.abs(latitude - center_lat).argmin())
        rows = np.arange(source_row - half_window, source_row + half_window)
        rows = rows[(rows >= 0) & (rows < len(latitude))]
        if rows.size == 0:
            continue
        for column, center_lon in enumerate(longitude_centers):
            source_column = int(math.floor((center_lon + 180) / SOURCE_RESOLUTION))
            columns = np.arange(source_column - half_window, source_column + half_window) % len(longitude)
            block_u = u[np.ix_(rows, columns)]
            block_v = v[np.ix_(rows, columns)]
            ocean_mask = np.isfinite(block_u) & np.isfinite(block_v)
            if not ocean_mask.any():
                continue
            mean_u = float(block_u[ocean_mask].mean())
            mean_v = float(block_v[ocean_mask].mean())
            output_u[row, column] = int(round(mean_u * OUTPUT_SCALE))
            output_v[row, column] = int(round(mean_v * OUTPUT_SCALE))
            speeds.append(math.hypot(mean_u, mean_v))

    if not speeds:
        raise RuntimeError("CMEMS surface slice contains no valid ocean-current cells")

    return {
        "nx": nx,
        "ny": ny,
        "lon0": float(longitude_centers[0]),
        "lat0": float(latitude_centers[0]),
        "dx": resolution,
        "dy": -resolution,
        "scale": OUTPUT_SCALE,
        "fillValue": FILL_VALUE,
        "u": output_u.ravel().tolist(),
        "v": output_v.ravel().tolist(),
        "stats": {
            "validCells": len(speeds),
            "coverage": round(len(speeds) / (nx * ny), 4),
            "meanSpeed": round(float(np.mean(speeds)), 4),
            "p95Speed": round(float(np.percentile(speeds, 95)), 4),
            "maxSpeed": round(float(np.max(speeds)), 4),
        },
    }


def write_snapshot(sample_date: str, resolution: float, grid: dict, output: Path) -> None:
    grid_stats = grid.pop("stats")
    document = {
        "version": 1,
        "product": "GLOBAL_MULTIYEAR_PHY_001_030",
        "model": "GLORYS12V1",
        "sampleDate": sample_date,
        "source": "Copernicus Marine Service",
        "license": "Copernicus Marine Service Commitments and Licence",
        "licenseUrl": LICENSE_URL,
        "attribution": "E.U. Copernicus Marine Service Information (CMEMS)",
        "attributionUrl": PRODUCT_URL,
        "resolutionDegrees": resolution,
        "grid": grid,
        "stats": grid_stats,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(output.suffix + ".tmp")
    temporary.write_text(json.dumps(document, separators=(",", ":")), encoding="utf-8")
    os.replace(temporary, output)
    print(
        f"Wrote {output} ({output.stat().st_size:,} bytes), "
        f"{resolution}deg, {grid_stats['validCells']:,} ocean cells, "
        f"mean speed {grid_stats['meanSpeed']} m/s"
    )


def main() -> None:
    args = parse_args()
    url = source_url(args.date)
    print(f"Reading CMEMS surface U/V via HTTP ranges: {url}")
    source = read_surface(url, args.cache, args.retries)
    grid = build_grid(source, args.resolution)
    write_snapshot(args.date, args.resolution, grid, args.output)


if __name__ == "__main__":
    main()
