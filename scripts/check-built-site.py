#!/usr/bin/env python3
"""Check every built VitePress page. Use --check-oss to verify public images."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote, urlsplit
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from pet_identity import DEFAULT_CODEX, load_registry, validate_codex


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
DIST = DOCS / '.vitepress/dist'
OSS_HOST = 'cheny-chenyu.oss-cn-chengdu.aliyuncs.com'
PET_CUTOUTS = DOCS / '.vitepress/data/pet-cutouts.json'
LOCAL_REFERENCES = {
    'a': 'href', 'area': 'href', 'link': 'href', 'img': 'src', 'script': 'src',
    'source': 'src', 'iframe': 'src', 'form': 'action',
}


class Page(HTMLParser):
    def __init__(self, source: str, base: str = '/') -> None:
        super().__init__()
        self.base = base
        self.anchors = set()
        self.ids = Counter()
        self.label_ids = set()
        self.heading_count = 0
        self.references = set()
        self.dark = False
        self.fallback = False
        self.stylesheet = False
        self.first_heading = []
        self.sidebar_links = []
        self.pager = {}
        self.sidebar_current = []
        self.sidebar_active = 0
        self._in_sidebar = False
        self._heading = False
        self._saw_heading = False
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag in {'circle', 'line', 'text', 'polygon', 'polyline', 'path'}:
            for key in ('x', 'y', 'cx', 'cy', 'x1', 'y1', 'x2', 'y2', 'points', 'd'):
                if re.search(r'NaN|Infinity', values.get(key) or ''):
                    raise ValueError(f'Invalid SVG coordinate in {tag}.{key}')
        attr = LOCAL_REFERENCES.get(tag)
        if attr and self.base != '/' and (url := values.get(attr)) and url.startswith('/') and not url.startswith('//'):
            if not url.startswith(self.base):
                raise ValueError(f'URL outside deployment base {self.base}: {url}')
            values[attr] = '/' + url[len(self.base):]
        if tag == 'nav' and values.get('id') == 'VPSidebarNav':
            self._in_sidebar = True
        classes = values.get('class', '').split()
        if tag == 'html':
            self.dark = 'dark' in classes
        if tag == 'style' and values.get('id') == 'wiki-first-paint':
            self.fallback = True
        if tag == 'link' and values.get('rel') == 'stylesheet' and values.get('href'):
            self.stylesheet = True
        if tag == 'a' and 'pager-link' in classes:
            for direction in ('prev', 'next'):
                if direction in classes:
                    self.pager[direction] = values.get('href', '')
        if self._in_sidebar:
            if 'is-active' in classes and ({'VPSidebarItem', 'is-link'} <= set(classes) or 'library-entry' in classes):
                self.sidebar_active += 1
            if tag == 'a' and values.get('href'):
                self.sidebar_links.append(values['href'])
                if values.get('aria-current') == 'page':
                    self.sidebar_current.append(values['href'])
        if values.get('id'):
            self.anchors.add(values['id'])
            self.ids[values['id']] += 1
        for attr in ('aria-labelledby', 'aria-describedby'):
            self.label_ids.update(values.get(attr, '').split())
        if tag == 'h1':
            self.heading_count += 1
        if tag == 'a' and values.get('name'):
            self.anchors.add(values['name'])
        # Connection hints target an origin, not an object. Requesting the
        # bucket root would check listing permissions instead of image access.
        hint = tag == 'link' and values.get('rel') in {'preconnect', 'dns-prefetch'}
        if not hint and tag in LOCAL_REFERENCES and (reference := values.get(LOCAL_REFERENCES[tag])):
            self.references.add(reference)
        if tag == 'h1' and not self._saw_heading:
            self._heading = True
            self._saw_heading = True

    def handle_endtag(self, tag):
        if tag == 'nav':
            self._in_sidebar = False
        if tag == 'h1':
            self._heading = False

    def handle_data(self, data):
        if self._heading:
            self.first_heading.append(data)


def resolve_reference(page, reference, files):
    url = urlsplit(reference)
    if url.scheme or url.netloc:
        return None
    fragment = unquote(url.fragment, errors='strict').partition(':~:')[0]
    if not url.path:
        return page, fragment

    path = unquote(url.path, errors='strict')
    target = posixpath.normpath(posixpath.join(posixpath.dirname(page), path))
    if path.endswith('/') or target == '/':
        return target.rstrip('/') + '/index.html', fragment
    if target in files:
        return target, fragment
    # VitePress permits both directory routes and extensionless page routes.
    for candidate in (f'{target}/index.html', f'{target}.html'):
        if candidate in files:
            return candidate, fragment
    return target, fragment


def check_references(pages, files):
    errors = Counter()
    checked = 0
    for path, page in pages.items():
        for reference in page.references:
            try:
                resolved = resolve_reference(path, reference, files)
            except ValueError:
                errors[f'Invalid URL {reference!r} on {path}'] += 1
                continue
            if not resolved:
                continue
            checked += 1
            target, anchor = resolved
            if target not in files:
                if target.startswith('/hl-assets/'):
                    # The preview middleware serves this namespace. Production must
                    # render the OSS URL through assetUrl() or publish the file.
                    errors[f'Preview-only asset {target} in production HTML, for example {path}'] += 1
                else:
                    errors[f'Missing target {target} for {reference!r}, for example {path}'] += 1
            elif target in pages and anchor and anchor not in pages[target].anchors:
                errors[f'Missing anchor {anchor!r} in {target}, linked from {path}'] += 1
    return checked, errors


def check_asset_cache(files):
    # Immutable files cannot be refreshed at the same URL after a deploy.
    headers = files.get('/_headers')
    if not headers or not re.search(
        r'^/assets/\*\s*\n[ \t]+Cache-Control: public, max-age=31536000, immutable$',
        headers.read_text(encoding='utf-8'), re.MULTILINE,
    ):
        return ['Missing Netlify cache policy for fingerprinted assets']
    return [
        f'{path}: asset with a long cache lifetime needs a content hash'
        for path in files if path.startswith('/assets/')
        and not re.search(r'\.[A-Za-z0-9_-]{8,}(?:\.lean)?\.[a-z0-9]+$', path)
    ]


def check_page_structure(pages):
    errors = []
    for path, page in pages.items():
        if page.heading_count != 1:
            errors.append(f'{path}: expected one primary heading, found {page.heading_count}')
        for value, count in page.ids.items():
            if count > 1:
                errors.append(f'{path}: duplicate id {value!r}')
        for value in sorted(page.label_ids - page.ids.keys()):
            errors.append(f'{path}: missing accessible label or description {value!r}')
    return errors


def check_sidebar(pages, files):
    errors = []
    for path, page in pages.items():
        matches = [href for href in page.sidebar_links
                   if (target := resolve_reference(path, href, files)) and target[0] == path]
        if len(matches) > 1 or page.sidebar_active != len(matches) or page.sidebar_current != matches:
            errors.append(f'Sidebar mismatch on {path}: matching links {matches}, '
                          f'visible active markers {page.sidebar_active}, aria-current {page.sidebar_current}')
    return errors


def check_library_navigation(pages, files, entries):
    groups = {}
    for entry in entries:
        groups.setdefault(entry['cat'], []).append(f"/guide/library/{entry['slug']}.html")
    errors = []
    for paths in groups.values():
        for i, path in enumerate(paths):
            page = pages.get(path)
            if not page:
                errors.append(f'Missing library article {path}')
                continue
            if len(page.sidebar_current) != 1:
                errors.append(f'{path}: expected one current article in the sidebar')
            expected = {}
            if i > 0:
                expected['prev'] = paths[i - 1]
            if i + 1 < len(paths):
                expected['next'] = paths[i + 1]
            actual = {key: (resolve_reference(path, href, files) or ('',))[0]
                      for key, href in page.pager.items()}
            if actual != expected:
                errors.append(f'{path}: expected adjacent articles {expected}, found {actual}')
    return errors


def check_expected_pages(pages, docs, codex):
    errors = []
    expected = {'/404.html'}
    for source in docs.rglob('*.md'):
        relative = source.relative_to(docs)
        if relative.parts[0].startswith('.') or relative.as_posix() in {'pets/[id].md', 'market/merchants/[id].md'}:
            continue
        expected.add('/' + relative.with_suffix('.html').as_posix())
    for path in sorted(expected - pages.keys()):
        errors.append(f'Missing generated page {path}')

    pets = {f"/pets/{pet['id']}.html": pet['name'] for pet in codex}
    for path, pet_name in sorted(pets.items()):
        page = pages.get(path)
        if not page:
            errors.append(f'Missing pet detail {path} for {pet_name}')
        elif ''.join(page.first_heading).strip() != pet_name:
            errors.append(f'Wrong rendered pet name for {path}: expected {pet_name}')
    for path in sorted(pages.keys() - pets.keys()):
        if re.fullmatch(r'/pets/[0-9]+\.html', path):
            errors.append(f'Unexpected pet detail {path}')
    return errors


def check_pet_cutouts(codex):
    mapping = json.loads(PET_CUTOUTS.read_text('utf-8'))
    expected = {pet['image']['ossKey'] for pet in codex if pet['image']}
    missing = sorted(expected - mapping.keys())
    invalid = sorted(key for key, target in mapping.items()
                     if not re.fullmatch(r'hl/pets/cutouts/[a-f0-9]{16}\.png', target))
    if missing or invalid:
        raise SystemExit(f'Pet cutout coverage failed. Missing: {missing}. Invalid: {invalid}.')
    return {mapping[key] for key in expected}


def check_oss_images(pages, cutouts):
    usages = {}
    for path, page in pages.items():
        for reference in page.references:
            if urlsplit(reference).hostname == OSS_HOST:
                usages.setdefault(reference, path)
    for key in cutouts:
        usages.setdefault(f'https://{OSS_HOST}/{key}', '/pets/')

    def check(item):
        url, page = item
        try:
            request = Request(url, headers={'Range': 'bytes=0-63'})
            with urlopen(request, timeout=12) as response:
                if response.headers.get_content_maintype() == 'image' and response.read(1):
                    return None
                reason = 'response is empty or is not an image'
        except HTTPError as error:
            reason = f'HTTP {error.code}'
        except (OSError, URLError) as error:
            reason = str(error)
        return f'{page} references {url} ({reason})'

    with ThreadPoolExecutor(max_workers=8) as pool:
        failures = list(filter(None, pool.map(check, sorted(usages.items()))))
    if failures:
        for failure in failures[:20]:
            print(failure)
        raise SystemExit(f'OSS image verification failed: {len(failures)}/{len(usages)} unavailable.')
    print(f'{len(usages)} unique public OSS images verified, including all paginated pet portraits.')


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check-oss', action='store_true', help='Check published OSS images over HTTPS')
    args = parser.parse_args()
    files = {'/' + p.relative_to(DIST).as_posix(): p for p in DIST.rglob('*') if p.is_file()}
    if not files:
        raise SystemExit('No build output found. Run pnpm build first.')
    base = os.environ.get('WIKI_BASE') or '/'
    pages = {}
    for path, file in sorted(files.items()):
        if file.suffix == '.html':
            try:
                pages[path] = Page(file.read_text(encoding='utf-8'), base)
            except ValueError as exc:
                raise SystemExit(f'{path}: {exc}') from exc
    codex = json.loads(DEFAULT_CODEX.read_text(encoding='utf-8'))
    validate_codex(codex, load_registry())
    cutouts = check_pet_cutouts(codex)
    page_errors = check_expected_pages(pages, DOCS, codex)
    page_errors.extend(check_asset_cache(files))
    for path, page in pages.items():
        if not (page.dark and page.fallback and page.stylesheet):
            page_errors.append(f'{path}: missing static dark theme, fallback or stylesheet')
    page_errors.extend(check_page_structure(pages))
    page_errors.extend(check_sidebar(pages, files))
    entries = json.loads((DOCS / '.vitepress/data/library.json').read_text('utf-8'))
    page_errors.extend(check_library_navigation(pages, files, entries))
    checked, broken = check_references(pages, files)
    if page_errors or broken:
        errors = [*page_errors, *sorted(broken)]
        for message in errors[:20]:
            print(message)
        raise SystemExit(f'Site verification failed: {len(errors)} page or reference failures.')
    print(f'{len(pages)} built pages and their sidebar selections, {checked} page-local references, and {len(codex)} stable pet detail routes verified.')
    if args.check_oss:
        check_oss_images(pages, cutouts)


if __name__ == '__main__':
    main()
