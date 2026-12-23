"""Prepare compact, offline Earth science layer data.

Sources:
- OSCAR surface-current sample and GFS wind sample from cambecc/earth (MIT).
- Rivers from a curated Natural Earth 1:50m selection and lakes from 1:110m (public domain).

The app never fetches these services at runtime. Output is deterministic JSON
stored under public/earth/ and loaded only when a layer is enabled.
"""

from __future__ import annotations

import json
import math
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "earth"
UA = "EarthSpinLayerBuilder/1.0 (local educational project)"

OSCAR_URL = "https://raw.githubusercontent.com/cambecc/earth/master/public/data/oscar/20140131-surface-currents-oscar-0.33.json"
GFS_URL = "https://raw.githubusercontent.com/cambecc/earth/master/public/data/weather/current/current-wind-surface-level-gfs-1.0.json"
RIVERS_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_rivers_lake_centerlines.geojson"
LAKES_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_lakes.geojson"

RIVER_SELECTION = [
    ("长江", ("Yangtze", "Tongtian", "Tuotuo")),
    ("黄河", ("Yellow", "Huang")),
    ("湄公河", ("Mekong",)),
    ("布拉马普特拉河", ("Brahmaputra", "Dihang")),
    ("恒河", ("Ganges",)),
    ("印度河", ("Indus",)),
    ("鄂毕河", ("Ob",)),
    ("叶尼塞河", ("Yenisey", "Verkhniy Yenisey", "Kyzyl-Khem", "Malyy Yenisey")),
    ("勒拿河", ("Lena",)),
    ("黑龙江", ("Amur",)),
    ("伏尔加河", ("Volga",)),
    ("多瑙河", ("Danube",)),
    ("莱茵河", ("Rhine", "Rhein")),
    (
        "尼罗河",
        (
            "Nile",
            "White Nile",
            "Blue Nile",
            "Victoria Nile",
            "Albert Nile",
            "Mountain Nile",
            "Kagera",
            "Damietta Branch",
            "Rosetta Branch",
        ),
    ),
    ("刚果河", ("Congo",)),
    ("尼日尔河", ("Niger",)),
    ("赞比西河", ("Zambezi",)),
    ("奥兰治河", ("Orange",)),
    ("密西西比河", ("Mississippi",)),
    ("密苏里河", ("Missouri",)),
    ("马更些河", ("Mackenzie",)),
    ("育空河", ("Yukon",)),
    ("科罗拉多河", ("Colorado",)),
    ("哥伦比亚河", ("Columbia",)),
    ("亚马逊河", ("Amazonas",)),
    ("巴拉那河", ("Paraná",)),
    ("奥里诺科河", ("Orinoco",)),
    ("内格罗河", ("Negro",)),
    ("墨累河", ("Murray",)),
    ("达令河", ("Darling",)),
]
RIVER_FEATURE_CLASSES = {"River", "Lake Centerline"}
RIVER_BOUNDS = {
    "科罗拉多河": (30.0, 45.0, -120.0, -105.0),
    "内格罗河": (-5.0, 5.0, -72.0, -55.0),
}

CURRENT_SEEDS = [
    ("gulf-stream", "墨西哥湾暖流", (20, 45, -85, -45), "warm", 220),
    ("kuroshio", "黑潮", (15, 45, 118, 150), "warm", 100),
    ("north-atlantic", "北大西洋暖流", (38, 62, -50, 5), "warm", 190),
    ("california", "加利福尼亚寒流", (20, 50, -140, -115), "cold", 130),
    ("peru", "秘鲁寒流", (-45, -10, -90, -75), "cold", 160),
    ("benguela", "本格拉寒流", (-40, -10, 5, 20), "cold", 110),
    ("agulhas", "厄加勒斯暖流", (-42, -20, 20, 50), "warm", 120),
    ("east-australian", "东澳大利亚暖流", (-42, -15, 145, 165), "warm", 120),
    ("brazil", "巴西暖流", (-42, -10, -60, -30), "warm", 210),
    ("antarctic-circumpolar", "南极绕极流", (-65, -45, -170, 170), "cold", 220),
    ("north-equatorial", "北赤道暖流", (5, 20, -170, -100), "warm", 150),
    ("south-equatorial", "南赤道暖流", (-20, 0, -170, -100), "warm", 190),
]


