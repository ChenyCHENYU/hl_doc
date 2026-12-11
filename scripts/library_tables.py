"""Read selected tabular articles using the original HTML row breaks."""

import html
import re


def article_lines(source):
    body = re.search(r"<body\b[^>]*>(.*?)</body>", source, re.I | re.S).group(1)
    parts = re.split(r"</?(?:br|p|div)\b[^>]*>", body, flags=re.I)
    lines = [html.unescape(re.sub(r"<[^>]*>", "", part)) for part in parts]
    return [" ".join(line.split()) for line in lines if line.strip()]


def table(headers, rows):
    def line(cells):
        return "| " + " | ".join(str(cell).replace("|", "\\|") for cell in cells) + " |"
    return "\n".join([line(headers), line(["---"] * len(headers)), *(line(row) for row in rows)])


def pet_link(name, pets):
    return f"[{name}](/pets/{pets[name]})" if name in pets else name


def solo_tower(lines):
    rows = []
    for line in lines:
        match = re.fullmatch(r"(\d+) (\d+) (.+?)(?:\s*\(\s*(.+?)\s*\))?", line)
        if not match:
            continue
        floor, level, lineup, note = match.groups()
        monsters = lineup.split()
        element = monsters.pop() if monsters[-1] in ("金", "木", "水", "火", "土") else ""
        rows.append(dict(floor=int(floor), level=int(level), monsters=monsters, element=element, note=note or ""))
    if [row["floor"] for row in rows] != list(range(1, 101)):
        raise ValueError("百层天关原稿必须逐关覆盖 1–100")
    return rows


def tower_article(rows, pets):
    blocks = ["按原版《幻灵玩家宝典》逐关整理。等级、怪物名和关卡备注均沿用原稿。"
              "另可查[防御参数表](/monsters/defence)和[2016 年实测伤害](/monsters/archive-2016?tab=damage#历史原表)。"]
    for start in range(0, len(rows), 20):
        blocks.append(f"## 第 {start + 1}–{start + 20} 关 {{#floors-{start + 1}-{start + 20}}}")
        if start == 80:
            blocks.append("原稿从第 81 关起记为三战过一关。第 90 关只写了奔雷狒，第 94 关的「黑漆龙」沿用原字。")
        cells = []
        for row in rows[start:start + 20]:
            no = row["floor"]
            names = "、".join(pet_link(name, pets) for name in row["monsters"])
            cells.append([f'<span id="tower-floor-{no}">{no}</span>', row["level"], names,
                          row["element"] or "—", row["note"] or "—"])
        blocks.append(table(["关卡", "等级", "守关怪物", "原载五行", "玩家备注"], cells))
    return blocks


def defence_article(lines, pets):
    rows = []
    prose = []
    for line in lines[1:]:
        match = re.fullmatch(r"(\d+) (\d+)\s*([^ ]+) ([金木水火土]) (\d+\+) (\d+\+)(?: (.*))?", line)
        if match:
            floor, level, name, element, defence, agility, credit = match.groups()
            rows.append([floor, level, pet_link(name, pets), element, defence, agility])
            if credit:
                prose.append(f"第 {floor} 关 · {credit}")
        elif not line.startswith("关数"):
            prose.append(line)
    if [int(row[0]) for row in rows] != list(range(61, 81)):
        raise ValueError("天关人防与人敏原稿的行结构已改变")
    return [table(["关卡", "等级", "怪物", "五行", "人防", "人敏"], rows), *prose]


def forging_article(lines):
    blocks, rows = [], []
    for line in lines[1:]:
        match = re.fullmatch(r"(\d+) ([+-]\d+) ([+-]\d+) (.+)", line)
        if match:
            rows.append(match.groups())
            continue
        if rows:
            blocks.append(table(["步骤", "攻击", "防御", "材料"], rows))
            rows = []
        if line and not line.startswith("步骤") and not re.fullmatch("-+", line):
            blocks.append(html.escape(line, quote=False))
    if rows:
        blocks.append(table(["步骤", "攻击", "防御", "材料"], rows))
    return blocks


def bilingual_article(lines, pets):
    blocks, rows, headers = [], [], []
    for line in lines[1:]:
        if re.fullmatch(r"[金木水火土]系（[A-Z]+）|部分物品中英文对照", line):
            if rows:
                blocks.append(table(headers, rows))
            blocks.append(f"## {line}")
            rows = []
            continue
        if line.startswith("中文名称"):
            headers = ["序号", "宠物", "英文名称", "原稿获取记录"]
        elif line.startswith("物品名称"):
            headers = ["物品", "英文名称", "制作者", "备注"]
        elif headers and headers[0] == "序号":
            match = re.fullmatch(r"(\d+) (\S+) ([A-Za-z0-9~'-]+)\s*(.*)", line)
            if not match:
                raise ValueError(f"宠物对照原稿行需要核对: {line}")
            number, name, english, note = match.groups()
            rows.append([number, pet_link(name, pets), english, note or "—"])
        elif headers:
            cells = [part.strip() or "—" for part in re.split("—{2,}", line, maxsplit=3)]
            rows.append(cells + ["—"] * (4 - len(cells)))
    if rows:
        blocks.append(table(headers, rows))
    return ["本篇保留美服旧稿的英文名称和获取记录。查灵石重塑请见[重塑价格表](/pets/prices)。", *blocks]
