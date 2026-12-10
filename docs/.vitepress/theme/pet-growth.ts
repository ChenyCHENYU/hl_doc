/** Manual arithmetic from 剑雨「成长计算」, without badge/wrap corrections. */
export type GrowthField = "level" | "attack" | "defence" | "agility" | "initialTotal" | "target";

export interface ManualGrowthInput extends Record<GrowthField, string> {
  sameBasis: boolean;
}

export type GrowthErrors = Partial<Record<GrowthField | "sameBasis", string>>;

export type ManualGrowthResult =
  | { valid: false; errors: GrowthErrors }
  | {
    valid: true;
    level: number;
    currentTotal: number;
    initialTotal: number;
    growth: number;
    target: number | null;
    difference: number | null;
  };

const fieldLabels: Record<GrowthField, string> = {
  level: "当前等级", attack: "当前攻击", defence: "当前防御", agility: "当前敏捷",
  initialTotal: "初始三围合计", target: "对照成长",
};

function decimal(value: string): number | null {
  const text = value.trim().normalize("NFKC");
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) && number <= Number.MAX_SAFE_INTEGER ? number : null;
}

export function calculateManualGrowth(input: ManualGrowthInput): ManualGrowthResult {
  const errors: GrowthErrors = {};
  const values: Partial<Record<GrowthField, number>> = {};
  for (const field of Object.keys(fieldLabels) as GrowthField[]) {
    if (field === "target" && !input.target.trim()) continue;
    const number = decimal(input[field]);
    if (number === null) errors[field] = `${fieldLabels[field]}请填写有效的非负十进制数。`;
    else values[field] = number;
  }
  if (values.level !== undefined && (!Number.isSafeInteger(values.level) || values.level < 2)) {
    errors.level = "当前等级须为大于 1 的整数，一级时公式的分母为零。";
  }
  if (!input.sameBasis) errors.sameBasis = "请先核对初始、当前属性的口径及未爆属性条件。";
  if (Object.keys(errors).length) return { valid: false, errors };

  const level = values.level!;
  const currentTotal = values.attack! + values.defence! + values.agility!;
  const initialTotal = values.initialTotal!;
  if (!Number.isFinite(currentTotal) || currentTotal > Number.MAX_SAFE_INTEGER) {
    return { valid: false, errors: { attack: "三围合计过大，超出本计算器的可靠数值范围。" } };
  }
  if (currentTotal < initialTotal) {
    return { valid: false, errors: { initialTotal: "当前三围合计小于初始合计，请重新核对读数与口径。" } };
  }
  const growth = (currentTotal - initialTotal) / (level - 1);
  const target = values.target ?? null;
  return { valid: true, level, currentTotal, initialTotal, growth, target,
    difference: target === null ? null : growth - target };
}

export function formatGrowthValue(value: number): string {
  if (value !== 0 && Math.abs(value) < 0.000001) return value.toExponential(4);
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6, useGrouping: false }).format(value);
}