def fetch_json(url: str) -> object:
    chunk_size = 512 * 1024
    first_request = urllib.request.Request(
        url,
        headers={"User-Agent": UA, "Range": f"bytes=0-{chunk_size - 1}"},
    )
    with urllib.request.urlopen(first_request, timeout=45) as response:
        first = response.read()
        content_range = response.headers.get("Content-Range")
        total = int(content_range.rsplit("/", 1)[-1]) if content_range else len(first)
    parts = [first]
    start = len(first)
    while start < total:
        end = min(total - 1, start + chunk_size - 1)
        for attempt in range(4):
            try:
                request = urllib.request.Request(
                    url,
                    headers={"User-Agent": UA, "Range": f"bytes={start}-{end}"},
                )
                with urllib.request.urlopen(request, timeout=45) as response:
                    chunk = response.read()
                if len(chunk) != end - start + 1:
                    raise RuntimeError(f"incomplete range {start}-{end}")
                parts.append(chunk)
                start = end + 1
                break
            except Exception:
                if attempt == 3:
                    raise
                time.sleep(1 + attempt)
    return json.loads(b"".join(parts))


def vector_sampler(records: list[dict]) -> tuple:
    u_record, v_record = records
    u_data, v_data = u_record["data"], v_record["data"]
    header = u_record["header"]
    nx, ny = int(header["nx"]), int(header["ny"])
    lon0, lat0 = float(header["lo1"]), float(header["la1"])
    dx, dy = float(header["dx"]), abs(float(header["dy"]))

    def sample(lat: float, lon: float) -> tuple[float, float] | None:
        if lat < -80.0 or lat > 80.0:
            return None
        normalized_lon = lon % 360.0
        if normalized_lon < lon0:
            normalized_lon += 360.0
        x = (normalized_lon - lon0) / dx
        y = (lat0 - lat) / dy
        x0, y0 = int(math.floor(x)), int(math.floor(y))
        if x0 < 0 or y0 < 0 or x0 >= nx - 1 or y0 >= ny - 1:
            return None
        tx, ty = x - x0, y - y0

        def component(data: list[float | None]) -> float | None:
            values = (
                data[y0 * nx + x0],
                data[y0 * nx + x0 + 1],
                data[(y0 + 1) * nx + x0],
                data[(y0 + 1) * nx + x0 + 1],
            )
            if any(value is None for value in values):
                return None
            top = values[0] * (1.0 - tx) + values[1] * tx
            bottom = values[2] * (1.0 - tx) + values[3] * tx
            return top * (1.0 - ty) + bottom * ty

        u, v = component(u_data), component(v_data)
        return (u, v) if u is not None and v is not None else None

    return sample


def make_wind_grid(records: list[dict]) -> dict:
    u_record, v_record = records
    u_header, v_header = u_record["header"], v_record["header"]
    if u_header["parameterNumberName"] != "U-component_of_wind":
        raise ValueError("first wind record must be the U component")
    if v_header["parameterNumberName"] != "V-component_of_wind":
        raise ValueError("second wind record must be the V component")

    grid_fields = ("nx", "ny", "lo1", "la1", "dx", "dy")
    if any(u_header[field] != v_header[field] for field in grid_fields):
        raise ValueError("wind component grids do not share the same dimensions")

    u_data = u_record["data"]
    v_data = v_record["data"]
    expected_points = int(u_header["nx"]) * int(u_header["ny"])
    if len(u_data) != expected_points or len(v_data) != expected_points:
        raise ValueError("wind component data length does not match the grid dimensions")
    if any(value is None for value in u_data) or any(value is None for value in v_data):
        raise ValueError("wind grid contains missing values")

    scale = 100
    return {
        "nx": int(u_header["nx"]),
        "ny": int(u_header["ny"]),
        "lon0": float(u_header["lo1"]),
        "lat0": float(u_header["la1"]),
        "dx": float(u_header["dx"]),
        "dy": -abs(float(u_header["dy"])),
        "scale": scale,
        "u": [round(float(value) * scale) for value in u_data],
        "v": [round(float(value) * scale) for value in v_data],
    }


