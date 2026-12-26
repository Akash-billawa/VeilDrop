# VeilDrop Operations

Backup / restore, key management, deployment, and observability for VeilDrop.
This is the operational companion to `ARCHITECTURE.md` (threat model + crypto).

## 1. Environment

All configuration is env-driven via `backend/.env` (see `app/config.py`):

| Variable | Default | Purpose |
|---|---|---|
| `VEILDROP_HOST` / `VEILDROP_PORT` | `127.0.0.1` / `8000` | Bind address |
| `VEILDROP_DATABASE_URL` | `postgresql://veildrop:veildrop@localhost:5432/veildrop` | App DB role (table owner) |
| `VEILDROP_POSTGRES_ADMIN_URL` | — | Superuser URL used by RLS tests and ops tooling |
| `VEILDROP_ENV` | — (empty ⇒ local development) | `production` turns on strict transport rules. A Render host counts as production because Render sets `RENDER=true` |
| `VEILDROP_DB_SSL_MODE` | `verify-full` in production, `prefer` locally | Database TLS: `disable`, `allow`, `prefer`, `require`, `verify-ca`, `verify-full`. The app refuses to start in production with `disable`, `allow` or `prefer`. Render's internal database URL uses a self-signed certificate, so use `require` there |
| `VEILDROP_DB_SSL_ROOT_CERT` | — (system trust store) | PEM CA bundle used by `verify-ca` and `verify-full` |
| `VEILDROP_SESSION_SECRET` | — (required in prod) | Session signing secret; **rotate on incident** |
| `VEILDROP_RECEIPT_KEY_PATH` / `VEILDROP_RECEIPT_VERIFY_KEY_PATH` | `config/receipt_signing_key.pem` / `config/receipt_verify_key.pem` | Hybrid receipt signing keypair (Ed25519, plus ML-DSA-65 in the sibling `*_mldsa.pem` files). Created once on first use; **keep and back up both halves** |
| `VEILDROP_ORG_ROOT_KEY_PATH` / `VEILDROP_ORG_ROOT_PUBLIC_KEY` | `config/org_root_mldsa.pem` / — | ML-DSA-65 org root that signs investigator recipient keys. When the public key (hex) is set, the server refuses a root that differs. Keep it matching the pin in `frontend/js-src/trust-anchor.js` |
| `VEILDROP_CONTACT_EMAIL` | — (empty ⇒ no mail links) | Address published by the SPA from `GET /api/v1/config` |
| `VEILDROP_HOSTING_PROVIDERS` | — (empty ⇒ generic copy) | Hosting providers named in public privacy copy (demo: `Cloudflare and Render`, set in `render.yaml`). Empty says "the hosting provider for this site" |
| `VEILDROP_QUICK_EXIT_URL` | `https://www.wikipedia.org/` | Neutral page opened by the reporter flow's Quick exit button. Quick exit replaces the current history entry but does not erase earlier browser history |
| `VEILDROP_DEMO_VIEWER_USERNAME` / `VEILDROP_DEMO_VIEWER_PASSWORD` | — (both empty ⇒ no box) | Shared demo account shown in a "Viewer demo" box on the investigator login page only when BOTH are set and the username names an active `is_demo` account. `GET /api/v1/config` publishes them only in that case, so use a read-only demo account. The configured account is exempt from the per-username sign-in lockout (the per-IP auth limit still applies) |
| `VEILDROP_DOCS_ENABLED` | `0` | `1` opens `/docs`, `/redoc`, `/openapi.json`. Keep off in production |
| `VEILDROP_TRUST_PROXY` | `0` | `1` reads forwarded client-IP headers for rate-limit bucketing. Only behind a proxy you control. The shipped Dockerfile and systemd unit run uvicorn with `--no-proxy-headers`, so this setting is the only switch; start uvicorn the same way by hand |
| `VEILDROP_TRUSTED_CLIENT_IP_HEADER` | — (uses rightmost `X-Forwarded-For`) | Single-value header a trusted proxy sets to the real client IP. Set to `CF-Connecting-IP` behind Cloudflare. The app ignores values that are not valid IPs. Never trust a header your proxy does not overwrite |
| `VEILDROP_LOGIN_FAILURE_LIMIT` / `VEILDROP_LOGIN_LOCKOUT_MIN` | `10` / `15` | Per-username lockout after this many failed sign-ins, for this many minutes. Independent of IP; counted for unknown usernames too so it does not reveal which accounts exist. The configured `VEILDROP_DEMO_VIEWER_USERNAME`, when it names an active `is_demo` account, is exempt so strangers cannot lock visitors out of the demo; the per-IP auth limit still applies |
| `VEILDROP_BUILD` | — | Build stamp for logs and release tagging (git sha or release id). `/health` no longer returns it |
| `VEILDROP_CRYPTO_VERSION` | `2` | Active crypto suite (`1` = HPKE-X25519 legacy, `2` = hybrid ML-KEM-768 default; v1 data stays readable) |
| `VEILDROP_WEBAUTHN_RP_ID` | `localhost` | Passkey RP ID; must equal the public host name (demo: `veildrop.dpdns.org`, set in `render.yaml`) |
| `VEILDROP_WEBAUTHN_RP_NAME` | `VeilDrop` | Passkey relying-party display name |
| `VEILDROP_LOG_LEVEL` / `VEILDROP_LOG_FORMAT` | `INFO` / `text` | Set `VEILDROP_LOG_FORMAT=json` for structured logs |
| `VEILDROP_METRICS_TOKEN` | — (endpoint disabled) | Bearer token for `GET /metrics`; unset ⇒ 404 |
| `VEILDROP_DEFAULT_TTL_DAYS` / `VEILDROP_MAX_TTL_DAYS` | `30` / `90` | Case retention |
| `VEILDROP_UPLOAD_DIR` | `data/uploads` | Encrypted evidence blobs (server-side ciphertext) |
| `VEILDROP_EVIDENCE_STORAGE` | `disk` | `db` stores each evidence blob (ciphertext only) in the `evidence_blobs` table so evidence survives hosts with ephemeral disks, e.g. the Render demo; `disk` writes `VEILDROP_UPLOAD_DIR` files. Same row-level security and expiry rules in both modes |
| `VEILDROP_EVIDENCE_DB_MAX_FILE_BYTES` / `VEILDROP_EVIDENCE_DB_TOTAL_CAP_BYTES` | `5242880` / `104857600` | `db` mode only: anyone can reach a public deployment, so a single file is capped at 5 MiB (its encrypted blob may be slightly larger by the chunk framing) and all stored ciphertext at 100 MiB. Uploads over either are refused |
| `VEILDROP_CORS_ORIGINS` | — (empty ⇒ CORS off) | Exact origins, comma-separated. `*` makes the app refuse to start |

