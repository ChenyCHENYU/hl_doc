#!/usr/bin/env python3
"""Read 2026 pet attributes from DOCX table cells, without joining cell values.

Every named source row is retained, including unknown attributes and series
entries. Parsed values are source transcriptions, not verified game rules.
"""
from __future__ import annotations

import argparse
from collections import Counter
from decimal import Decimal
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = Path('/Users/cheny/play/▲幻灵游侠优化资源▲/▲幻灵游侠优化资源▲/【2026五系图鉴大全】')
DEFAULT_OUTPUT = ROOT / 'docs/.vitepress/data/pet-stats-2026.json'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
ELEMENTS = {'金': 'metal', '木': 'wood', '水': 'water', '火': 'fire', '土': 'earth'}
NUMBER = r'\d+(?:\.\d+)?'
SCALAR_RE = re.compile(NUMBER)
UNKNOWN_RE = re.compile(r'[?？\s]*')
NUMERIC_FIELDS = ('atk', 'def', 'agi', 'hp', 'growth3', 'growthHp')


def clean(value: str) -> str:
    return unicodedata.normalize('NFKC', value).strip()


def scalar(value: str) -> str | None:
    value = clean(value)
    return value if SCALAR_RE.fullmatch(value) else None


def attributes(value: str) -> list[str] | None:
    """The source column explicitly labels attack/defence/agility/HP order."""
    value = clean(value)
    pieces = [piece.strip() for piece in value.split('/')] if '/' in value else value.split()
    if len(pieces) != 4 or not all(SCALAR_RE.fullmatch(piece) for piece in pieces):
        return None
    return pieces


def distribution(value: str) -> tuple[list[str] | None, str | None]:
    # The source header declares percent units, including rows without '%' in
    # each cell. Only three separated, complete numeric values are accepted.
    pieces = [piece.strip() for piece in clean(value).split('/')]
    if len(pieces) != 3:
        return None, 'distribution_missing' if UNKNOWN_RE.fullmatch(clean(value)) else 'distribution_format'
    values = []
    for piece in pieces:
        match = re.fullmatch(rf'({NUMBER})\s*%?', piece)
        if not match:
            return None, 'distribution_missing' if all(UNKNOWN_RE.fullmatch(p) for p in pieces) else 'distribution_format'
        values.append(match[1])
    decimals = [Decimal(value) for value in values]
    if any(value < 0 or value > 100 for value in decimals):
        return None, 'distribution_range'
    if sum(decimals) != Decimal(100):
        return None, 'distribution_total'
    return values, None


def cell_parts(cell: ET.Element) -> list[ET.Element]:
    """Only this cell's paragraphs; nested table paragraphs belong elsewhere."""
    result = []
    for child in cell:
        if child.tag == W + 'p':
            result.append(child)
        elif child.tag != W + 'tbl':
            result.extend(cell_parts(child))
    return result


def header_indices(values: list[str]) -> dict[str, int] | None:
    normalized = [clean(value).replace(' ', '') for value in values]
    labels = {
        'name': ('宠物名', '宠物名称'),
        'type': ('类型', '宠物类型'),
        'attrs': ('一级标准属性',),
        'growth3': ('标准三围生长率',),
        'growthHp': ('标准生命生长率',),
        'dist': ('标准分配比例(%)', '标准分配比例'),
    }
    result = {}
    for field, aliases in labels.items():
        index = next((i for i, value in enumerate(normalized) if value in aliases), None)
        if index is None:
            return None
        result[field] = index
    return result


