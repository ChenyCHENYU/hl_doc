#!/usr/bin/env python3
"""Build transparent pet display assets from archived originals using Pillow."""
from collections import deque
from hashlib import sha256
import json
from pathlib import Path
from io import BytesIO

from PIL import Image, ImageChops, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "docs/.vitepress/data"
ASSETS = ROOT / "assets"
# For the three colored-background portraits, use the traced silhouettes.
COLORED_MATTES = {
    "d1c06cae958.png": (  # 鬼甲
        (75.6, 65.5), (66.4, 65.5), (56.3, 70.6), (42.0, 70.6), (31.1, 67.2),
        (16.0, 68.1), (15.1, 65.5), (7.6, 63.0), (6.7, 59.7), (12.6, 56.3),
        (7.6, 53.8), (6.7, 49.6), (10.1, 42.0), (13.4, 39.5), (13.4, 25.2),
        (22.7, 29.4), (23.5, 37.0), (38.7, 28.6), (53.8, 27.7), (68.9, 40.3),
        (68.9, 42.9), (75.6, 50.4), (87.4, 56.3), (95.0, 56.3), (94.1, 60.5),
        (83.2, 60.5), (67.2, 54.6), (72.3, 58.8), (95.0, 63.9), (95.0, 67.2),
    ),
    "da758225afd.jpeg": (  # 龙卷天狼
        (8.6, 65.7), (21.0, 64.2), (29.5, 67.2), (29.5, 61.3), (18.1, 54.0),
        (18.1, 51.1), (20.0, 46.7), (40.0, 43.1), (40.0, 40.9), (27.6, 35.8),
        (26.7, 33.6), (15.2, 40.1), (14.3, 43.8), (12.4, 40.9), (10.5, 43.1),
        (9.5, 41.6), (5.7, 43.1), (4.8, 39.4), (7.6, 33.6), (15.2, 32.8),
        (23.8, 27.0), (15.2, 26.3), (10.5, 27.7), (5.7, 24.8), (10.5, 18.2),
        (9.5, 13.1), (14.3, 14.6), (9.5, 8.0), (19.0, 11.7), (30.5, 8.0),
        (35.2, 2.9), (35.2, 7.3), (47.6, 3.6), (46.7, 5.8), (41.9, 7.3),
        (47.6, 6.6), (47.6, 8.0), (39.0, 10.9), (39.0, 12.4), (45.7, 13.9),
        (52.4, 18.2), (65.7, 20.4), (65.7, 21.9), (57.1, 21.9), (70.5, 24.1),
        (52.4, 24.1), (53.3, 26.3), (51.4, 26.3), (47.6, 23.4), (52.4, 35.0),
        (61.0, 43.1), (58.1, 51.1), (73.3, 48.9), (77.1, 50.4), (79.0, 54.7),
        (75.2, 59.1), (74.3, 66.4), (70.5, 70.1), (82.9, 74.5), (83.8, 76.6),
        (79.0, 79.6), (73.3, 78.8), (73.3, 81.8), (67.6, 82.5), (78.1, 83.2),
        (78.1, 85.4), (59.0, 86.9), (62.9, 87.6), (64.8, 90.5), (71.4, 91.2),
        (67.6, 94.2), (57.1, 94.2), (34.3, 88.3), (19.0, 90.5), (11.4, 86.9),
        (13.3, 85.4), (12.4, 81.0), (14.3, 78.1), (24.8, 75.9), (26.7, 71.5),
        (9.5, 70.8), (6.7, 68.6),
    ),
    "d6ffa842f40.png": (  # 赤阳龙
        (10.9, 75.4), (3.9, 73.7), (3.1, 69.5), (16.3, 66.1), (22.5, 67.8),
        (22.5, 65.3), (24.8, 65.3), (24.8, 61.0), (32.6, 55.9), (32.6, 51.7),
        (27.9, 51.7), (27.1, 55.1), (24.8, 53.4), (22.5, 55.9), (21.7, 51.7),
        (30.2, 47.5), (23.3, 44.9), (16.3, 44.9), (17.1, 47.5), (15.5, 48.3),
        (2.3, 45.8), (1.6, 39.0), (3.1, 39.0), (4.7, 33.9), (25.6, 30.5),
        (23.3, 34.7), (30.2, 32.2), (28.7, 36.4), (31.8, 33.9), (36.4, 33.9),
        (34.1, 37.3), (41.9, 35.6), (40.3, 38.1), (47.3, 38.1), (55.0, 42.4),
        (58.9, 41.5), (58.9, 44.1), (86.8, 51.7), (86.8, 55.1), (56.6, 54.2),
        (56.6, 59.3), (53.5, 62.7), (53.5, 64.4), (62.0, 68.6), (86.8, 72.9),
        (86.8, 76.3), (69.0, 73.7), (59.7, 73.7), (55.0, 77.1),
    ),
}
PALE_CORNER_MATTES = {
    "b1aed31893.png", "fd6517d9f4.png", "f73827dfb4.png",
    "196fcadad5.jpeg", "447df079a0.jpeg", "4038a05ebd.jpeg",
}
# In these portraits the pet or its cast shadow divides the paper into islands.
# Protect their light details before clearing the islands.
PAPER_ISLAND_IDS = {17, 18, 19, 26, 27, 28, 49, 51, 55, 84, 92, 93, 94, 187, 277, 279, 280, 281, 286, 299, 300, 301, 302, 303, 304, 322}
PALE_SUBJECTS = {
    "893901c3fb.png": [(16, 34), (25, 43), (34, 50), (52, 58), (72, 55), (94, 65), (74, 68), (62, 66), (57, 72), (53, 68), (42, 67), (38, 74), (32, 69), (26, 63), (23, 55)],
    "1d3e7dfdf8.jpeg": [(35, 45), (51, 39), (65, 41), (70, 52), (67, 65), (60, 72), (38, 77), (24, 73), (23, 65)],
    "dd4110bc45.jpeg": [(33, 60), (36, 44), (36, 37), (43, 45), (48, 35), (53, 41), (56, 35), (56, 51), (66, 44), (61, 54), (54, 58), (55, 66), (48, 69), (45, 75), (40, 68), (31, 68)],
    "44ccaf95a3.jpeg": [(38, 35), (40, 23), (44, 15), (46, 29), (56, 17), (59, 29), (67, 25), (64, 34), (74, 34), (62, 40), (68, 51), (60, 49), (59, 57), (51, 57), (48, 66), (38, 58)],
}
TEXTURED_MATTES = {"b1aed31893.png", "69550d2dd5.png"}
DETACHED_SHADOW_FRAMES = {"893901c3fb.png", "24a2587f26.png", "41b80df338.png"}


