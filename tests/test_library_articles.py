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

    def test_numbered_recipe_variants_remain_distinct(self):
        self.assertNotEqual(mission.norm_title("七夕武器（做法1）"), mission.norm_title("七夕武器（做法2）"))
        self.assertNotEqual(mission.norm_title("300级 +222攻击 -666血"), mission.norm_title("300级 +235攻击 -705血"))

    def test_published_recipe_addresses_and_conflicting_end_values(self):
        import json
        docs = scripts.parent / "docs"
        manifest = json.loads((scripts / "mission-article-ids.json").read_text())
        index = json.loads((docs / ".vitepress/data/library.json").read_text())
        self.assertEqual(manifest, {e["title"]: e["slug"] for e in index if e["slug"].startswith("bd-")})
        for slug, hp, alternate in [("lib-053", 4602, "bd-345"), ("bd-345", 4611, "lib-053")]:
            body = (docs / f"guide/library/{slug}.md").read_text()
            self.assertIn(f"3. 连砸41个极限头饰、得到：+{hp}血", body)
            self.assertIn(f"(/guide/library/{alternate})", body)
            self.assertEqual(body.count("| 27 |"), 1)

    def test_archived_group_tower_floors_and_original_step_context(self):
        import re
        library = scripts.parent / "docs/guide/library"
        for slug, floors in (("bd-028", 20), ("bd-030", 100), ("bd-283", 100)):
            content = (library / f"{slug}.md").read_text()
            self.assertEqual([int(n) for n in re.findall(r"^\| (\d+) \|", content, re.M)], list(range(1, floors + 1)))
            self.assertNotIn("[精灵](/pets/231)鼠", content)
        self.assertEqual(re.findall(r"\{#hidden-(\d+)\}", (library / "lib-100.md").read_text()), ["55", "63", "70", "76", "80"])
        self.assertIn("在猎人洞窟里(14,33)", (library / "lib-137.md").read_text())
