"""Versioned, transactional Data Dragon cache for the packaged application."""
import json
import os
import re
import shutil
import tarfile
import tempfile
import urllib.request
import uuid
from pathlib import Path, PurePosixPath

ROOT = 'https://ddragon.leagueoflegends.com'
VERSION_RE = re.compile(r'\d+\.\d+\.\d+\Z')
GENERATION_RE = re.compile(r'\d+\.\d+\.\d+-[0-9a-f]{32}\Z')
JSON_FILES = ('champion.json', 'item.json', 'runesReforged.json', 'summoner.json', 'champion/Fiora.json')
SHARD_ICONS = (
    'StatModsAttackSpeedIcon.png', 'StatModsAdaptiveForceIcon.png',
    'StatModsCDRScalingIcon.png', 'StatModsMovementSpeedIcon.png',
    'StatModsHealthScalingIcon.png', 'StatModsHealthPlusIcon.png', 'StatModsTenacityIcon.png',
)
MAX_FILE_SIZE = 16 * 1024 * 1024
MAX_EXTRACTED_SIZE = 2 * 1024 * 1024 * 1024


def _safe_path(value):
    if not isinstance(value, str) or not value or '\\' in value or ':' in value:
        raise ValueError(f'不正なData Dragonパス: {value!r}')
    parts = value.split('/')
    if any(part in ('', '.', '..') for part in parts):
        raise ValueError(f'不正なData Dragonパス: {value!r}')
    return PurePosixPath(value)


def _image(root, path):
    relative = _safe_path(path)
    if relative.suffix.lower() != '.png':
        raise ValueError(f'不正な画像形式: {path}')
    image = root.joinpath(*relative.parts)
    if not image.is_file() or image.stat().st_size == 0:
        raise ValueError(f'画像がありません: {path}')
    with image.open('rb') as file:
        if file.read(8) != b'\x89PNG\r\n\x1a\n':
            raise ValueError(f'画像形式が不正です: {path}')


def validate(root, version):
    """Validate metadata and all images used by the UI before activating a cache."""
    data = root / 'cdn' / version / 'data' / 'ja_JP'
    try:
        payloads = {name: json.loads((data / name).read_text(encoding='utf-8')) for name in JSON_FILES}
        if json.loads((root / 'api' / 'versions.json').read_text(encoding='utf-8')) != [version]:
            raise ValueError('Data Dragonのバージョンが一致しません')
        for name in ('champion.json', 'item.json', 'summoner.json', 'champion/Fiora.json'):
            if payloads[name]['version'] != version:
                raise ValueError(f'Data Dragonのバージョンが一致しません: {name}')
        champions = payloads['champion.json']['data']
        items = payloads['item.json']['data']
        runes = payloads['runesReforged.json']
        spells = payloads['summoner.json']['data']
        fiora = payloads['champion/Fiora.json']['data']['Fiora']
        if not champions or not items or not runes or not spells or len(fiora['spells']) != 4:
            raise ValueError('Data DragonのJSONが空です')
        for champion in champions.values():
            if not champion['key'] or not champion['id'] or not isinstance(champion['tags'], list):
                raise ValueError('チャンピオンJSONの形式が不正です')
            _image(root, f"cdn/{version}/img/champion/{champion['image']['full']}")
        for item_id, item in items.items():
            if int(item_id) < 10000 and item.get('maps', {}).get('11') is True and item.get('gold', {}).get('purchasable') is True and item.get('image', {}).get('full'):
                _image(root, f"cdn/{version}/img/item/{item['image']['full']}")
        for spell in list(fiora['spells']) + [s for s in spells.values() if 'CLASSIC' in s.get('modes', []) and s.get('image', {}).get('full')]:
            _image(root, f"cdn/{version}/img/spell/{spell['image']['full']}")
        for style in runes:
            _image(root, f"cdn/img/{style['icon']}")
            for slot in style['slots']:
                for rune in slot['runes']:
                    _image(root, f"cdn/img/{rune['icon']}")
        for icon in SHARD_ICONS:
            _image(root, f'cdn/img/perk-images/StatMods/{icon}')
    except (KeyError, TypeError, AttributeError, IndexError, json.JSONDecodeError) as error:
        raise ValueError(f'Data DragonのJSON形式が不正です: {error}') from error


