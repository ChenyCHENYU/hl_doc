import pets from "./pet-codex.json";
import { petAcquisition } from "./pet-acquisition";
import { woodStages } from "./wood-quest";
import roster from "./tower-roster.json";
import tower from "./tower-defense.json";
import flows from "./quest-flows.json";
import { stages } from "./ascension";
import { items } from "./items";
import { fireStages } from "./fire-checklist";
import { trainingAreas } from "./training-maps";
import { featuredSearches } from "./search-featured";
import { helpCardSearchEntries } from "./search-help-cards";
import { CONFIRMED_PET_STAT_ALIASES } from "../theme/pet-stats";
import type { SearchEntry } from "./search-core";

export { featuredSearches } from "./search-featured";

const waterStepTitles: Record<number, string> = {
  1: "把本命玉牌交给勇勇",
  2: "找丘丘取花粉",
  3: "迎战厚皮鳄霹雳",
  4: "为蓝牙找蓝幽草",
  5: "给霓裳带回冰泪坠",
  6: "带苦行龟找罗锅",
  7: "挑战乌哩头大哥",
  8: "取得长者项链",
  9: "找羽衣交神圣之羽",
  10: "替扁嘴营救嘎嘎",
  11: "给灵衫找回彩云衣",
  12: "帮红刀拿特赦书",
  13: "给欧欧锻造超强毒药",
  14: "帮愣头青拿过路条",
  15: "取得水长老的认证",
  16: "给摇爷带回温玉",
  17: "带巧巧找硬骨鳄",
  18: "回答水的力量",
  19: "取避水珠给大嘴鳄",
  20: "带彩衣找铁甲龟",
  21: "把升级药交给丸子鱼",
  22: "帮嘎嘎取得验证之石",
  23: "替粉衣仙子取得居住权",
  24: "用兽玉帮助乒乓鱼",
};

const ascensionAliases: Record<string, string[]> = {
  turn1: ["凡人飞散仙", "301级苦行龟", "120级苦行龟"],
  turn2: ["散仙飞地仙", "散仙飞夜叉", "仙道飞升药", "魔道飞升药"],
  turn3: ["三转出征宠", "绿衣仙子飞升", "黄龙使飞升"],
  turn4: ["四转图鉴", "四转要几只", "四转图鉴要求", "四转五行图鉴", "四转飞升药"],
  turn5: ["五转职业", "五转职业条件", "天神魔尊前置", "五转前置"],
};

const ascensionLookups = stages.filter((stage) => stage.key !== "mortal").map((stage): SearchEntry => ({
  group: "攻略",
  title: `${stage.turn}飞升条件 · ${stage.name}`,
  url: `/quests/ascension#asc-stage-${stage.key}`,
  detail: stage.key === "turn5" ? "查 1300 级、属性任务、职业守护佩与接引使。" : stage.desc,
  aliases: [
    stage.turn, `飞${stage.turn}`, `${stage.turn}飞升`, `${stage.turn}条件`,
    `${stage.turn}要什么`, ...(ascensionAliases[stage.key] ?? []),
  ],
  text: [stage.good?.place, stage.good?.item, stage.evil?.place, stage.evil?.item, stage.reward].filter(Boolean).join(" · "),
  primary: true,
}));

