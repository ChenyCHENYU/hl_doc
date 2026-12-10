import { authors } from "./authors";
import { listings, merchants } from "./market";
import type { SearchEntry } from "./search-core";

const merchantById = new Map(merchants.map((merchant) => [merchant.id, merchant]));

export const communitySearchEntries: SearchEntry[] = [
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
    url: `/market/?merchant=${encodeURIComponent(merchant.id)}`,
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
