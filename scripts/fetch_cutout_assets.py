"""Download photographic object references and create transparent cutouts.

Uses macOS Vision foreground segmentation. Source images come from Wikimedia
Commons and are documented in docs/delivery/cutout-assets.md.
"""

from pathlib import Path
import json
import http.client
import re
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'cutouts'
MANIFEST = ROOT / 'docs' / 'delivery' / 'cutout-assets.md'
API = 'https://commons.wikimedia.org/w/api.php'
UA = 'EarthSpinCutoutBuilder/1.0 (local educational project)'

QUERIES = {
    'elephant-water': 'water splash isolated',
    'lion-cub': 'lion cub photograph',
    'giraffe-leaves': 'acacia branch leaves photograph',
    'panda-bamboo': 'bamboo shoot photograph',
    'tiger-grass': 'tall grass clump photograph',
    'orangutan-fruit': 'fig fruit photograph',
    'kangaroo-joey': 'kangaroo joey portrait',
    'koala-leaves': 'eucalyptus leaves branch photograph',
    'polar-ice': 'ice floe isolated',
    'penguin-egg': 'emperor penguin egg',
    'jaguar-branch': 'green leafy branch photograph',
    'eagle-fish': 'fish isolated white background',
    'blue-whale-krill': 'krill photograph',
    'dolphin-fish': 'school of small fish photograph',
    'whale-shark-plankton': 'plankton microscopic photograph',
    'turtle-seagrass': 'seagrass photograph',
    'octopus-rock': 'single rock isolated',
    'clownfish-anemone': 'sea anemone photograph',
}


def request_json(url: str) -> dict:
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=40) as response:
        return json.loads(response.read().decode('utf-8'))


def search_image(query: str) -> tuple[str, dict[str, str]]:
    params = {
        'action': 'query',
        'generator': 'search',
        'gsrsearch': f'filetype:bitmap {query}',
        'gsrnamespace': '6',
        'gsrlimit': '10',
        'prop': 'imageinfo',
        'iiprop': 'url|extmetadata',
        'iiurlwidth': '1600',
        'format': 'json',
    }
    payload = request_json(f'{API}?{urllib.parse.urlencode(params)}')
    pages = sorted(payload.get('query', {}).get('pages', {}).values(), key=lambda page: page.get('index', 0))
    for page in pages:
        info = (page.get('imageinfo') or [{}])[0]
        url = info.get('thumburl')
        if not url:
            continue
        metadata = info.get('extmetadata', {})
        def value(key: str) -> str:
            item = metadata.get(key, {})
            raw = item.get('value', '') if isinstance(item, dict) else ''
            return re.sub(r'<[^>]+>', '', str(raw)).strip()
        return url, {
            'title': str(page.get('title', '')).removeprefix('File:'),
            'author': value('Artist') or 'Unknown',
            'license': value('LicenseShortName') or 'See source page',
            'page': info.get('descriptionurl') or '',
        }
    raise RuntimeError(f'No image found for {query!r}')


def download(url: str, destination: Path) -> None:
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=60) as response:
        destination.write_bytes(response.read())


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='earth-spin-cutouts-') as temp:
        temp_dir = Path(temp)
        binary = temp_dir / 'remove-background'
        subprocess.run(
            ['swiftc', str(ROOT / 'scripts' / 'remove_background.swift'), '-o', str(binary)],
            check=True,
            timeout=120,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )
        rows: list[dict[str, str]] = []
        for index, (object_id, query) in enumerate(QUERIES.items(), start=1):
            source = temp_dir / f'{object_id}-source'
            raw_cutout = temp_dir / f'{object_id}-cutout.png'
            resized = temp_dir / f'{object_id}-resized.png'
            output = OUT / f'{object_id}.webp'
            try:
                url, metadata = search_image(query)
                download(url, source)
                subprocess.run([str(binary), str(source), str(raw_cutout)], check=True, timeout=90, capture_output=True)
                shutil.copyfile(raw_cutout, resized)
                subprocess.run(['sips', '-Z', '360', '-s', 'format', 'png', str(resized)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                subprocess.run(['cwebp', '-quiet', '-q', '78', '-alpha_q', '90', str(resized), '-o', str(output)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                metadata['id'] = object_id
                metadata['file'] = output.name
                rows.append(metadata)
                print(f'[{index:02d}/18] {object_id}: {output.stat().st_size} bytes')
                time.sleep(0.6)
            except (OSError, RuntimeError, subprocess.SubprocessError, urllib.error.URLError, http.client.IncompleteRead) as error:
                print(f'[{index:02d}/18] skipped {object_id}: {error}')

    lines = [
        '# 摄影抠图素材',
        '',
        '这些透明 PNG 由 macOS Vision 前景蒙版生成，用于知识卡拖拽物体和同形缺口。',
        '',
        '| 物体 | 文件 | 原始文件 | 作者 | 许可证 | 来源 |',
        '|---|---|---|---|---|---|',
    ]
    for row in rows:
        source = f"[Wikimedia Commons]({row['page']})" if row.get('page') else ''
        lines.append(f"| `{row['id']}` | `{row['file']}` | {row['title']} | {row['author']} | {row['license']} | {source} |")
    MANIFEST.write_text('\n'.join(lines) + '\n', encoding='utf-8')


if __name__ == '__main__':
    try:
        main()
    except (OSError, subprocess.SubprocessError, urllib.error.URLError, RuntimeError) as error:
        raise SystemExit(f'Unable to build cutout assets: {error}') from error