Production minimums: strong `VEILDROP_SESSION_SECRET`, `VEILDROP_CORS_ORIGINS`
left empty (the SPA is same-origin) or set to exact origins, TLS in front of
uvicorn, `VEILDROP_LOG_FORMAT=json`.

The API is credentialed, so `VEILDROP_CORS_ORIGINS=*` is rejected at startup:
a wildcard plus credentials would let any website issue authenticated requests
on a logged-in investigator's behalf. CORS middleware is only mounted when at
least one origin is configured.

### Row level security and the database role

PostgreSQL does not apply row level security to a role with `rolsuper` or
`rolbypassrls`, even when a table has `FORCE ROW LEVEL SECURITY`. Those flags
defeat the isolation the policies provide, so startup reads them and the
`relrowsecurity` / `relforcerowsecurity` flags of `cases`,
`encrypted_messages`, `encrypted_evidence`, `case_envelopes` and
`evidence_blobs`:

- A finding logs a structured `WARNING`. The app keeps running.
- Set `VEILDROP_REQUIRE_STRICT_RLS=1` to make a finding stop the start.

Render's default database user owns the tables and can often bypass RLS, so
the warning is expected there. For a self-hosted database, provision a
dedicated app role instead of connecting as the owner or as `postgres`:

```sql
CREATE ROLE veildrop_app LOGIN PASSWORD '<strong-password>'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;

GRANT USAGE ON SCHEMA public TO veildrop_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO veildrop_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO veildrop_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO veildrop_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO veildrop_app;
```

Run migrations as the owner role, then point `VEILDROP_DATABASE_URL` at
`veildrop_app`. Check the result with
`python scripts/verify_pqc_transport.py` (Leg 3b) or directly:

```sql
SELECT current_user, rolsuper, rolbypassrls
FROM pg_roles WHERE rolname = current_user;
```

### Registration and invites

`VEILDROP_REGISTRATION_MODE` decides who may create an account:

- `closed`: `POST /api/v1/investigator/auth/register` returns 403.
- `invite` (default): a security admin mints a single-use invite in the
  console (Settings, or `POST /api/v1/admin/invites`). The raw token is shown
  once and never stored; the database keeps only its SHA-256. The invite is
  claimed in the same transaction that inserts the account, so one token
  creates at most one account. Invite roles are `investigator` and
  `senior_investigator` only.
- `open`: anyone can register as `investigator`.

New accounts register a v2 X-Wing recipient key. The browser wraps the private
seeds twice: with a vault passphrase (Argon2id, random salt) and with a
256-bit offline recovery key. Both blobs are ciphertext; the server never sees
a passphrase, a recovery key, or a private seed. `POST
/api/v1/investigator/keys/recipient/recover` stores a new primary vault after
the browser opens the recovery vault. The shared demo account is refused.

The registration `POST` uses the same per-IP `auth` rate limit as sign-in.

## 2. Database backups

