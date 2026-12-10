import { createHash, timingSafeEqual } from "node:crypto";

const QQ_API = "https://api.bot.qq.com";
const NOTICE = "幻灵宝典收到了新的评论或留言，请到站内评论后台查看。";
const MAX_BODY_BYTES = 16_384;
const LOCAL_COOLDOWN_MS = 30_000;

function matchesToken(expected, supplied) {
  if (typeof supplied !== "string") return false;
  const digest = (value) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(expected), digest(supplied));
}

async function readPayload(request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let raw = "";
  let size = 0;

  try {
    let chunk;
    while (!(chunk = await reader.read()).done) {
      size += chunk.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function createQqCommentHook({
  env = process.env,
  fetchApi = globalThis.fetch,
  now = Date.now,
} = {}) {
  const { HL_QQ_NOTIFY_MODE: mode, HL_QQ_HOOK_TOKEN: token,
    HL_QQ_APP_ID: appId, HL_QQ_APP_SECRET: appSecret, HL_QQ_GROUP_OPENID: groupOpenId } = env;
  let accessToken = "";
  let renewAt = 0;
  let nextAttempt = 0;
  let sending = false;

  async function requestQQ(path, body, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `QQBot ${token}`;
    const response = await fetchApi(QQ_API + path, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
    const json = await response.json();
    if (!response.ok || Number(json?.code)) throw new Error("QQ API rejected the request");
    return json;
  }

  async function sendNotice() {
    if (!accessToken || now() >= renewAt) {
      const data = await requestQQ("/app/getAppAccessToken", { appId, clientSecret: appSecret });
      const expiresIn = Number(data?.expires_in);
      if (typeof data?.access_token !== "string" || !data.access_token || !Number.isFinite(expiresIn) || expiresIn <= 0) {
        throw new Error("QQ API returned no access token");
      }
      accessToken = data.access_token;
      renewAt = now() + Math.max(0, expiresIn - 60) * 1000;
    }
    const receipt = await requestQQ(`/v2/groups/${encodeURIComponent(groupOpenId)}/messages`, {
      msg_type: 0,
      content: NOTICE,
    }, accessToken);
    if (typeof receipt?.id !== "string" || !receipt.id) throw new Error("QQ API returned no message receipt");
  }

  return async function handleCommentHook(request) {
    if (mode !== "preview" && mode !== "live") {
      return Response.json({ status: "disabled" }, { status: 404 });
    }
    if (request.method !== "POST") {
      return Response.json({ status: "method_not_allowed" }, { status: 405, headers: { Allow: "POST" } });
    }
    if (!token || token.length < 32 || (mode === "live" && (!appId || !appSecret || !/^[\w-]{1,128}$/.test(groupOpenId || "")))) {
      return Response.json({ status: "not_configured" }, { status: 503 });
    }
    const payload = await readPayload(request);
    if (!matchesToken(token, payload?.token)) return Response.json({ status: "unauthorized" }, { status: 401 });
    if (typeof payload.content !== "string" || !payload.content.trim()) {
      return Response.json({ status: "invalid_notification" }, { status: 400 });
    }
    if (mode === "preview") return Response.json({ status: "preview" });

    if (sending || now() < nextAttempt) return Response.json({ status: "coalesced" });
    sending = true;
    nextAttempt = now() + LOCAL_COOLDOWN_MS;
    try {
      await sendNotice();
      return Response.json({ status: "sent" });
    } catch {
      return Response.json({ status: "qq_unavailable" }, { status: 502 });
    } finally {
      sending = false;
    }
  };
}
