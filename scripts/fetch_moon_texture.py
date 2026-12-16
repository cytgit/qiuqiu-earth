#!/usr/bin/env python3
"""Download the local lunar albedo texture used by the cosmic Moon shader."""

from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public' / 'textures' / 'moon-albedo-1k.jpg'
SOURCE = 'https://threejs.org/examples/textures/planets/moon_1024.jpg'


def main() -> None:
    request = Request(SOURCE, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        with urlopen(request, timeout=45) as response:
            content_type = response.headers.get('Content-Type', '')
            if not content_type.startswith(('image/', 'application/octet-stream')):
                raise RuntimeError(f'unexpected content type {content_type!r}')
            data = response.read()
    except (HTTPError, URLError, TimeoutError, RuntimeError) as error:
        raise RuntimeError(f'failed to download lunar albedo texture: {error}') from error

    if len(data) < 100_000:
        raise RuntimeError('downloaded lunar texture is unexpectedly small')
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_bytes(data)
    print(f'{OUTPUT.relative_to(ROOT)}  {len(data)} bytes')


if __name__ == '__main__':
    main()
