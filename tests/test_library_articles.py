from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import sys
import unittest

scripts = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(scripts))
from library_pet_links import PetLinks

spec = spec_from_file_location("mission", scripts / "extract-mission-baodian.py")
mission = module_from_spec(spec)
spec.loader.exec_module(mission)


class LibraryArticleTests(unittest.TestCase):
    def test_longest_pet_name_wins_without_linking_inside_markup(self):
        links = PetLinks({"瞬地": 99, "瞬地龙": 273, "阿努比斯": 213, "超级阿努比斯": 214})
        text = "遇到瞬地龙、瞬地和瞬地龙。已有[攻略](/瞬地龙)与`阿努比斯`。超级阿努比斯"
        self.assertEqual(links.link(text, limit=10, skip=()), "遇到[瞬地龙](/pets/273)、[瞬地](/pets/99)和瞬地龙。已有[攻略](/瞬地龙)与`阿努比斯`。[超级阿努比斯](/pets/214)")
        self.assertEqual(links.link("遇到瞬地龙、瞬地", limit=1, skip=()), "遇到[瞬地龙](/pets/273)、瞬地")

    def test_archive_lists_keep_source_numbers_across_paragraphs_and_restarts(self):
        self.assertEqual(mission.enrich_bd(["1.金系宠物", "另见资料", "2.木系宠物", "1.30级以下"]),
                         ["1. 金系宠物", "另见资料", "2. 木系宠物", "<!-- 分段编号 -->", "1. **30级**以下"])

    def test_long_terms_retain_label_exactly_once_with_or_without_punctuation(self):
        for tail in ["甲" * 151, ("甲" * 70 + "。") * 3]:
            self.assertEqual("".join(mission.enrich_bd(["加内过程：" + tail])), "**加内过程**：" + tail)
