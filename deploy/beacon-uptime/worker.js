// VeilDrop external uptime check — beacon.host worker (Cloudflare Worker).
//
// Runs on a cron (see deploy.sh: every minute) and opens the public
// VeilDrop /health URL. HTTP 200 with JSON {"status":"ok"} means up.
// Anything else is a failed check. After 3 failed checks in a row the
// worker posts an alert to ALERT_WEBHOOK_URL (a secret), and one
// recovery notice when checks pass again. State is kept in memory;
// a beacon.host redeploy or a cold start resets the counters, which
// only delays an alert by a few minutes. The default target is the
// beacon /health page used to prove the deploy until VeilDrop itself
// has a public URL; set the TARGET_URL secret to the real URL.
//
// GET /check?target=<url> runs one check now (manual test). The URL
// is not fetched as given: it must be under ALLOWED_TARGET_PREFIXES,
// so this public worker cannot be used as an open proxy. With no
// target it checks TARGET_URL from the secrets.
//
// Secrets (PUT /v1/workers/<slug>/secrets/<NAME> {"value": "..."}):
//   TARGET_URL          public VeilDrop health URL, e.g.
//                         https://veildrop.example.com/health
//   ALERT_WEBHOOK_URL   optional. URL that receives a POST on alert
//                         and on recovery. Set it to a mail relay
//                         (provider webhook -> email) for alerts.
// Plain config lives in CONFIG below; change it in this file.

const CONFIG = {
  // Allowed target URL prefixes for both the cron check and /check.
  // HTTPS only. Add the real host here before pointing TARGET_URL at it.
  allowedTargetPrefixes: [
    "https://beacon.host/",
    "https://example.com/",
    "https://veildrop-demo.onrender.com/",
    "https://veildrop.dpdns.org/",
  ],
  // Alert after this many failed checks in a row (cron = 1 minute).
  failThreshold: 3,
  // Abort a slow check after this many ms.
  timeoutMs: 5000,
};

function isAllowedTarget(url) {
  if (typeof url !== "string") return false;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    if (u.username || u.password) return false;
  } catch {
    return false;
  }
  return CONFIG.allowedTargetPrefixes.some((p) => url.startsWith(p));
}

function defaultTarget(env) {
  const t = env && env.TARGET_URL;
  if (typeof t === "string" && t.trim()) return t.trim();
  return "https://beacon.host/";
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

// One check. Returns {ok, status, detail}. ok = HTTP 200 and, for a
// JSON body, status:"ok" (VeilDrop /health shape). A non-JSON 200
// (a plain web page) also counts as up.
async function probe(target) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), CONFIG.timeoutMs);
  try {
    const res = await fetch(target, {
      method: "GET",
      signal: ctrl.signal,
      headers: { "user-agent": "veildrop-uptime/1.0" },
    });
    clearTimeout(timer);
    const text = await res.text();
    if (res.status !== 200) {
      return { ok: false, status: res.status, detail: `HTTP ${res.status}` };
    }
    try {
      const body = JSON.parse(text);
      if (body && body.status === "ok") return { ok: true, status: 200, detail: "status ok" };
      if (body && typeof body.status === "string") {
        return { ok: false, status: 200, detail: `body status=${body.status}` };
      }
      return { ok: true, status: 200, detail: "200 JSON" };
    } catch {
      return { ok: true, status: 200, detail: "200 non-JSON" };
    }
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, status: 0, detail: String((err && err.message) || err) };
  }
}

let consecutiveFailures = 0;
let alerting = false;

async function notify(env, kind, info) {
  const hook = env && env.ALERT_WEBHOOK_URL;
  if (typeof hook !== "string" || !hook.trim()) return { sent: false, reason: "no ALERT_WEBHOOK_URL secret set" };
  try {
    await fetch(hook.trim(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, service: "veildrop-uptime", at: new Date().toISOString(), ...info }),
    });
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: String((err && err.message) || err) };
  }
}

async function runCheck(env, target) {
  if (!isAllowedTarget(target)) {
    return { ok: false, status: 0, detail: "target not allowed", target };
  }
  const r = await probe(target);
  if (r.ok) {
    const was = alerting;
    consecutiveFailures = 0;
    alerting = false;
    const note = was ? await notify(env, "recovery", { target, status: r.status }) : { sent: false, reason: "was not alerting" };
    return { ok: true, status: r.status, detail: r.detail, target, alert: note };
  }
  consecutiveFailures += 1;
  let note = { sent: false, reason: `failures ${consecutiveFailures}/${CONFIG.failThreshold}` };
  if (consecutiveFailures >= CONFIG.failThreshold && !alerting) {
    alerting = true;
    note = await notify(env, "down", {
      target,
      status: r.status,
      detail: r.detail,
      consecutiveFailures,
    });
  }
  return { ok: false, status: r.status, detail: r.detail, target, consecutiveFailures, alert: note };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/check") {
      return json({ service: "veildrop-uptime", docs: "GET /check runs one check now; the cron runs every minute" }, 404);
    }
    if (request.method !== "GET") return json({ error: "method not allowed" }, 405);
    const t = url.searchParams.get("target");
    const target = t && t.trim() ? t.trim() : defaultTarget(env);
    const r = await runCheck(env, target);
    return json(r, r.ok ? 200 : 502);
  },

  async scheduled(controller, env, ctx) {
    const target = defaultTarget(env);
    ctx.waitUntil(
      runCheck(env, target).then((r) => {
        console.log(JSON.stringify({ cron: controller.cron, ...r }));
      }).catch((err) => console.log(JSON.stringify({ cron: controller.cron, ok: false, detail: String(err) }))),
    );
  },
};
