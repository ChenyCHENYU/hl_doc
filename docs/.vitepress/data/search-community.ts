import { authors } from "./authors.ts";
import { groups, listings, merchants } from "./market.ts";
import { groupPath, merchantPath } from "./directory.ts";
import type { SearchEntry } from "./search-core.ts";

const merchantById = new Map(merchants.map((merchant) => [merchant.id, merchant]));

export const communitySearchEntries: SearchEntry[] = [
  { group: "站内", title: "商人名录", url: "/market/", aliases: ["商人", "商家", "商人主页", "名誉商人", "商人入驻"], detail: "按区服和专长查找商人主页与代表记录。", primary: true },
  { group: "站内", title: "寄售清单", url: "/market/?tab=listings", aliases: ["寄售", "摆摊", "交易", "宠物寄售"], detail: "按物品类别、商人和区服查询寄售。", primary: true },
  { group: "站内", title: "玩家交流群", url: "/community/groups", aliases: ["群", "QQ群", "加群", "玩家群", "交流群", "群聊", "找群"], detail: "按兴趣、区服找玩家群，查看活动和群规。", primary: true },
  { group: "站内", title: "幻灵英雄墙", url: "/heroes/", aliases: ["英雄墙", "玩家风采"], detail: "浏览玩家故事、养宠和组队经历。" },
  ...groups.map((group): SearchEntry => ({
    group: "站内", title: group.name, url: groupPath(group.id), detail: ["玩家群", ...group.servers, ...group.topics].join(" · "),
    text: group.intro,
  })),
  ...authors.map((author): SearchEntry => ({
    group: "站内",
    title: author.name,
    url: `/community/authors#author-${encodeURIComponent(author.key)}`,
    detail: [author.credit, ...author.tags].join(" · "),
    aliases: [...(author.aliases ?? []), ...(author.works?.map((work) => work.title) ?? [])],
    text: author.contribution,
  })),
  ...merchants.map((merchant): SearchEntry => ({
    group: "站内",
    title: merchant.nickname,
    url: merchantPath(merchant.id),
    detail: ["商人", ...merchant.servers, ...merchant.specialties].join(" · "),
    aliases: merchant.reputation ? ["名誉商人", merchant.reputation.level] : [],
    text: merchant.profile,
  })),
  ...listings.flatMap((listing): SearchEntry[] => {
    const merchant = merchantById.get(listing.merchantId);
    if (!merchant?.servers.includes(listing.server)) return [];
    return [{
      group: "站内",
      key: `listing-${listing.id}`,
      title: listing.name,
      url: `/market/?listing=${encodeURIComponent(listing.id)}`,
      detail: ["寄售", listing.kind, listing.server, listing.status, merchant.nickname].join(" · "),
      text: listing.details,
    }];
  }),
];