def trace_path(sample, lat: float, lon: float, step_deg: float, steps: int, sign: float, min_speed: float) -> list[list[float]]:
    points = [[round(lat, 3), round(((lon + 180.0) % 360.0) - 180.0, 3), 0.012]]
    for _ in range(steps):
        vector = sample(lat, lon)
        if vector is None:
            break
        u, v = vector
        speed = math.hypot(u, v)
        if speed < min_speed:
            break
        lat += sign * (v / speed) * step_deg
        cos_lat = max(0.2, math.cos(math.radians(lat)))
        lon += sign * (u / speed) * step_deg / cos_lat
        lon = ((lon + 180.0) % 360.0) - 180.0
        if lat <= -78.0 or lat >= 78.0:
            break
        points.append([round(lat, 3), round(lon, 3), 0.012])
    return points


def strongest_seed(sample, bounds: tuple[int, int, int, int]) -> tuple[float, float] | None:
    south, north, west, east = bounds
    best: tuple[float, float, float] | None = None
    for lat in range(south, north + 1, 2):
        for lon in range(west, east + 1, 2):
            vector = sample(float(lat), float(lon))
            if vector is None:
                continue
            speed = math.hypot(*vector)
            if best is None or speed > best[0]:
                best = (speed, float(lat), float(lon))
    return None if best is None else (best[1], best[2])


def make_current_layers(sample) -> list[dict]:
    layers = []
    for identifier, name, bounds, kind, forward_steps in CURRENT_SEEDS:
        seed = strongest_seed(sample, bounds)
        if seed is None:
            continue
        lat, lon = seed
        forward = trace_path(sample, lat, lon, 0.28, forward_steps, 1.0, 0.025)
        backward = trace_path(sample, lat, lon, 0.28, 45, -1.0, 0.025)
        points = list(reversed(backward[1:])) + forward
        if len(points) < 12:
            continue
        layers.append(
            {
                "id": identifier,
                "name": name,
                "kind": kind,
                "points": points,
            }
        )
    return layers


