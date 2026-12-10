import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../docs/.vitepress/theme/feedback-reference.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { feedbackLink, feedbackTemplate, normalizeFeedbackReference } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

test("feedback preserves a supported page and the exact task step", () => {
  const url = new URL(feedbackLink("/quests/fire.html", "#fire-step-10"), "https://wiki.test");
  assert.equal(url.pathname, "/community/guestbook");
  assert.equal(url.hash, "#report-template");
  assert.equal(url.searchParams.get("ref"), "/quests/fire#fire-step-10");
  assert.match(feedbackTemplate(url.searchParams.get("ref")), /实测或原件写的是/);
  assert.equal(normalizeFeedbackReference("/advanced/manxing-ad#带上去就是满属性"), "/advanced/manxing-ad#带上去就是满属性");
});

test("feedback accepts internal article references and omits unrelated URL data", () => {
  for (const path of ["https://other.test/quests/fire", "//other.test", "/quests/../example", "/pets/118?q=private",
    "/quests/fire#foo#bar", "/quests/fire\n#foo", "/quests/fire#" + "x".repeat(321)]) {
    assert.equal(normalizeFeedbackReference(path), null, path);
  }
  assert.equal(feedbackLink("/community/guestbook", "#discussion"), null);
  assert.equal(new URL(feedbackLink("/pets/118", "#invalid hash"), "https://wiki.test").searchParams.get("ref"), "/pets/118");
});
