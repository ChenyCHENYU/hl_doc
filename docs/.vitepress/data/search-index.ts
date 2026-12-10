import { indexEntry } from "./search-core";

type SearchIndex = ReturnType<typeof indexEntry>[];
let quickIndex: Promise<SearchIndex> | undefined;
let catalogIndex: Promise<SearchIndex> | undefined;
let articleIndex: Promise<SearchIndex> | undefined;

export function loadQuickIndex() {
  quickIndex ??= Promise.all([import("./search-entries"), import("./search-community")])
    .then(([quick, community]) => quick.quickSearchEntries.concat(community.communitySearchEntries).map(indexEntry))
    .catch((error: unknown) => {
      quickIndex = undefined;
      throw error;
    });
  return quickIndex;
}

export function loadCatalogIndex() {
  catalogIndex ??= import("./search-client-catalog").then(({ clientCatalogSearchEntries }) =>
    clientCatalogSearchEntries.map(indexEntry)).catch((error: unknown) => {
    catalogIndex = undefined;
    throw error;
  });
  return catalogIndex;
}

export function loadArticleIndex() {
  articleIndex ??= import("./search-content.data").then(({ data }) => data.map(indexEntry)).catch((error: unknown) => {
    articleIndex = undefined;
    throw error;
  });
  return articleIndex;
}
