import cards from "./help-cards.json" with { type: "json" };
import { helpCategories } from "./helpToc.ts";
import type { SearchEntry } from "./search-core.ts";

const categories = new Map(helpCategories.map(({ title, key }) => [title, key]));

// Where a tab has a short heading, use the full topic name in search results.
const displayTitles: Record<string, string> = {
  help29: "创建游戏角色",
  help43: "人物属性",
  help42: "人物装备与物品面板",
  help06: "宠物综述",
  help13: "宠物属性",
  help10: "宠物进化",
  help28: "宠物幻化",
  help09: "宠物技能",
  help07: "宠物摆摊",
  help31: "城市建筑",
  help60: "游戏界面",
};

const searchAliases: Record<string, string[]> = {
  help29: ["建号", "创建人物", "新手建号", "新建角色"],
  help21: ["斗宠台", "斗宠规则"],
  help15: ["建帮", "建立帮派", "创建帮会", "帮派创建条件"],
  help55: ["抓宠", "捉宠"],
  help60: ["游戏菜单", "界面操作"],
  help18: ["存钱", "取钱", "存取钱", "存银两", "银行怎么存钱", "银行在哪"],
  help33: ["请求交易", "如何交易"],
};

export const helpCardSearchEntries = cards.flatMap((card): SearchEntry[] => {
  const category = categories.get(card.cat);
  if (!category) return [];
  const topic = card.src.replace(/\.htm$/, "");
  const description = card.intro.map((line) => line.replace(/\s+/g, " ").trim()).find((line) => line.length > 16);
  return [{
    group: "专题",
    title: displayTitles[topic] ?? card.topic,
    url: `/guide/cards/${category}?topic=${encodeURIComponent(topic)}`,
    detail: [`游戏内宝典 · ${card.cat}`, description?.slice(0, 96)].filter(Boolean).join(" · "),
    aliases: [...(searchAliases[topic] ?? []), ...card.terms.map(({ term }) => term)],
    text: [...card.intro, ...card.plain, ...card.tips, ...card.terms.map(({ def }) => def)].join(" ").slice(0, 360),
    primary: true,
  }];
});
