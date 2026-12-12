"""Download and prepare the local solar photosphere texture.

Source: Solar System Scope, distributed under CC BY 4.0.
The browser asset is resized to reduce the offline PWA payload while preserving
the granulation and active-region structure used by the solar shader.
"""

from pathlib import Path
import shutil
import subprocess
import tempfile
import urllib.error
import urllib.request

SOURCE_URL = 'https://www.solarsystemscope.com/textures/download/2k_sun.jpg'
OUTPUT = Path(__file__).resolve().parents[1] / 'public' / 'textures' / 'sun-2k.jpg'


def run(command: list[str]) -> None:
    subprocess.run(command, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='earth-spin-sun-') as temp_dir:
        downloaded = Path(temp_dir) / 'sun-source.jpg'
        resized = Path(temp_dir) / 'sun-resized.jpg'
        stripped = Path(temp_dir) / 'sun-final.jpg'

        request = urllib.request.Request(SOURCE_URL, headers={'User-Agent': 'earth-spin-asset-build/1.0'})
        with urllib.request.urlopen(request, timeout=45) as response:
            downloaded.write_bytes(response.read())

        shutil.copyfile(downloaded, resized)
        run(['sips', '-Z', '1536', '-s', 'format', 'jpeg', '-s', 'formatOptions', '84', str(resized)])
        run(['jpegtran', '-copy', 'none', '-optimize', '-outfile', str(stripped), str(resized)])
        shutil.copyfile(stripped, OUTPUT)
        print(f'Wrote {OUTPUT} ({OUTPUT.stat().st_size} bytes)')


if __name__ == '__main__':
    try:
        main()
    except (OSError, subprocess.SubprocessError, urllib.error.URLError) as error:
        raise SystemExit(f'Unable to prepare the solar texture: {error}') from error
