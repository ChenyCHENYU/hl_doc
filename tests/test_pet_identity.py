"""Public codex links survive source reordering and new source identities."""
from copy import deepcopy
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from pet_identity import (  # noqa: E402
    DEFAULT_CODEX, DEFAULT_REGISTRY, index_registry, load_registry, register,
    resolve_id, seed_registry, validate_codex,
)


class PetIdentityTests(unittest.TestCase):
    def setUp(self):
        self.codex = [{'id': 5, 'element': 'metal', 'name': '甲'},
                      {'id': 12, 'element': 'water', 'name': '乙'}]
        self.registry = seed_registry(json.dumps(self.codex).encode())

    def test_reorder_or_insert_cannot_shift_existing_ids(self):
        self.assertEqual(register(self.registry, 'earth', '新增宠物'), 13)
        index = index_registry(self.registry)
        reordered = [self.codex[1], {'id': 13, 'element': 'earth', 'name': '新增宠物'}, self.codex[0]]
        validate_codex(reordered, index)
        self.assertEqual([resolve_id(index, entry['element'], entry['name']) for entry in reordered],
                         [12, 13, 5])

    def test_similar_name_or_other_element_has_no_automatic_alias(self):
        index = index_registry(self.registry)
        with self.assertRaisesRegex(ValueError, 'Unregistered'):
            resolve_id(index, 'metal', '鉀')
        with self.assertRaisesRegex(ValueError, 'Unregistered'):
            resolve_id(index, 'water', '甲')

    def test_missing_source_entry_keeps_reserved_id(self):
        validate_codex([self.codex[0]], index_registry(self.registry))
        self.assertEqual(register(self.registry, 'wood', '新宠'), 13)
        self.assertEqual(register(self.registry, 'water', '乙'), 12)

    def test_duplicate_id_or_identity_is_rejected(self):
        for field, value in [('id', 5), ('name', '甲')]:
            registry = deepcopy(self.registry)
            registry['entries'][1][field] = value
            if field == 'name':
                registry['entries'][1]['element'] = 'metal'
            with self.assertRaisesRegex(ValueError, 'Duplicate'):
                index_registry(registry)

    def test_existing_public_323_ids_are_preserved(self):
        codex = json.loads(DEFAULT_CODEX.read_text(encoding='utf-8'))
        index = load_registry(DEFAULT_REGISTRY)
        self.assertEqual(len(codex), 323)
        self.assertEqual(len(index), 323)
        validate_codex(codex, index)
        self.assertEqual(resolve_id(index, 'metal', '蓝萌萌'), 6)
        self.assertEqual(resolve_id(index, 'earth', '洪兴兔'), 261)
        self.assertEqual(resolve_id(index, 'earth', '火鳞蜴'), 287)


if __name__ == '__main__':
    unittest.main()