def current(cache_dir):
    manifest = json.loads((cache_dir / 'current.json').read_text(encoding='utf-8'))
    version, generation = manifest['version'], manifest['generation']
    if not isinstance(version, str) or not VERSION_RE.fullmatch(version) or not isinstance(generation, str) or not GENERATION_RE.fullmatch(generation) or not generation.startswith(version + '-'):
        raise ValueError('Data Dragonのバージョン記録が不正です')
    root = cache_dir / 'versions' / generation
    validate(root, version)
    return version, generation, root


def _extract(archive, root, version):
    json_paths = {f'{version}/data/ja_JP/{name}' for name in JSON_FILES}
    image_prefixes = tuple(f'{version}/img/{name}/' for name in ('champion', 'item', 'spell')) + ('img/perk-images/',)
    total = 0
    seen = set()
    with tarfile.open(fileobj=archive, mode='r|gz') as tar:
        for member in tar:
            name = member.name.rstrip('/')
            if not name and member.isdir():
                continue
            _safe_path(name)
            if member.issym() or member.islnk():
                raise ValueError(f'アーカイブ内のリンクは使用できません: {name}')
            selected = name in json_paths or (name.startswith(image_prefixes) and name.lower().endswith('.png'))
            if not selected or member.isdir():
                continue
            if not member.isfile() or member.size <= 0 or member.size > MAX_FILE_SIZE or name in seen:
                raise ValueError(f'不正なアーカイブエントリ: {name}')
            seen.add(name)
            total += member.size
            if total > MAX_EXTRACTED_SIZE:
                raise ValueError('展開サイズが上限を超えました')
            target = root / 'cdn' / Path(*PurePosixPath(name).parts)
            target.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(member) as source, target.open('xb') as destination:
                shutil.copyfileobj(source, destination)


def latest_version():
    with urllib.request.urlopen(f'{ROOT}/api/versions.json', timeout=5) as response:
        versions = json.load(response)
    if not isinstance(versions, list) or not versions or not isinstance(versions[0], str) or not VERSION_RE.fullmatch(versions[0]):
        raise ValueError('Data Dragonのバージョンが不正です')
    return versions[0]


def update(cache_dir, version=None):
    cache_dir = Path(cache_dir)
    if version is None:
        version = latest_version()
    if not isinstance(version, str) or not VERSION_RE.fullmatch(version):
        raise ValueError('Data Dragonのバージョンが不正です')
    versions_dir = cache_dir / 'versions'
    versions_dir.mkdir(parents=True, exist_ok=True)
    generation = f'{version}-{uuid.uuid4().hex}'
    print(f'Data Dragon {version} のアーカイブを取得中です（約3GB）。時間がかかります。', flush=True)
    with tempfile.TemporaryDirectory(prefix='.download-', dir=versions_dir) as temporary:
        staging = Path(temporary)
        url = f'{ROOT}/cdn/dragontail-{version}.tgz'
        with urllib.request.urlopen(url, timeout=120) as response:
            _extract(response, staging, version)
        (staging / 'api').mkdir()
        (staging / 'api' / 'versions.json').write_text(json.dumps([version]), encoding='utf-8')
        validate(staging, version)
        os.replace(staging, versions_dir / generation)
    manifest = {'version': version, 'generation': generation}
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=cache_dir, prefix='.current-', delete=False) as file:
        temp_manifest = Path(file.name)
        try:
            json.dump(manifest, file)
            file.flush()
            os.fsync(file.fileno())
        except BaseException:
            file.close()
            temp_manifest.unlink(missing_ok=True)
            raise
    try:
        os.replace(temp_manifest, cache_dir / 'current.json')
    finally:
        temp_manifest.unlink(missing_ok=True)
    print(f'Data Dragon {version} を保存しました。', flush=True)
    return version, generation, versions_dir / generation
