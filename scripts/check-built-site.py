#!/usr/bin/env python3
"""Check the VitePress site after a build without opening external URLs."""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import posixpath
import re
from urllib.parse import unquote, urlsplit

from pet_identity import DEFAULT_CODEX, load_registry, validate_codex


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
DIST = DOCS / '.vitepress/dist'
LOCAL_REFERENCES = {
    'a': 'href', 'area': 'href', 'link': 'href', 'img': 'src', 'script': 'src',
    'source': 'src', 'iframe': 'src',
}


class Page(HTMLParser):
    def __init__(self, source: str) -> None:
        super().__init__()
        self.anchors = set()
        self.references = set()
        self.first_heading = []
        self._heading = False
        self._saw_heading = False
        self.feed(source)
        self.close()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get('id'):
            self.anchors.add(values['id'])
        if tag == 'a' and values.get('name'):
            self.anchors.add(values['name'])
        if tag in LOCAL_REFERENCES and (reference := values.get(LOCAL_REFERENCES[tag])):
            self.references.add(reference)
        if tag == 'h1' and not self._saw_heading:
            self._heading = True
            self._saw_heading = True

    def handle_endtag(self, tag):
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


def check_expected_pages(pages, docs, codex):
    errors = []
    expected = {'/404.html'}
    for source in docs.rglob('*.md'):
        relative = source.relative_to(docs)
        if relative.parts[0].startswith('.') or relative.as_posix() == 'pets/[id].md':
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


def main() -> None:
    files = {'/' + p.relative_to(DIST).as_posix(): p for p in DIST.rglob('*') if p.is_file()}
    if not files:
        raise SystemExit('No build output found. Run pnpm build first.')
    pages = {
        path: Page(file.read_text(encoding='utf-8'))
        for path, file in sorted(files.items()) if file.suffix == '.html'
    }
    codex = json.loads(DEFAULT_CODEX.read_text(encoding='utf-8'))
    validate_codex(codex, load_registry())
    page_errors = check_expected_pages(pages, DOCS, codex)
    checked, broken = check_references(pages, files)
    if page_errors or broken:
        errors = [*page_errors, *sorted(broken)]
        for message in errors[:20]:
            print(message)
        raise SystemExit(f'Site verification failed: {len(errors)} page or reference failures.')
    print(f'{len(pages)} built pages, {checked} page-local references, and {len(codex)} stable pet detail routes verified.')


if __name__ == '__main__':
    main()
