#!/usr/bin/env python3
"""Record the intrinsic sizes of archived images used by AdvChart."""
import json
import re
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
PATTERN = re.compile(r'<AdvChart\s+img="(/hl-assets/[^"]+)"')


def main():
    paths = {path for page in DOCS.rglob("*.md") for path in PATTERN.findall(page.read_text("utf-8"))}
    sizes = {}
    for path in sorted(paths):
        with Image.open(ROOT / "assets" / path.removeprefix("/hl-assets/")) as image:
            sizes[path] = image.size
    output = DOCS / ".vitepress/data/chart-sizes.json"
    output.write_text(json.dumps(sizes, indent=2, ensure_ascii=False) + "\n", "utf-8")
    print(f"{len(sizes)} archived chart sizes")


if __name__ == "__main__":
    main()
