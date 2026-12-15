// VeilDrop external uptime check — beacon.host worker (Cloudflare Worker).
//
// Runs on a cron (see deploy.sh: every minute) and opens the public
// VeilDrop /health URL. HTTP 200 with JSON {"status":"ok"} means up.
// Anything else is a failed check. After 3 failed checks in a row the
// worker posts an alert to ALERT_WEBHOOK_URL (a secret), and one
// recovery notice when checks pass again. State is kept in memory;
// a beacon.host redeploy or a cold start resets the counters, which
// only delays an alert by a few minutes. TARGET_URL is set to
// https://veildrop.dpdns.org/health (Render demo); if the secret is
// unset the worker checks https://beacon.host/ to prove itself.
//
// GET /check?target=<url> runs one check now (manual test). The URL
// is not fetched as given: it must be under ALLOWED_TARGET_PREFIXES,
// so this public worker cannot be used as an open proxy. With no
// target it checks TARGET_URL from the secrets.
// GET /check?prove=1 runs the full down-then-recovery sequence in
// one request (3 bad checks, then 1 good check) so one alert mail
// and one recovery mail can be proved even though the platform may
// route each separate request to a fresh instance with fresh memory.
// It only uses the fixed bad target and the configured target, and
// both must pass the prefix check. It sends real mail through the
// same notify() path as the cron.
//
// Secrets (PUT /v1/workers/<slug>/secrets/<NAME> {"value": "..."}):
//   TARGET_URL          public VeilDrop health URL, e.g.
//                         https://veildrop.example.com/health
//   ALERT_WEBHOOK_URL   optional. URL that receives a POST on alert
//                         and on recovery. Used only if the Cooper
//                         mail secrets below are not set.
//   COOPER_API_KEY      Cooper Email API key (free plan, no card).
//   COOPER_INBOX_ID     Cooper inbox id that sends alert mail.
//   ALERT_TO            mail address for down/recovery alerts.
//                         With all three set, alerts go by email
//                         (POST /api/v1/inboxes/<id>/messages).
//                         Without them, ALERT_WEBHOOK_URL is used.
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
  const down = kind === "down";
  const subject = down ? "VeilDrop DOWN alert" : "VeilDrop RECOVERY notice";
  const lines = [
    down ? "VeilDrop is DOWN." : "VeilDrop is UP again. Recovery notice.",
    `Kind: ${kind}`,
    `Target: ${info.target || ""}`,
    `Status: ${info.status ?? ""}`,
    `Detail: ${info.detail || ""}`,
    `Time: ${new Date().toISOString()}`,
    "Service: veildrop-uptime monitor (checks /health every minute).",
  ];
  const text = lines.join("\n");
  // Preferred path: Cooper Email API (free, no card). One POST sends mail.
  const cooperKey = env && env.COOPER_API_KEY;
  const cooperInbox = env && env.COOPER_INBOX_ID;
  const alertTo = env && env.ALERT_TO;
  if (typeof cooperKey === "string" && cooperKey.trim() && typeof cooperInbox === "string" && cooperInbox.trim() && typeof alertTo === "string" && alertTo.trim()) {
    try {
      const res = await fetch(`https://cooperemail.com/api/v1/inboxes/${encodeURIComponent(cooperInbox.trim())}/messages`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${cooperKey.trim()}`,
          "Idempotency-Key": `veildrop-${kind}-${Date.now()}`,
        },
        body: JSON.stringify({ to: [alertTo.trim()], subject, text, client_id: `veildrop-${kind}-${Date.now()}` }),
      });
      const bodyText = await res.text();
      let msgId = null;
      try { msgId = JSON.parse(bodyText).id || null; } catch {}
      return { sent: res.ok, via: "cooper-email", status: res.status, messageId: msgId };
    } catch (err) {
      return { sent: false, via: "cooper-email", reason: String((err && err.message) || err) };
    }
  }
  const hook = env && env.ALERT_WEBHOOK_URL;
  if (typeof hook !== "string" || !hook.trim()) return { sent: false, reason: "no COOPER_API_KEY/COOPER_INBOX_ID/ALERT_TO secrets and no ALERT_WEBHOOK_URL secret set" };
  try {
    const res = await fetch(hook.trim(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, subject, text, service: "veildrop-uptime", at: new Date().toISOString(), ...info }),
    });
    return { sent: res.ok, via: "webhook", status: res.status };
  } catch (err) {
    return { sent: false, via: "webhook", reason: String((err && err.message) || err) };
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
    if (url.searchParams.get("prove") === "1") {
      const savedFailures = consecutiveFailures;
      const savedAlerting = alerting;
      consecutiveFailures = 0;
      alerting = false;
      const badTarget = "https://beacon.host/v1/nope";
      const goodTarget = defaultTarget(env);
      const steps = [];
      for (let i = 0; i < CONFIG.failThreshold; i++) steps.push(await runCheck(env, badTarget));
      steps.push(await runCheck(env, goodTarget));
      const downSent = steps.some((s) => s.alert && s.alert.sent && s.target === badTarget);
      const recoverySent = steps.some((s) => s.alert && s.alert.sent && s.target === goodTarget);
      consecutiveFailures = savedFailures;
      alerting = savedAlerting;
      return json({ prove: true, downSent, recoverySent, badTarget, goodTarget, steps }, downSent && recoverySent ? 200 : 502);
    }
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
