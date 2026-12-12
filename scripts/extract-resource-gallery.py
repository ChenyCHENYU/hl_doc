#!/usr/bin/env python3
"""优化资源 -> 站点资产：
1. 图表图片 -> assets/hl/charts/（养成进阶·玩法图表）
2. 高清壁纸 -> assets/hl/gallery/（资源库画廊）
3. 全目录编目 -> data/resource-catalog.json（资源库页渲染）
"""

import argparse
from hashlib import sha256
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RES = Path("/Users/cheny/play/▲幻灵游侠优化资源▲/▲幻灵游侠优化资源▲")
ASSETS = ROOT / "assets" / "hl"
DATA = ROOT / "docs" / ".vitepress" / "data"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--skip-charts", action="store_true", help="Refresh the gallery and catalog without copying source charts")
args = parser.parse_args()

CHARTS = [
    ("宠物进化表2026.png", "pet-evolution-2026.jpg", "宠物进化表（2026 版）"),
    ("招系数排名.png", "zhao-coeff-rank.jpg", "武功招式系数排名"),
    ("开荒装备.png", "kaikuang-gear.jpg", "开荒装备指南"),
    ("乾坤五行炉.png", "qiankun-furnace.jpg", "乾坤五行炉（五行炼化）"),
    ("八卦炉.jpg", "bagua-furnace.jpg", "八卦炉"),
    ("火任务.jpg", "fire-quest.jpg", "火属性任务流程图"),
]

gallery_files = []
GALLERY_SRC = RES / "幻灵高清壁纸"
gallery_out = ASSETS / "gallery"
gallery_out.mkdir(parents=True, exist_ok=True)
gallery_map = DATA / "gallery.json"
existing_gallery = json.loads(gallery_map.read_text("utf-8")) if gallery_map.is_file() else []
existing_by_title = {entry["title"]: entry["file"] for entry in existing_gallery}
GALLERY_LABELS = {
    "2026": "2026 · 云山侠客",
    "downloaded-image": "海岸角色群像",
    "downloaded-image (1)": "云山双侠",
    "downloaded-image (2)": "林间古树",
    "downloaded-image (3)": "喷泉庭院",
    "downloaded-image (4)": "椰树海岸",
    "downloaded-image (5)": "花瓣与绿宠",
    "downloaded-image (6)": "水上城镇",
    "downloaded-image (7)": "蓝天仙子",
    "downloaded-image (8)": "绿野萌宠",
    "downloaded-image (9)": "草原与河湾",
    "downloaded-image (10)": "游侠角色合影",
    "downloaded-image (11)": "蓝底绿宠",
    "downloaded-image (12)": "绿底飞鸟",
    "downloaded-image (13)": "蓝白宠物图案",
    "downloaded-image (14)": "橙色节日插画",
    "downloaded-image (15)": "群岛全景",
    "downloaded-image (16)": "红帽飞行少女",
    "downloaded-image (17)": "蓝色巫师宠物",
    "downloaded-image (18)": "黄色梦乡宠物",
}


def add_gallery_image(src, title, slug):
    body = src.read_bytes()
    digest = sha256(body).hexdigest()[:10]
    key = existing_by_title.get(title)
    if not key or not (ROOT / "assets" / key).is_file() or (ROOT / "assets" / key).read_bytes() != body:
        key = f"hl/gallery/{slug}-{digest}{src.suffix.lower()}"
    shutil.copy2(src, ROOT / "assets" / key)
    gallery_files.append({"file": key, "title": title, "label": GALLERY_LABELS.get(title, title)})


for f in sorted(GALLERY_SRC.iterdir()):
    if f.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"):
        add_gallery_image(f, f.stem, f.stem)

for source, title, slug in [
    ("四色排骨.png", "四色排骨 · 宠物进化截图", "skeleton-warrior-evolution"),
    ("女角色.png", "女角色 · 玩家制作插画", "player-character-illustration"),
]:
    path = RES / source
    if path.is_file():
        add_gallery_image(path, title, slug)

gallery_map.write_text(json.dumps(gallery_files, ensure_ascii=False, indent=1), "utf-8")

charts_out = ASSETS / "charts"
charts_data = []
if not args.skip_charts:
    charts_out.mkdir(parents=True, exist_ok=True)
    for src, dst, title in CHARTS:
        if (RES / src).exists():
            shutil.copy2(RES / src, charts_out / dst)
            charts_data.append({"img": f"/hl-assets/hl/charts/{dst}", "title": title})

skin_dir = RES / "幻灵游侠界面皮肤" / "GUI" / "Skins"
skin_samples = []
for skin in sorted(skin_dir.iterdir()) if skin_dir.is_dir() else []:
    button = skin / "chat-1.jpg"
    if not button.is_file():
        continue
    digest = sha256(button.read_bytes()).hexdigest()[:10]
    key = f"hl/skins/chat-{digest}.jpg"
    target = ROOT / "assets" / key
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(button, target)
    skin_samples.append({"name": skin.name, "file": key})