VeilDrop's confidentiality model keeps plaintext out of the DB: rows hold
ciphertext, nonces, tags, wrapped keys, and metadata. A backup of the database
**alone** is therefore not a plaintext leak, but it must still be protected
because it enables decryption *with the corresponding keys* and is needed for
restore.

### Backup (PostgreSQL logical dump)

```powershell
# One-shot
$env:PGPASSWORD="veildrop"
pg_dump -h localhost -U veildrop -d veildrop -Fc -f veildrop-$(Get-Date -Format yyyyMMdd).dump

# Or use the wrapper (writes encrypted, timestamped dumps under backups/)
.\scripts\backup.ps1 -OutDir .\backups -Passphrase (Read-Host -AsSecureString)
```

`scripts/backup.ps1` does: `pg_dump -Fc` → `gpg -c` (AES-256) → hashes the
encrypted file with SHA-256 → writes a manifest. The passphrase is never
written to disk: it is taken from `-Passphrase`, loaded from a
DPAPI-encrypted `-PassphraseFile` (see below), or prompted. Old dumps are
pruned (`-Keep`, default 14).

### Scheduled backups

```powershell
# Persists the passphrase DPAPI-encrypted (owner-only ACL) and registers a
# daily 02:00 task "VeilDrop Backup" that runs backup.ps1 with -PassphraseFile.
.\scripts\backup-schedule.ps1 -OutDir D:\veildrop-backups -DatabaseUrl "postgresql://veildrop:***@db:5432/veildrop"
.\scripts\backup-schedule.ps1 -Unregister          # remove the task
```

The task runs only while the registering user is logged on (`Interactive`
logon). On a server, register the task under the service account instead.
The passphrase blob lives in `%ProgramData%\VeilDrop\backup-passphrase.bin`
with an ACL granting only the current user and SYSTEM — never move that file
to a machine/account that needs to decrypt a different passphrase, and treat
it with the same care as the passphrase itself.

### Restore

```powershell
gpg -d backups/veildrop-YYYYMMDD.dump.gpg | Out-File -Encoding byte veildrop-YYYYMMDD.dump
pg_restore -h localhost -U veildrop -d veildrop --clean --if-exists veildrop-YYYYMMDD.dump
```

Restore order after a fresh DB: create role `veildrop` → restore dump → verify
schema via `python -m pytest` (the suite bootstraps missing schema on startup).

### Restore drill

Before trusting backups, run a round-trip drill on a scratch instance:
backup a seeded database with `backup.ps1`, decrypt with the stored
passphrase, `pg_restore` into a throwaway PostgreSQL cluster, and compare
canonical content (hex-encoded, so client encodings cannot mask corruption).
The drill used during development: seed 3 rows incl. `bytea` and UTF-8 text,
verify `pg_restore` output matches byte-for-byte, then destroy the scratch
instance and drop the seeded database.

### What must ALSO be backed up

- `VEILDROP_SESSION_SECRET` (or the secrets manager entry)
- Signing/receipt key material and investigator key material referenced by the
  `*_keys` tables (export them, or keep a secondary location)
- `backend/.env`
- Recovery secrets / KEKs — **never** store plaintext; keep in a password
  manager or HSM-backed store.

### Recovery testing (Phase 12)

1. Restore the latest dump into a scratch database.
2. Run `python -m pytest` against it with `VEILDROP_DATABASE_URL` pointed there.
3. Confirm a known report decrypts end-to-end (reporter + investigator flows).

## 2a. Database replication (streaming standby)

ARCHITECTURE.md §15 calls for a PostgreSQL primary plus a WAL-streaming
read-only standby. The standby is a byte-for-byte copy of the primary kept
current by streaming WAL; it answers reads and serves as the failover target.
The application writes only to the primary.

### Provision a standby (Windows)

```powershell
# The connecting role must have the REPLICATION attribute, e.g.:
#   CREATE ROLE veildrop_repl LOGIN REPLICATION PASSWORD '<strong>';
.\scripts\replica.ps1 `
  -PrimaryUrl "postgresql://veildrop_repl:***@primary-host:5432/veildrop" `
  -StandbyDir .\replica\standby -StandbyPort 5433
```

The script runs `pg_basebackup -X stream -C -S veildrop_repl_slot -R`
(creates a physical slot, writes `standby.signal` + `primary_conninfo`),
sets the port, starts the node, and waits until the WAL sender reports
`streaming`. Re-run with `-Force` to re-sync from scratch. To survive
reboots, register it as a Windows service:

```powershell
pg_ctl register VeilDropStandby -N VeilDropStandby -D .\replica\standby -o "-p 5433"
```

### Verify

```powershell
# Health check; exit 0 = streaming + standby in recovery, exit 1 = degraded.
.\scripts\replication-check.ps1 -StandbyPort 5433
```

Sample healthy output:

