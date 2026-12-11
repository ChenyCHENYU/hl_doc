import { normalizeLookup } from "./query-state";

export function normalizeTowerLookup(input: string) {
  const value = normalizeLookup(input);
  const floor = value.match(/^(?:天关\s*)?第?\s*(\d{1,3})\s*[关层]?$/);
  if (floor) return String(Number(floor[1]));
  return value.replace(/^([金木水火土])\s*(?:系|属性)$/, "$1");
}
