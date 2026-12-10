#!/usr/bin/env python3
"""提取 优化资源 里的新数据：
1. 天关防御参数.xlsx(3 sheets) -> data/tower-defense.json
2. 【2026五系图鉴大全】5 个 docx 的直属表格行 -> data/pet-stats-2026.json
"""

import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RES = Path("/Users/cheny/play/▲幻灵游侠优化资源▲/▲幻灵游侠优化资源▲")
DATA = ROOT / "docs" / ".vitepress" / "data"

M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def load_xlsx_sheet(z, sheet_xml, shared):
    rows = []
    for row in ET.fromstring(z.read(sheet_xml)).iter(f"{{{M}}}row"):
        cells = {}
        for c in row.iter(f"{{{M}}}c"):
            ref = re.match(r"([A-Z]+)", c.get("r") or "").group(1)
            v = c.find(f"{{{M}}}v")
            cells[ref] = shared[int(v.text)] if (v is not None and c.get("t") == "s" and v.text) else (v.text if v is not None else "")
        rows.append(cells)
    return rows


# ---- 1. 天关防御参数 ----
z = zipfile.ZipFile(RES / "天关防御参数.xlsx")
shared = []
if "xl/sharedStrings.xml" in z.namelist():
    for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(f"{{{M}}}si"):
        shared.append("".join(t.text or "" for t in si.iter(f"{{{M}}}t")))

tower = []
for sheet_xml in sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml", n)):
    rows = load_xlsx_sheet(z, sheet_xml, shared)
    if not rows or not any(rows[0].values()):
        continue
    header = {v: k for k, v in rows[0].items() if v}
    col_floor = next((k for k, v in rows[0].items() if "关数" in (v or "")), None)
    if not col_floor:
        continue
    mode = "兄弟" if any("兄弟" in (r.get(col_floor) or "") for r in rows[1:20]) else ("夫妻" if any("夫妻" in (r.get(col_floor) or "") for r in rows[1:20]) else "普通")
    for r in rows[1:]:
        if not (r.get(col_floor) or "").strip():
            continue
        entry = {"mode": mode}
        for key, col in (("floor", "关数"), ("level", "等级"), ("monster", "怪物"), ("element", "属性")):
            c = next((k for k, v in rows[0].items() if key != "x" and v and col in v), None)
            if c:
                entry[key] = r.get(c, "")
        for key, col in (
            ("maxAtk", "最大攻击"),
            ("defHuman", "人防"),
            ("defEarth", "土系"),
            ("defFire", "火系"),
            ("defWater", "水系"),
            ("defWood", "木系"),
            ("defMetal", "金系"),
            ("agi", "敏"),
        ):
            c = next((k for k, v in rows[0].items() if v and col in v), None)
            if c:
                entry[key] = r.get(c, "")
        tower.append(entry)

(DATA / "tower-defense.json").write_text(json.dumps(tower, ensure_ascii=False, indent=1), "utf-8")
print(f"tower-defense: {len(tower)} rows, modes={set(t['mode'] for t in tower)}")

# ---- 2. 2026 五系图鉴 docx：保持单元格、段落与来源边界 ----
from extract_pet_stats_2026 import generate

generate(RES / "【2026五系图鉴大全】", DATA / "pet-stats-2026.json")