```
[replcheck] primary 127.0.0.1:5432 - WAL senders:
  walreceiver      state=streaming  sync=async    replay_lag=00:00:00.000298
[replcheck] standby 127.0.0.1:5433 - in_recovery=true replay_lsn=0/3000000
[replcheck] HEALTHY: streaming, standby in recovery
```

Wire this into a scheduled task/monitoring hook; alert on exit code 1 or on
`replay_lag` growing past your RPO (replay is normally sub-millisecond).

### End-to-end tests

CI provisions a throwaway primary (55432) + standby (55433) pair and runs:

```bash
scripts/ci-replication-setup.sh     # writes the env vars for the tests
python -m pytest -m replication     # from backend/
```

Coverage: primary/standby topology, streaming state + active slot, WAL replay
(insert on primary → visible on standby), standby read-only enforcement, and
promotion (`pg_promote` flips the standby writable; a second promote errors).

### Failover runbook

1. Confirm the standby is caught up (`replication-check.ps1` shows
   `replay_lag` near zero, or `pg_last_wal_replay_lsn()` == `pg_current_wal_lsn()`
   of the dead primary).
2. Promote:

   ```powershell
   .\scripts\promote.ps1 -StandbyDir .\replica\standby -StandbyPort 5433
   ```

   `pg_ctl promote` signals the postmaster; the script waits until the node
   leaves recovery mode. Running it twice is safe (it warns and continues).
3. Point the app at the new primary: `VEILDROP_DATABASE_URL` →
   `postgresql://...@new-primary:5433/veildrop` (the schema is identical, so
   no migration is needed; app restarts are the only requirement).
4. Re-sync the old primary as the new standby:

   ```powershell
   .\scripts\replica.ps1 -PrimaryUrl "postgresql://veildrop_repl:***@new-primary:5433/veildrop" `
     -StandbyDir <old-primary-data-dir> -Force -StandbyPort <old-primary-port>
   ```
5. Re-run `replication-check.ps1` and `python -m pytest -m replication` (CI
   style) before declaring the failover complete.

Notes:

- A standby **cannot** be promoted while it is behind (it promotes whatever it
  has replayed — see step 1). Promotion is manual here; an automatic
  failover/health-check system (e.g. repmgr/Patroni) is a future platform
  choice, not a current dependency.
- Backups keep running from the primary (`backup.ps1`). In a pinch
  `pg_dump` works against the standby too (it is a consistent snapshot).
- Replication connections carry ciphertext, envelope metadata, and audit
  rows only — no plaintext keys. Still: put primary and standby on a private
  network (firewall 5432/5433 between the pair only) and prefer TLS/SSPI on
  the replication connection in production (`primary_conninfo` + `pg_hba.conf`
  `hostssl`).
- `replica.ps1` / `promote.ps1` auto-detect PostgreSQL binaries from PATH or
  `C:\Program Files\PostgreSQL\<version>\bin`.

## 3. Observability

### Structured logging

Set `VEILDROP_LOG_FORMAT=json`. Each record is one JSON object:

```json
{"ts":"2026-08-13T12:00:00.000000+00:00","level":"INFO","logger":"app.middleware.logging",
 "message":"request","correlation_id":"...","method":"POST","path":"/api/report",
 "status_code":201,"duration_ms":4.12,"client_ip":"127.0.0.1"}
```

- Every request logs `method`, `path`, `status_code`, `duration_ms`,
  `correlation_id`, `client_ip`.
- Query strings, headers, and bodies are **never** logged.
- The correlation id flows from `X-Correlation-ID` and is echoed back on the
  response header for tracing end-to-end.

### Health / readiness

- `GET /health` — liveness. Returns `{"status":"ok"}` and nothing else, so
  build stamps and version strings do not tell an attacker what to try. It does
  **not** touch the database, so a database outage does not restart a healthy
  process. Both routes send `Cache-Control: no-store`.
- `GET /ready` — readiness. Runs `SELECT 1` with a 2-second limit. Healthy:
  `200 {"status":"ok","db":"ok"}`. Otherwise `503
  {"status":"degraded","db":"error"}`; the cause goes to the log, never to
  the caller.

The app also removes `Server` and `X-Powered-By` from responses, and the
shipped Dockerfile and systemd unit run uvicorn with `--no-server-header`.
- `GET /api/v1/config` — the non-secret settings the SPA needs (contact
  address, crypto version, release version).
- `GET /api/v1/receipts/keys` — every public key we have signed a receipt with (Ed25519 and ML-DSA-65)
  receipt with, so a receipt can be checked without asking the server.
- Startup runs `expire_stale_cases()`; failures surface in structured logs.

### Metrics

`GET /metrics` exposes Prometheus text format (v0.0.4), in-process counters:

- `veildrop_http_requests_total{method,route,status}` — counter
- `veildrop_http_request_duration_seconds{method,route}` — histogram
  (`_bucket`/`_sum`/`_count`)

The `route` label is the **route template** (`/api/v1/cases/{case_id}`), never
the resolved path, so case IDs never become label values.

**The endpoint is disabled by default.** Set `VEILDROP_METRICS_TOKEN` to enable
it; without a token it returns 404 (an open metrics endpoint leaks route
inventory and traffic volume). The scraper must send
`Authorization: Bearer <token>`:

```yaml
scrape_configs:
  - job_name: veildrop
    metrics_path: /metrics
    authorization:
      credentials: <VEILDROP_METRICS_TOKEN>
    static_configs:
      - targets: ["127.0.0.1:8000"]
