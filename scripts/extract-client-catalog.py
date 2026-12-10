#!/usr/bin/env python3
"""Build a public game-data catalog from explicitly named archive files."""

import argparse
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


def parse_ini(path):
    sections = {}
    section = None
    for line in path.read_text(encoding="gb18030").splitlines():
        line = line.strip()
        heading = re.fullmatch(r"\[([^\]]+)\]", line)
        if heading:
            section = sections.setdefault(heading[1], {})
        elif section is not None and not line.startswith((";", "#")) and "=" in line:
            key, _, value = line.partition("=")
            section[key.strip().lower()] = value.strip()
    return sections


def require_unique(rows, group):
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError(f"Duplicate {group} ID")


def build_catalog(play):
    client = play / "幻灵游侠2.5（快速端）" / "幻灵游侠2.5（快速端）" / "ini"
    equipment = []
    attributes = {
        "cost": "cost",
        "level": "levelrequired",
        "attack": "attack",
        "defence": "defence",
        "dexterity": "dexterity",
        "life": "life",
        "power": "power",
        "category": "itemsort",
    }
    for title, item in parse_ini(client / "item.ini").items():
        match = re.fullmatch(r"id(\d+)", title, flags=re.I)
        if not match:
            continue
        qualities = {
            key: int(item[field]) for key, field in {
                "poison": "antipoison",
                "freeze": "antifreeze",
                "sleep": "antisleep",
                "chaos": "antichaos",
            }.items() if item.get(field) and int(item[field]) != 0
        }
        equipment.append({
            "id": int(match[1]),
            "name": item["name"],
            **{key: int(item[field]) for key, field in attributes.items()},
            "qualities": qualities,
        })
    require_unique(equipment, "item")
    item_ids = {item["id"] for item in equipment}

    shops = []
    for title, shop in parse_ini(client / "Shop.ini").items():
        match = re.fullmatch(r"(.*?)MAPID(\d+)", title, flags=re.I)
        if not match:
            continue
        count = int(shop["count"])
        sold = [int(shop[f"idtype{i}"]) for i in range(count)]
        reserve = [
            int(value) for key, value in shop.items()
            if (slot := re.fullmatch(r"idtype(\d+)", key)) and int(slot[1]) >= count
        ]
        if any(item not in item_ids for item in [*sold, *reserve]):
            raise ValueError(f"Unknown item reference in {title}")
        shops.append({"id": int(match[2]), "name": match[1], "items": sold, "extraItems": reserve})
    require_unique(shops, "shop map")

    # Read only the historical map and NPC reference tables. Map Node rows
    # contain travel targets and cannot supply NPC coordinates.
    map_source = play / "西瓜" / "西瓜" / "西瓜" / "MAPCODE.ini"
    sections = parse_ini(map_source)
    zones = sections["zone"]
    maps = [
        {"id": int(entry["id"]), "name": entry["name"], "region": zones.get("zone" + entry["zone"], "未分类")}
        for title, entry in sections.items()
        if re.fullmatch(r"map\d+", title, flags=re.I)
    ]
    require_unique(maps, "historical map")

    npc_source = play / "云机小精灵" / "云机小精灵" / "data" / "NpcCode.txt"
    npcs = []
    seen = set()
    for line in npc_source.read_text(encoding="gb18030").splitlines():
        match = re.fullmatch(r"(.+)-(\d+)=(\d+)", line.strip())
        if not match:
            continue
        record = (int(match[3]), match[1], int(match[2]))
        if record not in seen:
            npcs.append(dict(zip(("id", "name", "mapId"), record)))
            seen.add(record)

    catalog = {"equipment": equipment, "shops": shops, "maps": maps, "npcs": npcs}
    if not all(catalog.values()):
        raise ValueError("At least one source table was empty")
    return catalog


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--play", type=Path, default=Path.home() / "play")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/.vitepress/data/client-catalog.json")
    args = parser.parse_args()
    catalog = build_catalog(args.play)
    blocks = []
    for name, rows in catalog.items():
        entries = ",\n".join("    " + json.dumps(row, ensure_ascii=False, separators=(",", ":")) for row in rows)
        blocks.append(f'  "{name}": [\n{entries}\n  ]')
    args.output.write_text("{\n" + ",\n".join(blocks) + "\n}\n", encoding="utf-8")
    print(" · ".join(f"{name}: {len(rows)}" for name, rows in catalog.items()))


if __name__ == "__main__":
    main()