def make_wind_layers(sample) -> list[dict]:
    layers = []
    index = 0
    for lat in range(-65, 66, 13):
        for lon in range(-180, 180, 20):
            offset = 7 if (lat // 13) % 2 else 0
            seed_lat = float(lat)
            seed_lon = float((lon + offset + 180) % 360 - 180)
            points = trace_path(sample, seed_lat, seed_lon, 0.72, 20, 1.0, 1.8)
            if len(points) < 8:
                continue
            layers.append({"id": f"wind-{index}", "points": points})
            index += 1
    return layers


def extract_line_paths(geojson: dict) -> list[dict]:
    selection_by_source_name = {
        source_name: display_name for display_name, source_names in RIVER_SELECTION for source_name in source_names
    }
    features_by_name: dict[str, list[dict]] = {}
    for feature in geojson["features"]:
        props = feature["properties"]
        if props.get("featurecla") not in RIVER_FEATURE_CLASSES:
            continue
        source_name = props.get("name_en") or props.get("name")
        display_name = selection_by_source_name.get(source_name)
        if not display_name:
            continue
        features_by_name.setdefault(source_name, []).append(feature)

    result = []
    seen_lines: set[tuple[tuple[float, float], ...]] = set()
    for display_name, source_names in RIVER_SELECTION:
        for source_name in source_names:
            for feature in features_by_name.get(source_name, []):
                geometry = feature["geometry"]
                if geometry["type"] == "LineString":
                    lines = [geometry["coordinates"]]
                elif geometry["type"] == "MultiLineString":
                    lines = geometry["coordinates"]
                else:
                    continue
                for line in lines:
                    if len(line) < 2:
                        continue
                    bounds = RIVER_BOUNDS.get(display_name)
                    if bounds:
                        south, north, west, east = bounds
                        if not any(west <= lon <= east and south <= lat <= north for lon, lat in line):
                            continue
                    line_key = tuple((round(float(lon), 5), round(float(lat), 5)) for lon, lat in line)
                    if line_key in seen_lines:
                        continue
                    seen_lines.add(line_key)
                    points = [[round(float(lat), 3), round(float(lon), 3), 0.008] for lon, lat in line]
                    result.append({"id": f"river-{len(result)}", "name": display_name, "points": points})

    missing = [name for name, aliases in RIVER_SELECTION if not any(alias in features_by_name for alias in aliases)]
    if missing:
        raise ValueError(f"Missing selected rivers from Natural Earth 50m: {', '.join(missing)}")
    return result


def extract_lake_polygons(geojson: dict) -> list[dict]:
    polygons = []
    for feature in geojson["features"]:
        geometry = feature["geometry"]
        if geometry["type"] not in ("Polygon", "MultiPolygon"):
            continue
        props = feature["properties"]
        polygons.append(
            {
                "type": "Feature",
                "properties": {
                    "name": props.get("name_zh") or props.get("name_en") or props.get("name") or "湖泊",
                },
                "geometry": geometry,
            }
        )
    return polygons


def extract_lake_outlines(geojson: dict) -> list[dict]:
    result = []
    for feature in geojson["features"]:
        geometry = feature["geometry"]
        props = feature["properties"]
        name = props.get("name_zh") or props.get("name_en") or props.get("name") or "湖泊"
        rings = []
        if geometry["type"] == "Polygon":
            rings = geometry["coordinates"][:1]
        elif geometry["type"] == "MultiPolygon":
            rings = [polygon[0] for polygon in geometry["coordinates"] if polygon]
        for ring in rings:
            if len(ring) < 4:
                continue
            points = [[round(float(lat), 3), round(float(lon), 3), 0.006] for lon, lat in ring]
            result.append({"id": f"lake-{len(result)}", "name": name, "points": points})
    return result


def write_json(path: Path, payload: object) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size} bytes)")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    currents_source = fetch_json(OSCAR_URL)
    wind_source = fetch_json(GFS_URL)
    rivers_source = fetch_json(RIVERS_URL)
    lakes_source = fetch_json(LAKES_URL)

    currents = make_current_layers(vector_sampler(currents_source))
    wind_sample = vector_sampler(wind_source)
    wind_grid = make_wind_grid(wind_source)
    winds = make_wind_layers(wind_sample)
    rivers = extract_line_paths(rivers_source)
    lakes = extract_lake_outlines(lakes_source)
    lake_polygons = extract_lake_polygons(lakes_source)

    payload = {
        "version": 3,
        "currents": {
            "sampleDate": currents_source[0]["header"]["refTime"][:10],
            "source": "OSCAR surface currents, via cambecc/earth (MIT)",
            "paths": currents,
        },
        "wind": {
            "sampleDate": wind_source[0]["header"]["refTime"][:10],
            "source": "NCEP GFS 10m wind, via cambecc/earth (MIT)",
            "grid": wind_grid,
            "paths": winds,
        },
        "rivers": {
            "source": "Natural Earth 1:50m public domain",
            "featureClasses": sorted(RIVER_FEATURE_CLASSES),
            "selection": "curated-30",
            "paths": rivers,
        },
        "lakes": {"source": "Natural Earth 1:110m public domain", "paths": lakes, "polygons": lake_polygons},
    }
    write_json(OUT / "science-layers.json", payload)
    print(f"currents={len(currents)} wind={len(winds)} rivers={len(rivers)} lakes={len(lakes)}")


if __name__ == "__main__":
    main()
