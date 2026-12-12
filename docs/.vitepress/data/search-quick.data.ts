import { defineLoader } from "vitepress";
import { quickSearchEntries } from "./search-entries.ts";
import { communitySearchEntries } from "./search-community.ts";
import type { SearchEntry } from "./search-core";

// Send only the search entries, without the full pet, quest and item files.
export declare const data: SearchEntry[];
export default defineLoader({
  load: () => quickSearchEntries.concat(communitySearchEntries),
});
