import test from "node:test";
import assert from "node:assert/strict";
import { createQqCommentHook } from "../server/qq-comment-hook.mjs";

const token = "mock-test-token-0123456789-0123456789";
const previewEnv = { HL_QQ_NOTIFY_MODE: "preview", HL_QQ_HOOK_TOKEN: token };
const liveEnv = {
  ...previewEnv,
  HL_QQ_NOTIFY_MODE: "live",
  HL_QQ_APP_ID: "test-bot",
  HL_QQ_APP_SECRET: "test-secret",
  HL_QQ_GROUP_OPENID: "test_group_openid",
};

function request(body = { token, title: "新评论", content: "测试留言" }) {
  return new Request("http://localhost/api/qq-comment-hook", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("默认关闭，预览验证授权和请求体，不调用 QQ", async () => {
  async function rejectFetch() {
    assert.fail("Disabled and preview handlers must never contact QQ");
  }

  const disabled = createQqCommentHook({ env: {}, fetchApi: rejectFetch });
  assert.equal((await disabled(request())).status, 404);

  const preview = createQqCommentHook({ env: previewEnv, fetchApi: rejectFetch });
  assert.equal((await preview(new Request("http://localhost/"))).status, 405);
  assert.equal((await preview(request({ token: "incorrect", content: "test" }))).status, 401);
  assert.equal((await preview(request({ token, content: " " }))).status, 400);
  assert.equal((await preview(request({ token, content: "超长".repeat(10_000) }))).status, 401);
  assert.deepEqual(await (await preview(request())).json(), { status: "preview" });
});

test("正式通知只使用群配置和固定文本，并对短间隔提醒合并", async () => {
  const calls = [];
  let time = 1000;
  const handler = createQqCommentHook({
    env: liveEnv,
    now: () => time,
    fetchApi: async (url, options) => {
      calls.push({ url, headers: options.headers, body: JSON.parse(options.body) });
      return url.endsWith("/getAppAccessToken")
        ? Response.json({ access_token: "test-access-token", expires_in: "7200" })
        : Response.json({ id: "test-receipt" });
    },
  });

  const visitorData = { token, content: "仅测试用访客内容和联系方式", group_openid: "untrusted" };
  assert.deepEqual(await (await handler(request(visitorData))).json(), { status: "sent" });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0].body, { appId: "test-bot", clientSecret: "test-secret" });
  assert.equal(calls[1].url, "https://api.bot.qq.com/v2/groups/test_group_openid/messages");
  assert.equal(calls[1].headers.Authorization, "QQBot test-access-token");
  assert.deepEqual(calls[1].body, { msg_type: 0, content: "幻灵宝典收到了新的评论或留言，请到站内评论后台查看。" });

  assert.deepEqual(await (await handler(request(visitorData))).json(), { status: "coalesced" });
  time += 31_000;
  assert.deepEqual(await (await handler(request(visitorData))).json(), { status: "sent" });
  assert.equal(calls.length, 3);
});

test("腾讯在 HTTP 200 返回错误码时不报告成功", async () => {
  const handler = createQqCommentHook({
    env: liveEnv,
    fetchApi: async () => Response.json({ code: 100016, message: "secret failure details" }),
  });
  const result = await handler(request());
  assert.equal(result.status, 502);
  assert.deepEqual(await result.json(), { status: "qq_unavailable" });
});
