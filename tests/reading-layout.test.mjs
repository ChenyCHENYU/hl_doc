import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { createMarkdownRenderer } from "vitepress";

const docs = new URL("../docs/", import.meta.url);
const read = (path) => readFileSync(new URL(path, docs), "utf8");
const { outputText } = ts.transpileModule(read(".vitepress/theme/reading-layout.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { installReadingLayout } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
const md = await createMarkdownRenderer(fileURLToPath(docs), { config: installReadingLayout });

function render(relativePath, original = false) {
  const path = fileURLToPath(new URL(relativePath, docs));
  // Use the same Markdown renderer but skip the article-specific rules.
  return md.render(read(relativePath), { path, relativePath: original ? "ref.md" : relativePath });
}

const article = (slug) => render(`guide/library/${slug}.md`);
const attributes = (html, pattern) => [...html.matchAll(pattern)].map((m) => m[1]);

test("archive layout preserves existing anchors, links and navigable contents", () => {
  for (const dir of ["guide/library", "guide/topics"]) {
    for (const file of readdirSync(new URL(`${dir}/`, docs)).filter((f) => f.endsWith(".md"))) {
      const route = `${dir}/${file}`;
      const html = render(route);
      const original = render(route, true);
      if (original === html) continue;
      const ids = attributes(html, / id="([^"]+)"/g);
      const anchors = new Set(ids);
      assert.equal(anchors.size, ids.length, `duplicate id in ${route}`);
      for (const id of attributes(original, / id="([^"]+)"/g)) {
        assert.ok(anchors.has(id), `lost #${id} in ${route}`);
      }
      const links = (text) => attributes(text, / href="([^"#][^"]*)"/g).sort();
      assert.deepEqual(links(html), links(original), route);
      for (const nav of html.match(/<nav[^>]*archive-index[^>]*>[\s\S]*?<\/nav>/g) ?? []) {
        for (const id of attributes(nav, /href="#([^"]+)"/g)) {
          assert.ok(anchors.has(id), `missing #${id} in ${route}`);
        }
      }
      assert.doesNotMatch(html, /<p[^>]*>[^<]*## /, route);
    }
  }
});

test("pet distribution keeps all regions, rows, first records and ambiguous notes", () => {
  const distribution = article("bd-002");
  assert.equal(distribution.match(/<table class="archive-table archive-distribution"/g).length, 13);
  assert.equal(distribution.match(/<td data-label="地点">/g).length, 419);
  assert.match(distribution, /<td data-label="备注">硬骨鳄 1302 水 \(约要3200的防\)<\/td>/);
  const otherEdition = article("lib-009");
  assert.equal(otherEdition.match(/<th>宠物<\/th>/g).length, 14);
  assert.match(otherEdition, /<tbody>\s*<tr>\s*<td>纳瓦霍<\/td>\s*<td>3<\/td>/);
});

test("quest branches and long forging records have distinct levels of detail", () => {
  const paths = article("bd-291");
  assert.equal(paths.match(/<h3 /g).length, 10);
  assert.match(paths, /<h2 id="幻灵仙道"/);
  assert.match(paths, /<h2 id="幻灵魔道"/);
  assert.match(article("bd-314"), /<h2 [^>]*>水行令 19–24/);
  const festival = article("bd-233");
  assert.equal(festival.match(/<tbody>([\s\S]*?)<\/tbody>/)[1].match(/<tr>/g).length, 27);
  assert.equal(festival.match(/<li>\d+个极限头饰/g).length, 41);
  assert.match(festival, /41个极限头饰 <strong>\+4593<\/strong>/);
});