const questLookups: SearchEntry[] = [
  ...ascensionLookups,
  { group: "攻略", title: "老玩家回归指引", url: "/quests/return", detail: "回归玩家查客户端和常用攻略的入口。", aliases: ["回归", "老玩家回归", "回归攻略"], primary: true },
  { group: "攻略", title: "64 位客户端更新安排", url: "/quests/return#client-update", detail: "查官方公告中的自动更新、原资源依赖与旧端 60 天过渡安排。", aliases: ["64位", "新版客户端", "客户端更新", "客户端怎么下载", "新版安装"], primary: true },
  { group: "专题", title: "自创武功与招式系数", url: "/guide/wugong", detail: "查创招条件、内力配比、攻击系数与成功率说明。", aliases: ["自创武功", "创招", "创招系数", "怎么自创武功", "招式系数"], primary: true },
  { group: "专题", title: "人物称号与飞升路线", url: "/guide/titles", detail: "从见习武士到武神的凡人称号，以及仙魔飞升路线。", aliases: ["称号", "人物称号", "凡人称号"], primary: true },
  { group: "攻略", title: "风火令 · 火属性任务收尾", url: "/quests/fire#fire-permit", detail: "查看魅影与碧云的历史路线，核对火行令之后的五转前置。", aliases: ["风火令", "风火令怎么拿", "怎么拿风火令", "风火令在哪", "火行令19之后", "魅影", "碧云"], primary: true },
  { group: "攻略", title: "碧水令 · 水属性任务收尾", url: "/quests/water#water-permit", detail: "查看霸王令、奇云令的历史路线，核对水行令之后的五转前置。", aliases: ["碧水令", "碧水令怎么拿", "怎么拿碧水令", "碧水令在哪", "水行令24之后", "霸王令", "奇云令"], primary: true },
  { group: "攻略", title: "宠物成长手工对照", url: "/advanced/#pet-growth-calculator", detail: "按剑雨原稿公式，用初始和当前攻、防、敏与等级计算平均成长。", aliases: ["成长计算器", "三围成长", "成长公式"], primary: true },
  { group: "攻略", title: "功德天神", url: "/quests/ascend#功德天神-·-功德", detail: "五转仙道功德。殿廊（11,18）找天残子，圣泉台（12,18）找心漩子。", aliases: ["飞功德", "但求照福众生", "道德守护佩"] },
  { group: "攻略", title: "泯灭魔尊", url: "/quests/ascend#泯灭魔尊-·-功德", detail: "五转魔道功德。剥皮地狱（30,52）找地缺魔，焰浆地狱（25,26）找无情魔。", aliases: ["飞泯灭", "泯灭", "飞泯灭魔尊", "但求魔度众生", "泯灭守护佩"] },
  ...fireStages.map((step): SearchEntry => ({
    group: "攻略", title: `火行令 ${step.n} · ${step.title}`, url: `/quests/fire#fire-step-${step.n}`,
    detail: step.stops.map((stop) => stop.filter(Boolean).join(" ")).join(" · "),
    aliases: [`火行令${step.n}`, `火任务第${step.n}步`, `火属性任务第${step.n}步`],
    text: [step.before, step.risk, step.result].filter(Boolean).join(" · "),
  })),
  ...flows.water.steps.map((step): SearchEntry => ({
    group: "攻略", title: [`水行令 ${step.n}`, waterStepTitles[step.n]].filter(Boolean).join(" · "),
    url: `/quests/water#water-step-${step.n}`, detail: step.text,
    aliases: [`水行令${step.n}`, `水任务第${step.n}步`, `水属性任务第${step.n}步`], text: step.note,
  })),
  ...woodStages.map((step): SearchEntry => ({
    group: "攻略", title: `神木令 ${step.n} · ${step.npc}`, url: `/quests/wood#wood-step-${step.n}`,
    detail: `${step.place}。 ${step.task}`,
    aliases: [`木行令${step.n}`, `木任务第${step.n}步`],
  })),
];

const mapLookups: SearchEntry[] = [
  ...trainingAreas.map((area, index): SearchEntry => ({
    group: "地图", title: `新山${area.tier.slice(0, 1)} · ${area.name}`, url: `/maps/#${area.id}`,
    detail: `${area.points.join(" · ")} ｜ ${area.mobs}`, text: `${area.evidence} ${area.note}`,
    aliases: [`新山${index + 1}`, `新${index + 1}`, `新${area.tier.slice(0, 1)}`, `新山${area.tier}`, `新山${area.tier.slice(0, 1)}`, area.name, area.mapId],
  })),
  { group: "地图", title: "玉洁桥 · 冰晶换取点", url: "/maps/#ice-crystal", detail: "常枫（40,20），20:00–21:00，用 6 个冰石换冰晶。", aliases: ["常枫", "冰晶", "冰石"] },
];

