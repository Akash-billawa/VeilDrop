# VeilDrop 1.0.0 — release handoff

Last updated: 2026-12-15
Owner: project maintainer (akash)
Current version: **0.9.0** (`backend/app/__init__.py`, `backend/pyproject.toml`)
Current tag: **v0.9.0** (commit `b87149d`)
Current HEAD at handoff: `a071a5d`

Only two plan items are open. Both need your action:

| Item | Gate | What is missing |
|---|---|---|
| W28 External uptime check | B, D | A public host URL and a monitor account |
| W44 Release sign-off | A, B, C, D | Your approval, the version bump, and the `v1.0.0` tag |

Everything else is ticked in `docs/COMPLETION-PLAN.md` with evidence rows in
section 9. Do not tag or sign off until both steps below are done.

## 1. W28 — external uptime check

### Endpoint from the code

`backend/app/main.py`:

- `GET /health` (lines 106–116) is liveness only. It does not touch the
  database. Use this for the external uptime monitor.
- `GET /ready` (lines 119–129) checks PostgreSQL. It returns `503` when the
  database is down. Use it only as an optional second check, not the public one.
- `docs/ops.md` §3 ("External uptime check") says the same: point the monitor at
  `GET /health` once a minute. Do not give the monitor the metrics token and do
  not expose `/metrics`.

### Check spec

| Field | Value |
|---|---|
| URL | `https://<your-public-host>/health` (HTTPS through Caddy or your proxy; the app binds loopback only) |
| Method | `GET` |
| Auth | None. `/health` is public and has no secret data |
| Expected status | `200` |
| Expected body | JSON with `status` = `ok` and `service` = `veildrop` |
| Version check (after upgrade) | `version` = `1.0.0`, `build` = the `VEILDROP_BUILD` value set on the host (e.g. the git sha) |
| Interval | every 60 seconds |
| Timeout | 5 seconds |
| Alert after | 3 failed checks in a row (about 3 minutes); send a recovery notice when it passes again |
| Alert destination | `<your on-call email or webhook>` — same route as the Prometheus alerts. Placeholder, fill in |
| Do not alert on | HTTP 3xx/4xx from a proxy error page; only 200 with `status: ok` is healthy |

Expected body now (0.9.0, default build stamp):

```json
{"status":"ok","service":"veildrop","version":"0.9.0","build":"dev","docs":null}
```

After the 1.0.0 bump and a host with `VEILDROP_BUILD=<git sha>`:

```json
{"status":"ok","service":"veildrop","version":"1.0.0","build":"<git sha>","docs":null}
```

Optional database check (not the public uptime check):

| Field | Value |
|---|---|
| URL | `https://<your-public-host>/ready` |
| Expected | `200` with `{"status":"ready","database":"up","version":"..."}` |
| Failure | `503` with `{"status":"unavailable","database":"down"}` |

### Steps to finish W28-B and W28-D

1. Deploy the app on a public host with a real domain and HTTPS. Use the
   `tls` compose profile or your own proxy.
2. Create the monitor with the spec above. Save the monitor dashboard URL.
3. Prove the alert: stop the app (or block the port), wait for 3 failed checks,
   confirm the alert reaches `<your on-call destination>`. Start the app and
   confirm the recovery notice.
4. Record it in `docs/COMPLETION-PLAN.md`:
   - Add a row to section 9: date, `W28`, `B/D`, the check you ran, the result
     (alert fired, then recovered).
   - Tick `W28` gates B and D in §7.8.
   - Tick the `P6 Operations` row in §7.12 with the date.

## 2. W44 — 1.0.0 release sign-off

### Draft release notes (ready to paste into `CHANGELOG.md`)

Replace `## Unreleased` with this section after the version bump. It covers
the changes since `v0.9.0`.

