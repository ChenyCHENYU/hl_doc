export const fireProgressKey = "hl-fire-checklist-v2";
const legacyKey = "hl-fire-checklist-v1";
const defaultCharacter = "默认角色";
const backupFormat = "huanling-fire-checklist";
export const fireCharacterNameLimit = 32;

export interface FireProgress {
  name: string;
  prep: string[];
  steps: number[];
}

export interface FireProgressStore {
  format: typeof backupFormat;
  version: 2;
  active: string;
  characters: FireProgress[];
}

interface FireProgressItems {
  prep: ReadonlySet<string>;
  steps: ReadonlySet<number>;
}

export function fireCharacterName(name: string) {
  const normalized = name.trim().normalize("NFC");
  return normalized.length > 0 && normalized.length <= fireCharacterNameLimit && !/\p{Cc}/u.test(normalized)
    ? normalized : null;
}

export function blankFireCharacter(name: string): FireProgress {
  return { name, prep: [], steps: [] };
}

export function emptyFireProgress(): FireProgressStore {
  return { format: backupFormat, version: 2, active: defaultCharacter, characters: [blankFireCharacter(defaultCharacter)] };
}

export function editFireChecks<T extends string | number>(before: T[], selected: T[], latest: T[]): T[] {
  const after = new Set(selected);
  const removed = new Set(before.filter((item) => !after.has(item)));
  const added = selected.filter((item) => !before.includes(item));
  return [...new Set([...latest.filter((item) => !removed.has(item)), ...added])];
}

function parsedObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("进度内容格式不正确。");
  return value as Record<string, unknown>;
}

export function parseFireProgress(text: string, items: FireProgressItems): FireProgressStore {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error("备份文本不是完整的 JSON，请重新复制。");
  }
  const { format, version, active, characters } = parsedObject(value);
  if (format !== backupFormat || version !== 2 || typeof active !== "string" || !Array.isArray(characters) || !characters.length) {
    throw new Error("备份内容或版本与火任务清单不符。");
  }
  const names = new Set<string>();
  const parsed = characters.map((character): FireProgress => {
    const { name, prep, steps } = parsedObject(character);
    const key = typeof name === "string" ? fireCharacterName(name) : null;
    if (!key || names.has(key) || !Array.isArray(prep) || !Array.isArray(steps) ||
        !prep.every((term: unknown) => typeof term === "string" && items.prep.has(term)) ||
        !steps.every((step: unknown) => typeof step === "number" && items.steps.has(step))) {
      throw new Error("备份中有无效的角色名、材料或步骤。");
    }
    names.add(key);
    return { name: key, prep: [...new Set<string>(prep)], steps: [...new Set<number>(steps)] };
  });
  const activeName = fireCharacterName(active);
  if (!activeName || !names.has(activeName)) throw new Error("备份中缺少选中的角色。");
  return { format, version, active: activeName, characters: parsed };
}

export function readSavedFireProgress(storage: Pick<Storage, "getItem">, items: FireProgressItems) {
  const current = storage.getItem(fireProgressKey);
  if (current !== null) return { value: parseFireProgress(current, items), migrated: false };

  const value = emptyFireProgress();
  const legacy = storage.getItem(legacyKey);
  if (legacy === null) return { value, migrated: false };
  const { prep, steps } = parsedObject(JSON.parse(legacy));
  value.characters[0] = {
    name: value.active,
    prep: Array.isArray(prep) ? [...new Set(prep.filter((term) => typeof term === "string" && items.prep.has(term)))] : [],
    steps: Array.isArray(steps) ? [...new Set(steps.filter((step) => typeof step === "number" && items.steps.has(step)))] : [],
  };
  return { value, migrated: true };
}

export function appendFireProgress(existing: FireProgressStore, backup: FireProgressStore): FireProgressStore {
  const names = new Set(existing.characters.map(({ name }) => name));
  let active = existing.active;
  const added = backup.characters.map((character) => {
    let name = character.name;
    let counter = 1;
    while (names.has(name)) {
      const suffix = counter === 1 ? "（导入）" : `（导入 ${counter}）`;
      name = character.name.slice(0, fireCharacterNameLimit - suffix.length).replace(/[\uD800-\uDBFF]$/u, "").trimEnd() + suffix;
      counter++;
    }
    names.add(name);
    if (character.name === backup.active) active = name;
    return { ...character, name };
  });
  return { ...existing, active, characters: [...existing.characters, ...added] };
}