def parse_docx_bytes(data: bytes, document_name: str, element: str) -> tuple[list[dict], dict]:
    with zipfile.ZipFile(BytesIO(data)) as archive:
        xml = ET.fromstring(archive.read('word/document.xml'))
    paragraphs = {id(p): index for index, p in enumerate(xml.iter(W + 'p'), 1)}
    digest = hashlib.sha256(data).hexdigest()
    rows = []
    stats = {'document': document_name, 'sha256': digest, 'tables': 0,
             'dataTables': 0, 'namedRows': 0, 'emptyRows': 0, 'unassignedRows': []}
    for table_index, table in enumerate(xml.iter(W + 'tbl'), 1):
        stats['tables'] += 1
        columns = None
        group = ''
        table_has_header = False
        for row_index, row in enumerate(table.findall(W + 'tr'), 1):
            cells = row.findall(W + 'tc')
            cell_paragraphs = [cell_parts(cell) for cell in cells]
            values = ['\n'.join(''.join(t.text or '' for t in p.iter(W + 't')).strip()
                                for p in ps).strip() for ps in cell_paragraphs]
            found_header = header_indices(values)
            if found_header:
                columns = found_header
                table_has_header = True
                continue
            if not columns:
                continue
            nonblank = [clean(value) for value in values if clean(value)]
            if len(nonblank) == 1:
                heading = nonblank[0].strip('= ').strip()
                if heading in ('不可进化类', '可进化类', '超级宠物类'):
                    group = heading.removesuffix('类')
                    continue
            if len(values) <= max(columns.values()):
                # Aggregator/merged cells and table titles are not pet rows.
                if nonblank:
                    stats['unassignedRows'].append({'table': table_index, 'row': row_index,
                                                    'reason': 'unexpected_cell_layout', 'cells': values})
                continue
            raw = {key: values[index] for key, index in columns.items()}
            if not clean(raw['name']):
                if any(clean(raw[field]) for field in ('attrs', 'growth3', 'growthHp', 'dist')):
                    # Column-unit row is part of the header, not unnamed data.
                    if '攻击' not in raw['attrs']:
                        stats['unassignedRows'].append({'table': table_index, 'row': row_index,
                                                       'reason': 'missing_pet_name', 'cells': values})
                else:
                    stats['emptyRows'] += 1
                continue
            name = clean(raw['name'])
            if name in ('宠物名', '宠物名称'):
                continue
            issues = []
            attr = attributes(raw['attrs'])
            if attr is None:
                issues.append('attributes_missing' if UNKNOWN_RE.fullmatch(clean(raw['attrs'])) else 'attributes_format')
            g3, ghp = scalar(raw['growth3']), scalar(raw['growthHp'])
            if g3 is None:
                issues.append('growth3_missing' if UNKNOWN_RE.fullmatch(clean(raw['growth3'])) else 'growth3_format')
            if ghp is None:
                issues.append('growthHp_missing' if UNKNOWN_RE.fullmatch(clean(raw['growthHp'])) else 'growthHp_format')
            ratios, ratio_issue = distribution(raw['dist'])
            if ratio_issue:
                issues.append(ratio_issue)
            ptype = clean(raw['type'])
            if not ptype or UNKNOWN_RE.fullmatch(ptype) or not ptype.endswith('型'):
                issues.append('type_unconfirmed')
            if not group:
                issues.append('group_unconfirmed')
            locator = {key: [paragraphs[id(p)] for p in cell_paragraphs[index]]
                       for key, index in columns.items()}
            source = {'document': document_name, 'sha256': digest, 'table': table_index,
                      'row': row_index, 'paragraphs': locator, 'groupHeading': group,
                      'raw': raw, 'sourceKind': 'player_document', 'sourceYear': 2026}
            record = {
                'key': f'{element}:{name}', 'name': name, 'element': element,
                'group': group, 'type': ptype, 'attrs': raw['attrs'],
                'atk': attr[0] if attr else None, 'def': attr[1] if attr else None,
                'agi': attr[2] if attr else None, 'hp': attr[3] if attr else None,
                'growth3': g3, 'growthHp': ghp,
                'dist': '/'.join(value + '%' for value in ratios) if ratios else '',
                'distribution': [float(value) for value in ratios] if ratios else None,
                'verification': {'status': 'needs_review' if issues else 'source_parsed',
                                 'scope': 'source_structure_only', 'issues': issues, 'gameVerified': False},
                'provenance': [source],
            }
            stats['namedRows'] += 1
            rows.append(record)
        stats['dataTables'] += int(table_has_header)
    # A nested table may precede later rows in its parent table visually.
    rows.sort(key=lambda row: min(row['provenance'][0]['paragraphs']['name']))
    return rows, stats


def same_number(left, right) -> bool:
    if left is None or right is None:
        return left is right
    return Decimal(left) == Decimal(right)


def merge_records(records: list[dict]) -> list[dict]:
    """Merge equal observations only; retain conflicting values in provenance."""
    merged: dict[tuple[str, str], dict] = {}
    for record in records:
        key = (record['element'], record['name'])
        if key not in merged:
            merged[key] = record
            continue
        target = merged[key]
        target['provenance'].extend(record['provenance'])
        conflicts = []
        for field in NUMERIC_FIELDS:
            if not same_number(target[field], record[field]):
                target[field] = None
                conflicts.append(field)
        if target['distribution'] != record['distribution']:
            target['distribution'], target['dist'] = None, ''
            conflicts.append('distribution')
        for field, unknown in (('type', '类型待核对'), ('group', '分组待核对')):
            if target[field] != record[field]:
                target[field] = unknown
                conflicts.append(field)
        issues = list(dict.fromkeys(target['verification']['issues'] + record['verification']['issues']
                                    + ['conflicting_' + field for field in conflicts]))
        target['verification']['issues'] = issues
        if conflicts or target['verification']['status'] == 'conflict':
            target['verification']['status'] = 'conflict'
            target['attrs'] = ''
        elif issues:
            target['verification']['status'] = 'needs_review'
    return list(merged.values())


def collect(source_dir: Path) -> tuple[list[dict], dict]:
    documents = sorted(Path(source_dir).glob('*.docx'))
    records, source_stats = [], []
    for path in documents:
        element = next((code for label, code in ELEMENTS.items() if f'【{label}】' in path.name), None)
        if element is None:
            continue
        found, stats = parse_docx_bytes(path.read_bytes(), path.name, element)
        stats['element'] = element
        records.extend(found)
        source_stats.append(stats)
    if not source_stats:
        raise ValueError('No recognized 2026 elemental DOCX source documents found')
    entries = merge_records(records)
    audit = {'schemaVersion': 1, 'mode': 'source_table_transcription', 'gameVerified': False,
             'documents': source_stats, 'sourceRows': len(records), 'entries': len(entries),
             'mergedDuplicateRows': len(records) - len(entries),
             'byElement': dict(Counter(entry['element'] for entry in entries)),
             'byStatus': dict(Counter(entry['verification']['status'] for entry in entries)),
             'missingElements': sorted(set(ELEMENTS.values()) - {source['element'] for source in source_stats}),
             'issues': dict(Counter(issue for entry in entries for issue in entry['verification']['issues'])),
             'unassignedRows': sum(len(source['unassignedRows']) for source in source_stats)}
    return entries, audit


def generate(source_dir: Path = DEFAULT_SOURCE, output: Path = DEFAULT_OUTPUT) -> dict:
    entries, audit = collect(source_dir)
    if audit['missingElements'] or audit['unassignedRows']:
        raise ValueError('Source coverage incomplete or unassigned rows found; output was not replaced')
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(entries, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    audit_path = output.with_name(output.stem + '-audit.json')
    audit_path.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'pet-stats-2026: {len(entries)} source entries; {audit["byStatus"]}; audit={audit_path.name}')
    return audit


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=DEFAULT_SOURCE)
    parser.add_argument('--output', type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    generate(args.source, args.output)


if __name__ == '__main__':
    main()
