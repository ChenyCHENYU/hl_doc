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
    def test_oss_check_keeps_image_urls_and_ignores_connection_hints(self):
        origin = f'https://{audit.OSS_HOST}'
        page = audit.Page(f'''
            <link rel="preconnect" href="{origin}">
            <link rel="dns-prefetch" href="//{audit.OSS_HOST}">
            <link rel="preload" as="image" href="{origin}/cover.webp">
            <img src="{origin}/pet.png">
        ''')
        self.assertEqual(page.references, {f'{origin}/cover.webp', f'{origin}/pet.png'})
        self.assertIn(origin, audit.Page(f'<img src="{origin}">').references)

    def test_invalid_svg_coordinates_cannot_hide_node_labels(self):
        for markup in ('<circle cx="NaN">', '<text y="Infinity">', '<path d="M0 0 LNaN 12">'):
            with self.assertRaisesRegex(ValueError, 'Invalid SVG coordinate'):
                audit.Page(f'<svg>{markup}</svg>')

    def test_project_site_keeps_navigation_and_search_inside_its_base(self):
        page = audit.Page('<a href="/hl_doc/pets/118?q=x#life">宠物</a><form action="/hl_doc/search/"></form>', '/hl_doc/')
        self.assertEqual(page.references, {'/pets/118?q=x#life', '/search/'})
        with self.assertRaisesRegex(ValueError, 'outside deployment base'):
            audit.Page('<a href="/pets/">图鉴</a>', '/hl_doc/')

    def test_page_structure_requires_unique_heading_ids_and_resolvable_labels(self):
        def check(markup):
            return audit.check_page_structure({'/resources/index.html': audit.Page(markup)})
        self.assertFalse(check('<h1 id="a">资源</h1><p id="b"></p><nav aria-labelledby="a b"></nav>'))
        self.assertEqual(len(check('<h1 id="a"></h1><h1 id="a"></h1><nav aria-describedby="missing"></nav>')), 3)

    def test_sidebar_detects_duplicate_selections_and_ignores_other_navigation(self):
        def audit_links(links):
            body = '<nav id="VPSidebarNav">' + ''.join(
                f'<div class="VPSidebarItem is-link {marker}"><a href="{href}" {aria}>选项</a></div>'
                for href, marker, aria in links
            ) + '</nav><nav><a href="/monsters/" aria-current="page">面包屑</a></nav>'
            page = '/monsters/index.html'
            return audit.check_sidebar({page: audit.Page(body)}, {page, '/monsters/defence.html'})
        current = ('/monsters/', 'is-active', 'aria-current="page"')
        self.assertFalse(audit_links([current, ('/monsters/defence', '', '')]))
        self.assertTrue(audit_links([current, ('/monsters/?view=defence', 'is-active', '')]))
        self.assertTrue(audit_links([('/monsters/', '', 'aria-current="page"')]))
        self.assertTrue(audit_links([('/monsters/', 'is-active', '')]))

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
