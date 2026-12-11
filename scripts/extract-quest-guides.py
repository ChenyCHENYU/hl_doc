#!/usr/bin/env python3
"""任务攻略板块：优化资源 + 7大宝典 目录下的 txt 攻略 -> docs/quests/*.md"""

import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RES = Path("/Users/cheny/play/▲幻灵游侠优化资源▲/▲幻灵游侠优化资源▲")
BAODIAN = RES / "幻灵7大宝典"
OUT = ROOT / "docs" / "quests"
OUT.mkdir(parents=True, exist_ok=True)

GUIDES = [
    (BAODIAN / "水任务简易步骤.txt", "水属性任务（简易步骤）", "water"),
    (BAODIAN / "火属性任务步骤.txt", "火属性任务（步骤）", "fire"),
    (BAODIAN / "全部飞升简易攻略.txt", "全部飞升简易攻略", "ascend"),
    (RES / "2025【新宠终极规则】.txt", "2025 新宠终极规则", "rules2025"),
    (RES / "进化幻化公式及装备介绍.txt", "进化幻化公式与装备介绍", "formula"),
]



TURN_RE = re.compile(r"===\s*(\d+)转飞升攻略\s*===")
ROUTE_RE = re.compile(r"^([^，。；！？：:]{2,16})[：:]$")
SECTION_RE = re.compile(r"===\s*(.+?)\s*===")
BIGTITLE_RE = re.compile(r"^[■□]+\s*(.+)$")
BRANCH_RE = re.compile(r"^(\d)：(.+?)（(.+?)）$")
CAMP_RE = re.compile(r"^(仙道|魔道)$")
CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩"


def ascend_md(text: str) -> str:
    """全部飞升攻略 -> 状态机结构化 md（分节/阵营/支线卡/门槛/步骤/警示）"""
    out: list[str] = []
    nav: list[str] = []
    sec = 0
    steps: list[str] = []
    warn: list[str] = []
    mode = None  # None | 'quest' | 'warn'

    def flush_steps():
        nonlocal steps
        if steps:
            out.extend(f"{i}. {t}" for i, t in enumerate(steps, 1))
            out.append("")
            steps = []

    def flush_warn():
        nonlocal warn
        if warn:
            out.append("::: warning 注意事项")
            out.extend(f"- {t}" for t in warn)
            out.append(":::")
            out.append("")
            warn = []

    def add_sec(title: str, anchor: str, label: str = None):
        nonlocal sec
        sec += 1
        out.append(f"## {title} {{#{anchor}}}")
        out.append("")
        nav.append(f'<a href="#{anchor}">{label or title}</a>')

    for raw in text.split("\n"):
        t = raw.strip()
        lead_sp = raw[:1] in (" ", "\u3000")
        if not t or set(t) <= {"=", " ", "■", "□"}:
            if set(t) <= {"=", " "} and t.count("=") >= 6:
                continue
            if not t:
                flush_steps()
                flush_warn()
                mode = None if mode != "quest" else mode
                continue
        m = SECTION_RE.search(t)
        if t.count("=") >= 6 and m and re.search(r"[^\s=]", m.group(1)):
            flush_steps(); flush_warn(); mode = None
            name = m.group(1)
            if TURN_RE.search(t):
                n = TURN_RE.search(t).group(1)
                add_sec(f"{n}转 · 飞升攻略", f"turn-{n}", f"{n}转")
            else:
                add_sec(name, f"sec-{sec}")
            continue
        mb = BIGTITLE_RE.match(t)
        if mb:
            flush_steps(); flush_warn(); mode = None
            add_sec(mb.group(1), f"sec-{sec}")
            continue
        if CAMP_RE.match(t):
            flush_steps(); flush_warn(); mode = None
            out.append(f"### {t}五职")
            out.append("")
            continue
        if t[0] in CIRCLED:
            flush_steps()
            out.append(f"- **{t}**")
            continue
        mq = BRANCH_RE.match(t)
        if mq:
            flush_steps(); flush_warn()
            out.append(f"### {mq.group(2)} · {mq.group(3)}")
            out.append("")
            mode = "quest"
            continue
        if re.match(r"^注意事项", t):
            flush_steps()
            mode = "warn"
            continue
        if mode == "warn" and re.match(r"^[一二三四五六七八九十]、", t):
            warn.append(t)
            continue
        if mode == "warn" and not re.match(r"^[一二三四五六七八九十]、", t):
            flush_warn()
            mode = None
        if re.match(r"^(PS|ps|友情提醒)", t):
            flush_steps()
            out.append("::: info 玩家提醒")
            out.append(t)
            out.append(":::")
            out.append("")
            continue
        if mode == "quest":
            if lead_sp and steps:
                steps[-1] += t
                continue
            if t.startswith("如果"):
                out.append(f"**门槛**：{asc_line(t)}")
                out.append("")
                continue
            steps.append(asc_line(t))
            continue
        # 路线行（X飞Y：）
        rm = ROUTE_RE.match(t)
        if rm and ("飞" in t or "条件" in t):
            flush_steps()
            out.append(f"### {rm.group(1)}")
            out.append("")
            continue
        out.append(asc_line(t))
        out.append("")
    flush_steps()
    flush_warn()
    nav_html = '<p class="asc-nav">跳转：' + " ".join(nav) + "</p>"
    body = "\n".join(out)
    body = re.sub(r"\n{3,}", "\n\n", body)
    return nav_html + "\n\n" + body


