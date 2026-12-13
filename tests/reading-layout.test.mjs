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

test("forging rules keep old links and expose a labelled comparison for narrow screens", () => {
  const html = render("guide/topics/help23.md");
  for (const id of ["当两个装备进行炼化的时候", "五行、八卦的对应关系", "小资料"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  const comparisons = html.match(/<table class="archive-table reading-card-table"[^>]*>[\s\S]*?<\/table>/g);
  assert.equal(comparisons.length, 3);
  assert.equal(comparisons[0].match(/<tr role="row">/g).length, 6);
  assert.match(comparisons[0], /data-label="示例">火武器配金防具/);
  assert.match(html, /后一次效果会覆盖上一次/);
  assert.match(html, /<nav [^>]*archive-index/);
});

test("named archive entries keep continuation lines and old version data", () => {
  const pets = article("lib-002");
  assert.match(pets, /白毛象<\/a>来换一只一级的酷刺头[^<]*在梨春原和四桥原也有/);
  const rows = [...pets.matchAll(/<td role="cell" data-label="宠物">(.*?)<\/td>\s*<td role="cell" data-label="旧稿获取记录">(.*?)<\/td>/gs)];
  const expected = { 4: "石壁洞口", 126: "个人天关57关", 212: "由阿第达斯进化得到", 290: "树城赌场10000筹码", 304: "水城赌场10000筹码" };
  for (const [pet, record] of Object.entries(expected)) {
    const url = new RegExp(`/pets/${pet}(?:\\.html)?"`);
    const row = rows.find(([, name]) => url.test(name));
    assert.ok(row?.[2].includes(record), `lost the acquisition record for pet ${pet}`);
  }
  assert.match(pets, /<h3 id="旧稿记载的进化链"/);
  assert.ok(!rows.some(([, , details]) => details.includes("招魂使者")));
  const items = article("lib-094");
  assert.match(items, /data-label="物品">鲁班秘录<\/td>/);
  assert.match(items, /<h2 id="丹药配方"/);
  assert.match(article("bd-163"), /<td>99<\/td>\s*<td>1<\/td>\s*<td>7892<\/td>\s*<td>8249<\/td>/);
});

test("equipment requirements and cultivation steps stay in their original sections", () => {
  const html = render("guide/topics/help65.md");
  const equipment = html.slice(html.indexOf('<h2 id="二、'), html.indexOf('<h2 id="三、'));
  assert.match(equipment, /第 3 代<\/td>\s*<td[^>]*>500 级及以上<\/td>/);
  assert.match(equipment, /6－10％/);
  const cultivation = html.slice(html.indexOf('<h2 id="六、'), html.indexOf('<h2 id="七、'));
  assert.match(cultivation, /超级梦宠/);
  assert.equal(cultivation.match(/<li>/g)?.length, 4);
  const ascend = render("quests/ascend.md");
  assert.match(ascend, /璇紫出现时段待核对/);
  assert.match(ascend, /<li>\s*(?:<p>)?再到守侯洞窟找魅影/);
  assert.match(ascend, /得到九阳丹和风火令/);
  assert.match(ascend, /的彩虹仙子处于出征状态/);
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