def neighbors(x, y, width, height):
    for dx, dy in ((0, -1), (-1, 0), (1, 0), (0, 1)):
        xx, yy = x + dx, y + dy
        if 0 <= xx < width and 0 <= yy < height:
            yield xx, yy


def paper_neighbors(x, y, width, height):
    for yy in range(max(0, y - 1), min(height, y + 2)):
        for xx in range(max(0, x - 1), min(width, x + 2)):
            if (xx, yy) != (x, y):
                yield xx, yy


def remove_isolated_pixels(image):
    width, height = image.size
    pixels = image.load()
    remaining = {(x, y) for y in range(height) for x in range(width) if pixels[x, y][3]}
    while remaining:
        point = remaining.pop()
        component = [point]
        for x, y in component:
            for yy in range(max(0, y - 1), min(height, y + 2)):
                for xx in range(max(0, x - 1), min(width, x + 2)):
                    neighbor = (xx, yy)
                    if neighbor in remaining:
                        remaining.remove(neighbor)
                        component.append(neighbor)
        if len(component) <= 3:
            for point in component:
                pixels[point] = (0, 0, 0, 0)


def remove_colored_matte(image, outline):
    width, height = image.size
    scale = 3
    mask = Image.new("L", (width * scale, height * scale), 0)
    points = [(round(x * width * scale / 100), round(y * height * scale / 100)) for x, y in outline]
    ImageDraw.Draw(mask).polygon(points, fill=255)
    image.putalpha(ImageChops.multiply(image.getchannel("A"), mask.resize(image.size, Image.Resampling.LANCZOS)))


