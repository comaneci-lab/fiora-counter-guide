import json
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import ANY, Mock, patch

import build_data
from fiora_guide import DragonUpdater, make_handler, resolve_file, run_server


def make_data(root, files):
    (root / 'matchups').mkdir()
    (root / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
    for name, content in files.items():
        (root / 'matchups' / name).write_text(json.dumps(content), encoding='utf-8')


class BuildDataTests(unittest.TestCase):
    def test_merges_and_marks_fresh(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_data(root, {'a.json': {'Ahri': {}}, 'b.json': {'Zed': {}}})
            self.assertTrue(build_data.is_stale(root))
            self.assertEqual(build_data.build(root), 2)
            self.assertFalse(build_data.is_stale(root))
            self.assertEqual(list(json.loads((root / 'matchups.json').read_text(encoding='utf-8'))), ['Ahri', 'Zed'])
            time.sleep(0.02)
            (root / 'matchups' / 'a.json').touch()
            self.assertTrue(build_data.is_stale(root))

    def test_duplicate_key_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_data(root, {'a.json': {'Ahri': {}}, 'b.json': {'Ahri': {}}})
            with self.assertRaises(ValueError):
                build_data.build(root)


class ResolveFileTests(unittest.TestCase):
    def test_only_whitelisted_and_no_traversal(self):
        with tempfile.TemporaryDirectory() as tmp:
            app, data = Path(tmp, 'app'), Path(tmp, 'data')
            app.mkdir()
            data.mkdir()
            (app / 'index.html').write_text('x')
            (app / 'secret.txt').write_text('x')
            (data / 'matchups.json').write_text('{}')
            self.assertEqual(resolve_file(app, data, '/'), (app / 'index.html').resolve())
            self.assertEqual(resolve_file(app, data, '/data/matchups.json?x=1'), (data / 'matchups.json').resolve())
            self.assertIsNone(resolve_file(app, data, '/secret.txt'))
            self.assertIsNone(resolve_file(app, data, '/data/../app/index.html'))


class RunServerTests(unittest.TestCase):
    def test_browser_opens_editor(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            app, data = root / 'app', root / 'data'
            app.mkdir()
            data.mkdir()
            (data / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
            server = SimpleNamespace(
                server_address=('127.0.0.1', 8123),
                serve_forever=Mock(side_effect=KeyboardInterrupt),
            )
            args = SimpleNamespace(
                app_dir=str(app),
                data_dir=str(data),
                lol_dir=None,
                port=8000,
                no_browser=False,
            )
            with patch('fiora_guide.DataBuilder'), \
                    patch('fiora_guide.lcu_helper.StateStore'), \
                    patch('fiora_guide.threading.Thread'), \
                    patch('fiora_guide.threading.Timer') as timer, \
                    patch('fiora_guide.bind_server', return_value=server):
                self.assertEqual(run_server(args), 0)
            timer.assert_called_once_with(
                0.5,
                ANY,
                args=('http://127.0.0.1:8123/editor.html',),
            )

    def test_frozen_server_uses_existing_cache_when_version_check_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
            (data / 'data-dragon').mkdir()
            (data / 'data-dragon' / 'current.json').write_text('{}', encoding='utf-8')
            args = SimpleNamespace(app_dir=str(data), data_dir=str(data), lol_dir=None, port=8000, no_browser=True)
            server = SimpleNamespace(server_address=('127.0.0.1', 8123), serve_forever=Mock(side_effect=KeyboardInterrupt))
            root = data / 'snapshot'
            with patch('fiora_guide.frozen', return_value=True), \
                    patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'generation', root)), \
                    patch('fiora_guide.data_dragon.latest_version', side_effect=OSError('offline')), \
                    patch('fiora_guide.data_dragon.update', side_effect=AssertionError('network access')), \
                    patch('fiora_guide.DataBuilder'), \
                    patch('fiora_guide.threading.Thread') as thread, \
                    patch('fiora_guide.bind_server', return_value=server):
                self.assertEqual(run_server(args), 0)
            self.assertEqual(thread.call_args.kwargs['args'][3], root / 'cdn' / '1.2.3' / 'data' / 'ja_JP' / 'champion.json')

    def test_frozen_server_downloads_only_when_version_changes(self):
        for latest in ('1.2.3', '2.0.0'):
            with self.subTest(latest=latest), tempfile.TemporaryDirectory() as tmp:
                data = Path(tmp)
                (data / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
                (data / 'data-dragon').mkdir()
                (data / 'data-dragon' / 'current.json').write_text('{}', encoding='utf-8')
                args = SimpleNamespace(app_dir=str(data), data_dir=str(data), lol_dir=None, port=8000, no_browser=True)
                server = SimpleNamespace(server_address=('127.0.0.1', 8123), serve_forever=Mock(side_effect=KeyboardInterrupt))
                old_root, new_root = data / 'old', data / 'new'
                with patch('fiora_guide.frozen', return_value=True), \
                        patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'old', old_root)), \
                        patch('fiora_guide.data_dragon.latest_version', return_value=latest), \
                        patch('fiora_guide.data_dragon.update', return_value=('2.0.0', 'new', new_root)) as update, \
                        patch('fiora_guide.DataBuilder'), \
                        patch('fiora_guide.threading.Thread') as thread, \
                        patch('fiora_guide.bind_server', return_value=server):
                    self.assertEqual(run_server(args), 0)
                if latest == '1.2.3':
                    update.assert_not_called()
                    root, version = old_root, '1.2.3'
                else:
                    update.assert_called_once_with(data / 'data-dragon', '2.0.0')
                    root, version = new_root, '2.0.0'
                self.assertEqual(thread.call_args.kwargs['args'][3], root / 'cdn' / version / 'data' / 'ja_JP' / 'champion.json')

    def test_first_download_does_not_repeat_version_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
            args = SimpleNamespace(app_dir=str(data), data_dir=str(data), lol_dir=None, port=8000, no_browser=True)
            server = SimpleNamespace(server_address=('127.0.0.1', 8123), serve_forever=Mock(side_effect=KeyboardInterrupt))
            root = data / 'snapshot'
            with patch('fiora_guide.frozen', return_value=True), \
                    patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'generation', root)), \
                    patch('fiora_guide.data_dragon.latest_version') as latest, \
                    patch('fiora_guide.data_dragon.update') as update, \
                    patch('fiora_guide.DataBuilder'), \
                    patch('fiora_guide.threading.Thread'), \
                    patch('fiora_guide.bind_server', return_value=server):
                self.assertEqual(run_server(args), 0)
            update.assert_called_once_with(data / 'data-dragon')
            latest.assert_not_called()

    def test_failed_automatic_download_uses_previous_snapshot(self):
        with tempfile.TemporaryDirectory() as tmp:
            data = Path(tmp)
            (data / 'categories.json').write_text('{"categories": []}', encoding='utf-8')
            (data / 'data-dragon').mkdir()
            (data / 'data-dragon' / 'current.json').write_text('{}', encoding='utf-8')
            args = SimpleNamespace(app_dir=str(data), data_dir=str(data), lol_dir=None, port=8000, no_browser=True)
            server = SimpleNamespace(server_address=('127.0.0.1', 8123), serve_forever=Mock(side_effect=KeyboardInterrupt))
            root = data / 'old'
            with patch('fiora_guide.frozen', return_value=True), \
                    patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'old', root)), \
                    patch('fiora_guide.data_dragon.latest_version', return_value='2.0.0'), \
                    patch('fiora_guide.data_dragon.update', side_effect=OSError('download failed')), \
                    patch('fiora_guide.DataBuilder'), \
                    patch('fiora_guide.threading.Thread') as thread, \
                    patch('fiora_guide.make_handler') as handler, \
                    patch('fiora_guide.bind_server', return_value=server):
                self.assertEqual(run_server(args), 0)
            self.assertEqual(thread.call_args.kwargs['args'][3], root / 'cdn' / '1.2.3' / 'data' / 'ja_JP' / 'champion.json')
            self.assertIn('download failed', handler.call_args.args[5].status()['message'])

    def test_handler_serves_local_dragon_only_when_configured(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            app, data = root / 'app', root / 'data'
            app.mkdir()
            generation = '1.2.3-' + 'a' * 32
            api = data / 'data-dragon' / 'versions' / generation / 'api'
            api.mkdir(parents=True)
            (api / 'versions.json').write_text('["1.2.3"]', encoding='utf-8')
            (app / 'editor.html').write_text('<head></head>', encoding='utf-8')
            for configured in (None, generation):
                server = ThreadingHTTPServer(('127.0.0.1', 0), make_handler(app, data, Mock(), Mock(), configured))
                thread = threading.Thread(target=server.serve_forever)
                thread.start()
                try:
                    base = f'http://127.0.0.1:{server.server_address[1]}'
                    with urllib.request.urlopen(base + '/editor.html') as response:
                        html = response.read().decode()
                    self.assertEqual('FIORA_DATA_DRAGON_ROOT' in html, bool(configured))
                    with urllib.request.urlopen(base + f'/data/data-dragon/versions/{generation}/api/versions.json') as response:
                        self.assertEqual(json.load(response), ['1.2.3'])
                finally:
                    server.shutdown()
                    server.server_close()
                    thread.join()


class DragonUpdaterTests(unittest.TestCase):
    def test_manual_update_skips_unchanged_and_requests_restart_for_new_version(self):
        updater = DragonUpdater(Path('cache'), 'old')
        with patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'old', Path('old'))), \
                patch('fiora_guide.data_dragon.latest_version', return_value='1.2.3'), \
                patch('fiora_guide.data_dragon.update') as update:
            updater._update()
            update.assert_not_called()
            self.assertEqual(updater.status()['state'], 'current')
        with patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'old', Path('old'))), \
                patch('fiora_guide.data_dragon.latest_version', return_value='2.0.0'), \
                patch('fiora_guide.data_dragon.update', return_value=('2.0.0', 'new', Path('new'))) as update:
            updater._update()
            update.assert_called_once_with(Path('cache'), '2.0.0')
            self.assertEqual(updater.status()['state'], 'updated')
            self.assertIn('再起動', updater.status()['message'])

    def test_manual_update_reports_failure(self):
        updater = DragonUpdater(Path('cache'), 'old')
        with patch('fiora_guide.data_dragon.current', return_value=('1.2.3', 'old', Path('old'))), \
                patch('fiora_guide.data_dragon.latest_version', side_effect=OSError('offline')):
            updater._update()
        self.assertEqual(updater.status()['state'], 'error')
        self.assertIn('offline', updater.status()['message'])

    def test_concurrent_manual_requests_start_only_one_update(self):
        updater = DragonUpdater(Path('cache'), 'old')
        with patch('fiora_guide.threading.Thread') as thread:
            self.assertTrue(updater.start())
            self.assertFalse(updater.start())
            thread.assert_called_once()
            self.assertEqual(updater.status()['state'], 'updating')

    def test_update_endpoint_requires_token_and_same_origin(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / 'editor.html').write_text('<head></head>', encoding='utf-8')
            updater = DragonUpdater(root, 'generation')
            server = ThreadingHTTPServer(('127.0.0.1', 0), make_handler(root, root, Mock(), Mock(), 'generation', updater))
            thread = threading.Thread(target=server.serve_forever)
            thread.start()
            try:
                base = f'http://127.0.0.1:{server.server_address[1]}'
                with urllib.request.urlopen(base + '/editor.html') as response:
                    self.assertIn(updater.token, response.read().decode())
                for headers in ({}, {'Origin': 'http://evil.example', 'X-Dragon-Token': updater.token}):
                    request = urllib.request.Request(base + '/data-dragon/update', method='POST', headers=headers)
                    with self.assertRaises(urllib.error.HTTPError) as error:
                        urllib.request.urlopen(request)
                    self.assertEqual(error.exception.code, 403)
                headers = {'Origin': base, 'X-Dragon-Token': updater.token}
                with patch.object(updater, 'start', return_value=True) as start:
                    request = urllib.request.Request(base + '/data-dragon/update', method='POST', headers=headers)
                    with urllib.request.urlopen(request) as response:
                        self.assertEqual(json.load(response)['state'], 'idle')
                    start.assert_called_once()
                headers['Origin'] = f'http://localhost:{server.server_address[1]}'
                with patch.object(updater, 'start', return_value=True) as start:
                    request = urllib.request.Request(base + '/data-dragon/update', method='POST', headers=headers)
                    with urllib.request.urlopen(request) as response:
                        self.assertEqual(response.status, 200)
                    start.assert_called_once()
                request = urllib.request.Request(base + '/data-dragon/status', headers={'X-Dragon-Token': updater.token})
                with urllib.request.urlopen(request) as response:
                    self.assertEqual(json.load(response)['state'], 'idle')
            finally:
                server.shutdown()
                server.server_close()
                thread.join()


if __name__ == '__main__':
    unittest.main()
