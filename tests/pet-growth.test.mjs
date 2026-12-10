import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { parse, compileScript, compileTemplate, compileStyle } from "vue/compiler-sfc";

const helper = ts.transpileModule(readFileSync(new URL("../docs/.vitepress/theme/pet-growth.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { calculateManualGrowth, formatGrowthValue } = await import(`data:text/javascript;base64,${Buffer.from(helper).toString("base64")}`);
const input = (overrides = {}) => ({ level: "101", attack: "50", defence: "100", agility: "160", initialTotal: "10", target: "", sameBasis: true, ...overrides });

test("source formula uses level minus one and the entered initial sum", () => {
  assert.deepEqual(calculateManualGrowth(input()), {
    valid: true, level: 101, currentTotal: 310, initialTotal: 10, growth: 3,
    target: null, difference: null,
  });
  assert.equal(calculateManualGrowth(input({ initialTotal: "20" })).growth, 2.9);
  const comparison = calculateManualGrowth(input({ target: "3.3" }));
  assert.equal(comparison.target, 3.3);
  assert.ok(Math.abs(comparison.difference - (-0.3)) < 1e-12);
});

test("level one, fractional levels, missing numbers and non-decimal syntax are rejected", () => {
  for (const level of ["1", "0", "2.5", "-2", "", "Infinity", "NaN", "1e3"]) {
    const result = calculateManualGrowth(input({ level }));
    assert.equal(result.valid, false, level);
    assert.ok(result.errors.level, level);
  }
  for (const attack of ["", "-1", "1,000", "12abc", "0x20", "Infinity", "NaN", "1e3"]) {
    const result = calculateManualGrowth(input({ attack }));
    assert.equal(result.valid, false, attack);
    assert.ok(result.errors.attack, attack);
  }
});

test("normal decimal and fullwidth input are accepted without integer rounding", () => {
  const result = calculateManualGrowth(input({ level: " １０１ ", attack: "５．５", defence: "2.5", agility: "12.25", target: "   " }));
  assert.equal(result.valid, true);
  assert.equal(result.currentTotal, 20.25);
  assert.equal(result.growth, 0.1025);
  assert.equal(result.target, null);
});

test("a common input basis is required and a lower current total is unresolved", () => {
  assert.ok(calculateManualGrowth(input({ sameBasis: false })).errors.sameBasis);
  const result = calculateManualGrowth(input({ attack: "1", defence: "1", agility: "1" }));
  assert.equal(result.valid, false);
  assert.ok(result.errors.initialTotal);
  assert.equal(calculateManualGrowth(input({ attack: "3", defence: "3", agility: "4" })).growth, 0);
});

test("out-of-range input and an unsafe summed total are rejected", () => {
  assert.ok(calculateManualGrowth(input({ attack: "9007199254740992" })).errors.attack);
  assert.ok(calculateManualGrowth(input({ attack: "9007199254740990", defence: "10" })).errors.attack);
  assert.ok(calculateManualGrowth(input({ target: "-1" })).errors.target);
});

test("small nonzero results are not presented as rounded zero", () => {
  const result = calculateManualGrowth(input({ level: "100000001", attack: "3", defence: "3", agility: "5" }));
  assert.equal(result.growth, 1e-8);
  assert.equal(formatGrowthValue(result.growth), "1.0000e-8");
  assert.equal(formatGrowthValue(0), "0");
  assert.equal(formatGrowthValue(125.92), "125.92");
});

test("calculator component template, script and responsive CSS compile", () => {
  const filename = "PetGrowthCalculator.vue";
  const source = readFileSync(new URL(`../docs/.vitepress/theme/components/${filename}`, import.meta.url), "utf8");
  const { descriptor, errors } = parse(source, { filename });
  assert.deepEqual(errors, []);
  const script = compileScript(descriptor, { id: "growth-test" });
  const template = compileTemplate({ source: descriptor.template.content, filename, id: "growth-test", compilerOptions: { bindingMetadata: script.bindings } });
  assert.deepEqual(template.errors, []);
  const style = compileStyle({ source: descriptor.styles[0].content, filename, id: "growth-test", scoped: true });
  assert.deepEqual(style.errors, []);
});
