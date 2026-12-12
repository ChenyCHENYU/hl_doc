import { groups, merchants, listings, type Merchant, type MarketListing, type PlayerGroup } from "./market.ts";
import { sampleGroups, sampleListings, sampleMerchants } from "./directory-samples.ts";

const rank = { legend: 3, epic: 2, elite: 1 };
export function buildDirectory(sellers: Merchant[], stock: MarketListing[], circles: PlayerGroup[]) {
  const demo = !(sellers.length || circles.length || stock.length);
  const merchants = [...(demo ? sampleMerchants : sellers)];
  const groups = [...(demo ? sampleGroups : circles)];
  for (const collection of [merchants, groups, demo ? sampleListings : stock]) {
    const ids = new Set<string>();
    for (const { id } of collection) {
      if (!/^[a-z0-9][a-z0-9_-]*$/.test(id) || ids.has(id) || (!demo && id.startsWith("demo-"))) {
        throw new Error(`Invalid or duplicate directory id: ${id}`);
      }
      ids.add(id);
    }
  }
  merchants.sort((a, b) => rank[b.tier ?? "elite"] - rank[a.tier ?? "elite"]);
  groups.sort((a, b) => rank[b.tier] - rank[a.tier]);
  const byId = new Map(merchants.map(m => [m.id, m]));
  const groupById = new Map(groups.map(g => [g.id, g]));
  const listings = (demo ? sampleListings : stock)
    .filter(item => byId.get(item.merchantId)?.servers.includes(item.server))
    .sort((a, b) => b.updatedOn.localeCompare(a.updatedOn));
  return { demo, merchants, groups, listings, byId, groupById };
}

export const directory = buildDirectory(merchants, listings, groups);
export const merchantPath = (id: string) => `/market/merchants/${encodeURIComponent(id)}.html`;
export const groupPath = (id: string) => `/community/groups.html#group-${encodeURIComponent(id)}`;

// Only carry this view's public filters. A shared profile URL never includes a search.
export function marketQuery(query: string, stock: boolean, tabSwitch = false) {
  const source = new URLSearchParams(query);
  const filters = new URLSearchParams();
  if (stock) filters.set("tab", "listings");
  const keys = tabSwitch ? ["server"] : ["q", "server", ...(stock ? ["kind", "listing"] : ["topic", "merchant"])];
  for (const key of keys) {
    const value = source.get(key);
    if (value) filters.set(key, value);
  }
  return filters.size ? "?" + filters : "";
}