```

Counters are per-process and reset on restart — correct for scrape-based rate
calculation. If you run multiple uvicorn workers, each answers with only its own
counters; move to `prometheus_client` with a multiprocess directory first.

### External uptime check

Point any uptime monitor at `GET /health` once a minute from outside the host.
A 200 means the process serves requests; `/ready` is for the orchestrator, not
for the public check. Send the alert to the same place as the Prometheus
alerts. Do not give the monitor the metrics token, and do not expose `/metrics`
publicly.

The monitor for this check is a small beacon.host worker at
`https://veildrop-uptime.worker.beacon.host` (slug `veildrop-uptime`, code in
`deploy/beacon-uptime/`). It runs on a cron once a minute, fetches the target
URL, and after 3 failed checks in a row sends a down-alert email (Cooper
Email secrets first, `ALERT_WEBHOOK_URL` fallback). It sends a recovery
notice on the next pass after an alert. `GET /check` runs one manual check
now; `GET /check?prove=1` runs 3 bad + 1 good check in one request; `GET /check?target=<url>`
checks another URL only if it starts with a prefix in `allowedTargetPrefixes`
in `worker.js` (HTTPS only, no URL user info), so the public worker is not an
open proxy.

Verified live 2026-12-15: the public demo is at
`https://veildrop.dpdns.org/` (Render free service `veildrop-demo`,
`render.yaml`; free limits apply — sleeps after 15 idle minutes, demo
only, no real case files). `GET /health` and `/ready` return 200 there,
and `GET /api/v1/config` reports crypto v2. The worker `TARGET_URL`
secret was switched to `https://veildrop.dpdns.org/health` and
redeployed: `GET /check` returned `ok:true` for it, a 404 target on the
same host counted failures 1/3 to 3/3, and the recovery check returned
`ok:true`. Alert mail proved live 2026-12-15: the worker sends down/recovery
email via Cooper Email (secrets `COOPER_API_KEY`, `COOPER_INBOX_ID`,
`ALERT_TO`; `ALERT_WEBHOOK_URL` fallback). `GET /check?prove=1` returned
down mail `msg_344dbdbf7dd187967608de02` and recovery mail
`msg_51f0d8c3acb6bae58b545bb3` (Cooper HTTP 201, status sent). Separate
manual `/check` calls may land on fresh worker instances with fresh
in-memory counters; the 1/min cron and `prove=1` are the reliable paths.

Failure state is kept in memory, so a redeploy or a cold start delays an
alert by a few minutes. That is accepted.
See `deploy/beacon-uptime/README.md` for deploy and rollback.

### Log shipping

Logs are one JSON object per line on stdout (`VEILDROP_LOG_FORMAT=json`). Ship
stdout with whatever the host already runs; with Fluent Bit the whole config is:

```ini
[INPUT]
    Name              tail
    Path              /var/log/veildrop/*.log
    Parser            json
    Tag               veildrop

[OUTPUT]
    Name              loki
    Host              loki.internal
    Port              3100
    Labels            job=veildrop
```

Keep 30 days, and keep the request log fields (`correlation_id`, `status_code`,
`duration_ms`) searchable. Request bodies and query strings are never logged.

Drilled 2026-12-15 with Fluent Bit 3.2.3 (tail + loki output) into Loki 3.3.2:
41 records shipped, 0 errors, and `{job="veildrop"}` returned request logs with
`correlation_id`, `status_code` and `duration_ms` intact.

Alerting rules live in `deploy/prometheus/alerting.rules.yml` and are validated
by `backend/tests/test_prometheus_rules.py` (structure, severity, and that every
metric family referenced actually exists in `services/metrics.py`). Point
Prometheus at the file (`rule_files: [deploy/prometheus/alerting.rules.yml]`)
and run `promtool check rules` after editing it. Alerts:

| Alert | Condition | Severity |
|---|---|---|
| VeilDropHighP99Latency | p99 > 2s for 10m | warning |
| VeilDropHighErrorRatio | 5xx ratio > 5% for 10m | critical |
| VeilDropAuthFailureSpike | 401 ratio > 30% for 5m | warning |
| VeilDropNoTraffic | zero requests for 30m | info (silence when idle) |

### Session tokens

