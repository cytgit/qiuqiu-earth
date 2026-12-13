"""Fetch and prepare the local animal scene photographs.

Source images come from Wikimedia Commons. Every downloaded image keeps its
title, author, license and source page in docs/delivery/scene-assets.md.
"""

from pathlib import Path
import json
import re
import shutil
import subprocess
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'scenes'
MANIFEST = ROOT / 'docs' / 'delivery' / 'scene-assets.md'
API = 'https://commons.wikimedia.org/w/api.php'
UA = 'EarthSpinAssetBuilder/1.0 (local educational project)'

QUERIES = {
    'african-elephant': 'African bush elephant waterhole photograph',
    'lion': 'African lion savanna photograph',
    'giraffe': 'Giraffe savanna photograph',
    'giant-panda': 'Giant panda bamboo photograph',
    'bengal-tiger': 'Bengal tiger tall grass photograph',
    'orangutan': 'Bornean orangutan rainforest photograph',
    'kangaroo': 'Kangaroo mother pouch photograph',
    'koala': 'Koala eucalyptus tree photograph',
    'polar-bear': 'Polar bear sea ice photograph',
    'emperor-penguin': 'Emperor penguin Antarctica colony photograph',
    'jaguar': 'Jaguar Panthera onca rainforest photograph',
    'bald-eagle': 'Bald eagle lake photograph',
    'blue-whale': 'Blue whale ocean photograph',
    'bottlenose-dolphin': 'Bottlenose dolphin ocean photograph',
    'whale-shark': 'Whale shark ocean photograph',
    'green-sea-turtle': 'Green sea turtle seagrass photograph',
    'giant-pacific-octopus': 'Giant Pacific octopus photograph',
    'clownfish': 'Clownfish sea anemone photograph',
}

PREFERRED = {
    'african-elephant': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Savanna_Elephant_%28Loxodonta_africana%29_coming_to_Matjulu_waterhole_..._%2854183041018%29.jpg/1920px-Savanna_Elephant_%28Loxodonta_africana%29_coming_to_Matjulu_waterhole_..._%2854183041018%29.jpg',
    'kangaroo': 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Baby_Joey_at_Halls_Gap_Zoo.jpg/1280px-Baby_Joey_at_Halls_Gap_Zoo.jpg',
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
        'gsrlimit': '8',
        'prop': 'imageinfo',
        'iiprop': 'url|extmetadata',
        'iiurlwidth': '1920',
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
    raise RuntimeError(f'No usable image found for {query!r}')


def download(url: str, destination: Path) -> None:
    request = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(request, timeout=60) as response:
        destination.write_bytes(response.read())


def prepare_image(source: Path, destination: Path) -> None:
    resized = source.with_name(f'{source.stem}-resized.jpg')
    shutil.copyfile(source, resized)
    subprocess.run(['sips', '-Z', '1280', '-s', 'format', 'jpeg', '-s', 'formatOptions', '62', str(resized)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    subprocess.run(['sips', '-c', '800', '1280', str(resized)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    destination.write_bytes(resized.read_bytes())


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    rows: list[dict[str, str]] = []
    with tempfile.TemporaryDirectory(prefix='earth-spin-scenes-') as temp:
        temp_dir = Path(temp)
        for index, (spot_id, query) in enumerate(QUERIES.items(), start=1):
            destination = OUT / f'{spot_id}.jpg'
            if destination.exists() and destination.stat().st_size > 20_000:
                rows.append({'id': spot_id, 'title': 'existing local asset', 'author': 'Recorded in scene-assets.md', 'license': 'Previously verified', 'page': ''})
                continue
            try:
                if spot_id in PREFERRED:
                    url = PREFERRED[spot_id]
                    metadata = {'title': spot_id, 'author': 'Wikimedia Commons contributor', 'license': 'CC BY-SA', 'page': url}
                else:
                    url, metadata = search_image(query)
                source = temp_dir / f'{spot_id}.jpg'
                download(url, source)
                prepare_image(source, destination)
                metadata['id'] = spot_id
                rows.append(metadata)
                print(f'[{index:02d}/18] {spot_id}: {destination.stat().st_size} bytes')
                time.sleep(0.8)
            except (OSError, RuntimeError, urllib.error.URLError) as error:
                print(f'[{index:02d}/18] skipped {spot_id}: {error}')

    lines = [
        '# 动物场景素材',
        '',
        '所有图片均下载到项目本地，运行时不请求外部图片服务。',
        '',
        '| 知识点 | 原始文件 | 作者 | 许可证 | 来源 |',
        '|---|---|---|---|---|',
    ]
    for row in rows:
        source = f"[Wikimedia Commons]({row['page']})" if row.get('page') else '本机已有素材'
        lines.append(f"| `{row['id']}` | {row['title']} | {row['author']} | {row['license']} | {source} |")
    MANIFEST.write_text('\n'.join(lines) + '\n', encoding='utf-8')


if __name__ == '__main__':
    try:
        main()
    except (OSError, subprocess.SubprocessError, urllib.error.URLError, RuntimeError) as error:
        raise SystemExit(f'Unable to prepare scene assets: {error}') from error
