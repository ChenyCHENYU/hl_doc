"""Regressions for source table boundaries and unresolved pet attributes."""
from copy import deepcopy
from decimal import Decimal
from io import BytesIO
import json
from pathlib import Path
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from extract_pet_stats_2026 import (  # noqa: E402
    DEFAULT_SOURCE, W, collect, generate, merge_records, parse_docx_bytes,
)


HEADERS = ['宠物图鉴', '宠物名', '类型', '一级标准属性', '标准三围生长率',
           '标准生命生长率', '标准分配比例(%)']


def table(rows):
    result = ET.Element(W + 'tbl')
    for values in rows:
        row = ET.SubElement(result, W + 'tr')
        for value in values:
            cell = ET.SubElement(row, W + 'tc')
            if isinstance(value, ET.Element):
                cell.append(value)
            else:
                for line in value.split('\n'):
                    paragraph = ET.SubElement(cell, W + 'p')
                    ET.SubElement(ET.SubElement(paragraph, W + 'r'), W + 't').text = line
    return result


def docx(*tables):
    root = ET.Element(W + 'document')
    body = ET.SubElement(root, W + 'body')
    for value in tables:
        body.append(value)
    result = BytesIO()
    with zipfile.ZipFile(result, 'w') as archive:
        archive.writestr('word/document.xml', ET.tostring(root))
    return result.getvalue()


def pet(name='火鳞蜴', attrs='12.5/8.3/4.3/56', growth3='4.5', growth_hp='3.3',
        dist='50%/33%/17%', ptype='普通型'):
    return ['', name, ptype, attrs, growth3, growth_hp, dist]


def parse(rows):
    return parse_docx_bytes(docx(table([HEADERS, ['=不可进化类='], *rows])),
                            '【火】测试.docx', 'fire')


class TableParsingTests(unittest.TestCase):
    def test_neighboring_blank_row_never_joins_name_or_numbers(self):
        rows, stats = parse([pet('怒焰飞龙', '', '', '', '', ''), pet()])
        self.assertEqual([row['name'] for row in rows], ['怒焰飞龙', '火鳞蜴'])
        self.assertIsNone(rows[0]['atk'])
        self.assertEqual(rows[0]['verification']['status'], 'needs_review')
        self.assertEqual(rows[1]['atk'], '12.5')
        self.assertEqual(rows[1]['distribution'], [50, 33, 17])
        self.assertEqual(rows[1]['provenance'][0]['row'], 4)
        self.assertNotEqual(rows[0]['provenance'][0]['paragraphs']['name'],
                            rows[1]['provenance'][0]['paragraphs']['name'])
        self.assertEqual(stats['unassignedRows'], [])

    def test_nested_table_is_read_once_and_keeps_its_locator(self):
        nested = table([HEADERS, ['=超级宠物类='], pet('内表宠物')])
        outer = table([[nested], HEADERS, ['=可进化类='], pet('外表宠物')])
        rows, stats = parse_docx_bytes(docx(outer), '【金】测试.docx', 'metal')
        self.assertEqual([row['name'] for row in rows], ['内表宠物', '外表宠物'])
        self.assertEqual([row['group'] for row in rows], ['超级宠物', '可进化'])
        self.assertEqual([row['provenance'][0]['table'] for row in rows], [2, 1])
        self.assertEqual(stats['namedRows'], 2)

    def test_header_units_allow_whitespace_attrs_and_ratios_without_percent(self):
        rows, _ = parse([pet(attrs='16.5 6.6 6.9 75', dist='50/33/17')])
        self.assertEqual([rows[0][field] for field in ('atk', 'def', 'agi', 'hp')],
                         ['16.5', '6.6', '6.9', '75'])
        self.assertEqual(rows[0]['dist'], '50%/33%/17%')
        self.assertEqual(rows[0]['provenance'][0]['raw']['dist'], '50/33/17')

    def test_missing_and_invalid_values_do_not_gain_numbers(self):
        rows, _ = parse([pet('未知', '?/?/?/?', '?', '??', '?/?/?', '1550级'),
                         pet('错误比例', dist='40/30/20')])
        for field in ('atk', 'def', 'agi', 'hp', 'growth3', 'growthHp', 'distribution'):
            self.assertIsNone(rows[0][field])
        self.assertIn('type_unconfirmed', rows[0]['verification']['issues'])
        self.assertIsNone(rows[1]['distribution'])
        self.assertEqual(rows[1]['dist'], '')
        self.assertIn('distribution_total', rows[1]['verification']['issues'])

    def test_identical_names_need_element_identity_and_conflicts_remain_pending(self):
        source, _ = parse([pet()])
        first = source[0]
        equivalent = deepcopy(first)
        equivalent['atk'] = '12.50'
        merged = merge_records([deepcopy(first), equivalent])
        self.assertEqual(len(merged), 1)
        self.assertEqual(len(merged[0]['provenance']), 2)
        self.assertEqual(merged[0]['verification']['status'], 'source_parsed')
        conflict = deepcopy(first)
        conflict['atk'] = '99'
        merged = merge_records([deepcopy(first), conflict])
        self.assertIsNone(merged[0]['atk'])
        self.assertEqual(merged[0]['verification']['status'], 'conflict')
        self.assertIn('conflicting_atk', merged[0]['verification']['issues'])
        other_element = deepcopy(first)
        other_element['element'] = 'water'
        self.assertEqual(len(merge_records([deepcopy(first), other_element])), 2)

    def test_incomplete_source_does_not_replace_existing_output(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / '【火】测试.docx').write_bytes(docx(table([HEADERS, ['=可进化类='], pet()])))
            output = root / 'result.json'
            output.write_text('sentinel', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'coverage incomplete'):
                generate(root, output)
            self.assertEqual(output.read_text(encoding='utf-8'), 'sentinel')


