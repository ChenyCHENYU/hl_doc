import { stages } from "./ascension";

export interface MortalTitle {
  range: string;
  title: string;
}

export const mortalTitles: MortalTitle[] = [
  { range: "1 – 50 级", title: "见习武士" },
  { range: "50 – 150 级", title: "初级武士" },
  { range: "150 – 300 级", title: "高级武士" },
  { range: "300 – 500 级", title: "侠客" },
  { range: "500 – 700 级", title: "豪侠" },
  { range: "700 – 900 级", title: "隐侠" },
  { range: "900 – 1100 级", title: "宗师" },
  { range: "1100 – 1200 级", title: "武神" },
];

const clientTitles: Record<string, { immortal: string; demon: string }> = {
  turn1: { immortal: "散仙", demon: "散仙" },
  turn2: { immortal: "地仙", demon: "夜叉王" },
  turn3: { immortal: "天仙", demon: "阿修罗王" },
  turn4: { immortal: "大罗金仙", demon: "魔神" },
  turn5: { immortal: "天神", demon: "魔尊" },
};

export const titleStages = stages.filter(({ key }) => key in clientTitles).map(({ key, turn }) => ({
  key,
  turn,
  ...clientTitles[key],
  href: `/quests/ascension#asc-stage-${key}`,
}));

export interface GodJob {
  name: string;
  domain: string;
}

export const godJobs: GodJob[] = [
  { name: "火淬天神", domain: "锻造" },
  { name: "尚武天神", domain: "创招" },
  { name: "巡游天神", domain: "修行" },
  { name: "通灵天神", domain: "养宠" },
  { name: "功德天神", domain: "功德" },
];

export const demonJobs: GodJob[] = [
  { name: "幻变魔尊", domain: "偷窃" },
  { name: "嗜血魔尊", domain: "声望" },
  { name: "堕天魔尊", domain: "修行" },
  { name: "摄魂魔尊", domain: "养宠" },
  { name: "泯灭魔尊", domain: "功德" },
];
