const libraryPrefix = "玩家文库 · ";
const extraHelpSuffix = " · 游戏帮助";

export const extraHelpCategories = [
  { title: "新手入门", sidebar: "新手入门", anchor: "help-starting" },
  { title: "宠物专题", sidebar: "宠物系统", anchor: "help-pets" },
  { title: "界面与操作", sidebar: "界面与操作", anchor: "help-interface" },
  { title: "玩法与世界", sidebar: "玩法与世界", anchor: "help-world" },
] as const;

const helpCategoryTitles = new Set(["人物相关", "宠物相关", "战斗相关", "帮派相关", "其他帮助"]);

export function topicNavigation(category: string) {
  if (category.startsWith(libraryPrefix)) {
    const name = category.slice(libraryPrefix.length);
    const parent = { label: "玩家文库", href: "/guide/library/" };
    const link = name ? { label: name, href: `${parent.href}?${new URLSearchParams({ cat: name })}` } : null;
    return { parent, link, source: "玩家文库原档" };
  }

  if (category === "任务攻略") {
    return { parent: { label: category, href: "/quests/" }, link: null, source: "玩家攻略原稿" };
  }
  if (category === "宠物图鉴") {
    return { parent: { label: category, href: "/pets/" }, link: null, source: "图鉴数据整理" };
  }

  const parent = { label: "宝典指南", href: "/guide/" };
  const name = category.endsWith(extraHelpSuffix) ? category.slice(0, -extraHelpSuffix.length) : category;
  const extra = extraHelpCategories.find((entry) => entry.title === name);
  const anchor = extra?.anchor ?? (helpCategoryTitles.has(name) ? name : null);
  return {
    parent,
    link: anchor ? { label: name, href: `${parent.href}#${encodeURIComponent(anchor)}` } : null,
    source: anchor ? "游戏内宝典" : "资料来源",
  };
}
