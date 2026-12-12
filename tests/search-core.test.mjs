import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const dir = new URL("../docs/.vitepress/data/", import.meta.url);
const read = (name) => readFileSync(new URL(name, dir), "utf8");
const { outputText } = ts.transpileModule(read("search-core.ts"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { matchSearch, indexEntry, isDirectSearchMatch, selectDirectSearchMatch, highlights, compactSearchText, searchExcerpt } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

const flows = JSON.parse(read("quest-flows.json"));
const pets = JSON.parse(read("pet-codex.json"));
const catalog = JSON.parse(read("client-catalog.json"));
const equipment = new Map(catalog.equipment.map((item) => [item.id, item]));
const tower = JSON.parse(read("tower-defense.json"));
const archivedTower = JSON.parse(read("tower-2016.json"));
const roster = JSON.parse(read("tower-roster.json"));
const rosterUrl = floor => `/monsters/?view=roster&floor=${floor}#百层天关`;
const entries = [
  { title: "五转飞升详细攻略仙道", group: "文库", url: "/guide/library/bd-025", detail: "怎样飞升", aliases: ["五转"] },
  { title: "五转飞升条件", group: "攻略", url: "/quests/ascension#asc-stage-turn5", detail: "五转条件", aliases: ["飞五转"], primary: true },
  { title: "五色灵石", group: "物品", url: "/items/?q=4", detail: "测试首字中的汉字数字" },
  { title: "银子", group: "专题", url: "/guide/cards/gl?topic=help18", detail: "银行和斗宠" },
  { title: "玉洁桥 · 冰晶换取点", group: "地图", url: "/maps/#ice-crystal", detail: "常枫（40,20）", aliases: ["常枫"] },
  { title: "水行令 6 快速说明", group: "文库", url: "/guide/library/water.html", detail: "水任务第六步" },
  { title: "天关第50层", group: "地图", url: "/maps/atlas?q=50", detail: "地图档案" },
  {
    title: equipment.get(300).name,
    group: "物品", url: "/items/?tab=equipment&q=300", detail: "装备编号 300", aliases: ["300"],
  },
  ...Object.entries(flows).flatMap(([quest, flow]) => flow.steps.map((step) => ({
    title: `${quest === "fire" ? "火" : "水"}行令 ${step.n}`,
    url: `/quests/${quest}#${quest}-step-${step.n}`, group: "攻略", detail: step.text,
  }))),
  ...catalog.shops.map((shop) => ({
    title: shop.name, group: "物品", url: `/items/shops?shop=${shop.id}`, detail: `${shop.items.length} 项商品`,
    stockItems: shop.items.map((id) => equipment.get(id)).filter(Boolean),
  })),
  ...pets.map((pet) => ({
    group: "宠物", title: pet.name, url: `/pets/${pet.id}`, detail: pet.type, primary: true,
    petId: pet.id, petNames: pet.price ? [pet.price.name] : [],
    petAcquisition: {
      reshape: pet.price ? `可用灵石重塑获得。特惠价 ${pet.price.special} 灵石。` : "",
      archive: pet.source,
    },
    text: [
      pet.evolveNormal && `图鉴正常进化指向 ${pet.evolveNormal}`,
      pet.evolveIllegal && `旧图鉴特殊进化指向 ${pet.evolveIllegal}`,
    ].filter(Boolean).join(" · "),
  })),
  { title: "神木令 3 · 鲁鲁", group: "攻略", url: "/quests/wood#wood-step-3", detail: "青风原（68,39），取紫金葫芦并换灵之绿叶。" },
  ...roster.map(row => ({
    group: "天关", title: `天关 ${row.floor} · ${row.monsters.join("、")}`, detail: "玩家宝典守关记录",
    aliases: [`天关${row.floor}`], url: rosterUrl(row.floor),
  })),
  ...tower.map((row) => ({
    group: "天关", title: `天关 ${row.floor} · ${row.monster}`, detail: row.mode,
    text: row.defWater ? `水防 ${row.defWater}` : "",
    towerValues: { 水防: row.defWater, 敏捷: row.agi },
    aliases: [`天关${row.floor}`], url: `/monsters/defence?floor=${row.floor}#天关防御参数表`,
  })),
  ...archivedTower.defence.map((row) => ({
    group: "天关", title: `2016 天关 ${row.floor} · ${row.monster}`, detail: "历史档案",
    towerValues: { 水防: row.defWater },
    aliases: [`天关${row.floor}`], url: `/monsters/archive-2016?floor=${row.floor}`,
  })),
  ...archivedTower.damage.map((row) => ({
    group: "天关", title: `2016 天关 ${row.floor} · ${row.monster}伤害`, detail: "历史伤害档案",
    towerValues: { 最大伤害: row.maximum },
    aliases: [`天关${row.floor}`], url: `/monsters/archive-2016?floor=${row.floor}&tab=damage`,
  })),
];
const index = entries.map(indexEntry);
const search = (query, group) => matchSearch(index, query, group);

test("spoken numbered quest searches resolve only the requested fire or water step", () => {
  for (const [query, path] of [
    ["请问水任务第六步怎么过？", "/quests/water#water-step-6"],
    ["水属性任务 第６步", "/quests/water#water-step-6"],
    ["水行令十六", "/quests/water#water-step-16"],
    ["火行令六", "/quests/fire#fire-step-6"],
    ["火任務第十九步", "/quests/fire#fire-step-19"],
  ]) {
    const results = search(query);
    assert.deepEqual(results.map(({ url }) => url), [path], query);
    assert.ok(isDirectSearchMatch(results[0], query));
  }
  assert.deepEqual(search("水任务第六十步"), []);
  assert.deepEqual(search("水行令六", "文库"), []);
});

test("Arabic, full-width and Han floor numbers find the same known floor rather than nearby numbers", () => {
  const modern = "/monsters/defence?floor=50#天关防御参数表";
  const archived = "/monsters/archive-2016?floor=50";
  for (const query of ["天关 50", "第五十关", "天關 第五十層", "第５０關", "天关五〇"]) {
    assert.deepEqual(search(query).map(({ url }) => url), [modern, rosterUrl(50), archived, `${archived}&tab=damage`, "/maps/atlas?q=50"], query);
  }
  assert.equal(search("2016 天关五十关")[0]?.url, archived);
  assert.ok(isDirectSearchMatch(search("第五十关")[0], "第五十关"));
  assert.equal(search("天关第九十九关")[0].url, rosterUrl(99));
  assert.equal(search("天关第一百关")[0].url, rosterUrl(100));
  assert.deepEqual(search("天关第101关"), []);
  assert.deepEqual(search("天关第100关水防"), []);
  assert.deepEqual(search("2016天关第99关"), []);
  assert.equal(compactSearchText("五色灵石"), "五色灵石");
});

test("a specific floor stat searches its own kind of record and exposes the matching value", () => {
  for (const query of ["第50关水防多少", "天关第五十层水系宠物防禦"]) {
    const results = search(query);
    assert.equal(results[0]?.url, "/monsters/defence?floor=50#天关防御参数表", query);
    assert.ok(results.every(({ url }) => !url.includes("tab=damage")));
    assert.ok(isDirectSearchMatch(results[0], query));
    assert.ok(searchExcerpt(results[0], query).includes("水防 5550"));
    assert.deepEqual(highlights("水防 5550", query)[0], { text: "水防", hit: true });
  }
  assert.deepEqual(search("第50关最大伤害多少").map(({ url }) => url), ["/monsters/archive-2016?floor=50&tab=damage"]);
  assert.deepEqual(search("第81关最大伤害多少"), []);
  assert.deepEqual(search("第81关水防多少"), []);
  assert.deepEqual(search("2016天关第50关敏捷是多少"), []);
  assert.equal(searchExcerpt(search("第50关水防多少")[1], "第50关水防多少"), "水防 5800 · 历史档案");
});

test("a short ascension question ranks the structured stage ahead of the archive", () => {
  for (const query of ["五转要什么", "5轉條件", "请问五转需要什么？", "飞五转", "五转有什么要求"]) {
    const hit = search(query)[0];
    assert.equal(hit?.url, "/quests/ascension#asc-stage-turn5", query);
    assert.ok(isDirectSearchMatch(hit, query));
  }
  assert.equal(search("第五轉")[0]?.url, "/quests/ascension#asc-stage-turn5");
});

test("buying intent leads with real shop stock and a selected product, while lookup leads with equipment", () => {
  assert.equal(search("乌云剑")[0]?.url, "/items/?tab=equipment&q=300");
  for (const query of ["乌云剑在哪买", "購買乌云剑", "哪里买烏雲劍？"]) {
    const results = search(query);
    const shop = results[0];
    const deepLink = new URL(shop.url, "https://wiki.example");
    assert.equal(shop.title, "锻造屋", query);
    assert.equal(deepLink.pathname, "/items/shops");
    assert.equal(deepLink.searchParams.get("shop"), "1");
    assert.equal(deepLink.searchParams.get("q"), "300");
    assert.ok(isDirectSearchMatch(shop, query));
    assert.equal(selectDirectSearchMatch(results, query), shop);
    assert.ok(!isDirectSearchMatch(results.find((entry) => entry.title === "乌云剑"), query));
  }
});

test("several matching shops and same-name equipment require choosing a real listing", () => {
  const query = "镇妖囊在哪买";
  const results = search(query);
  assert.equal(selectDirectSearchMatch(results, query), null);
  const options = results.filter((entry) => isDirectSearchMatch(entry, query));
  assert.deepEqual(options.map(({ url, detail }) => [url, detail]), [
    ["/items/shops?shop=21&q=584", "档案货架有 镇妖囊 · 物品编号 584 · 需求 270 级"],
    ["/items/shops?shop=81&q=593", "档案货架有 镇妖囊 · 物品编号 593 · 需求 330 级"],
  ]);
  assert.equal(selectDirectSearchMatch(search("装备编号584在哪买"), "装备编号584在哪买")?.url,
    "/items/shops?shop=21&q=584");
  assert.equal(selectDirectSearchMatch(search("消淤散在哪买"), "消淤散在哪买"), null);
});

test("a historical evolution target is related content rather than a pet identity", () => {
  const query = "电精魄";
  const results = search(query);
  const blue = results.find((entry) => entry.title === "蓝大嘴");
  assert.equal(blue?.url, "/pets/8");
  assert.match(searchExcerpt(blue, query), /旧图鉴特殊进化指向 电精魄/);
  assert.equal(isDirectSearchMatch(blue, query), false);
  assert.equal(selectDirectSearchMatch(results, query), null);
  assert.equal(selectDirectSearchMatch(search("蓝大嘴"), "蓝大嘴")?.url, "/pets/8");
});

test("coordinate searches, traditional names, and exact pet names retain their search meaning", () => {
  assert.equal(search("常枫 ４０，２０")[0]?.url, "/maps/#ice-crystal");
  assert.ok(isDirectSearchMatch(search("常枫 ４０，２０")[0], "常枫 ４０，２０"));
  assert.deepEqual(search("鬥寵"), search("斗宠"));
  assert.equal(search("苦行龟")[0]?.url, "/pets/118");
  assert.ok(!isDirectSearchMatch(search("300")[0], "300"));
});

test("highlights include the numeric words or floor title the player actually sees", () => {
  assert.deepEqual(highlights("天关 50 · 呆刺头", "第五十关"), [
    { text: "天关 50", hit: true }, { text: " · 呆刺头", hit: false },
  ]);
  assert.deepEqual(highlights("水行令 6", "水任务第六步"), [{ text: "水行令 6", hit: true }]);
});

test("pet questions resolve a pet identity and show the relevant acquisition answer", () => {
  for (const [query, path, expected] of [
    ["请问水晶儿怎么获得？", "/pets/48#pet-acquisition", /4088 灵石/],
    ["晶天使多少灵石", "/pets/50#pet-acquisition", /3988 灵石/],
    ["竞光犬重塑价", "/pets/202#pet-acquisition", /3988 灵石/],
    ["幻晶刚重塑需要多少灵石", "/pets/54#pet-acquisition", /价格表未收录/],
    ["幻晶刚怎么进化", "/pets/54#pet-evolution", /进化系谱/],
  ]) {
    const hit = search(query)[0];
    assert.equal(hit?.url, path, query);
    assert.ok(isDirectSearchMatch(hit, query), query);
    assert.match(searchExcerpt(hit, query), expected, query);
  }
});

test("spoken wood task queries link to the exact stage", () => {
  for (const query of ["神木令3", "木任务第三步怎么过", "木行令三"]) {
    assert.deepEqual(search(query).map(item => item.url), ["/quests/wood#wood-step-3"], query);
  }
  assert.deepEqual(search("神木令30"), []);
});


test("capture questions open the acquisition section and show the historic location even for priced pets", () => {
  for (const query of ["大嘴鳄哪里抓", "哪里能抓到大嘴鳄", "请问大嘴鳄在哪里捉？"]) {
    const hit = search(query)[0];
    assert.equal(hit?.url, "/pets/113#pet-acquisition");
    assert.match(searchExcerpt(hit, query), /旧图鉴出处：明月桥80级/);
    assert.ok(selectDirectSearchMatch(search(query), query));
  }
  const question = "晶天使在哪抓";
  assert.match(searchExcerpt(search(question)[0], question), /未注明捕捉地点/);
  assert.equal(search("大嘴鳄")[0].url, "/pets/113");
});
