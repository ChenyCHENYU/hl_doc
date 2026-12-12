import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { h } from "vue";
import { renderToString } from "vue/server-renderer";
import { parse, compileScript } from "vue/compiler-sfc";

const read = (path) => readFileSync(new URL("../docs/.vitepress/theme/" + path, import.meta.url), "utf8");
const filename = "ForgeGuide.vue";
const { descriptor } = parse(read("components/" + filename), { filename });
const script = compileScript(descriptor, { id: "forge", inlineTemplate: true, templateOptions: { ssr: true } });
function moduleUrl(source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
}

// Exercise the actual static SVG before the client attaches any event handlers.
const { default: ForgeGuide } = await import(moduleUrl(script.content
  .replace(/from ["'](vue(?:\/server-renderer)?)["']/g, (_, specifier) => `from "${import.meta.resolve(specifier)}"`)
  .replace('"../evolution"', JSON.stringify(moduleUrl(read("evolution.ts"))))
  .replace('"vitepress"', JSON.stringify(moduleUrl("export const withBase = path => path")))));

test("five elemental labels are centered on distinct, fully visible nodes with directional arrows", async () => {
  const html = await renderToString(h(ForgeGuide, { cycleOnly: true }));
  assert.doesNotMatch(html, /NaN|Infinity|<button|<table/);
  const nodes = Array.from(html.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g));
  const labels = Array.from(html.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>([^<]+)<\/text>/g));
  assert.equal(nodes.length, 5);
  assert.equal(new Set(nodes.map(([, x, y]) => [x, y].join())).size, 5);
  assert.equal(labels.map(([, , , name]) => name).join(""), "金水木火土");
  for (const [i, [, x, y, r]] of nodes.entries()) {
    assert.ok([x, y].every(p => Number(p) > Number(r) && Number(p) < 260 - Number(r)));
    assert.equal(labels[i][1], x);
    assert.ok(Math.abs(Number(labels[i][2]) - Number(y)) < Number(r));
  }
  assert.equal(html.match(/marker-end="url\(#[^"]+-sheng\)"/g)?.length, 5);
  assert.equal(html.match(/marker-end="url\(#[^"]+-ke\)"/g)?.length, 5);
  assert.match(html, /金生水、水生木、木生火、火生土、土生金/);
  assert.match(html, /金克木、木克土、土克水、水克火、火克金/);
});

test("the fire example distinguishes companion effects from the main equipment's own stat", async () => {
  const html = await renderToString(h(ForgeGuide));
  const rows = Array.from(html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs), ([, row]) => row.replace(/<[^>]+>|\s+/g, ""));
  assert.deepEqual(rows.slice(1), [
    "头饰火生土↑血量上升", "身饰木生火↑攻击和内力上升，以攻击为主",
    "防具火克金↓防御下降，可能变为负值", "鞋水克火↓攻击下降，陪炼装备越好降得越多", "武器同类↑攻击可能上升",
  ]);
});
