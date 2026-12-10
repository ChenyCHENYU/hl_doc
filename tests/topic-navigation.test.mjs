import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const docs = new URL("../docs/", import.meta.url);
const read = (path) => readFileSync(new URL(path, docs), "utf8");

async function loadTypeScript(path) {
  const { outputText } = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

const { extraHelpCategories, topicNavigation } = await loadTypeScript(".vitepress/theme/topic-navigation.ts");
const { helpCategories } = await loadTypeScript(".vitepress/data/helpToc.ts");
const library = JSON.parse(read(".vitepress/data/library.json"));
const sidebar = JSON.parse(read(".vitepress/data/help-sidebar.json"));

const base = "https://wiki.test";
const libraryCategoryNames = new Set(library.map((entry) => entry.cat));
const guideAnchors = new Set(helpCategories.map((category) => category.title));
const extraAnchors = new Map(extraHelpCategories.map((category) => [category.anchor, category.sidebar]));

test("each original article's header leads to a real listing, category, or help section", () => {
  for (const dir of ["guide/library", "guide/topics", "quests", "pets"]) {
    for (const file of readdirSync(new URL(`${dir}/`, docs)).filter((file) => file.endsWith(".md"))) {
      const markdown = read(`${dir}/${file}`);
      const header = /<TopicHeader cat="([^"]+)" src="[^"]+"/.exec(markdown);
      if (!header) continue;

      const { parent, link, source } = topicNavigation(header[1]);
      const target = new URL(link?.href ?? parent.href, base);
      if (dir === "guide/library") {
        assert.equal(target.pathname, "/guide/library/", file);
        assert.equal(target.searchParams.get("cat"), library.find((entry) => entry.slug === file.slice(0, -3))?.cat, file);
        assert.ok(libraryCategoryNames.has(target.searchParams.get("cat")), file);
        assert.equal(source, "玩家文库原档", file);
      } else if (dir === "guide/topics") {
        const anchor = decodeURIComponent(target.hash.slice(1));
        assert.equal(target.pathname, "/guide/", file);
        assert.equal(source, "游戏内宝典", file);
        if (extraAnchors.has(anchor)) {
          const group = sidebar.find((group) => group.text === extraAnchors.get(anchor));
          assert.ok(group?.items.some((item) => item.link === `/guide/topics/${file.slice(0, -3)}`), file);
        } else {
          assert.ok(guideAnchors.has(anchor), file);
        }
      } else {
        assert.equal(target.pathname, `/${dir}/`, file);
        assert.equal(source, dir === "quests" ? "玩家攻略原稿" : "图鉴数据整理", file);
      }
    }
  }
});

test("an unknown category returns to the guide without a fabricated anchor or source", () => {
  const topic = topicNavigation("待核对类别");
  assert.equal(topic.parent.href, "/guide/");
  assert.equal(topic.link, null);
  assert.equal(topic.source, "资料来源");
});
