import type { SearchEntry } from "./search-core";

export const featuredSearches: SearchEntry[] = [
  { group: "攻略", title: "火属性任务", url: "/quests/fire", detail: "火行令路线、材料清单、限时 NPC 与地图坐标。", aliases: ["火任务", "火行令"], primary: true },
  { group: "攻略", title: "水属性任务", url: "/quests/water", detail: "水行令路线，附苦行龟、超强毒药和兽玉准备方法。", aliases: ["水任务", "水行令"], primary: true },
  { group: "攻略", title: "仙魔飞升全指南", url: "/quests/ascension", detail: "按转数查人物等级、出征宠、图鉴数量与职业条件。", aliases: ["飞升", "过劫", "仙魔飞升", "飞升条件"], primary: true },
  { group: "攻略", title: "投胎与红利", url: "/quests/ascend#sec-8", detail: "二转至五转投胎的修行与永久红利算法。", aliases: ["投胎", "红利", "99投", "99次投胎", "刷投", "五转投胎"], primary: true },
  { group: "地图", title: "新山练级地点对照", url: "/maps/", detail: "新山回廊、清幽古洞的坐标、怪组和防御参考。", aliases: ["新山城", "练到满级", "练级", "开荒", "地图坐标"], primary: true },
  { group: "宠物", title: "宠物图鉴", url: "/pets/", detail: "查宠物属性、抓取地点、进化系谱与重塑价格。", aliases: ["图鉴", "查宠"], primary: true },
  { group: "物品", title: "物品大全", url: "/items/", detail: "按名称检索物品及用途。", aliases: ["道具", "装备", "物品"], primary: true },
  { group: "天关", title: "天关防御参数表", url: "/monsters/#天关防御参数表", detail: "按关卡查怪物属性、人防参考与各系宠防。", aliases: ["天关", "练宠天关", "天关防御"], primary: true },
  { group: "文库", title: "玩家文库", url: "/guide/library/", detail: "查游戏内宝典与玩家经验。", aliases: ["文库", "宝典"], primary: true },
];
