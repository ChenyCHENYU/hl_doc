"""The offline audit catches invalid navigation and shifted pet details."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest


scripts = Path(__file__).resolve().parents[1] / 'scripts'
sys.path.insert(0, str(scripts))
spec = spec_from_file_location('check_built_site', scripts / 'check-built-site.py')
audit = module_from_spec(spec)
spec.loader.exec_module(audit)


class SiteAuditTests(unittest.TestCase):
    def test_accepts_same_page_anchors_extensionless_paths_and_relative_assets(self):
        pages = {
            '/guide/index.html': audit.Page('''
                <h1 id="当前">Guide</h1><a href="#%E5%BD%93%E5%89%8D">top</a>
                <a href="../pets/9?from=story&amp;q=pet#life">pet</a>
                <a href="/guide?category=animals">guide</a>
                <a href="https://example.invalid/unverified">external</a>
                <img src="../logo.png"><script src="../assets/site.js"></script>
                <a href="#当前:~:text=Guide">text fragment</a>
            '''),
            '/pets/9.html': audit.Page('<a name="life"></a>'),
        }
        files = {*pages, '/logo.png', '/assets/site.js'}
        count, errors = audit.check_references(pages, files)
        self.assertEqual(count, 6)
        self.assertFalse(errors)

    def test_reports_bad_reference_before_publication(self):
        pages = {
            '/index.html': audit.Page('''
                <a href="/pets/4040">missing</a><a href="guide#gone">wrong section</a>
                <img src="/hl-assets/hl/pets/example.png">
                <link href="/assets/missing.css" rel="stylesheet">
            '''),
            '/guide/index.html': audit.Page(''),
        }
        count, errors = audit.check_references(pages, set(pages))
        self.assertEqual(count, 4)
        self.assertEqual(len(errors), 4)
        for phrase in ('Missing target /pets/4040', 'Missing anchor', 'Preview-only asset', 'Missing target /assets/missing.css'):
            self.assertTrue(any(phrase in message for message in errors), phrase)

    def test_detects_missing_source_page_and_stale_or_wrong_generated_pet(self):
        with TemporaryDirectory() as tmp:
            docs = Path(tmp)
            (docs / 'pets').mkdir()
            (docs / 'pets/[id].md').touch()
            (docs / 'guide.md').touch()
            pages = {
                '/404.html': audit.Page('<h1>Not found</h1>'),
                '/pets/9.html': audit.Page('<h1>Wrong pet</h1>'),
                '/pets/10.html': audit.Page('<h1>Stale pet</h1>'),
            }
            codex = [{'id': 9, 'name': '苦行龟'}, {'id': 11, 'name': '雪凤凰'}]
            self.assertEqual(audit.check_expected_pages(pages, docs, codex), [
                'Missing generated page /guide.html',
                'Missing pet detail /pets/11.html for 雪凤凰',
                'Wrong rendered pet name for /pets/9.html: expected 苦行龟',
                'Unexpected pet detail /pets/10.html',
            ])