```markdown
## 1.0.0 — 2026-12-15

Builds on 0.9.0. This release closes the deploy, operations, and verification
gaps listed in `docs/COMPLETION-PLAN.md` (everything except the external uptime
check, W28).

### Fixed

- **Rate-limit bypass through `X-Forwarded-For` closed.** uvicorn's default
  `--proxy-headers` rewrites the client address for any local peer, so
  `VEILDROP_TRUST_PROXY=0` did not stop a direct caller from picking its own
  bucket. The Dockerfile and the systemd unit now run uvicorn with
  `--no-proxy-headers`, and the compose app port is bound to loopback only.
  `VEILDROP_TRUST_PROXY` is the only switch that reads the header.
- **Login rate limit is per client again.** The login route did not take a
  `Request`, so every failed login from every client shared one `auth:unknown`
  bucket. A test now fails if any `@rate_limit` route forgets the `Request`
  parameter.
- **The bootstrap CLI points at the real login page.** `create_admin.py` and
  the README printed `/#/investigator-login`; the router serves
  `/#/investigator/login`.
- **`scripts/replica.ps1` works on PostgreSQL 17.** `pg_basebackup -d <db>`
  failed; it now passes `dbname=<db>`.
- **Read-only investigators no longer see a message composer.** The composer
  is hidden for `read` assignments and a short note says why.
- **The investigator console shows the decrypted report as fields.** It now
  shows Category, Title, Summary and Details instead of raw JSON.
- **Future expiry times no longer say "just now".** Rows show the expiry date
  or "in Nd".
- **Toasts no longer cover the case context panel.** Toasts sit bottom-centre,
  or just left of the 300px context panel; Escape dismisses a toast.
- **The startup log reports the real version** instead of `v0.1.0`.
- **The live RLS role test runs in CI.** It now reads
  `VEILDROP_POSTGRES_ADMIN_URL` from the environment first.
- **The rate-limit route guard works on FastAPI 0.141.** It walks the wrapper
  routers.
- **CI runners are pinned to Ubuntu 24.04** because Playwright 1.60 cannot
  install Chromium on Ubuntu 26.04.

### Added

- **Investigators can decrypt evidence in the browser.** After unlocking with
  the reporter's recovery secret, the evidence dialog enables "Decrypt & view"
  and saves the plaintext file.
- `frontend/tests/e2e-investigator.py` drives the full investigator walk in a
  real browser: login, assign, unlock, read-only note, write grant, send,
  burn-on-read reveal once, evidence decrypt, report fields, expiry text, toast
  placement, toast dismissal.
- **CI rehearses both deploy paths on Linux.** The container job builds the
  compose stack, creates the first admin, refuses a second, logs in, deploys a
  new tag, rolls back to the previous tag with data kept, then starts the TLS
  profile and checks HTTPS, the HTTP redirect, HSTS and the removed `Server`
  header. The systemd job installs the unit under `/opt/veildrop`, starts it,
  kills the process to prove restart, and stops it gracefully.
```

This text matches the current `Unreleased` entries in `CHANGELOG.md`; keep
them in sync if you reword the draft.

### Version bump steps (after you approve)

1. Edit `backend/app/__init__.py`: `__version__ = "1.0.0"`.
2. Edit `backend/pyproject.toml`: `version = "1.0.0"`.
3. Edit `CHANGELOG.md`: replace `## Unreleased` with the `## 1.0.0 — <date>`
   section above. `tests/test_docs.py::TestChangelog` checks that the
   `## <__version__>` heading exists.