def asc_line(ln: str) -> str:
    ln = re.sub(r"(\d{2,4}\s*级)", r"**\1**", ln)
    ln = re.sub(r"(忠诚\s*100)", r"**\1**", ln)
    ln = re.sub(r"(满血满内|内力和血全满)", r"**\1**", ln)
    return ln


def enrich(md: str) -> str:
    """长文页面文字精修：PS/注意行归入提示容器，关键数值加粗。"""
    out = []
    tips = []
    in_code = False

    def flush():
        if tips:
            out.append("::: info 玩家提示")
            out.extend(tips)
            out.append(":::")
            tips.clear()

    for ln in md.split("\n"):
        if ln.startswith("```"):
            in_code = not in_code
        if not in_code and re.match(r"^(PS|ps[:：]|注[:：]|提示[:：]|注意)", ln.strip()):
            tips.append(ln.strip())
            continue
        flush()
        if in_code or ln.startswith(("#", "|", "<", ">", "**", "[", ":::", "-", "1.", "2.", "3.")):
            out.append(ln)
            continue
        ln = re.sub(r"(\d{2,4}\s*级)", r"**\1**", ln)
        ln = re.sub(r"(忠诚\s*100)", r"**\1**", ln)
        ln = re.sub(r"((?:水|火|金|木|土)行令\s?\d{0,2})", r"**\1**", ln)
        ln = re.sub(r"(\d{3,6}\s*两)", r"**\1**", ln)
        out.append(ln)
    flush()
    return "\n".join(out)


def to_md(text: str) -> str:
    lines = []
    for raw in text.split("\n"):
        ln = raw.rstrip()
        if not ln.strip():
            lines.append("")
            continue
        if re.match(r"^(一|二|三|四|五|六|七|八|九|十)[、.．]", ln.strip()):
            lines.append(f"## {ln.strip()}")
        elif re.fullmatch(r"[^：]{2,14}[：:]", ln.strip()):
            lines.append(f"### {ln.strip().rstrip('：:')}")
        elif re.match(r"^\d{1,2}[、.．)）]\s*", ln.strip()) and len(ln.strip()) <= 30:
            lines.append(f"### {ln.strip()}")
        else:
            lines.append(ln.strip())
    body = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    return body


STEP_RE = re.compile(r"^(\d{1,2})[.、)）]\s*")
# 术语行：短、无标点顿逗、以冒号结尾（如「1级乒乓鱼：」「超强毒药：」）
NAME_LINE = re.compile(r"^[^：:。，,、；！？\[\]()（）]{1,20}[：:]$")


def parse_flow(text: str) -> dict:
    """任务 txt -> {lead, prep:[{term,text}], steps:[{n,text,note}]}"""
    lines = [ln.rstrip() for ln in text.split("\n")]
    # 找到第一步的位置
    first_step = None
    for i, ln in enumerate(lines):
        if STEP_RE.match(ln.strip()) and int(STEP_RE.match(ln.strip()).group(1)) <= 2:
            first_step = i
            break
    head = lines[: first_step or len(lines)]
    tail = lines[first_step:] if first_step is not None else []

    # 准备区：短名行开启一个块
    lead, prep = [], []
    cur = None
    for ln in head:
        t = ln.strip()
        if not t or set(t) <= {"/"}:
            if cur:
                prep.append(cur)
                cur = None
            continue
        if NAME_LINE.match(t) and not re.search(r"需要|如下", t):
            if cur:
                prep.append(cur)
            cur = {"term": t.rstrip("：:"), "text": ""}
        elif cur:
            cur["text"] += t
        else:
            lead.append(t)
    if cur:
        prep.append(cur)

    # 步骤区：编号行开新步，PS/注 行并入当前步
    steps = []
    for ln in tail:
        t = ln.strip()
        if not t:
            continue
        m = STEP_RE.match(t)
        if m:
            steps.append({"n": int(m.group(1)), "text": t[m.end():], "note": ""})
        elif t.startswith(("PS", "ps", "注", "提示")) and steps:
            steps[-1]["note"] += t
        elif steps:
            steps[-1]["text"] += t
    return {
        "lead": " ".join(lead),
        "prep": [p for p in prep if p["text"] or p["term"]],
        "steps": steps,
    }


