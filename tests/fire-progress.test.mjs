import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../docs/.vitepress/theme/fire-progress.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
} });
const {
  appendFireProgress, blankFireCharacter, editFireChecks, emptyFireProgress, fireCharacterName, fireProgressKey,
  parseFireProgress, readSavedFireProgress,
} = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

const flows = JSON.parse(readFileSync(new URL("../docs/.vitepress/data/quest-flows.json", import.meta.url), "utf8"));
const items = { prep: new Set(flows.fire.prep.map(({ term }) => term)), steps: new Set(flows.fire.steps.map(({ n }) => n)) };
const material = flows.fire.prep[0].term;
const legacyKey = "hl-fire-checklist-v1";
const fakeStorage = (data) => ({ getItem: (key) => data[key] ?? null });

test("migrating a legacy checklist retains existing valid materials and steps, without changing the legacy entry", () => {
  const stored = { [legacyKey]: JSON.stringify({ prep: [material, "不存在", material], steps: [1, 6, 6, 500, "4"] }) };
  const prior = stored[legacyKey];
  const migrated = readSavedFireProgress(fakeStorage(stored), items);
  const defaultName = emptyFireProgress().active;
  assert.equal(migrated.migrated, true);
  assert.deepEqual(migrated.value.characters, [{ name: defaultName, prep: [material], steps: [1, 6] }]);
  assert.equal(stored[legacyKey], prior);
  stored[fireProgressKey] = JSON.stringify({ ...migrated.value, characters: [{ name: defaultName, prep: [], steps: [] }] });
  const reopened = readSavedFireProgress(fakeStorage(stored), items);
  assert.equal(reopened.migrated, false);
  assert.deepEqual(reopened.value.characters[0].steps, []);
});

test("separate character progress and selected character survive a backup round trip", () => {
  const progress = emptyFireProgress();
  progress.characters[0].steps.push(1);
  progress.characters.push({ ...blankFireCharacter("小鹿"), prep: [material], steps: [5, 7] });
  progress.active = "小鹿";
  const incoming = parseFireProgress(JSON.stringify(progress), items);
  assert.deepEqual(incoming, progress);
  assert.deepEqual(incoming.characters[0].steps, [1]);
  assert.deepEqual(incoming.characters[1].steps, [5, 7]);
});

test("invalid backups reject corrupted data instead of accepting incomplete or unrelated records", () => {
  assert.throws(() => parseFireProgress("{", items), /JSON/);
  assert.throws(() => parseFireProgress("[]", items), /格式/);
  const store = emptyFireProgress();
  for (const value of [
    { ...store, version: 1 },
    { ...store, format: "other" },
    { ...store, active: "未记录角色" },
    { ...store, characters: [] },
    { ...store, characters: [{ ...store.characters[0], prep: ["不存在"] }] },
    { ...store, characters: [{ ...store.characters[0], steps: ["4"] }] },
    { ...store, characters: [{ ...store.characters[0], steps: [500] }] },
    { ...store, characters: [...store.characters, { ...store.characters[0] }] },
  ]) assert.throws(() => parseFireProgress(JSON.stringify(value), items));
});

test("an imported same-name character remains independent and becomes selected without overwriting progress", () => {
  const existing = emptyFireProgress();
  existing.characters[0].steps.push(1);
  existing.characters.push(blankFireCharacter(`${existing.active}（导入）`));
  const backup = emptyFireProgress();
  backup.characters[0].steps.push(9);
  const restored = appendFireProgress(existing, backup);
  assert.equal(restored.active, `${backup.active}（导入 2）`);
  assert.deepEqual(restored.characters.map((item) => item.steps), [[1], [], [9]]);
  assert.deepEqual(existing.characters.map((item) => item.steps), [[1], []]);
  assert.deepEqual(parseFireProgress(JSON.stringify(restored), items), restored);
});

test("long and canonically equivalent names are handled consistently when imported", () => {
  assert.equal(fireCharacterName(" e\u0301 \n"), "é");
  assert.equal(fireCharacterName("坏\n名字"), null);
  assert.equal(fireCharacterName("a".repeat(33)), null);
  const name = "甲".repeat(32);
  const store = { ...emptyFireProgress(), active: name, characters: [blankFireCharacter(name)] };
  const restored = appendFireProgress(store, store);
  assert.equal(restored.active.length, 32);
  assert.ok(restored.active.endsWith("（导入）"));
  assert.deepEqual(parseFireProgress(JSON.stringify(restored), items), restored);
});

test("applying a checkbox change to the newest local state retains independent changes from another tab", () => {
  assert.deepEqual(editFireChecks([1], [1, 2], [1, 3]), [1, 3, 2]);
  assert.deepEqual(editFireChecks([1, 2], [1], [1, 2, 3]), [1, 3]);
  assert.deepEqual(editFireChecks(["甲"], ["甲", "乙"], ["甲", "乙", "丙"]), ["甲", "乙", "丙"]);
});
