import io
import base64
import json
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import data_dragon
import lcu_helper

VERSION = '1.2.3'
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=')


def archive_bytes(extra=None, missing=None, version=VERSION):
    def payload(data):
        return json.dumps({'version': version, 'data': data}).encode()

    files = {
        f'{version}/data/ja_JP/champion.json': payload({
            'Fiora': {'id': 'Fiora', 'key': '114', 'name': 'Fiora', 'title': 'Duelist', 'tags': ['Fighter'], 'image': {'full': 'Fiora.png'}}
        }),
        f'{version}/data/ja_JP/item.json': payload({
            '1001': {'name': 'Boots', 'maps': {'11': True}, 'gold': {'purchasable': True}, 'image': {'full': '1001.png'}}
        }),
        f'{version}/data/ja_JP/summoner.json': payload({
            'Flash': {'name': 'Flash', 'key': '4', 'modes': ['CLASSIC'], 'image': {'full': 'Flash.png'}}
        }),
        f'{version}/data/ja_JP/champion/Fiora.json': payload({
            'Fiora': {'spells': [{'name': f'Skill {i}', 'image': {'full': f'Fiora{i}.png'}} for i in range(4)]}
        }),
        f'{version}/data/ja_JP/runesReforged.json': json.dumps([
            {'id': 8000, 'name': 'Precision', 'icon': 'perk-images/style.png', 'slots': [{'runes': [{'id': 8005, 'name': 'Rune', 'icon': 'perk-images/rune.png'}]}]}
        ]).encode(),
        f'{version}/img/champion/Fiora.png': PNG,
        f'{version}/img/item/1001.png': PNG,
        f'{version}/img/spell/Flash.png': PNG,
        'img/perk-images/style.png': PNG,
        'img/perk-images/rune.png': PNG,
        'unrelated/custom.txt': b'ignored',
    }
    files.update({f'{version}/img/spell/Fiora{i}.png': PNG for i in range(4)})
    files.update({f'img/perk-images/StatMods/{icon}': PNG for icon in data_dragon.SHARD_ICONS})
    if missing:
        del files[missing]
    stream = io.BytesIO()
    with tarfile.open(fileobj=stream, mode='w:gz') as archive:
        for name, body in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(body)
            archive.addfile(info, io.BytesIO(body))
        if extra:
            archive.addfile(extra)
    return stream.getvalue()


def update_with(cache, archive, version=VERSION):
    with patch('data_dragon.urllib.request.urlopen', side_effect=[
        io.BytesIO(json.dumps([version]).encode()), io.BytesIO(archive)
    ]):
        return data_dragon.update(cache)


class DataDragonTests(unittest.TestCase):
    def test_initial_cache_offline_and_same_version_repair(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / 'data-dragon'
            user_file = Path(tmp) / 'matchups' / 'custom.json'
            user_file.parent.mkdir()
            user_file.write_text('keep', encoding='utf-8')
            version, generation, root = update_with(cache, archive_bytes())
            with patch('data_dragon.urllib.request.urlopen', side_effect=AssertionError('network access')):
                self.assertEqual(data_dragon.current(cache)[:2], (version, generation))
                champions = lcu_helper.load_champions_by_key(root / 'cdn' / VERSION / 'data' / 'ja_JP' / 'champion.json')
                self.assertEqual(champions['114'], {'id': 'Fiora', 'tags': ['Fighter']})
            self.assertFalse((root / 'cdn' / 'unrelated').exists())
            (root / 'cdn' / VERSION / 'img' / 'champion' / 'Fiora.png').unlink()
            with self.assertRaises(ValueError):
                data_dragon.current(cache)
            _, repaired, _ = update_with(cache, archive_bytes())
            self.assertNotEqual(generation, repaired)
            self.assertEqual(data_dragon.current(cache)[1], repaired)
            self.assertEqual(user_file.read_text(encoding='utf-8'), 'keep')

    def test_failure_does_not_replace_current(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp)
            _, generation, _ = update_with(cache, archive_bytes())
            missing = f'{VERSION}/img/spell/Flash.png'
            with self.assertRaises(ValueError):
                update_with(cache, archive_bytes(missing=missing))
            self.assertEqual(data_dragon.current(cache)[1], generation)

    def test_new_version_is_activated_without_removing_old_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp)
            _, old_generation, old_root = update_with(cache, archive_bytes())
            version, generation, root = update_with(cache, archive_bytes(version='2.0.0'), '2.0.0')
            self.assertEqual(version, '2.0.0')
            self.assertNotEqual(old_generation, generation)
            self.assertTrue(old_root.is_dir())
            self.assertEqual(data_dragon.current(cache), (version, generation, root))

    def test_rejects_traversal_and_links(self):
        for name, kind in [('../outside', tarfile.REGTYPE), ('img/perk-images/link.png', tarfile.SYMTYPE)]:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                info = tarfile.TarInfo(name)
                info.type = kind
                info.linkname = '../outside'
                with self.assertRaises(ValueError):
                    update_with(Path(tmp), archive_bytes(extra=info))
                self.assertFalse((Path(tmp) / 'current.json').exists())

    def test_rejects_wrong_version_and_invalid_version_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp)
            with patch('data_dragon.urllib.request.urlopen', return_value=io.BytesIO(b'["../bad"]')):
                with self.assertRaises(ValueError):
                    data_dragon.update(cache)
            _, _, root = update_with(cache, archive_bytes())
            (root / 'api' / 'versions.json').write_text('["9.9.9"]', encoding='utf-8')
            with self.assertRaises(ValueError):
                data_dragon.current(cache)


if __name__ == '__main__':
    unittest.main()
