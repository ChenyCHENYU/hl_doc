import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const dataDir = new URL("../docs/.vitepress/data/", import.meta.url);
const data = (name) => readFileSync(new URL(name, dataDir), "utf8");
async function load(name) {
  const { outputText } = ts.transpileModule(data(name), { compilerOptions: {
    module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
  } });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}
const { getQuestReturn, questReference } = await load("quest-references.ts");
const { fireMaterialSteps, fireStagePets, fireStages } = await load("fire-checklist.ts");
const { stages } = await load("ascension.ts");
const { woodStages } = await load("wood-quest.ts");
const flows = JSON.parse(data("quest-flows.json"));
const pets = new Map(JSON.parse(data("pet-codex.json")).map(({ id, name }) => [id, name]));
const site = "https://wiki.example";

test("fire preparation terms map to real steps and each referenced pet keeps its published identity", () => {
  const steps = new Set(fireStages.map(({ n }) => n));
  assert.equal(steps.size, 19);
  for (const { term } of flows.fire.prep) assert.ok(steps.has(fireMaterialSteps[term]), term);
  for (const [step, links] of Object.entries(fireStagePets)) {
    assert.ok(steps.has(Number(step)));
    for (const { id, name } of links) assert.equal(pets.get(id), name);
  }
  assert.deepEqual(fireStagePets[14], [{ id: 266, name: "小叮咚" }]);
});

test("a map link retains its filter and a return to the exact source step", () => {
  const { maps, npcs } = JSON.parse(data("client-catalog.json"));
  for (const [quest, step, mapId, place, name] of [
    ["fire", 10, 300039, "玉洁桥", "常枫"], ["fire", 14, 500008, "紫阳门", "小叮咚"], ["water", 6, 700013, "凰之谷", "罗锅"],
    ["water", 13, 300017, "独木原", "欧欧"],
  ]) {
    assert.equal(maps.find(({ id }) => id === mapId)?.name, place);
    assert.ok(npcs.find((npc) => npc.name === name && npc.mapId === mapId));
    const anchor = `${quest}-step-${step}`;
    const url = new URL(questReference("/maps/atlas", { tab: "npc", q: name, map: String(mapId) }, quest, anchor), site);
    assert.equal(url.searchParams.get("q"), name);
    assert.equal(url.searchParams.get("map"), String(mapId));
    assert.equal(getQuestReturn(url.search)?.href, `/quests/${quest}#${anchor}`);
  }
});

test("every implemented task anchor is accepted and malformed return targets are rejected", () => {
  const anchorsByKind = {
    fire: ["fire-materials", ...flows.fire.steps.map(({ n }) => `fire-step-${n}`)],
    water: ["water-materials", ...flows.water.steps.map(({ n }) => `water-step-${n}`)],
    wood: ["wood-ending", ...woodStages.map(({ n }) => `wood-step-${n}`)],
    ascension: stages.map(({ key }) => `asc-stage-${key}`),
  };
  for (const [kind, anchors] of Object.entries(anchorsByKind)) {
    for (const anchor of anchors) {
      const url = new URL(questReference("/pets/118", {}, kind, anchor), site);
      assert.equal(getQuestReturn(url.search)?.href, `/quests/${kind}#${anchor}`);
    }
  }
  for (const value of ["https://example.test", "fire:fire-step-0", "fire:fire-step-20", "water:water-step-25",
    "wood:wood-step-19", "constructor:fire-step-1", "ascension:asc-stage-turn6", "fire:fire-step-1:extra"]) {
    assert.equal(getQuestReturn(new URLSearchParams({ from: value }).toString()), null);
  }
});

test("a reference can target a page section without losing the task return or existing filters", () => {
  const target = new URL(questReference("/maps/?q=原值&view=map#ice-crystal", { q: "常枫" }, "fire", "fire-step-10"), site);
  assert.equal(target.hash, "#ice-crystal");
  assert.equal(target.searchParams.get("q"), "常枫");
  assert.equal(target.searchParams.get("view"), "map");
  assert.equal(getQuestReturn(target.search)?.href, "/quests/fire#fire-step-10");
});