(DATA / "skin-samples.json").write_text(json.dumps(skin_samples, ensure_ascii=False, indent=1) + "\n", "utf-8")

stats_audit = json.loads((DATA / "pet-stats-2026-audit.json").read_text("utf-8"))
library = json.loads((DATA / "library.json").read_text("utf-8"))
base_articles = sum(entry["slug"].startswith("lib-") for entry in library)

CATALOG = [
    ("幻灵7大宝典/", "宝典合集", "已上线", f"玩家文库 {len(library)} 篇，其中《幻灵玩家宝典》{base_articles} 篇、六份资料包 {len(library) - base_articles} 篇。"),
    ("【2026五系图鉴大全】/", "图鉴数据", "已上线", f"五份原稿共 {stats_audit['entries']} 条，{stats_audit['byStatus']['source_parsed']} 条完整解析、{stats_audit['byStatus']['needs_review']} 条待核。可逐行查阅。"),
    ("天关防御参数.xlsx", "数据表格", "已上线", "编号 1–81 关，另有铜人殿，共 82 条记录。编号关卡的攻防参考数值记录至第 78 关。"),
    ("重塑宠物价格.xlsx", "数据表格", "已上线", "两份价格表的有效记录已核对，按幻兽名或五行查灵石与历史折算。"),
    ("宠物进化表2026.png", "图表", "已上线", "玩法图表页"),
    ("招系数排名.png", "图表", "已上线", "玩法图表页"),
    ("开荒装备.png", "图表", "已上线", "玩法图表页"),
    ("乾坤五行炉.png / 八卦炉.jpg", "图表", "已上线", "玩法图表页"),
    ("火任务.jpg", "图表", "已上线", "任务攻略·火属性任务"),
    ("水任务、火属性任务、全部飞升、新宠终极规则、公式及回归文稿", "攻略文档", "已上线", "任务攻略栏目；旧宝典中的木任务另有神木令速查。"),
    ("进化幻化公式及装备介绍.txt", "攻略文档", "已上线", "任务攻略栏目"),
    ("幻灵高清壁纸/", "壁纸画廊", "已上线", f"资源库画廊 {len(gallery_files)} 张"),
    ("好视力战斗地图（4）/", "游戏美化", "仅编目", "7 份战斗背景配置和 1 份说明，供核对资料版本。"),
    ("幻灵游侠界面皮肤/", "游戏美化", "已上线", "12 套皮肤的原始聊天按钮纹样可在资源库查阅。"),
    ("原始战斗背景/", "游戏美化", "仅编目", "原始战斗背景配置"),
    ("绝版新宠补丁 / 绝版免动作宠怪补丁（1）（2）（3）", "游戏补丁", "仅编目", "绝版宠物/免动作外观补丁，不提供下载"),
    ("字体包/", "游戏美化", "仅编目", "227 个字体文件"),
    ("装备锻造脚本/", "辅助脚本", "不收录", "13 个锻造自动脚本（辅助类边界）"),
    ("▲自动练级▲/▲自动摆摊▲/▲五系练宠▲/▲自动吃书▲/▲自动逛街▲/▲五类极限/▲兵解药2.0", "辅助脚本", "不收录", "挂机/自动化脚本"),
    ("▲闯天关1-100(快速端).ini", "辅助脚本", "不收录", "闯天关自动脚本"),
    ("宠物成长计算器 / 装备纯点计算 / 4锻宠计算器（exe）", "工具", "仅编目", "本地计算器工具，站内记录用途"),
    ("快照版五系91宠全自动托管0.99 / 快速端1550斗宠版", "客户端", "不收录", "托管/快速端变体客户端"),
    ("▲超级.欢乐幻灵 / ▲宠爱精灵拖鞋终结版", "辅助工具", "史料收录", "见 /museum/ 历史陈列馆（仅史料，不提供下载）"),
    ("创建改色人物（纯色人物.exe）", "工具", "仅编目", "改色人物生成工具"),
    ("去神魔光（显存不够使用）", "游戏美化", "仅编目", "低配优化补丁"),
    ("虚拟机小精灵问题大全.txt / 小精灵辅助功能介绍.png / 业务介绍.png", "辅助文档", "史料收录", "见 /museum/ 历史陈列馆"),
    ("封IP的原因.png", "社区信息", "史料收录", "见 /museum/ 历史陈列馆"),
    ("四色排骨.png / 女角色.png", "画廊素材", "已上线", "收录宠物进化截图和玩家制作的角色插画。"),
    ("手机玩幻灵的方法及回归的切入点.txt", "攻略文档", "已上线", "任务攻略·回归指引"),
]

(DATA / "resource-catalog.json").write_text(
    json.dumps(
        [{"name": n, "type": t, "status": s, "note": note} for n, t, s, note in CATALOG],
        ensure_ascii=False,
        indent=1,
    ),
    "utf-8",
)

print(f"gallery: {len(gallery_files)} images -> {gallery_out}")
print(f"charts: {len(charts_data)} -> {charts_out}")
print(f"catalog: {len(CATALOG)} entries")
