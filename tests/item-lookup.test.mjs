import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

async function loadDataModule(name) {
  const source = readFileSync(new URL(`../docs/.vitepress/data/${name}.ts`, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { items } = await loadDataModule("items");
const { itemNoteKey, itemNoteEntries, matchesItem } = await loadDataModule("item-lookup");

test("every item note search result resolves to its exact source record, including reused section numbers", () => {
  const entries = itemNoteEntries(items);
  assert.equal(new Set(entries.map(entry => entry.url)).size, items.length);
  for (const [index, entry] of entries.entries()) {
    const params = new URL(entry.url, "https://wiki.test").searchParams;
    const target = items.filter(item =>
      (!params.has("record") || itemNoteKey(item) === params.get("record")) &&
      matchesItem(params.get("q"), item.id, [item.name, item.inventer, item.note]));
    assert.deepEqual(target, [items[index]]);
  }
});

test("numeric and text searches preserve different records under the same number", () => {
  const lookup = query => items.filter(item => matchesItem(query, item.id, [item.name, item.note, item.inventer]));
  assert.deepEqual(lookup("３５").map(row => row.name), ["象牙", "霸王钳"]);
  assert.deepEqual(lookup("0").map(row => row.name), ["※火淬之令"]);
  assert.deepEqual(lookup("蓝牙 35").map(row => row.name), ["霸王钳"]);
});
