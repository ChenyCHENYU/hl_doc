#!/usr/bin/env python3
"""Extract the historical tower workbook from a converted .xlsx copy."""

import argparse
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parent.parent
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
BASE = dict(zip("ABCD", ("floor", "level", "monster", "element")))
DEFENCE = {**BASE, **dict(zip("EFGHIJK", ("maxAtk", "defHuman", "defEarth", "defFire", "defWater", "defWood", "defMetal")))}
DAMAGE = {**BASE, **dict(zip("EFGIJ", ("ordinary", "goldScale", "ordinaryWithBonus", "maximum", "halfMaximum")))}


def extract_rows(workbook, index, shared, schema):
    sheet = ET.fromstring(workbook.read(f"xl/worksheets/sheet{index}.xml"))
    rows = []
    for row in sheet.findall(".//m:row", NS):
        cells = {}
        for cell in row.findall("m:c", NS):
            address = cell.attrib["r"]
            col = re.match(r"[A-Z]+", address)[0]
            if col not in schema:
                continue
            value = cell.findtext("m:v", default="", namespaces=NS)
            if cell.get("t") == "s" and value:
                value = shared[int(value)]
            cells[schema[col]] = value.strip()
        if cells.get("floor", "").isdigit():
            rows.append(cells)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xlsx", type=Path, help="A converted copy of 2016最新天关怪物攻击数据.xls")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/.vitepress/data/tower-2016.json")
    args = parser.parse_args()
    with ZipFile(args.xlsx) as workbook:
        shared = [
            "".join(t.text or "" for t in item.findall(".//m:t", NS))
            for item in ET.fromstring(workbook.read("xl/sharedStrings.xml")).findall("m:si", NS)
        ]
        defence = extract_rows(workbook, 1, shared, DEFENCE)
        if defence != extract_rows(workbook, 2, shared, DEFENCE):
            raise ValueError("Sheet1 and Sheet2 now differ; verify the versions before merging")
        damage = extract_rows(workbook, 3, shared, DAMAGE)
        if not defence or [row["floor"] for row in defence] != [row["floor"] for row in damage]:
            raise ValueError("Unexpected worksheet structure")
    data = {"defence": defence, "damage": damage}
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"2016 tower: {len(defence)} defence rows, {len(damage)} damage rows")


if __name__ == "__main__":
    main()
