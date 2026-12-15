# VeilDrop uptime check on beacon.host

A small beacon.host worker (a tiny JavaScript program on Cloudflare's
network, at `https://veildrop-uptime.worker.beacon.host`) opens the
public VeilDrop `/health` URL every minute. This is the external
uptime check for W28 in `docs/COMPLETION-PLAN.md`: it runs outside the
VeilDrop host, so it sees an outage even if the host dies.

beacon.host has no built-in uptime monitor and no email sender. This
worker is the monitor. Cron triggers (`"logs":true, "crons":true` at
`GET /v1/capabilities`, checked 2026-12-15) run it every minute.

## What it does

- Cron `* * * * *` (every minute): fetch `TARGET_URL`, pass = HTTP 200
  with JSON `status:"ok"` (VeilDrop `/health` shape; a non-JSON 200
  also passes). Fail = any other status, a fetch error, or a 5 s
  timeout.
- After 3 failed checks in a row: send the down-alert email via Cooper Email (fallback: POST to `ALERT_WEBHOOK_URL`).
- On the next pass after an alert: send the recovery email (same fallback).
- `GET /check` runs one manual check now. `GET /check?target=<url>`
  checks that URL instead — but only if it starts with a prefix in
  `allowedTargetPrefixes` in `worker.js` (HTTPS only, no user info in
  the URL). This stops anyone using the public worker as an open
  proxy.
- No secret is in the code. URLs sit in worker secrets.

State (failure count, alerting flag) is in memory. A redeploy or a
cold start resets it, which delays an alert by a few minutes. That is
accepted for this check; see `docs/ops.md` §3.

## Secrets to set

Set with `PUT /v1/workers/veildrop-uptime/secrets/<NAME>` and body
`{"value":"..."}` (see `deploy.sh`), or `beacon secret set`:

| Secret | Value | Notes |
|---|---|---|
| `TARGET_URL` | `https://veildrop.dpdns.org/health` | Set 2026-12-15 (Render demo `veildrop-demo` behind the DigitalPlat custom domain). If unset, the worker checks `https://beacon.host/` to prove itself. Add the host prefix to `allowedTargetPrefixes` in `worker.js` and redeploy first. |
| `COOPER_API_KEY` | Cooper Email API key | Set 2026-12-15. Created by one POST to Cooper `/api/v1/onboard` (no signup form, no card); stored only in `~/.config/veildrop-alert/onboard.json` locally and in this worker secret. Never commit it. |
| `COOPER_INBOX_ID` | `inb_...` inbox id | From the same Cooper onboard response. |
| `ALERT_TO` | `poojaryakash55@gmail.com` | Recipient of the down/recovery mail. |
| `ALERT_WEBHOOK_URL` | Optional fallback webhook URL | Used only if the Cooper secrets are unset. Receives `POST {"kind":"down"\|"recovery", ...}`. |

## Deploy

Needs the API key in `~/.config/beacon/config.json` (`apiKey`) or
`BEACON_API_KEY`. Never commit the key.

```bash
cd deploy/beacon-uptime
bash deploy.sh                 # create + deploy worker veildrop-uptime
bash deploy.sh https://veildrop.dpdns.org/health   # also set TARGET_URL
```

Manual test after deploy:

```bash
curl -s https://veildrop-uptime.worker.beacon.host/check
curl -s "https://veildrop-uptime.worker.beacon.host/check?target=https://beacon.host/v1/nope"
curl -s "https://veildrop-uptime.worker.beacon.host/check?prove=1"   # 3 bad + 1 good in one request: proves down + recovery mail
curl -s https://beacon.host/v1/workers/veildrop-uptime/crons -H "Authorization: Bearer $BEACON_API_KEY"
```

The second call must fail (404 target). Separate manual calls may hit fresh
worker instances with fresh in-memory counters, so use `?prove=1` to see
the down mail (`msg_344dbdbf7dd187967608de02`) and recovery mail
(`msg_51f0d8c3acb6bae58b545bb3`) in one request — proved live 2026-12-15.

## Limits that matter

- Free plan: 20,000 worker requests per UTC day. One check a minute
  is about 1,440 a day, plus manual tests. Well under the cap.
- Cron runs at most once per matching minute.
- 5 s timeout per check, 50 subrequests per run: one fetch is fine.

## Rollback

Redeploy the previous `worker.js`, or delete the worker:
`DELETE /v1/workers/veildrop-uptime` with the bearer key. Deleting
stops the cron. The slug cannot be reused for 15 minutes.
