#!/usr/bin/env python3
"""Download local Earth rendering textures used by the cosmic scene.

Source assets are the public Three.js example planet textures. They are stored
locally so the PWA never performs external image requests at runtime.
"""

from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public' / 'textures'

ASSETS = {
    'earth-day-2k.jpg': 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg',
    'earth-lights-2k.png': 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_lights_2048.png',
    'earth-clouds-2k.png': 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_clouds_1024.png',
    'earth-normal-2k.jpg': 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_normal_2048.jpg',
    'earth-specular-2k.jpg': 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_specular_2048.jpg',
}


def download(name: str, url: str) -> None:
    request = Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urlopen(request, timeout=45) as response:
            content_type = response.headers.get('Content-Type', '')
            if not content_type.startswith(('image/', 'application/octet-stream')):
                raise RuntimeError(f'unexpected content type {content_type!r}')
            data = response.read()
    except (HTTPError, URLError, TimeoutError, RuntimeError) as error:
        raise RuntimeError(f'failed to download {url}: {error}') from error

    if len(data) < 10_000:
        raise RuntimeError(f'downloaded asset is unexpectedly small: {name}')
    destination = OUTPUT / name
    destination.write_bytes(data)
    print(f'{destination.relative_to(ROOT)}  {len(data)} bytes')


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, url in ASSETS.items():
        download(name, url)


if __name__ == '__main__':
    main()
