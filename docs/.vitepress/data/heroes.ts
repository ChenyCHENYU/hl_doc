export type Tier = "legend" | "epic" | "elite";

export interface Hero {
  name: string;
  qq?: string;
  mascot?: number;
  glyph: string;
  tier: Tier;
  quote: string;
  contribution: string;
  tags: string[];
  featured?: boolean;
}

export const tierMeta: Record<Tier, { label: string }> = {
  legend: { label: "传说" },
  epic: { label: "史诗" },
  elite: { label: "精英" },
};

/** 仅收录本人同意展示的玩家，示例与正式资料分开。 */
export const heroes: Hero[] = [];

export const sampleHeroes: Hero[] = [
  { name: "踏雪寻羽", glyph: "羽", tier: "legend", mascot: 17, tags: ["养宠", "进化"],
    quote: "从第一只露露鸟开始记。", contribution: "把每次进化前后的等级、忠诚和成长记在同一本册子里，留下一条雪凤凰的养成路线。" },
  { name: "山间行客", glyph: "山", tier: "epic", mascot: 233, tags: ["探路", "组队"],
    quote: "路熟了，就带新人走一趟。", contribution: "和同伴走遍新山各层，把经过的路口、常见怪物和补给位置画成练级笔记。" },
  { name: "云尾", glyph: "云", tier: "elite", mascot: 238, tags: ["云狐", "成长记录"],
    quote: "差一点成长也值得记录。", contribution: "收集云狐的成长截图，标出几次调整副宠前后的三围变化，方便和朋友复盘。" },
];