def return_guide_md() -> str:
    return """---
title: 回归指引与客户端更新
description: 查幻灵游侠 64 位客户端官方更新安排、旧客户端过渡安排和回归后的资料入口。
---

# 回归指引与客户端更新

## 64 位客户端安排 {#client-update}

2026 年 11 月 11 日的官方公告列出的安排是，重构客户端于 **11 月 19 日例行维护后**随现有客户端自动更新。重构客户端要求 **64 位 Windows**，更新包依赖原客户端资源。公告给旧版安排了更新后 **60 天**的过渡期；备份原目录后，按官方指引更新。 [官方重构公告](https://news.99.com/content/2026-11-11/20261111174607833.shtml)

检查客户端自身显示的版本和官网最新更新说明。这个公告幅度限于客户端重构，游戏玩法或数值的更新请查对应版本公告。 [官网公告](https://hl.99.com/news/gonggao.shtml) · [官方客户端下载页](https://hl.99.com/download/)

## 回来以后先查什么 {#return-checklist}

- 忘了游戏菜单、技能或银行怎么用，从[游戏内宝典](/guide/)查起。
- 准备继续飞升，先核对[当前阶段条件](/quests/ascension)和属性令，再按[火任务](/quests/fire)、[水任务](/quests/water)查材料、坐标和后续步骤。
- 回来先练级或养宠，可以对照[练级地图](/maps/)、[宠物图鉴](/pets/)和[成长计算](/advanced/#pet-growth-calculator)。

遇到更新或登录问题，用官方客服或游戏内「帮助 → 意见反馈」。记下客户端版本、Windows 版本、出错步骤和实际提示。

> 由旧玩家回归笔记和 2026 年官方公告整理。历史游戏界面和条目出处可从[资料源索引](/guide/archive-index)回查。
"""


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--only", choices=[*(slug for _, _, slug in GUIDES), "return"])
args = parser.parse_args()
if args.only in (None, "return"):
    (OUT / "return.md").write_text(return_guide_md(), "utf-8")
    print("return: curated guide and official update reference")

flows = {}
for src, title, slug in GUIDES:
    if args.only and args.only != slug:
        continue
    if not src.exists():
        continue
    text = src.read_bytes().decode("gbk", "replace")
    extra = ""
    if slug == "ascend":
        extra = '\n> 本文保留旧稿的 120 级记录。另一份玩家整理写为 301 级，适用区服和日期待核对。 [一转条件对照](/quests/ascension#asc-stage-turn1)\n'
    if slug == "fire":
        extra = '\n## 火属性任务流程图 {#fire-chart}\n\n<AdvChart img="/hl-assets/hl/charts/fire-quest.jpg" title="火属性任务流程图" />\n'
    body_md = to_md(text)
    if slug == "ascend":
        body_md = ascend_md(text)
    if slug in ("water", "fire"):
        flows[slug] = {"title": title, **parse_flow(text)}
        component_name = "FireQuestGuide" if slug == "fire" else "QuestFlow"
        component = f"<{component_name} />" if slug == "fire" else '<QuestFlow flow="water" />'
        source = "> 来源：《▲幻灵游侠优化资源▲》玩家资料包，原文GBK文本整理。\n\n"
        opening = ""
        page_title = title + " - 幻灵宝典任务攻略"
        description = ""
        if slug == "water":
            page_title = "水属性任务"
            description = "\ndescription: 查 24 枚水行令的获取步骤、交付材料和碧水令支线。"
            opening = (
                "按顺序收集 24 枚水行令，再完成霸王令支线取得碧水令。"
                "途中需要交付苦行龟、超强毒药和兽玉。\n\n"
            )
        # The collapsed transcript should not contribute entries to the main page outline.
        body_md = re.sub(r"^#{2,3} (.+)$", r"**\1**", body_md, flags=re.M)
        md = (
            f"---\ntitle: {page_title}{description}\n---\n\n"
            f'<script setup>\nimport {component_name} from "../.vitepress/theme/components/{component_name}.vue";\n</script>\n\n'
            + f"# {'火属性任务' if slug == 'fire' else '水属性任务'}\n\n"
            + opening
            + f"{component}\n"
            + extra
            + "\n<details>\n<summary>原文参考（纯文本）</summary>\n\n"
            + source
            + body_md
            + "\n</details>\n"
            + f'\n<TopicRelated cat="任务攻略" topic="{title}" />\n'
        )
    else:
        aside = "\naside: false" if slug in ("return", "rules2025") else ""
        md = (
            f"---\ntitle: {title} - 幻灵宝典任务攻略{aside}\n---\n\n"
            f"# {title}\n\n"
            f'<TopicHeader cat="任务攻略" src="{src.name}" />\n\n'
            f"> 来源：《▲幻灵游侠优化资源▲》玩家资料包，原文GBK文本整理。\n\n"
            + (body_md if slug == "ascend" else enrich(body_md))
            + extra
            + f'\n<TopicRelated cat="任务攻略" topic="{title}" />\n' 
        )
    (OUT / f"{slug}.md").write_text(md, "utf-8")
    print(f"{slug}: {len(text)} chars")

if flows:
    flow_path = ROOT / "docs" / ".vitepress" / "data" / "quest-flows.json"
    if args.only and flow_path.exists():
        flows = {**json.loads(flow_path.read_text("utf-8")), **flows}
    flow_path.write_text(
        json.dumps(flows, ensure_ascii=False, indent=1), "utf-8"
    )
    print("quest-flows.json:", {k: (len(v["prep"]), len(v["steps"])) for k, v in flows.items()})

# 栏目首页由编辑维护，抽取仅重建来源正文。
