import { normalizeLookup } from "./query-state";
import { readOrdinal } from "../data/search-core";

export function normalizeTowerLookup(input: string) {
  const value = normalizeLookup(input).replaceAll("關", "关").replaceAll("層", "层");
  const floor = value.match(/^(?:天关\s*)?第?\s*(\d{1,3}|[零〇一二两三四五六七八九十百]{1,6})\s*[关层]?$/);
  if (floor) return String(readOrdinal(floor[1]));
  return value.replace(/^([金木水火土])\s*(?:系|属性)$/, "$1");
}