def de_matte(original, filename, remove_paper_islands=False):
    width, height = original.size
    pixels = original.load()
    result = original.copy()
    out = result.load()
    # For opaque originals remove the near-white paper connected to the outside.
    # Isolated light areas in the pet stay opaque.
    if filename in COLORED_MATTES:
        remove_colored_matte(result, COLORED_MATTES[filename])
    elif original.getchannel("A").getextrema()[0] == 255:
        corners = [(0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1)]
        threshold = 228
        if filename in PALE_CORNER_MATTES:
            # Some archived scans have an off-white corner from a cast shadow
            # or JPEG compression. Match the pale, low-chroma paper.
            threshold = 212
        if filename in TEXTURED_MATTES:
            threshold = 204
        protection = Image.new("1", original.size)
        if filename in PALE_SUBJECTS:
            ImageDraw.Draw(protection).polygon(PALE_SUBJECTS[filename], fill=1)
        protected = protection.load()

        def is_paper(point):
            r, g, b, _ = pixels[point]
            return not protected[point] and min(r, g, b) >= threshold and max(r, g, b) - min(r, g, b) <= 20

        seeds = [point for point in corners if is_paper(point)]
        if not seeds:
            raise ValueError(f"No recognised paper corners in {filename}")
        queue = deque(seeds)
        seen = set(seeds)
        while queue:
            x, y = queue.popleft()
            out[x, y] = (0, 0, 0, 0)
            for point in paper_neighbors(x, y, width, height):
                if point not in seen and is_paper(point):
                    seen.add(point)
                    queue.append(point)
        if remove_paper_islands:
            for y in range(height):
                for x in range(width):
                    if is_paper((x, y)):
                        out[x, y] = (0, 0, 0, 0)

    if filename in DETACHED_SHADOW_FRAMES:
        ImageDraw.Draw(result).rectangle((0, 84, width, height), fill=(0, 0, 0, 0))
    mask = result.getchannel("A")
    for y in range(height):
        for x in range(width):
            r, g, b, alpha = out[x, y]
            if alpha == 0 or min(r, g, b) < 112:
                continue
            adjacent = sum(mask.getpixel(point) == 0 for point in neighbors(x, y, width, height))
            if not adjacent:
                continue
            # Unblend white matte at the immediate silhouette. Keep bright
            # interiors and partial alpha present in the source untouched.
            if alpha == 255:
                white = min(r, g, b)
                opacity = max(0.14, 1 - ((white - 112) / 143) ** 1.25 * (0.65 if adjacent == 1 else 0.9))
                out[x, y] = tuple(max(0, round((channel - 255 * (1 - opacity)) / opacity)) for channel in (r, g, b)) + (round(255 * opacity),)

    remove_isolated_pixels(result)
    bounds = result.getbbox()
    if not bounds:
        raise ValueError("No subject left after removing the background")
    cropped = result.crop(bounds)
    alpha_min, alpha_max = cropped.getchannel("A").getextrema()
    if alpha_min > 0 or alpha_max < 128:
        raise ValueError(f"Expected a transparent background and a visible pet in {filename}")
    return cropped


def main():
    pets = json.loads((DATA / "pet-codex.json").read_text())
    originals = {}
    for pet in pets:
        if pet["image"]:
            key = pet["image"]["ossKey"]
            originals[key] = originals.get(key, False) or pet["id"] in PAPER_ISLAND_IDS
    cutouts = {}
    for key in sorted(originals):
        with Image.open(ASSETS / key) as image:
            cutout = de_matte(image.convert("RGBA"), Path(key).name, originals[key])
        buffer = BytesIO()
        cutout.save(buffer, "PNG", optimize=True)
        body = buffer.getvalue()
        target = f"hl/pets/cutouts/{sha256(body).hexdigest()[:16]}.png"
        (ASSETS / target).parent.mkdir(parents=True, exist_ok=True)
        (ASSETS / target).write_bytes(body)
        cutouts[key] = target
    (DATA / "pet-cutouts.json").write_text(json.dumps(cutouts, indent=2) + "\n")
    print(f"{len(cutouts)} transparent pet images")


if __name__ == "__main__":
    main()