Investigators authenticate with `POST /api/v1/investigator/auth/login` (or
a passkey). The server sets the session token in an `HttpOnly`, `Secure`
(on HTTPS), `SameSite=Strict` cookie named `veildrop_session`; JavaScript
cannot read it. `sessionStorage` keeps only display metadata (investigator
id, role, user name, expiry), never the token, and dies with the tab. The
cookie flow relies on `SameSite=Strict` for CSRF protection; API clients
can still send `Authorization: Bearer <token>` when they need to. The
shipped page has no inline scripts, loads only same-origin code, and
carries SRI hashes on every asset (enforced by `backend/tests/test_sri.py`).

## 4. Key lifecycle

- **Rotation:** rotate `VEILDROP_SESSION_SECRET` on personnel change or
  suspected exposure. Receipt signing keys: see `receipt_keys` / signing
  service; mark retired keys inactive after rotation and keep them for
  verification.
- **ML-KEM V2 (active default):** the hybrid suite is default since the
  post-quantum upgrade. New receipts/audit events carry hybrid
  Ed25519 + ML-DSA-65 signatures (both must verify); pre-upgrade Ed25519
  receipts still verify. The browser wrap (HKDF from recovery secret) is
  unchanged and already symmetric/quantum-safe. Browser-side ML-KEM
  sealing is still deferred until WebCrypto ML-KEM is universal.
  Keep BOTH receipt key files (`*.pem` and `*_mldsa.pem`) backed up.
- **Hosts with ephemeral disks (Render demo):** the server must load the keys
  that `frontend/js-src/trust-anchor.js` pins. Add `org_root_mldsa.pem`,
  `receipt_signing_key.pem` and `receipt_signing_key_mldsa.pem` as Render
  Secret Files, then set `VEILDROP_ORG_ROOT_KEY_PATH=/etc/secrets/org_root_mldsa.pem`
  and `VEILDROP_RECEIPT_KEY_PATH=/etc/secrets/receipt_signing_key.pem`.
  Render secret files are readable only by group `1000` in Docker services.
  The image adds the `veildrop` user to that group (`usermod -a -G 1000`).
  Without this, each restart generates a new org root, and browsers skip
  every investigator recipient key the server signs. Encrypted evidence: set
  `VEILDROP_EVIDENCE_STORAGE=db` so evidence blobs live in the database and
  survive restarts (the demo blueprint does this).
- **Offline receipt root (optional):** sign the current receipt key pair on
  an offline machine with `python scripts/sign-receipt-key.py ROOT.pem
  verify.pem verify_mldsa.pem receipt_rootsig.sig`, copy only the `.sig`
  file to the server, and set `VEILDROP_RECEIPT_ROOT_PUBLIC_KEY` (hex) and
  optionally `VEILDROP_RECEIPT_ROOT_SIG_PATH`. `/api/v1/receipts/keys` then
  publishes `root_public_key` and `root_signature` so third parties can
  verify the receipt keys against the offline root. The root private key
  never sits on the web server.
- **Never** log, store, or transmit private keys, session secrets, or recovery
  secrets in clear text outside the encrypted backup.

### Self-hosters: replace the pinned trust keys

The browser pins this deployment's public keys in
`frontend/js-src/trust-anchor.js` at build time. The file in this repo holds
the maintainer demo's keys, so a self-hosted deployment must pin its own or
every receipt and recipient key fails verification in the browser.

1. Keep the deployment keys on persistent storage and note their paths:
   `VEILDROP_ORG_ROOT_KEY_PATH` (default `config/org_root_mldsa.pem`) and
   `VEILDROP_RECEIPT_KEY_PATH` (default `config/receipt_signing_key.pem`,
   with the `*_mldsa.pem` sibling). The server creates them on first start if
   they are missing; in the compose stack `/app/config` is a volume.
2. From the repo root, with the same environment (or mounted key files) the
   server uses, run:

   ```bash
   python scripts/export-trust-anchor.py
   node scripts/build-frontend.cjs
   ```

   The first command reads only the public halves and writes
   `frontend/js-src/trust-anchor.js`; the second rebuilds the hashed bundles
   and `index.html` that embed it.
3. Rebuild or redeploy so the new bundle ships (`docker compose up -d --build`,
   or copy `frontend/` over the installed tree and restart the systemd unit).
4. Set `VEILDROP_ORG_ROOT_PUBLIC_KEY` to that root's public hex so the server
   refuses a root that differs from the pin.
5. Verify: `cd backend && python -m pytest -q tests/test_trust_anchor.py`
   compares the pins with the server keys wherever the key files exist; then
   register an investigator recipient key in Settings and confirm the browser
   shows it as verified.

Rerun steps 1-3 after rotating the org root or the receipt signing keys.

## 5. Deploy checklist

