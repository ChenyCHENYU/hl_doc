import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { nextTick, reactive, ref } from "vue";

const compiled = ts.transpileModule(readFileSync(new URL("../docs/.vitepress/theme/tower-comparison.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { buildComparisonGroups, cellText, compareField, comparisonFields, deltaText, identityKey } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const bridgeCode = ts.transpileModule(readFileSync(new URL("../docs/.vitepress/theme/query-state.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText.replace(/from ["']vue["']/, `from ${JSON.stringify(import.meta.resolve("vue"))}`);
const { createPageQueryBinding } = await import(`data:text/javascript;base64,${Buffer.from(bridgeCode).toString("base64")}`);
const historical = JSON.parse(readFileSync(new URL("../docs/.vitepress/data/tower-2016.json", import.meta.url), "utf8"));
const collected = JSON.parse(readFileSync(new URL("../docs/.vitepress/data/tower-defense.json", import.meta.url), "utf8"));
const groups = buildComparisonGroups(historical.defence, collected);
const identity = { floor: "50", monster: "呆刺头", element: "金" };
const find = (floor) => groups.find((group) => group.identity.floor === floor);

test("actual default compares the water-defence field of the exact floor-50 metal monster", () => {
  const group = groups.find((group) => group.id === identityKey(identity));
  assert.ok(group);
  const result = compareField(group, "defWater");
  assert.equal(result.historical.value, 5800);
  assert.equal(result.collected.value, 5550);
  assert.equal(result.delta, -250);
  assert.equal(deltaText(result.delta), "-250");
});

test("the real defence datasets have 78 exact pairs, one changed field, and four single-source identities", () => {
  const paired = groups.filter((group) => group.historical.length === 1 && group.collected.length === 1);
  assert.equal(groups.length, 82);
  assert.equal(paired.length, 78);
  assert.equal(groups.filter((group) => !group.historical.length || !group.collected.length).length, 4);
  const differences = paired.flatMap((group) => comparisonFields.flatMap(({ key }) => {
    const { delta } = compareField(group, key);
    return delta !== null && delta !== 0 ? [[group.identity.floor, key, delta]] : [];
  }));
  assert.deepEqual(differences, [["50", "defWater", -250]]);
  assert.ok(comparisonFields.every(({ key }) => !Object.hasOwn(historical.damage[0], key)));
});

test("same floor with another monster or element never pairs", () => {
  const rows = [
    { ...identity, monster: "另一只怪物", defWater: "5550" },
    { ...identity, element: "水", defWater: "5550" },
  ];
  const result = buildComparisonGroups([{ ...identity, defWater: "5800" }], rows);
  assert.equal(result.length, 3);
  for (const group of result) assert.equal(compareField(group, "defWater").delta, null);
});

test("missing identity, blank field and unparseable text stay distinct and never become zero", () => {
  const floor79 = compareField(find("79"), "defWater");
  assert.equal(floor79.historical.state, "missing-row");
  assert.equal(floor79.collected.state, "missing-value");
  assert.equal(cellText(floor79.historical), "未收录该身份");
  assert.equal(cellText(floor79.collected), "数值未填");
  assert.equal(floor79.delta, null);
  for (const invalid of ["", "  ", null, undefined, "5500–5800", "0x10", true, Infinity]) {
    const group = buildComparisonGroups([{ ...identity, defWater: "1" }], [{ ...identity, defWater: invalid }])[0];
    assert.equal(compareField(group, "defWater").collected.value, null);
    assert.equal(compareField(group, "defWater").delta, null);
  }
});

test("zero, positive and negative differences preserve their numeric meaning", () => {
  for (const [value, expected, text] of [["0", -10, "-10"], ["10", 0, "0"], ["12.5", 2.5, "+2.5"]]) {
    const group = buildComparisonGroups([{ ...identity, defWater: "10" }], [{ ...identity, defWater: value }])[0];
    const result = compareField(group, "defWater");
    assert.equal(result.collected.state, "value");
    assert.equal(result.delta, expected);
    assert.equal(deltaText(result.delta), text);
  }
  assert.equal(deltaText(null), "不可比较");
});

test("duplicate exact identities are reported as ambiguous instead of selecting the first row", () => {
  const result = buildComparisonGroups([{ ...identity, defWater: "5800" }, { ...identity, defWater: "5700" }], [{ ...identity, defWater: "5550" }]);
  assert.equal(result.length, 1);
  assert.equal(compareField(result[0], "defWater").historical.state, "ambiguous");
  assert.equal(compareField(result[0], "defWater").delta, null);
});

test("the copper hall stays a separate identity and its blank elemental fields remain missing", () => {
  const group = find("铜人殿");
  assert.equal(group.identity.monster, "旺旺");
  assert.equal(group.historical.length, 0);
  assert.equal(compareField(group, "defWater").collected.state, "value");
  assert.equal(compareField(group, "defMetal").collected.state, "missing-value");
});

test("comparison and historical table query controls coexist through edits and back navigation", async () => {
  const route = reactive({ path: "/monsters/archive-2016", query: "?floor=50&tab=damage", hash: "#历史原表" });
  const router = { route, async go(href) {
    const url = new URL(href, "https://example.test");
    route.query = url.search;
  } };
  const floor = ref("");
  const tab = ref("defence");
  const comparedFloor = ref("50");
  const comparison = createPageQueryBinding(router, [comparedFloor], {
    keys: ["compareFloor"],
    read(params) { comparedFloor.value = params.get("compareFloor") || "50"; },
    write: () => ({ compareFloor: comparedFloor.value }),
  });
  const table = createPageQueryBinding(router, [floor, tab], {
    keys: ["floor", "tab"],
    read(params) { floor.value = params.get("floor") || ""; tab.value = params.get("tab") || "defence"; },
    write: () => ({ floor: floor.value, tab: tab.value === "damage" ? "damage" : null }),
  });
  try {
    comparison.start(); table.start();
    comparedFloor.value = "79";
    await nextTick();
    assert.equal(new URLSearchParams(route.query).get("floor"), "50");
    assert.equal(new URLSearchParams(route.query).get("tab"), "damage");
    floor.value = "12";
    await nextTick();
    assert.equal(comparedFloor.value, "79");
    assert.equal(new URLSearchParams(route.query).get("compareFloor"), "79");
    route.query = "?floor=50&tab=damage";
    await nextTick();
    assert.equal(comparedFloor.value, "50");
    assert.equal(floor.value, "50");
    assert.equal(tab.value, "damage");
    assert.equal(route.hash, "#历史原表");
  } finally { comparison.stop(); table.stop(); }
});
