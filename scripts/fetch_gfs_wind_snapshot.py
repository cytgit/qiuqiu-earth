#!/usr/bin/env python3
"""Fetch one GFS wind snapshot from Open-Meteo for the globe and cloud layer.

Open-Meteo API data are licensed under CC BY 4.0. The generated file keeps a
single 10-degree global snapshot at 10m and 850/700/500 hPa so wind particles and
cloud motion share the same model time.
"""

from __future__ import annotations

import json
import math
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "earth" / "gfs-wind-snapshot.json"
MODEL = "gfs_global"
LEVELS = (850, 700, 500)
LATITUDES = tuple(range(85, -86, -10))
LONGITUDES = tuple(range(-180, 180, 10))
SCALE = 100
API_URL = "https://api.open-meteo.com/v1/forecast"
SOURCE = "NOAA GFS pressure-level wind via Open-Meteo"
LICENSE = "CC BY 4.0"
LICENSE_URL = "https://open-meteo.com/en/licence"
ATTRIBUTION = "Weather data by Open-Meteo.com"
ATTRIBUTION_URL = "https://open-meteo.com/"


def build_request_url() -> str:
    latitudes: list[str] = []
    longitudes: list[str] = []
    for latitude in LATITUDES:
        for longitude in LONGITUDES:
            latitudes.append(str(latitude))
            longitudes.append(str(longitude))
    fields = ",".join(
        ["wind_speed_10m", "wind_direction_10m"]
        + [
            field
            for level in LEVELS
            for field in (f"wind_speed_{level}hPa", f"wind_direction_{level}hPa")
        ]
    )
    params = {
        "latitude": ",".join(latitudes),
        "longitude": ",".join(longitudes),
        "current": fields,
        "wind_speed_unit": "ms",
        "timezone": "GMT",
        "models": MODEL,
    }
    return f"{API_URL}?{urllib.parse.urlencode(params)}"


def fetch_records(url: str) -> list[dict]:
    last_error: Exception | None = None
    for attempt in range(20):
        try:
            request = urllib.request.Request(
                url,
                headers={"User-Agent": "qiuqiu-earth/0.3.3 (Open-Meteo CC BY 4.0)"},
            )
            with urllib.request.urlopen(request, timeout=75) as response:
                payload = json.loads(response.read())
            expected = len(LATITUDES) * len(LONGITUDES)
            if not isinstance(payload, list) or len(payload) != expected:
                raise RuntimeError("Open-Meteo returned an unexpected coordinate count")
            return payload
        except Exception as error:  # Network and transient API failures are retried.
            last_error = error
            print(f"retry {attempt + 1}/20: {type(error).__name__}: {error}")
            time.sleep(2)
    raise RuntimeError(f"unable to fetch cloud wind data: {last_error}")


def wind_components(speed: float, direction_from_degrees: float) -> tuple[float, float]:
    direction = math.radians(direction_from_degrees)
    return -speed * math.sin(direction), -speed * math.cos(direction)


def build_grid(records: list[dict], field_level: str) -> dict:
    expected = len(LATITUDES) * len(LONGITUDES)
    if len(records) != expected:
        raise ValueError("cloud wind record count does not match the requested grid")
    u_values: list[int] = []
    v_values: list[int] = []
    for record in records:
        current = record.get("current", {})
        speed = current.get(f"wind_speed_{field_level}")
        direction = current.get(f"wind_direction_{field_level}")
        if speed is None or direction is None:
            raise ValueError(f"missing {field_level} wind value")
        u, v = wind_components(float(speed), float(direction))
        u_values.append(round(u * SCALE))
        v_values.append(round(v * SCALE))
    return {
        "nx": len(LONGITUDES),
        "ny": len(LATITUDES),
        "lon0": LONGITUDES[0],
        "lat0": LATITUDES[0],
        "dx": LONGITUDES[1] - LONGITUDES[0],
        "dy": LATITUDES[1] - LATITUDES[0],
        "scale": SCALE,
        "u": u_values,
        "v": v_values,
    }


def build_payload(records: list[dict]) -> dict:
    sample_times = {record.get("current", {}).get("time") for record in records}
    if len(sample_times) != 1 or None in sample_times:
        raise ValueError("cloud wind records do not share one snapshot time")
    return {
        "version": 1,
        "model": MODEL,
        "sampleDate": sample_times.pop(),
        "source": SOURCE,
        "license": LICENSE,
        "licenseUrl": LICENSE_URL,
        "attribution": ATTRIBUTION,
        "attributionUrl": ATTRIBUTION_URL,
        "surface10m": {
            "heightMeters": 10,
            "grid": build_grid(records, "10m"),
        },
        "levels": [
            {
                "levelHpa": level,
                "grid": build_grid(records, f"{level}hPa"),
            }
            for level in LEVELS
        ],
    }


def main() -> None:
    payload = build_payload(fetch_records(build_request_url()))
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
