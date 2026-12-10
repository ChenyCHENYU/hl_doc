export interface PetStatSource {
  document: string;
  sha256: string;
  table: number;
  row: number;
  paragraphs?: Record<string, number[]>;
  raw?: Record<string, string>;
}

export interface PetStat {
  name: string;
  element: string;
  group?: string;
  type?: string;
  atk?: string | number | null;
  def?: string | number | null;
  agi?: string | number | null;
  hp?: string | number | null;
  growth3?: string | number | null;
  growthHp?: string | number | null;
  dist?: string;
  distribution?: number[] | null;
  verification?: { status: "source_parsed" | "needs_review" | "conflict"; scope: string; issues: string[]; gameVerified: boolean };
  provenance?: PetStatSource[];
}

export interface ConfirmedPetAlias {
  sourceName: string;
  codexName: string;
  element: string;
  evidence: string;
}

// Both accounts identify the same 606-level 金系 pet at 流沙原 (74,85).
export const CONFIRMED_PET_STAT_ALIASES: readonly ConfirmedPetAlias[] = [{
  sourceName: "兰萌萌", codexName: "蓝萌萌", element: "metal",
  evidence: "《怪物攻防敏参数表》与《练级路线》都记流沙原（74,85）的 606 级同一只宠物。",
}];

const key = (value: string) => value.trim().normalize("NFKC");

export function findPetStat(
  records: PetStat[], pet: { name: string; element: string },
  aliases: readonly ConfirmedPetAlias[] = CONFIRMED_PET_STAT_ALIASES,
) {
  const exact = records.filter((record) => record.element === pet.element && key(record.name) === key(pet.name));
  const confirmed = aliases.filter((alias) => alias.element === pet.element && alias.evidence.trim()
    && key(alias.codexName) === key(pet.name));
  const candidates = exact.length ? exact : records.filter((record) => record.element === pet.element
    && confirmed.some((alias) => key(alias.sourceName) === key(record.name)));
  if (candidates.length > 1) return { record: null, status: "conflict" as const, note: "同名同五行的属性记录有差异，待核对后展示。" };
  if (candidates.length === 1) {
    const record = candidates[0];
    return { record, status: "matched" as const,
      note: exact.length ? "" : `原稿写作「${record.name}」。${confirmed.find((alias) => key(alias.sourceName) === key(record.name))?.evidence ?? ""}` };
  }
  return { record: null, status: "missing" as const, note: "" };
}

export function numericStat(value: string | number | null | undefined): number | null {
  if (typeof value !== "number" && typeof value !== "string" || typeof value === "string" && !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function trustedDistribution(stat: PetStat | null): number[] {
  if (stat?.verification?.status !== "source_parsed" || stat.verification.scope !== "source_structure_only" || !stat.provenance?.length) return [];
  if (stat.provenance.some((source) => !source.document?.trim() || !/^[a-f\d]{64}$/i.test(source.sha256)
    || !Number.isInteger(source.table) || source.table < 1 || !Number.isInteger(source.row) || source.row < 1)) return [];
  const values = stat.distribution;
  if (!Array.isArray(values) || values.length !== 3 || values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) return [];
  return Math.abs(values.reduce((total, value) => total + value, 0) - 100) < 0.05 ? values : [];
}

export function trustedRadarValues(stat: PetStat | null): number[] {
  if (!stat || !trustedDistribution(stat).length) return [];
  const lifeGrowth = numericStat(stat.growthHp);
  if (lifeGrowth == null || lifeGrowth <= 0) return [];
  const values = [stat.atk, stat.def, stat.agi, stat.hp, stat.growth3].map(numericStat);
  return values.every((value): value is number => value != null) && values[4]! > 0 ? values as number[] : [];
}

export function petStatSources(stat: PetStat | null): string {
  const sources = stat?.provenance ?? [];
  const labels = [...new Set(sources.map((source) => `${source.document} · 表${source.table}第${source.row}行`))];
  return labels.join("；");
}
