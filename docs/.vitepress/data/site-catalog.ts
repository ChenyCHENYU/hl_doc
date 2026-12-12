export interface SiteEntry {
  title: string;
  link: string;
  description: string;
}

export interface SiteSection {
  key: string;
  title: string;
  description: string;
  activeMatch: string;
  entries: SiteEntry[];
}

export const siteSections: SiteSection[] = [
  {
    key: "play",
    title: "攻略",
    description: "查任务步骤、飞升条件和进阶养成。",
    activeMatch: "^/(quests|advanced)(/|$)",
    entries: [
      { title: "任务攻略", link: "/quests/", description: "木、水、火任务，五转路线和回归指引" },
      { title: "仙魔飞升指南", link: "/quests/ascension", description: "从凡人到五转，核对人物、出征宠和药品条件" },
      { title: "养成进阶", link: "/advanced/", description: "满属性理论、锻造、幻化和玩家实操" },
      { title: "玩法图表", link: "/advanced/charts", description: "查宠物进化、五行锻造、招式系数及开荒装备原图" },
      { title: "火属性任务", link: "/quests/fire", description: "材料、限时事项和火行令清单" },
      { title: "水属性任务", link: "/quests/water", description: "水行令路线、苦行龟、毒药和兽玉" },
      { title: "木属性任务", link: "/quests/wood", description: "神木令 1–18 的 NPC、坐标和仙木令分支" },
      { title: "旧版飞升与投胎", link: "/quests/ascend", description: "旧版路线、红利公式和版本勘误" },
    ],
  },
  {
    key: "lookup",
    title: "图鉴",
    description: "按名字查属性、出处、价格和进化。",
    activeMatch: "^/(pets|items)(/|$)",
    entries: [
      { title: "宠物图鉴", link: "/pets/", description: "按五行查成长、进化和获取方式" },
      { title: "2026 五系属性原表", link: "/pets/attributes", description: "按原名查一级属性、成长和原稿位置" },
      { title: "进化系谱", link: "/pets/evolutions", description: "查看普通进化和非法进化分支" },
      { title: "重塑价格", link: "/pets/prices", description: "灵石、折扣和历史充值档位参考" },
      { title: "物品大全", link: "/items/", description: "按物品名查用途和来源" },
      { title: "商店名录", link: "/items/shops", description: "按地图、NPC 和物品查游戏商店" },
    ],
  },
  {
    key: "maps",
    title: "地图与天关",
    description: "查坐标、练级路线、怪物和防御参考。",
    activeMatch: "^/(maps|monsters)(/|$)",
    entries: [
      { title: "地图与练级", link: "/maps/", description: "新山回廊、玉洁桥和练级风险" },
      { title: "地图与 NPC 图册", link: "/maps/atlas", description: "按地图、编号和 NPC 查询历史位置索引" },
      { title: "百层天关", link: "/monsters/", description: "查 1–100 关守关阵容与已收录的攻防数值" },
      { title: "天关防御参数", link: "/monsters/defence", description: "按关卡核对怪物攻击与各系防御参考" },
      { title: "2016 天关档案", link: "/monsters/archive-2016", description: "1–78 关的历史防御参数、实测伤害与版本差异" },
    ],
  },
  {
    key: "archive",
    title: "宝典文库",
    description: "按来源追溯游戏内帮助、玩家原文与历史资料。",
    activeMatch: "^/(guide|resources|museum)(/|$)",
    entries: [
      { title: "游戏内宝典", link: "/guide/", description: "常用操作、宠物、修行和玩法专题" },
      { title: "玩家文库", link: "/guide/library/", description: "分类查阅玩家攻略与旧宝典条目" },
      { title: "资料源索引", link: "/guide/archive-index", description: "对照原始资料、已收录内容和待补项目" },
      { title: "资源库与画廊", link: "/resources/", description: "图表、壁纸和资源编目" },
      { title: "历史陈列馆", link: "/museum/", description: "版本与 32 位时代玩家文化档案" },
      { title: "全部栏目", link: "/guide/catalog", description: "浏览所有主要栏目入口" },
    ],
  },
  {
    key: "community",
    title: "玩家社区",
    description: "找商人、逛玩家群，查阅攻略作者和玩家故事。",
    activeMatch: "^/(community|heroes|market|about)(/|$)",
    entries: [
      { title: "社区总览", link: "/community/", description: "找到投稿、勘误和寄售入口" },
      { title: "寄售与商人名录", link: "/market/", description: "按区服查商人主页与寄售" },
      { title: "玩家交流群", link: "/community/groups", description: "按兴趣和区服找群，查看活动与群规" },
      { title: "作者与贡献者", link: "/community/authors", description: "阅读作者履历、代表作与公开资料" },
      { title: "幻灵英雄墙", link: "/heroes/", description: "玩家与帮派风采" },
      { title: "站点留言板", link: "/community/guestbook", description: "提交资料补充、错误和站点反馈" },
      { title: "关于本站", link: "/about/", description: "资料来源、版权与联系" },
    ],
  },
];
