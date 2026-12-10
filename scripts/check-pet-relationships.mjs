import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, compileScript, compileTemplate } from "vue/compiler-sfc";
import ts from "typescript";

// Node 20 also runs this check; no native TypeScript loader or new package needed.
async function loadPureTypeScript(filename) {
  const source = readFileSync(new URL(`../docs/.vitepress/theme/${filename}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
}
const { buildEvolutionGraph, computeLineages, getPetEvolution } = await loadPureTypeScript("evolution.ts");
const { createDialogOwnership, shouldDismissForNavigation } = await loadPureTypeScript("dialog-ownership.ts");
const { findPetStat, trustedDistribution, trustedRadarValues, petStatSources } = await loadPureTypeScript("pet-stats.ts");

const codex = JSON.parse(readFileSync(new URL("../docs/.vitepress/data/pet-codex.json", import.meta.url)));
const graph = buildEvolutionGraph(codex);
const checks = [];
function check(name, action) { action(); checks.push(name); }

check("Every existing pet remains present in each of its detail paths", () => {
  for (const pet of codex) {
    const context = getPetEvolution(codex, pet.id);
    assert.equal(context.current.id, pet.id);
    assert.ok(context.normal.length);
    for (const path of context.normal) {
      assert.ok(path.chain.some((member) => member.id === pet.id), `${pet.id}:${pet.name}`);
      assert.equal(new Set(path.chain.map((member) => member.id)).size, path.chain.length);
      assert.equal(path.edges.length, path.chain.length - 1);
      for (const [i, edge] of path.edges.entries()) {
        assert.equal(edge.kind, "normal");
        assert.equal(edge.from.id, path.chain[i].id);
        assert.equal(edge.to.id, path.chain[i + 1].id);
      }
    }
  }
});

check("Published sample URLs keep their identity and normal ancestors", () => {
  for (const [id, name] of [[14, "拂叶鸠"], [17, "雪凤凰"]]) {
    const detail = getPetEvolution(codex, id);
    assert.equal(detail.current.name, name);
    assert.deepEqual(detail.normal[0].chain.map((pet) => pet.name), ["露露鸟", "拂叶鸠", "雪凤凰", "赤龙"]);
    assert.ok(detail.special.some((edge) => edge.from.name === "酷刺头" && edge.targetName === "拂叶鸠"));
    assert.ok(!detail.normal.some((path) => path.chain.some((pet) => pet.name === "酷刺头")));
  }
});

check("Special-only pets and missing targets do not invent normal chains or links", () => {
  const detail = getPetEvolution(codex, 1);
  assert.deepEqual(detail.normal[0].chain.map((pet) => pet.id), [1]);
  assert.ok(detail.special.some((edge) => edge.to?.id === 14));
  const missing = graph.edges.find((edge) => edge.from.name === "蓝大嘴" && edge.targetName === "电精魄");
  assert.equal(missing.kind, "historical_special");
  assert.equal(missing.to, null);
  assert.equal(missing.resolution, "missing");
});

function pet(id, name, evolveNormal = "", evolveIllegal = "", element = "metal") {
  return { id, name, evolveNormal, evolveIllegal, element, type: "", image: null };
}
check("Normal convergence retains separate paths and cycles terminate", () => {
  const sample = [pet(1, "甲", "丙"), pet(2, "乙", "丙"), pet(3, "丙", "丁"), pet(4, "丁"), pet(5, "戊", "", "丙")];
  assert.deepEqual(getPetEvolution(sample, 3).normal.map((path) => path.chain.map((p) => p.name)), [["甲", "丙", "丁"], ["乙", "丙", "丁"]]);
  const cyclic = [pet(1, "甲", "乙"), pet(2, "乙", "甲")];
  assert.equal(computeLineages(cyclic)[0].cyclic, true);
  assert.equal(getPetEvolution(cyclic, 2).normal[0].chain.length, 2);
});
check("Ambiguous names and different elements never silently bind", () => {
  const sample = [pet(1, "甲", "乙"), pet(2, "乙"), pet(3, "乙")];
  assert.equal(buildEvolutionGraph(sample).edges[0].resolution, "ambiguous");
  assert.equal(getPetEvolution(sample, 1).normal[0].chain.length, 1);
  assert.equal(buildEvolutionGraph([pet(1, "甲", "乙"), pet(2, "乙", "", "", "wood")]).edges[0].resolution, "element_mismatch");
});

const source = { document: "金系.docx", sha256: "a".repeat(64), table: 1, row: 2 };
const verified = { name: "测试宠", element: "metal", atk: "6.1", def: "2.7", agi: "7.2", hp: "32", growth3: "4", growthHp: "2.9", distribution: [38, 17, 45], provenance: [source], verification: { status: "source_parsed", scope: "source_structure_only", issues: [], gameVerified: false } };
check("Only complete sourced and valid records draw charts", () => {
  assert.deepEqual(trustedRadarValues(verified), [6.1, 2.7, 7.2, 32, 4]);
  assert.deepEqual(trustedDistribution(verified), [38, 17, 45]);
  for (const record of [
    { ...verified, hp: null },
    { ...verified, growth3: "?" },
    { ...verified, growthHp: null },
    { ...verified, distribution: [8, 17, 45] },
    { ...verified, provenance: [] },
    { ...verified, provenance: [{ ...source, sha256: "invalid", row: 0 }] },
    { ...verified, verification: { ...verified.verification, status: "needs_review" } },
    { ...verified, verification: { ...verified.verification, status: "conflict" } },
    { ...verified, verification: undefined },
  ]) assert.deepEqual(trustedRadarValues(record), []);
  assert.equal(petStatSources(verified), "金系.docx · 表1第2行");
});
check("Identity matching respects element and requires sourced aliases", () => {
  assert.equal(findPetStat([verified], { name: "测试宠", element: "wood" }).record, null);
  assert.equal(findPetStat([verified, { ...verified }], verified).status, "conflict");
  const original = { ...verified, name: "兰萌萌" };
  const codexPet = { name: "蓝萌萌", element: "metal" };
  assert.equal(findPetStat([original], codexPet).status, "matched");
  assert.equal(findPetStat([original], codexPet, []).record, null);
  assert.equal(findPetStat([original], codexPet, [{ sourceName: "兰萌萌", codexName: "蓝萌萌", element: "metal", evidence: "" }]).record, null);
  assert.equal(findPetStat([original], codexPet, [{ sourceName: "兰萌萌", codexName: "蓝萌萌", element: "metal", evidence: "fixture: independently confirmed identity" }]).record.name, "兰萌萌");
});
check("Closing a preview releases only its own scroll lock", () => {
  const registry = createDialogOwnership();
  const a = Symbol(), b = Symbol();
  assert.equal(registry.open(a), 1);
  assert.equal(registry.open(a), 1);
  assert.equal(registry.open(b), 2);
  assert.equal(registry.close(a), 1);
  assert.equal(registry.close(a), 1);
  assert.equal(registry.close(b), 0);
});
check("Normal navigation dismisses while in-dialog selection and new tabs do not", () => {
  const event = { button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  const link = { target: "", download: false };
  assert.equal(shouldDismissForNavigation(event, link), true);
  assert.equal(shouldDismissForNavigation({ ...event, defaultPrevented: true }, link), false);
  assert.equal(shouldDismissForNavigation(event, { ...link, target: "_blank" }), false);
  assert.equal(shouldDismissForNavigation(event, { ...link, download: true }), false);
  for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) assert.equal(shouldDismissForNavigation({ ...event, [key]: true }, link), false);
});
check("Changed Vue components compile with their template bindings", () => {
  for (const name of ["PetDetail", "PetQuickView", "EvolutionExplorer", "EvolutionShowcase"]) {
    const filename = `docs/.vitepress/theme/components/${name}.vue`;
    const { descriptor, errors } = parse(readFileSync(filename, "utf8"), { filename });
    assert.deepEqual(errors, []);
    const script = compileScript(descriptor, { id: name });
    const template = compileTemplate({ source: descriptor.template.content, filename, id: name, compilerOptions: { bindingMetadata: script.bindings } });
    assert.deepEqual(template.errors, [], filename);
  }
});

console.log(JSON.stringify({ passed: true, checks: checks.length, petDetailsChecked: codex.length,
  normalEdges: graph.edges.filter((edge) => edge.kind === "normal").length,
  historicalSpecialEdges: graph.edges.filter((edge) => edge.kind === "historical_special").length,
  missingTargets: graph.edges.filter((edge) => !edge.to).map((edge) => `${edge.from.name}→${edge.targetName}`),
  cases: checks }, null, 2));