- [ ] `.env` has a strong, rotated `VEILDROP_SESSION_SECRET`
- [ ] `VEILDROP_CORS_ORIGINS` empty (same-origin) or exact origins — never `*`
- [ ] TLS termination in front of uvicorn (HSTS is already set by middleware)
- [ ] `VEILDROP_LOG_FORMAT=json` and logs shipped to an aggregator
- [ ] `VEILDROP_METRICS_TOKEN` set and `/metrics` reachable only from the scraper
- [ ] `pip install -r backend/requirements-dev.txt` passed in CI
- [ ] Backups running on schedule (see §2) and a restore drill passed
- [ ] Streaming standby provisioned (see §2a), `replication-check.ps1` healthy, replication tests green
- [ ] `node frontend/tests/wcag-audit.cjs`, `python frontend/tests/wcag-dynamic-audit.py` (real-browser WCAG 2.2 AA), and SRI test pass for the served assets

## 5a. Accessibility verification

Static audit (`node frontend/tests/wcag-audit.cjs`): zero-dependency scans of
`index.html`, `js/`, and the CSS token themes — contrast (1.4.3/1.4.11),
focus-visible indicator (2.4.7), skip link, target size, `<html lang>`, `<title>`,
viewport. Exit 0 only when no failures.

Dynamic audit (`python frontend/tests/wcag-dynamic-audit.py`, Playwright +
real Chromium): covers what only a browser can prove. It starts uvicorn on
`127.0.0.1:8000` if needed (add `--keep-server` to reuse a running instance) and
checks, per view:
- 2.4.3 / 2.4.7 — Tab order matches DOM order, every stop shows the focus
  ring and can be scrolled into view (9 views: home, about, security, features,
  faq, contact, submit, access, investigator login)
- 2.4.1 — skip link is the first tab stop and jumps into `#main`
- 1.3.1 — exactly one visible `h1`, no skipped heading levels, landmarks
  (`header`/`nav`/`main`/`footer` on public views, `nav`/`main` on app views)
- 4.1.2 — FAQ accordion `aria-expanded`/`aria-controls` and panel visibility
- 3.3.1 / 3.3.2 / 4.1.3 — contact form errors set `aria-invalid`, move focus to
  the first error, announce via `role="status"` toast and note
- 2.3.3 — `prefers-reduced-motion: reduce` clamps animation/transition
  durations on the landing page
- 1.4.10 — no horizontal scroll at a 320px viewport (home, submit)

Run it as a developer: `pip install playwright==1.60.0 && python -m playwright
install chromium`, then `python frontend/tests/wcag-dynamic-audit.py`. CI runs
it in the backend job after the app boots. If you edit `frontend/js/*.js` or
`frontend/css/*.css`, regenerate the SRI hashes in `index.html` (sha384-base64)
or the browser blocks the asset and every view fails to render.

## 5b. Container deploy

Prerequisites: Docker Engine 24+ with the compose plugin.

```bash
cp deploy/env.example .env          # fill POSTGRES_PASSWORD and VEILDROP_SESSION_SECRET
set -a && . ./.env && set +a
docker compose up -d --build
docker compose ps                   # db healthy, app running
curl -fsS http://127.0.0.1:8000/ready
```

First admin, inside the container:

```bash
docker compose exec app python /app/scripts/create_admin.py --username <name>
```

TLS through Caddy:

```bash
# .env: VEILDROP_DOMAIN=<your domain>, VEILDROP_TRUST_PROXY=1
docker compose --profile tls up -d
```

Monitoring:

```bash
cp deploy/prometheus/metrics-token.example deploy/prometheus/metrics-token
# put the same value in VEILDROP_METRICS_TOKEN, then:
docker compose --profile monitoring up -d prometheus
```

### Migrations on deploy

Startup applies pending files from `backend/migrations/` and records each one in
`schema_migrations`. Each file runs in its own transaction, so a failure leaves
the schema unchanged and the app does not start.

```bash
docker compose exec db psql -U veildrop -d veildrop \
  -c "SELECT version, applied_at FROM schema_migrations ORDER BY version"
```

Never edit a migration that has been applied. Add `NNN_description.sql`.

### Rollback

1. Tag each build: `VEILDROP_TAG=$(git rev-parse --short HEAD) docker compose build`.
2. Bad deploy: set `VEILDROP_TAG` back to the previous tag and run
   `docker compose up -d --no-build`. The app returns to the old code.
3. Schema changes are forward-only. Restoring the database is the rollback for
   a migration; take a dump before every deploy that includes one (§2).
4. Confirm: `/ready` returns 200, `/health` returns `{"status":"ok"}`,
   and one investigator can log in.

### systemd (VM or bare metal)

`deploy/veildrop.service` runs the app as the `veildrop` user with a hardened
unit. Install steps are at the top of that file. Operate it with:

```bash
sudo systemctl status veildrop
sudo journalctl -u veildrop -f
sudo systemctl restart veildrop   # graceful: SIGTERM, 20s drain
```

