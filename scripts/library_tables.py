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


def partners_article(lines, pets):
    rows, chests = [], []
    for line in lines:
        record = re.fullmatch(r"第(\d+)关 (\d+)级(\S+?)(?: ([金木水火土])(?:属性)?)?(?: 宝箱)?(?: \((.+?)\))?", line)
        if record:
            floor, level, monster, element, reward = record.groups()
            if reward and reward.startswith("1级"):
                reward = "1级" + pet_link(reward[2:], pets)
            rows.append([floor, level, pet_link(monster, pets), element or "—", reward or "未载", ""])
        elif line.startswith("注意") or line.startswith("(混宠"):
            rows[-1][-1] = line.removeprefix("注意:").strip("()")
        elif chest := re.fullmatch(r"\((.+?)宝箱是(.+)\)", line):
            chests.append([chest[1], pet_link(chest[2], pets)])
        elif line not in ("夫妻天关的怪物及奖励", "天关 怪物等级和名字 怪物属性 宝箱奖励"):
            raise ValueError(f"未识别的夫妻天关原稿行：{line}")
    if [int(row[0]) for row in rows] != list(range(1, 21)) or len(chests) != 5:
        raise ValueError("夫妻天关原稿应有 20 关与 5 处宝箱")
    blocks = []
    for start in (0, 10):
        blocks.extend([f"## 第 {start + 1}–{start + 10} 关",
                       table(["关卡", "原载等级", "守关怪物", "五行", "宝箱奖励", "原稿补充"], rows[start:start + 10])])
    blocks.extend(["## 第 20 关的宝箱位置", table(["位置", "原载内容"], chests)])
    return blocks


def brother_tower_article(lines, pets):
    records, blocks = [], []
    for line in lines:
        record = re.fullmatch(r"(\d+) (.+)", line)
        if record:
            floor, description = record.groups()
            # Only link a whole named monster. Names such as 精灵鼠 are distinct from 精灵.
            description = re.sub(r"[\u4e00-\u9fff]+", lambda m: pet_link(m[0], pets), description)
            records.append([int(floor), description, []])
        elif records:
            records[-1][2].append(line)
        elif not line.startswith("兄弟天关怪物及奖励"):
            raise ValueError(f"未识别的兄弟天关原稿行：{line}")
    if [r[0] for r in records] != list(range(1, 101)):
        raise ValueError("兄弟天关原稿应逐关覆盖 1–100")
    for start in range(0, 100, 20):
        blocks.append(f"## 第 {start + 1}–{start + 20} 关")
        batch = []
        for floor, record, notes in records[start:start + 20]:
            batch.append([floor, record])
            if notes:
                blocks.append(table(["关卡", "怪物与关卡记录"], batch))
                blocks.extend(notes)
                batch = []
        if batch:
            blocks.append(table(["关卡", "怪物与关卡记录"], batch))
    return blocks


def blood_blade_article(lines, other_slug, other_blood):
    """Two independently titled manuscripts share a process but disagree on final HP."""
    first = lines.index("步骤 攻击属性 防御属性")
    second = lines.index("步骤 简单说明 攻击属性 内力属性")
    final = lines.index("步骤 简单说明")
    blocks = [html.escape(line, quote=False) for line in lines[1:first]]
    attack = [re.fullmatch(r"(\d+) ([+-]\d+) ([+-]\d+) (.+)", line) for line in lines[first + 1:second]]
    mana = [re.fullmatch(r"(\d+) (.+?) (\+\d+内)\s*<(.+)>", line) for line in lines[second + 1:final]]
    ending = [re.fullmatch(r"(\d+) (.+)", line) for line in lines[final + 1:]]
    for rows, size in ((attack, 27), (mana, 9), (ending, 4)):
        if any(m is None for m in rows) or [int(m[1]) for m in rows] != list(range(1, size + 1)):
            raise ValueError("金光刀血内刀原稿步骤有变，请核对来源")
    blocks.extend([
        "## 加攻减防",
        table(["步骤", "攻击", "防御", "材料"], [m.groups() for m in attack]),
        "## 加内力",
        table(["步骤", "修行与攻击", "内力", "点位与备注"], [m.groups() for m in mana]),
        "## 加血与成品",
        "\n".join(f"{m[1]}. {html.escape(m[2], quote=False)}" for m in ending),
        f"另一份原稿记作 [+{other_blood} 血、+3969 内](/guide/library/{other_slug})，两份记录的成品血量有差异。",
    ])
    return blocks
