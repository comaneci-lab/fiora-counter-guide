import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import data_dragon
import lcu_helper
import sync_web_dragon
from test_data_dragon import VERSION, archive_bytes, update_with


class SyncWebDragonTests(unittest.TestCase):
    def test_copies_validated_assets_and_file_mode_data(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / 'cache'
            target = Path(tmp) / 'web'
            update_with(cache, archive_bytes())
            version, _ = sync_web_dragon.sync(cache, target)
            self.assertEqual(version, VERSION)
            data_dragon.validate(target, version)
            self.assertTrue((target / 'cdn' / version / 'img' / 'item' / '1001.png').is_file())
            script = (target / 'reference-data.js').read_text(encoding='utf-8')
            reference = json.loads(script.removeprefix('window.FIORA_REFERENCE_DATA = ').removesuffix(';\n'))
            self.assertEqual(reference['version'], VERSION)
            self.assertEqual(reference['items']['data']['1001']['name'], 'Boots')
            self.assertEqual(reference['champions']['data']['Fiora']['id'], 'Fiora')
            self.assertEqual(len(reference['fiora']['data']['Fiora']['spells']), 4)
            with patch.object(lcu_helper, 'DEFAULT_WEB_DRAGON_PATH', target), \
                    patch('urllib.request.urlopen', side_effect=AssertionError('network access')):
                self.assertEqual(lcu_helper.load_champions_by_key()['114'], {'id': 'Fiora', 'tags': ['Fighter']})
                self.assertEqual(lcu_helper.load_champions_by_key(target)['114'], {'id': 'Fiora', 'tags': ['Fighter']})

    def test_rejects_incomplete_cache_before_copy(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp) / 'cache'
            target = Path(tmp) / 'web'
            _, _, root = update_with(cache, archive_bytes())
            (root / 'cdn' / VERSION / 'img' / 'item' / '1001.png').unlink()
            with self.assertRaises(ValueError):
                sync_web_dragon.sync(cache, target)
            self.assertFalse(target.exists())


if __name__ == '__main__':
    unittest.main()
