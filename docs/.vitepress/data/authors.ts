import type { PublicContact } from "./public-contact";

export interface Author {
  key: string;
  name: string;
  contact?: PublicContact;
  aliases?: string[];
  tags: string[];
  contribution: string;
  history?: { label: string; description: string }[];
  credit: "原文署名" | "原文致谢" | "资料署名" | "站点维护";
  reputation?: { label: string; basis: string };
  works?: { title: string; link: string }[];
}

export const authors: Author[] = [
  {
    key: "jianyu",
    name: "剑雨",
    credit: "原文署名",
    tags: ["满属性理论", "宠物成长"],
    contribution:
      "《剑雨满属性理论基础》署名作者，文稿整理了宠物代数、进化与幻化成长、幻化副宠选择及成长控制。",
    history: [{ label: "满属性宠理论", description: "原文收录了副宠选择、出双概率和成长控制的说明。" }],
    works: [{ title: "满属性理论基础", link: "/advanced/manxing-jianyu" }],
  },
  {
    key: "hentian",
    name: "恨天",
    credit: "原文致谢",
    tags: ["满属性实操", "云狐"],
    contribution:
      "云狐满属性全流程实操记录的提供者，1550 后锻造减属性、幻化固定三围的一手截图与步骤由其整理成稿。",
    works: [{ title: "满属性实操：云狐", link: "/advanced/manxing-yunhu" }],
  },
  {
    key: "tuoxie",
    name: "绝版的拖鞋",
    credit: "资料署名",
    tags: ["旧版史料", "玩家工具历史"],
    contribution:
      "历史陈列馆所用的 32 位时代工具维护记录与玩家记忆资料署名。",
    works: [{ title: "历史陈列馆", link: "/museum/" }],
  },
  {
    key: "dongge",
    name: "东哥",
    credit: "资料署名",
    tags: ["五行锻造", "玩法图表"],
    contribution:
      "《关于锻造相生相克及五行位置图》署名作者，相关图表收录在玩法图表页。",
    works: [{ title: "玩法图表", link: "/advanced/charts" }],
  },
  {
    key: "fengzhigu",
    name: "风之谷·极度",
    credit: "资料署名",
    tags: ["锻造数据整理"],
    contribution:
      "《幻灵锻造宝典》整理编辑者，相关记录供站内锻造资料交叉参考。",
  },
  {
    key: "zzy",
    name: "ZZY",
    credit: "原文致谢",
    tags: ["攻防宠", "副宠实操"],
    contribution: "攻防宠实操原文感谢 ZZY 提供副宠制作教程。该篇撰稿人待核对。",
    works: [{ title: "满属性实操：AD 攻防宠", link: "/advanced/manxing-ad" }],
  },
  {
    key: "zhanzhang",
    name: "站长",
    credit: "站点维护",
    tags: ["资料整理", "站点维护"],
    contribution:
      "本站搭建与维护：数据管线、页面设计与史料数字化。有资料要投稿、有错误要反馈，欢迎联系。",
  },
];

export const authorByKey: Record<string, Author> = Object.fromEntries(authors.map((a) => [a.key, a]));