export const quickSearchEntries: SearchEntry[] = [
  ...featuredSearches,
  ...questLookups,
  ...mapLookups,
  ...helpCardSearchEntries,
  { group: "天关", title: "2016 天关防御资料对照", url: "/monsters/archive-2016#新旧资料对照", detail: "按关卡和所查防御字段比较旧档与本站现收录表。", aliases: ["天关档案", "天关新旧对照", "2016天关"], primary: true },
  ...pets.map((pet): SearchEntry => {
    const { reshape, archive } = petAcquisition(pet);
    const petNames = [pet.price?.name ?? "", ...CONFIRMED_PET_STAT_ALIASES
      .filter((alias) => alias.codexName === pet.name && alias.element === pet.element)
      .map((alias) => alias.sourceName)].filter(Boolean);
    return {
      group: "宠物", title: pet.name, petId: pet.id, url: `/pets/${pet.id}`,
      detail: [pet.sheet, pet.type, reshape || archive].filter(Boolean).join(" · ") || "宠物档案",
      aliases: petNames, petNames,
      petAcquisition: { reshape, archive },
      text: [
        pet.evolveNormal && `图鉴正常进化指向 ${pet.evolveNormal}`,
        pet.evolveIllegal && `旧图鉴特殊进化指向 ${pet.evolveIllegal}`,
        pet.note,
        reshape && archive,
      ].filter(Boolean).join(" · "),
      primary: true,
    };
  }),
  ...items.map((item): SearchEntry => {
    const name = item.name?.replace(/^※/, "").trim();
    return {
      group: "物品", key: `item-${item.id}`, title: name || `物品说明 ${item.id}`,
      url: `/items/?tab=notes&q=${item.id}`, detail: item.note || "",
      aliases: [String(item.id), ...(item.inventer ? [item.inventer] : [])],
    };
  }),
  ...roster.map((row): SearchEntry => ({
    group: "天关", key: `solo-floor-${row.floor}`, title: `天关 ${row.floor} · ${row.monsters.join("、")}`,
    url: `/monsters/?view=roster&floor=${row.floor}#百层天关`,
    detail: `单人天关守关阵容 · 玩家宝典 · ${row.level} 级`,
    aliases: [`天关${row.floor}`, `第${row.floor}关`, ...row.monsters], text: row.note,
  })),
  ...tower.map((row): SearchEntry => ({
    group: "天关", key: `floor-${row.mode}-${row.floor}-${row.monster}`,
    title: `天关 ${row.floor} · ${row.monster}`, url: `/monsters/defence?floor=${encodeURIComponent(row.floor)}#天关防御参数表`,
    detail: [row.mode, row.element, row.defHuman && `人防参考 ${row.defHuman}`].filter(Boolean).join(" · "),
    towerValues: { "人防": row.defHuman, "最大攻击": row.maxAtk, "敏捷": row.agi,
      "金防": row.defMetal, "木防": row.defWood, "水防": row.defWater, "火防": row.defFire, "土防": row.defEarth },
    aliases: [`天关${row.floor}`, `${row.floor}关`, `第${row.floor}关`, `天关第${row.floor}关`, row.monster, row.mode].filter(Boolean),
    text: [
      row.maxAtk && `最大攻击 ${row.maxAtk}`, row.agi && `敏捷 ${row.agi}`,
      row.defMetal && `金防 ${row.defMetal}`, row.defWood && `木防 ${row.defWood}`,
      row.defWater && `水防 ${row.defWater}`, row.defFire && `火防 ${row.defFire}`,
      row.defEarth && `土防 ${row.defEarth}`,
    ].filter(Boolean).join(" · "),
  })),
];
