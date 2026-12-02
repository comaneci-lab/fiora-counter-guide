"""Copy the active Data Dragon cache into the static site's tracked data."""
import argparse
import json
import shutil
from pathlib import Path

import data_dragon


def sync(cache_dir, destination):
    version, _, source = data_dragon.current(cache_dir)
    destination = Path(destination)
    data_path = Path('cdn') / version / 'data' / 'ja_JP'
    payloads = {
        name: json.loads((source / data_path / name).read_text(encoding='utf-8'))
        for name in data_dragon.JSON_FILES
    }
    files = {data_path / name for name in data_dragon.JSON_FILES}

    def add_image(prefix, name):
        relative = data_dragon._safe_path(name)
        files.add(Path(*prefix.parts, *relative.parts))

    image_path = Path('cdn') / version / 'img'
    for champion in payloads['champion.json']['data'].values():
        add_image(image_path / 'champion', champion['image']['full'])
    for item_id, item in payloads['item.json']['data'].items():
        if (int(item_id) < 10000 and item.get('maps', {}).get('11') is True
                and item.get('gold', {}).get('purchasable') is True and item.get('image', {}).get('full')):
            add_image(image_path / 'item', item['image']['full'])
    spells = list(payloads['champion/Fiora.json']['data']['Fiora']['spells'])
    spells += [spell for spell in payloads['summoner.json']['data'].values()
               if 'CLASSIC' in spell.get('modes', []) and spell.get('image', {}).get('full')]
    for spell in spells:
        add_image(image_path / 'spell', spell['image']['full'])
    for style in payloads['runesReforged.json']:
        add_image(Path('cdn/img'), style['icon'])
        for slot in style['slots']:
            for rune in slot['runes']:
                add_image(Path('cdn/img'), rune['icon'])
    for icon in data_dragon.SHARD_ICONS:
        add_image(Path('cdn/img/perk-images/StatMods'), icon)

    for relative in sorted(files):
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / relative, target)

    versions_path = destination / 'api' / 'versions.json'
    versions_path.parent.mkdir(parents=True, exist_ok=True)
    versions_path.write_text(json.dumps([version]) + '\n', encoding='utf-8')
    data_dragon.validate(destination, version)

    reference = {
        'version': version,
        'champions': payloads['champion.json'],
        'items': payloads['item.json'],
        'runes': payloads['runesReforged.json'],
        'fiora': payloads['champion/Fiora.json'],
        'summonerSpells': payloads['summoner.json'],
    }
    (destination / 'reference-data.js').write_text(
        'window.FIORA_REFERENCE_DATA = ' + json.dumps(reference, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8',
    )
    return version, len(files)


def main():
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description='Data DragonキャッシュからWeb用データを生成します。')
    parser.add_argument('--cache', type=Path, default=root / 'data' / 'data-dragon')
    parser.add_argument('--destination', type=Path, default=root / 'data' / 'web-dragon')
    args = parser.parse_args()
    version, count = sync(args.cache, args.destination)
    print(f'Data Dragon {version}: {count} ファイルを {args.destination} に保存しました。')


if __name__ == '__main__':
    main()
