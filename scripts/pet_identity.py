#!/usr/bin/env python3
"""Keep public pet IDs independent of workbook row order.

Initialize once from the published codex. Exact names and elements are separate
identities; registering a new identity never implies an alias or a game ID.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CODEX = ROOT / 'docs/.vitepress/data/pet-codex.json'
DEFAULT_REGISTRY = ROOT / 'docs/.vitepress/data/pet-id-registry.json'


def key(element: str, name: str) -> str:
    if not element or not name or element != element.strip() or name != name.strip():
        raise ValueError('Pet identity requires an exact nonempty element and name')
    return f'{element}:{name}'


def index_registry(registry: dict) -> dict[str, int]:
    if registry.get('schemaVersion') != 1:
        raise ValueError('Unsupported pet ID registry schema')
    result, identifiers = {}, set()
    for entry in registry['entries']:
        identity = key(entry['element'], entry['name'])
        identifier = entry['id']
        if type(identifier) is not int or identifier <= 0:
            raise ValueError(f'Invalid pet ID for {identity}')
        if identity in result or identifier in identifiers:
            raise ValueError(f'Duplicate pet identity or ID: {identity}')
        result[identity] = identifier
        identifiers.add(identifier)
    return result


def load_registry(path: Path = DEFAULT_REGISTRY) -> dict[str, int]:
    return index_registry(json.loads(path.read_text(encoding='utf-8')))


def resolve_id(index: dict[str, int], element: str, name: str) -> int:
    identity = key(element, name)
    if identity not in index:
        raise ValueError(f'Unregistered pet identity {identity}; review and register it with scripts/pet_identity.py')
    return index[identity]


def seed_registry(codex: bytes) -> dict:
    entries = [{'id': entry['id'], 'element': entry['element'], 'name': entry['name']}
               for entry in json.loads(codex)]
    registry = {'schemaVersion': 1, 'purpose': 'stable_public_codex_urls',
                'identityPolicy': 'exact_element_and_name_no_alias_inference',
                'baseline': {'file': 'pet-codex.json', 'sha256': hashlib.sha256(codex).hexdigest(),
                             'entries': len(entries)},
                'entries': sorted(entries, key=lambda entry: entry['id'])}
    index_registry(registry)
    return registry


def register(registry: dict, element: str, name: str) -> int:
    index = index_registry(registry)
    identity = key(element, name)
    if identity in index:
        return index[identity]
    identifier = max(index.values(), default=0) + 1
    registry['entries'].append({'id': identifier, 'element': element, 'name': name,
                                'origin': 'explicit_registration'})
    return identifier


def validate_codex(codex: list[dict], index: dict[str, int]) -> None:
    seen = set()
    for entry in codex:
        identity = key(entry['element'], entry['name'])
        if identity in seen:
            raise ValueError(f'Duplicate codex pet identity: {identity}')
        seen.add(identity)
        if resolve_id(index, entry['element'], entry['name']) != entry['id']:
            raise ValueError(f'Pet ID drift: {identity}')


def write_registry(path: Path, registry: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=('init', 'check', 'register'))
    parser.add_argument('--codex', type=Path, default=DEFAULT_CODEX)
    parser.add_argument('--registry', type=Path, default=DEFAULT_REGISTRY)
    parser.add_argument('--element')
    parser.add_argument('--name')
    args = parser.parse_args()
    if args.action == 'init':
        if args.registry.exists():
            parser.error('Registry already exists; initialization will not replace it')
        write_registry(args.registry, seed_registry(args.codex.read_bytes()))
    elif args.action == 'register':
        if not args.element or not args.name:
            parser.error('register requires --element and --name after identity review')
        registry = json.loads(args.registry.read_text(encoding='utf-8'))
        identifier = register(registry, args.element, args.name)
        write_registry(args.registry, registry)
        print(f'{args.element}:{args.name} -> {identifier}')
    index = load_registry(args.registry)
    validate_codex(json.loads(args.codex.read_text(encoding='utf-8')), index)
    print(f'pet-id-registry: {len(index)} identities; current codex IDs unchanged')


if __name__ == '__main__':
    main()
