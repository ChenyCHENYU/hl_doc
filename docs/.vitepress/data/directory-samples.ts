import type { MarketListing, Merchant, PlayerGroup } from "./market.ts";

// Fictional examples are isolated from the reviewed, searchable directory.
export const sampleMerchants: Merchant[] = [
  {
    id: "demo-qinglan", nickname: "青岚阁", tier: "legend", mascot: 55, groupId: "demo-pets",
    servers: ["水城", "雪城"], specialties: ["养宠", "成长记录", "灵石重塑"],
    profile: "专收集金系和水系的进化路线。选宠时会把一级属性、进化分支和灵石花费放在一起比较。",
    availability: "周末晚间",
    records: [
      { title: "金系进化手记", detail: "沿着水晶儿的进化路线，逐步核对晶天使、梦晶灵和幻晶刚。", link: "/pets/evolutions" },
      { title: "重塑前的花费清单", detail: "对照原价与特惠价，估算心仪宠物所需的灵石。", link: "/pets/prices" },
    ],
  },
  {
    id: "demo-chizhu", nickname: "赤铸坊", tier: "epic", mascot: 54, groupId: "demo-forge",
    servers: ["雪城"], specialties: ["五行锻造", "装备", "配方"],
    profile: "喜欢研究乾坤五行炉，按装备部位整理主炼、陪炼的五行搭配，保留每次预览的结果。",
    availability: "工作日晚间",
    records: [
      { title: "五行炉位对照", detail: "从一件防具出发，对照相生、相克关系挑选陪炼材料。", link: "/guide/topics/help23" },
      { title: "锻造图纸", detail: "按五行和炉位翻看原图，核对装备入炉的位置。", link: "/advanced/charts#elements" },
    ],
  },
  {
    id: "demo-yundu", nickname: "云渡小铺", tier: "elite", mascot: 154, groupId: "demo-return",
    servers: ["水城"], specialties: ["任务材料", "水行令", "回归指引"],
    profile: "收集五行任务沿途用到的材料，按交付顺序分装。也帮回归玩家核对出发前容易漏带的物品。",
    availability: "午间及周末",
    records: [
      { title: "水行令出发清单", detail: "核对苦行龟、超强毒药和兽玉的用途，查找交付步骤。", link: "/quests/water" },
      { title: "老玩家回归路线", detail: "整理从重返游戏到挑选日常活动的常用资料。", link: "/quests/return" },
    ],
  },
];

export const sampleGroups: PlayerGroup[] = [
  { id: "demo-pets", name: "百宠雅集", tier: "legend", mascot: 137, servers: ["水城", "雪城"],
    topics: ["养宠", "进化", "满属性"], intro: "记录一只宠从一级到进化的变化，交流副宠选择和成长实测。",
    activity: "周六晚 · 晒宠与成长复盘", rules: ["发图时注明属性、代数和等级。", "先征得同意，再转载他人的养宠记录。"] },
  { id: "demo-forge", name: "五行炉边会", tier: "epic", mascot: 20, servers: ["雪城"],
    topics: ["锻造", "五行", "装备"], intro: "一起读炉位图、交流装备搭配，也欢迎带着失败的炼化记录来找原因。",
    activity: "周三晚 · 五行配方交流", rules: ["请附上主炼物、陪炼物和炉位。", "说明游戏版本，区分推测和实测结果。"] },
  { id: "demo-return", name: "水城故友", tier: "elite", mascot: 224, servers: ["水城"],
    topics: ["新手", "回归", "任务"], intro: "从水城重新出发，约人跑任务、认地图。卡关时按步骤找同样进度的伙伴。",
    activity: "周日午后 · 结伴跑五行任务", rules: ["组队时先说区服和当前步骤。", "保护账号信息，发截图前遮挡私人资料。"] },
];

export const sampleListings: MarketListing[] = [
  { id: "demo-crystal", merchantId: "demo-qinglan", server: "水城", kind: "宠物", petId: 54,
    name: "幻晶刚", details: "金系 · 附进化与成长记录", ask: "", updatedOn: "", status: "在售" },
  { id: "demo-armor", merchantId: "demo-chizhu", server: "雪城", kind: "装备",
    name: "金系防具", details: "防具 · 附五行搭配说明", ask: "", updatedOn: "", status: "已预留" },
  { id: "demo-material", merchantId: "demo-yundu", server: "水城", kind: "材料",
    name: "兽玉", details: "水行令 · 第 24 步交付材料", ask: "", updatedOn: "", status: "已售" },
];