@unittest.skipUnless(DEFAULT_SOURCE.exists(), 'Original five DOCX sources are not available')
class OriginalSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries, cls.audit = collect(DEFAULT_SOURCE)

    def test_all_named_source_rows_and_all_five_elements_are_accounted_for(self):
        self.assertEqual(self.audit['sourceRows'], 336)
        self.assertEqual(self.audit['entries'], 336)
        self.assertEqual(self.audit['byElement'],
                         {'earth': 71, 'wood': 61, 'water': 78, 'fire': 70, 'metal': 56})
        self.assertEqual(self.audit['byStatus'], {'source_parsed': 310, 'needs_review': 26})
        self.assertEqual(self.audit['unassignedRows'], 0)
        self.assertEqual(self.audit['missingElements'], [])
        self.assertEqual(self.audit['mergedDuplicateRows'], 0)

    def test_three_regression_examples_are_transcribed_exactly(self):
        expected = {
            ('earth', '洪兴兔'): ['6.1', '2.7', '7.2', '32', '4', '2.9', '38%/17%/45%'],
            ('metal', '兰萌萌'): ['5.3', '2.7', '8.0', '32.0', '3.8', '2.9', '33%/17%/50%'],
            ('earth', '火鳞蜴'): ['12.5', '8.3', '4.3', '56', '4.5', '3.3', '50%/33%/17%'],
        }
        for identity, values in expected.items():
            entry = next(row for row in self.entries if (row['element'], row['name']) == identity)
            self.assertEqual([entry[field] for field in
                              ('atk', 'def', 'agi', 'hp', 'growth3', 'growthHp', 'dist')], values)
        names = {row['name'] for row in self.entries}
        self.assertIn('怒焰飞龙', names)
        self.assertNotIn('怒焰飞龙火鳞蜴', names)

    def test_complete_values_and_every_source_locator_can_be_reproduced(self):
        for entry in self.entries:
            self.assertFalse(entry['verification']['gameVerified'])
            for source in entry['provenance']:
                self.assertGreater(source['table'], 0)
                self.assertGreater(source['row'], 0)
                self.assertTrue(all(indices for indices in source['paragraphs'].values()))
                self.assertEqual(len(source['sha256']), 64)
            if entry['verification']['status'] == 'source_parsed':
                self.assertTrue(all(entry[field] is not None for field in
                                    ('atk', 'def', 'agi', 'hp', 'growth3', 'growthHp')))
                self.assertEqual(sum(Decimal(str(value)) for value in entry['distribution']), 100)

    def test_generated_files_match_the_current_sources(self):
        data = Path(__file__).resolve().parents[1] / 'docs/.vitepress/data'
        self.assertEqual(json.loads((data / 'pet-stats-2026.json').read_text()), self.entries)
        self.assertEqual(json.loads((data / 'pet-stats-2026-audit.json').read_text()), self.audit)


if __name__ == '__main__':
    unittest.main()
