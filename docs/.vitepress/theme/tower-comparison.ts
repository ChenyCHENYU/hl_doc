/** Only the shared fields in the two defence tables belong in this comparison. */
export const comparisonFields = [
  { key: "maxAtk", label: "最大攻击" },
  { key: "defHuman", label: "人防" },
  { key: "defMetal", label: "金防" },
  { key: "defWood", label: "木防" },
  { key: "defWater", label: "水防" },
  { key: "defFire", label: "火防" },
  { key: "defEarth", label: "土防" },
] as const;

export type ComparisonField = typeof comparisonFields[number]["key"];
export interface TowerIdentity { floor: string; monster: string; element: string }
export type DefenceRecord = TowerIdentity & Partial<Record<ComparisonField, unknown>>;
export interface ComparisonGroup {
  id: string;
  identity: TowerIdentity;
  historical: DefenceRecord[];
  collected: DefenceRecord[];
}
export interface ComparisonCell {
  state: "value" | "missing-row" | "ambiguous" | "missing-value" | "unparsed";
  value: number | null;
  raw: string;
}

/** No floor-only joins, fuzzy monster names, or inferred elemental aliases. */
export function identityKey(identity: TowerIdentity) {
  return JSON.stringify([identity.floor, identity.monster, identity.element]);
}

export function buildComparisonGroups(historical: DefenceRecord[], collected: DefenceRecord[]) {
  const groups = new Map<string, ComparisonGroup>();
  for (const [source, rows] of [["historical", historical], ["collected", collected]] as const) {
    for (const row of rows) {
      const id = identityKey(row);
      let group = groups.get(id);
      if (!group) {
        const { floor, monster, element } = row;
        group = { id, identity: { floor, monster, element }, historical: [], collected: [] };
        groups.set(id, group);
      }
      group[source].push(row);
    }
  }
  return [...groups.values()].sort((a, b) => {
    const numeric = (floor: string) => /^\d+$/.test(floor) ? Number(floor) : Infinity;
    const difference = numeric(a.identity.floor) - numeric(b.identity.floor);
    return (Number.isNaN(difference) ? 0 : difference) || a.id.localeCompare(b.id, "zh-CN");
  });
}

export function readComparisonCell(rows: DefenceRecord[], field: ComparisonField): ComparisonCell {
  if (!rows.length) return { state: "missing-row", value: null, raw: "" };
  // Duplicate exact identities are ambiguous; do not silently choose a record.
  if (rows.length !== 1) return { state: "ambiguous", value: null, raw: "" };
  const input = rows[0][field];
  const raw = input == null ? "" : String(input).trim();
  if (!raw) return { state: "missing-value", value: null, raw };
  const number = typeof input === "number" ? input : /^[+-]?\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : NaN;
  return typeof number === "number" && Number.isFinite(number)
    ? { state: "value", value: number, raw }
    : { state: "unparsed", value: null, raw };
}

export function compareField(group: ComparisonGroup, field: ComparisonField) {
  const historical = readComparisonCell(group.historical, field);
  const collected = readComparisonCell(group.collected, field);
  const delta = historical.value !== null && collected.value !== null
    ? collected.value - historical.value : null;
  return { historical, collected, delta };
}

export function cellText(cell: ComparisonCell) {
  if (cell.value !== null) return String(cell.value);
  return {
    "missing-row": "未收录该身份",
    ambiguous: "同一身份有重复记录，待核对",
    "missing-value": "数值未填",
    unparsed: `原值「${cell.raw}」无法按数值比较`,
    value: "数值未填",
  }[cell.state];
}

export function deltaText(delta: number | null) {
  return delta === null ? "不可比较" : delta > 0 ? `+${delta}` : String(delta);
}