### What the image contains

`Dockerfile` copies only `backend/requirements.txt`, `backend/app`,
`backend/migrations`, `frontend` and `scripts/create_admin.py`, and
`.dockerignore` keeps `.env`, `.env.*`, `backend/config`, `backend/data`,
`backend/tests`, `frontend/tests`, `*.pem`, `*.key`, dumps and docs out of
the build context. No secret is baked into the image: signing keys and the org
root are created at the configured paths on first start or mounted as secrets,
and `backend/config` is a named volume in compose. `TestImageSecrets` in
`backend/tests/test_deploy_assets.py` fails if the allowlist, the ignore list
or the absence of build arguments drifts.

## 5c. Linux operations scripts

The PowerShell scripts stay for Windows workstations. Every operation has a
bash equivalent for Linux hosts:

| Task | Script | What it does |
|---|---|---|
| Encrypted backup | `scripts/backup.sh` | `pg_dump -Fc` → `gpg --symmetric AES256`, SHA-256 manifest, `--keep` retention |
| Restore | `scripts/restore.sh` | Verifies the checksum, `--exit-on-error`, optional `--clean` |
| Restore drill | `scripts/verify-restore.sh` | Creates a scratch DB owned by the app role, restores, compares row counts, drops it |
| Provision standby | `scripts/replica.sh` | `pg_basebackup -X stream -C -S slot -R`, starts the node |
| Replication health | `scripts/replication-check.sh` | Exit 0 only when a WAL sender streams and the standby is in recovery |
| Promote standby | `scripts/promote.sh` | `pg_ctl promote`, waits for the node to leave recovery |

Scheduled backup with cron:

```cron
15 2 * * * cd /opt/veildrop && VEILDROP_BACKUP_DIR=/var/backups/veildrop \
  VEILDROP_BACKUP_PASSPHRASE_FILE=/etc/veildrop/backup.passphrase \
  scripts/backup.sh >> /var/log/veildrop-backup.log 2>&1
45 2 * * * cd /opt/veildrop && VEILDROP_BACKUP_DIR=/var/backups/veildrop \
  VEILDROP_BACKUP_PASSPHRASE_FILE=/etc/veildrop/backup.passphrase \
  scripts/verify-restore.sh >> /var/log/veildrop-restore-drill.log 2>&1
```

Drill result (2026-12-14, PostgreSQL 17, gpg 2.x): backup of the live database
restored into a scratch database and matched exactly — 49 cases, 66 messages,
9 evidence rows, 40 receipts, 3 investigators.

Two things that drill proved the hard way, now fixed in the scripts:

- `pg_restore` ignores errors by default and still exits 0. `restore.sh` passes
  `--exit-on-error`, so a partial restore fails loudly.
- A scratch database created by the admin role is owned by that role, and the
  app role cannot create objects in `public` on PostgreSQL 15+. create it with
  `--owner=<app role>`.

## 5d. Capacity

Measured 2026-12-14 on one development host (Windows, one uvicorn worker,
PostgreSQL 17 on localhost, `scripts/loadtest.py`):

| Endpoint | Requests | Concurrency | OK | p50 | p95 | p99 | Throughput |
|---|---|---|---|---|---|---|---|
| `/health` | 300 | 10 | 300 | 7.2 ms | 30.0 ms | 490 ms | 382 req/s |
| `/ready` | 200 | 10 | 200 | 9.3 ms | 211 ms | 604 ms | 242 req/s |

These describe that one host. They are not a promise for other hardware. Run
the same command on the target host before you size anything.

**Worker model.** The service runs **one worker**. Request counters in
`services/metrics.py` are per process, so several workers would each answer
`/metrics` with its own numbers and the graphs would be wrong. Scale out only
after moving the counters to `prometheus_client` multiprocess mode.

**Evidence in db mode.** `VEILDROP_EVIDENCE_STORAGE=db` caps one file at
`VEILDROP_EVIDENCE_DB_MAX_FILE_BYTES` (5 MiB default; the stored ciphertext blob
may be slightly larger by the chunk framing) and all stored ciphertext at
`VEILDROP_EVIDENCE_DB_TOTAL_CAP_BYTES` (100 MiB default). A full store refuses new uploads
with HTTP 409 while old evidence stays readable.

## 6. Incident response summary

| Signal | Likely cause | First action |
|---|---|---|
| 5xx spike in logs | DB pool exhausted / upstream | Check `command_timeout`, pool size |
| Slow request log (`duration_ms` high) | Large evidence decrypt/re-encrypt | Chunk size / network |
| `pip-audit` failure in CI | Vulnerable dependency | Pin the fixed version, redeploy |
| Expired case visible | `expire_stale_cases` not running | Trigger startup job or cron |
| `replication-check.ps1` exits 1 | Standby lagging, disconnected, or promoted | Check slot + network; see §2a failover runbook |