4. Check `README.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `docs/ops.md` for any
   version mention before committing.
5. Re-verify on the release commit:
   - `cd backend && python -m pytest -q` (expect 166 passed, 5 skipped)
   - `python frontend/tests/e2e-report.py` and
     `python frontend/tests/e2e-investigator.py` (expect 21/21)
   - `node scripts/refresh-sri.cjs --check`
   - `git status --short` clean, then push and wait for CI green on the release
     commit.
6. Tag and push the tag:

   ```bash
   git tag -a v1.0.0 -m "VeilDrop 1.0.0"
   git push origin v1.0.0
   ```

   The tag must point at the commit where `__version__` is `1.0.0` and CI is
   green. Do not reuse or move `v0.9.0`.

### Sign-off checklist (from `docs/COMPLETION-PLAN.md` §10)

Tick only with evidence in section 9.

**10.1 Build and tests**
- [ ] Final commit is green in CI, all jobs. Record the run id and commit.
- [ ] Local `pytest -q` matches CI (last measured: 166 passed, 5 skipped on both).
- [ ] Replication tests ran against a real pair (5 passed, `pytest -m replication`).
- [ ] Dynamic WCAG audit ran in a real browser (last CI run: 66/0/0).
- [ ] ruff, mypy, bandit, pip-audit all clean.
- [ ] Secret scan clean (gitleaks).

**10.2 Function**
- [ ] Report submitted in a browser; case ID and recovery secret issued.
- [ ] Case unlocked with the recovery secret; text decrypts.
- [ ] Admin assigns the case to an investigator.
- [ ] Investigator logs in, reads the case, decrypts it.
- [ ] Burn-on-read: gone after one read; second read fails (410).
- [ ] Evidence uploaded, downloaded, byte-compared.
- [ ] Receipt verified with the published key; forged receipt rejected.
- [ ] Expired case is not listed (reporter GET 410).

**10.3 Deploy**
- [ ] Fresh host starts from the README or `docker compose up`.
- [ ] HTTPS works, HTTP redirects, HSTS present.
- [ ] `/health` reports the version and build stamp.
- [ ] `/metrics` returns 404 without the token, and data with it.
- [ ] `/docs` is closed in production.

**10.4 Ops**
- [ ] Backup runs on schedule; artifact is encrypted.
- [ ] Restore check passed automatically.
- [ ] Standby streaming; failover drill passed; timings recorded.
- [ ] One alert fired for real.
- [ ] Load test numbers are in `docs/ops.md`.
- [ ] Logs ship to a store with retention set.
- [ ] W28 external uptime check passes and alerts (add the evidence row).

**10.5 Repo and docs**
- [ ] `git status` clean; tag `v1.0.0` exists on the release commit.
- [ ] `CHANGELOG.md` has the 1.0.0 section.
- [ ] README setup works from a clean machine (fresh venv + fresh database; container path in CI).
- [ ] No claim in README, ROADMAP or ARCHITECTURE lacks a test or script.
- [ ] No secret, key or personal address in a tracked file.
- [ ] Licence statement is consistent (MIT).

**10.6 Sign-off line** — fill after the tag:

```text
Release: v1.0.0
Date: ____________________
Commit: __________________
Ticked by: akash
Open risks accepted: ______________________________________________
```

Suggested open risks to list (confirm or edit):
- Failover drill ran on a local primary/standby pair, not staging.
- TLS was verified with localhost and an internal CA, not a public certificate.
- Backup schedule was drilled with a Windows scheduled task; the Linux cron
  entries are documented but not installed on a production host.
- Metrics are single-worker (one worker pinned); scale out only after moving
  counters to multiprocess.
- External uptime check (W28) depends on the public host and monitor account.

### Plan updates after W28 and W44

1. In `docs/COMPLETION-PLAN.md` §9, add evidence rows for W28-B/D and W44.
2. Tick `W28` B and D in §7.8 and `W44` A–D in §7.11.
3. Tick the `P6 Operations` and `P9 Release` rows in §7.12.
4. Update the header line and the §10.5 tag note to `v1.0.0`.
5. Commit docs together with the version bump, then tag `v1.0.0`.

## 3. Reference — current evidence to copy

From the last audit (2026-12-15):

| Check | Result |
|---|---|
| `pytest -q` | 166 passed, 5 skipped |
| ruff / ruff format / mypy | clean |
| WCAG static | PASS; CI dynamic 66/0/0 |
| crypto tests | 9 checks passed |
| SRI `refresh-sri.cjs --check` | up to date |
| Reporter browser test | PASS, case `VEIL-3504301F2134` |
| Investigator browser test | 21/21, case `VEIL-846DDEC22853` |
| CI on `aadb483` | run `49419990082`, all 6 jobs success |
| CI on `a071a5d` (docs) | run `49420602220`, all 6 jobs success |
| Screenshots | `C:\Users\akash\vd-tools\ui-shots` |
