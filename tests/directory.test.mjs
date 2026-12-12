import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const read = name => readFileSync(new URL("../docs/.vitepress/data/" + name + ".ts", import.meta.url), "utf8");
function moduleUrl(source) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
}

const { buildDirectory, marketQuery, merchantPath, groupPath } = await import(moduleUrl(read("directory")
  .replace('"./market.ts"', JSON.stringify(moduleUrl(read("market"))))
  .replace('"./directory-samples.ts"', JSON.stringify(moduleUrl(read("directory-samples"))))));
const { qqGroupInvite } = await import(moduleUrl(read("public-contact")));
const samples = buildDirectory([], [], []);

test("empty directory shows labelled examples without real contacts, endorsements, or prices", () => {
  assert.equal(samples.demo, true);
  for (const collection of [samples.merchants, samples.groups]) {
    assert.deepEqual(collection.map(entry => entry.tier), ["legend", "epic", "elite"]);
    assert.ok(collection.every(entry => entry.id.startsWith("demo-")));
  }
  assert.ok(samples.merchants.every(m => !m.contact && !m.reputation && samples.groupById.has(m.groupId)));
  assert.ok(samples.groups.every(g => !g.inviteUrl && !g.number));
  assert.equal(samples.listings.length, 3);
  assert.ok(samples.listings.every(l => !l.ask && !l.updatedOn && samples.byId.has(l.merchantId)));
});

test("reviewed entries disable all examples and reject missing or out-of-server listing owners", () => {
  const merchant = { id: "seller", servers: ["水城"] };
  const item = { id: "one", merchantId: "seller", server: "水城", updatedOn: "2026-01-01" };
  const stock = [item, { ...item, id: "two", server: "雪城" }, { ...item, id: "three", merchantId: "unknown" }];
  const real = buildDirectory([merchant], stock, []);
  assert.equal(real.demo, false);
  assert.deepEqual(real.listings, [item]);
  assert.deepEqual(real.groups, []);
  assert.equal(buildDirectory([], [], [{ id: "new-group" }]).merchants.length, 0);
  for (const id of ["demo-test", "a b", "../id", "seller"]) {
    assert.throws(() => buildDirectory([merchant, { ...merchant, id }], [], []), /directory id/);
  }
});

test("directory URLs restore relevant filters and drop unrelated navigation state", () => {
  const state = "?q=宠物&server=水城&topic=进化&kind=装备&extra=private";
  const get = (stock, change) => Object.fromEntries(new URLSearchParams(marketQuery(state, stock, change)));
  assert.deepEqual(get(false), { q: "宠物", server: "水城", topic: "进化" });
  assert.deepEqual(get(true), { tab: "listings", q: "宠物", server: "水城", kind: "装备" });
  assert.deepEqual(get(true, true), { tab: "listings", server: "水城" });
  assert.equal(merchantPath("one"), "/market/merchants/one.html");
  assert.equal(groupPath("two"), "/community/groups.html#group-two");
});

test("public groups only link to HTTPS invitations at approved hosts", () => {
  const invite = inviteUrl => qqGroupInvite({ group: { inviteUrl } });
  assert.equal(invite("https://qm.qq.com/a"), "https://qm.qq.com/a");
  for (const url of ["http://qm.qq.com/a", "https://qun.qq.com.invalid/a", "https://u@qun.qq.com/a", "invalid"]) {
    assert.equal(invite(url), undefined);
  }
});
