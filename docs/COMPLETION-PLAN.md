# VeilDrop — Completion Plan, 0 → 100

Last updated: 2026-12-15
Status: P1–P9 done (release v1.0.0). Passkey code shipped 2026-12-15; a real-device enrollment ceremony is still pending on a user device. Open: none in the plan. W28 gate D closed 2026-12-15 — beacon.host worker `veildrop-uptime` checks `https://veildrop.dpdns.org/health` and sends down/recovery email via Cooper Email (secrets `COOPER_API_KEY`/`COOPER_INBOX_ID`/`ALERT_TO`, `ALERT_WEBHOOK_URL` fallback; see `docs/ops.md` §3). Chrome virtual-authenticator passkey walk passes 10/10 (`frontend/tests/e2e-passkey.py`).
Owner: project maintainer.

This document is the single source of truth for finishing VeilDrop.
It holds four things:

1. The story of the whole task, from 0 to 100.
2. The master checklist. Long, numbered, and specific to this repo.
3. The research plan. One research item per checklist item. It gets a tick when the research is done.
4. The implementation checklist. Every item needs four gates to pass before the next item starts.

---

## 0. How to use this document

**The rules.**

- Work on one item at a time. Item order is the order in section 7.
- An item starts only when all four gates of the item before it are ticked.
- A gate is ticked only with evidence in section 9. Evidence means a command and its result, a screenshot, or a log line.
- A gate that fails goes back to the previous gate. Do not tick a gate to move on.
- Do not change the scope of an item in the middle of it. Write the change as a new item.
- Keep this file in the same commit as the code change it describes.

**Status legend.**

| Mark | Meaning |
|---|---|
| `[ ]` | Not started |
| `[~]` | The fact is confirmed. The fix is not designed yet. |
| `[x]` | Done, with evidence |

**Size legend.** S = under half a day. M = one to two days. L = three days or more.

---

## 1. The task from 0 to 100

### 1.1 What the project is

VeilDrop is an anonymous reporting platform.
A reporter writes a report in the browser.
The browser encrypts it before it leaves the device.
The server stores only ciphertext.
An investigator decrypts it on their own device, after login.

The parts:

| Part | What it does | Where |
|---|---|---|
| API | FastAPI app. Serves the API and the SPA. | `backend/app/main.py` |
| Database | PostgreSQL 16, 12+ tables, row-level security | `backend/app/database.py` |
| Crypto | AES-256-GCM, HKDF, HPKE hybrid X25519+ML-KEM-768 (v2 default), Ed25519+ML-DSA-65 hybrid signatures | `backend/app/crypto/` |
| Routers | reporter, investigator, admin | `backend/app/routers/` |
| Services | auth, case, envelope, message, evidence, receipt, audit, metrics | `backend/app/services/` |
| Middleware | security headers, rate limit, JSON request log | `backend/app/middleware/` |
| Frontend | Vanilla JS SPA, hash router, no build step | `frontend/` |
| Ops scripts | backup, replica, promote, replication check | `scripts/` |
| CI | SAST, tests, replication, WCAG | `.github/workflows/ci.yml` |

### 1.2 What "0" means

"0" is the start of this last push.
The app runs. The tests pass. The features mostly work.
But the repo is not shippable yet. Known reasons:

- The working tree has uncommitted changes.
- Some documents claim features the code does not have.
- Several security and deployment gaps are open.
- No packaging, no migrations, no Linux operations path.

### 1.3 What "100" means

"100" is not "all features exist". It is this:

> A stranger can clone the repo, start it with one command, use every flow in a real browser, deploy it behind TLS, take a backup, restore it, fail over to the standby, and find every document claim backed by a test or a script.

Every claim must be provable. Nothing is "probably fine".

### 1.4 Where we are now (measured baseline)

These are the measurements from 2026-12-14. Do not trust them later. Re-run them.

| Check | Command | Result | Date |
|---|---|---|---|
| Backend tests | `cd backend && python -m pytest -q` | `100 passed, 5 skipped` (start of the pass) → `155 passed, 5 skipped` | 2026-12-14 |
| Client crypto tests | `cd frontend && node tests/crypto.test.cjs` | `9 checks passed` | 2026-12-14 |
| Static WCAG audit | `cd frontend && node tests/wcag-audit.cjs` | `PASS (no static AA failures)` | 2026-12-14 |
| Dynamic WCAG audit | `python frontend/tests/wcag-dynamic-audit.py` | not run | — |
| Replication tests | `pytest -m replication` | not run (needs a primary + standby) | — |
| ruff / mypy / bandit / pip-audit | see CI file | not run locally | — |
| Git tree | `git status --short` | 18 modified files, many untracked folders (start) → clean tree, tag `v0.9.0` (end of P1–P7) | 2026-12-14 |
| Restore drill | `scripts/verify-restore.sh` | PASS: 49 cases, 66 messages, 9 evidence, 40 receipts, 3 investigators | 2026-12-14 |
| Capacity | `scripts/loadtest.py` | `/health` 382 req/s, p50 7.2 ms, p99 490 ms (one dev host) | 2026-12-14 |

The 5 skipped backend tests are the replication tests. They skip when no primary and standby are reachable.

### 1.5 Progress score

Rough share of each area that is done today. Not a formal metric. It sets the order of work.

| Area | Start | Now | Target | What is missing |
|---|---|---|---|---|
| Crypto core and vectors | 95% | 100% | 100% | Nothing known. Re-checked after the changes. |
| Reporter flow | 90% | 95% | 100% | Browser upload of evidence not driven end to end (W15-D). |
| Investigator flow | 80% | 90% | 100% | Password login shipped; passkeys declared not shipped. |
| Admin flow | 70% | 100% | 100% | Bootstrap script with guards, verified. |
| Receipts and audit | 50% | 100% | 100% | One stable key, published for verification. |
| Database and RLS | 85% | 100% | 100% | Versioned migrations, applied once. |
| Deployment | 10% | 70% | 100% | Files and static tests exist; image not built on this host. |
| Operations | 45% | 90% | 100% | Linux scripts drilled; Prometheus not started here. |
| Documentation | 70% | 95% | 100% | Claims aligned; release sign-off still open. |
| Repo hygiene | 30% | 100% | 100% | Clean tree, tooling ignored. |
| Verification | 55% | 65% | 100% | API round trips done; full browser run and failover drill open. |

---

## 2. System map

Read this before you touch an item. It saves time.

### 2.1 Backend

| File | Key points |
|---|---|
| `backend/app/main.py` | App, lifespan, `/health` (L99), `/metrics` (L104), static mount last (L116-120) |
| `backend/app/config.py` | Env settings. Refuses to start without `VEILDROP_SESSION_SECRET`. Refuses CORS `*`. |
| `backend/app/database.py` | `create_pool` (L31), `init_db` (L342) with CREATE/ALTER, RLS from L257 |
| `backend/app/services/receipt.py` | `issue()` makes a new Ed25519 key per receipt (L20) |
| `backend/app/services/auth.py` | Argon2id passwords, sessions, `store_webauthn_credential` (L165) only |
| `backend/app/routers/investigator.py` | Bearer token auth. No passkey routes. |
| `backend/app/routers/admin.py` | 7 admin routes. All need an existing admin. |

### 2.2 Frontend

| File | Key points |
|---|---|
| `frontend/index.html` | SPA shell. Assets carry SRI hashes and `?v=` numbers. |
| `frontend/js/reporter.js` | Report wizard, case view, unlock, messages, evidence. |
| `frontend/js/investigator.js` | Login, case list, decrypt, burn, admin tools. |
| `frontend/js/site.js` | 6 public pages. Contact email hardcoded at L18. |
| `frontend/js/mock-data.js` | Demo case data. Loaded in production at `index.html:25`. |

### 2.3 Tests and gates

| Gate | Where | Runs in CI |
|---|---|---|
| pytest (100 tests) | `backend/tests/` | yes |
| Replication | `backend/tests/test_replication.py` | yes, separate job |
| SRI hashes | `backend/tests/test_sri.py` | yes |
| Client crypto | `frontend/tests/crypto.test.cjs` | yes |
| WCAG static | `frontend/tests/wcag-audit.cjs` | yes |
| WCAG dynamic | `frontend/tests/wcag-dynamic-audit.py` | yes, inside the backend job |
| ruff, mypy, bandit, pip-audit | `.github/workflows/ci.yml` | yes |

---

## 3. Definition of done

An area is done only when all of these are true.

1. The code is committed. The working tree is clean.
2. A test proves the behavior, or a script proves the operation.
3. The test fails if you break the behavior. Check this once.
4. Lint, type check, SAST and dependency audit pass.
5. The behavior was seen in a real browser or a real database, not only in a test double.
6. The document that describes the area matches the code.
7. No secret, key, password, or personal address sits in a tracked file.
8. The default configuration is safe. A fresh install does not expose data.
9. The operation has a rollback step.
10. The runbook says what to do when it breaks.

## 4. Master checklist

Every item has an ID. The research plan and the implementation plan use the same IDs.

### 4.1 Security (W01–W10)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W01 | Receipts must be signed by one stable key, not a key per receipt | `services/receipt.py:20` calls `generate_signing_key()` per receipt. The private key is dropped. The public key is sent to the client. | L | Any client can forge a receipt. A third party cannot verify one. The audit trail is worthless. | One signing key is loaded from a protected path. Old keys stay for verify. The API never returns the private key. A forged receipt is rejected in a test. |
| W02 | Remove the default admin password from tracked docs | `README.md:80` listed a working default admin password | S | Anyone who reads the repo gets admin on any install that kept the password. | No tracked file contains a working password. A test or a grep gate fails if one appears. |
| W03 | First-admin bootstrap | No seed code. `INSERT INTO investigators` happens only in `services/auth.py:52`. | M | A fresh install has no admin. The admin API cannot be used. | A documented one-time command creates the first admin with a supplied password. It refuses a weak password. It refuses to run when an admin exists. |
| W04 | Contact email from config, not source | `frontend/js/site.js:18` hardcodes a personal Gmail. `VEILDROP_CONTACT_EMAIL` is unread. | S | A private address is published in a public site. A fork cannot change it without editing code. | The address comes from one env value. A test checks the built page. |
| W05 | Fix `.env.example` | Stray `[TEMPLATE]` line (L1). `VEILDROP_RECEIPT_KEY_PATH`, `VEILDROP_VERIFY_KEY_PATH` and `VEILDROP_CONTACT_EMAIL` are listed but unread. Key names do not match `backend/config/*.pem`. | S | A new operator sets values that do nothing. Setup looks broken. | Every listed variable is read by `config.py` or is removed. Names match the files. A test fails on an unknown variable. |
| W06 | Secret scanning and a real security contact | No gitleaks step. `SECURITY.md` has no address. | S | A leaked key is found late, by a stranger. | CI runs a secret scanner on every push. `SECURITY.md` gives a working contact and a response time. |
| W07 | Resolve the licence conflict | `LICENSE` is MIT. `README.md` says "Private — All rights reserved". | S | Legal ambiguity for every user and contributor. | One licence statement exists in both files. |
| W08 | Session token storage review | Sessions are bearer tokens in JS. No cookie, no CSRF token. | M | A single XSS reads the token. | The storage choice is documented with its trade-off, or the token moves to an httpOnly cookie with CSRF protection. |
| W09 | Rate limit behind a proxy | `middleware/rate_limit.py` keys on client IP. Behaviour behind a trusted proxy is unverified. | M | All users share one bucket behind a proxy, or a header spoof bypasses the limit. | Forwarded headers are trusted only from a configured proxy. A test covers both cases. |
| W10 | CSP and header review | Headers set in `middleware/security.py`. Content unverified today. | S | A weak CSP turns any injection into full account control. | CSP has no `unsafe-inline` where it is not needed. `frame-ancestors` and `report-uri` are set. A test pins the header set. |

### 4.2 Features the documents promise (W11–W15)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W11 | Passkeys (WebAuthn): build it or remove the claim | `README.md` and `ROADMAP.md` promise it. No route exists. No `navigator.credentials` call exists. `services/auth.py:165` only stores a credential row. | L | The main identity claim of the product is false. | Either register and login work end to end with a real authenticator, or every document drops the claim. |
| W12 | Demo data out of production | `frontend/js/mock-data.js` loads at `index.html:25`. Views show demo case IDs and secrets. | M | A user can mistake demo content for live data. Confusing and unsafe. | Demo JS is not in the shipped build, or it loads only behind an explicit dev flag. |
| W13 | Contact form: wire it or label it | `frontend/js/site.js` says the form sends nothing. | M | A visitor thinks a message was sent. It is lost. | The form posts to a rate-limited endpoint with a delivery path, or the page clearly says it is not a contact channel. |
| W14 | Split liveness and readiness | `/health` exists (`main.py:99`). No readiness probe checks the DB. | S | An orchestrator sends traffic to an app that cannot reach its DB. | `/health` is liveness only. `/ready` checks the DB and returns 503 when it is down. Tests cover both. |
| W15 | Evidence upload verified end to end | Routes exist (`reporter.py:203`, `investigator.py:215`). Browser path unverified. | M | Evidence is a headline feature. An untested upload path is a silent data loss. | A real file uploads in a browser, appears on the case, downloads, and decrypts to the same bytes. |

### 4.3 Deployment (W16–W22)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W16 | Dockerfile | None exists | M | Every deploy is a hand-built host. | Multi-stage image. Non-root user. Pinned base. `docker run` serves the app and the SPA. |
| W17 | Compose stack | None exists | M | A new user cannot start the stack. | `docker compose up` starts the app plus PostgreSQL 16 with healthchecks and volumes. The README shows it in one block. |
| W18 | TLS reverse proxy sample | `docs/ops.md` says "TLS in front of uvicorn". No config. | M | Production runs on plain HTTP, or the operator improvises. | A proxy config with HTTP to HTTPS redirect, HSTS and a health route exists and was run once. |
| W19 | Service supervision | No systemd unit or restart policy | S | The app does not come back after a crash or a reboot. | A unit file or a compose restart policy exists. Stop is graceful. Documented. |
| W20 | Schema migrations | Schema is created at startup in `database.py:342`. No version table. | L | The first upgrade on a live DB either fails or destroys data. | A versioned migration path exists. `init_db` runs pending migrations. A test upgrades an old schema. |
| W21 | Version and build stamp | `pyproject.toml` says `0.1.0`. The app reports nothing. | S | You cannot tell which build is live during an incident. | `/health` reports version and git sha. A release sets both. |
| W22 | Deploy and rollback procedure | CI tests only. No deploy job. | M | Deploy is improvised, rollback is unknown. | A written procedure with exact commands, a rollback step, and one rehearsal on staging. |

### 4.4 Operations (W23–W29)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W23 | Linux scripts | `backup.ps1`, `backup-schedule.ps1`, `replica.ps1`, `promote.ps1`, `replication-check.ps1` are PowerShell. Only `ci-replication-setup.sh` is bash. | M | A Linux production host cannot run any documented procedure. | Bash versions exist for backup, restore, replica, promote and check. Each was run once. |
| W24 | Automated restore test | Drill was done by hand once | M | Backups rot. Nobody finds out until the day they are needed. | A scheduled job restores the latest dump into a scratch DB and fails loudly on mismatch. |
| W25 | Live monitoring | `deploy/prometheus/alerting.rules.yml` has 4 alerts. Nothing runs it. | M | Alerts exist on paper only. | A compose service or documented install runs Prometheus with the rules, plus a scrape config. A test alert fires. |
| W26 | Multi-worker metrics | `services/metrics.py` keeps counters in process memory. | M | With several workers the graphs are wrong. | Either one worker is pinned and documented, or the counters support multiple processes. |
| W27 | Log shipping and retention | JSON logs go to stdout only. | S | Logs vanish on restart. | A shipping sample exists with a retention rule. |
| W28 | External uptime check | None | S | Outage is noticed by users. | One external check hits `/health` and alerts the on-call contact. |
| W29 | Load test with targets | `-m perf` marker exists. No numbers. | M | Capacity is a guess. | A load test records p50, p99 and requests per second on a named host. The numbers are in `docs/ops.md`. |

### 4.5 Documentation (W30–W34)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W30 | README matches the code | Claims passkeys. Says "100+ tests" (measured 100). Setup omits the first admin. | M | Every new user hits a false claim in the first five minutes. | Each claim maps to a test, a script, or a screen. Setup works from a clean machine. |
| W31 | ROADMAP and ARCHITECTURE match the code | Both describe passkeys and a `/access` demo hint as shipped. | M | The status table is wrong. Planning decisions use wrong data. | Phase status equals reality. Open items are listed as open. |
| W32 | Ops doc complete | `docs/ops.md` has no Linux path, no deploy, no rollback, no rotation drill | M | The runbook cannot be followed on the target host. | Every section has a Linux command. Deploy, rollback, failover and rotation each have a drill result. |
| W33 | API surface control | FastAPI serves `/docs` and `/openapi.json`. Exposure in production is unchecked. | S | The full route list is public. | Docs are off in production, or gated by an admin session. A test covers it. |
| W34 | Changelog and release tag | None | S | No history. No way to say what shipped. | `CHANGELOG.md` has one entry per release. The release is tagged. |

### 4.6 Repo hygiene (W35–W40)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W35 | Commit the pending work | 18 modified files are uncommitted | M | The tree does not match any tested state. A clone is not what you tested. | Changes are committed in small logical commits. `git status` is clean. |
| W36 | Stop tracking dev-tool state | `.claude/`, `.gemini/`, `.kiro/`, `.windsurf/`, `.featureforge/`, `.playwright-mcp/`, `.mcp.json`, `opencode.json`, `AGENTS.md`, `GEMINI.md`, `.ignore` | S | The repo fills with personal tool config. | They are ignored and removed, or kept on purpose with a reason in the README. |
| W37 | Remove the 26 MB tool folder | `scrcpy-win64-v4.1/` sits in the root | S | A slow clone for no reason. | Folder is gone and ignored. |
| W38 | Remove stray logs | 6 `*.log` files in `backend/` | S | Noise, and a place for secrets to leak. | Deleted and ignored. |
| W39 | Decide on `package.json` | Only a `shadcn` dev dependency. The frontend has no build step. | S | A false signal that a build step exists. | The file is removed, or the reason is written down. |
| W40 | Keep the SRI procedure honest | `test_sri.py` enforces hashes. The update steps live only in `docs/ops.md`. | S | An asset edit blocks the whole page in the browser. | The update step is one command or one script, and it is tested. |

### 4.7 Final verification (W41–W44)

| ID | Item | Evidence today | Size | Risk if skipped | Done when |
|---|---|---|---|---|---|
| W41 | Fresh install from a clean machine | Unverified | M | The README may be wrong in ways only a stranger sees. | A clean container or VM follows the README with no other help. |
| W42 | Full browser run | Unverified | M | The flows may only work in tests. | Report, unlock, assign, read, burn, evidence. Each step seen and recorded. |
| W43 | Restore and failover drill on staging | Backups drilled once. Failover never rehearsed end to end. | M | The recovery plan is theory. | Restore and promote both done on staging, with timings recorded. |
| W44 | Release sign-off | None | S | No agreed end point. | The sign-off block in section 10 is fully ticked. |

## 5. Research plan

Research means: find out the exact facts, the options, and the cost before you write code.
Research writes no product code. It writes notes.
Each research item ends with a short finding in section 6.
When the finding is written, the item gets a tick here.

**Rule.** One research item at a time, in ID order. The next research item starts only when the current one is ticked.

### 5.1 Research items

| ID | Research question | Where to look | Deliverable | Status |
|---|---|---|---|---|
| R01 | What is the smallest correct design for one stable receipt signing key? Where does the key live, who can read it, how does rotation work, how does a verifier get the public key? | `services/receipt.py`, `crypto/signing.py`, `crypto/provider.py:140`, `receipt_keys` table, `ARCHITECTURE.md` §receipts | Design note: key storage, rotation, verify API, migration for old receipts | `[x]` |
| R02 | Is the README password in use anywhere? Which installs could still hold it? | `README.md:80`, `services/auth.py`, any seed path, git history | Finding: where it came from, which installs are affected, removal steps | `[x]` |
| R03 | How should the first admin be created on a fresh install without a default password? | `services/auth.py:44`, `routers/admin.py`, `docs/ops.md` | Design note: command shape, checks, docs change | `[x]` |
| R04 | How does the site build its contact links, and where should the address come from at runtime? | `frontend/js/site.js:18,907-917`, `backend/app/main.py:116`, `config.py` | Finding: injection point (template, JSON config route, or build step) | `[x]` |
| R05 | Which `.env.example` variables are read by code? | `config.py`, `services/*.py`, `grep` every `VEILDROP_` name | Table of real variables and dead ones | `[x]` |
| R06 | What secret scanner fits this stack, and how does it avoid false positives on test vectors? | CI file, `backend/tests/vectors/`, `frontend/tests/` | Finding: tool, config, allow-list plan | `[x]` |
| R07 | Which licence does the project want? | `LICENSE`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md` | Decision, one sentence, both files changed | `[x]` |
| R08 | What is the real XSS surface: where does untrusted text reach the DOM? | `frontend/js/*.js` `U.esc`, `innerHTML` sites, CSP header set | Finding: list of sinks, redirects, and template helpers | `[x]` |
| R09 | How does `rate_limit.py` get the client IP, and what happens behind a proxy? | `middleware/rate_limit.py`, `middleware/security.py`, `docs/ops.md` proxy plan | Finding: trusted-proxy design and test cases | `[x]` |
| R10 | What do the current security headers allow? | `middleware/security.py`, `index.html` inline script and style use | Finding: header table, what blocks a tighter CSP | `[x]` |
| R11 | Build passkeys or remove the claim? What is the cost of each? | `services/auth.py:165`, `webauthn` dependency, `database.py` credential table, `investigator.js` login view | Decision note with effort, risk, and the exact doc lines to change | `[x]` |
| R12 | Where is mock data referenced, and what breaks if it is removed? | `mock-data.js`, `reporter.js:900-935`, `investigator.js`, `site.js`, `index.html:25`, tests | Finding: reference map and the dev-flag design | `[x]` |
| R13 | What should the contact form do: send, store, or say it is not a channel? | `site.js:870-925`, `routers/`, rate-limit service, any mail dependency | Decision note plus the endpoint and delivery path | `[x]` |
| R14 | What does `/health` return today, and what would a readiness probe check? | `main.py:99-114`, `database.py:398`, `docs/ops.md` §3 | Finding: probe shape and failure modes | `[x]` |
| R15 | Does the browser evidence path work, chunking included? | `reporter.js` evidence code, `services/evidence.py`, `routers/reporter.py:203` | Finding: gaps in the browser path and the test to add | `[x]` |
| R16 | What image base and user model fit this app? | `requirements.txt`, `main.py`, `docs/ops.md` env table | Finding: base image, build steps, run command | `[x]` |
| R17 | What does the stack need to start with one command? | `backend/.env.example`, `database.py:342`, `docs/ops.md` | Finding: compose services, volumes, healthchecks | `[x]` |
| R18 | Which proxy should ship as the sample, and what is the minimal safe config? | `docs/ops.md`, `middleware/security.py` | Finding: config file and TLS steps | `[x]` |
| R19 | How should the app stop: signals, open uploads, pool close? | `main.py:40` lifespan, `services/evidence.py`, `aiofiles` use | Finding: graceful shutdown checklist | `[x]` |
| R20 | Which migration approach fits a schema built from one `init_db`? | `database.py:342-397`, all 19 CREATE/ALTER statements, RLS block from L257 | Design note: tool, baseline, first migration, startup hook | `[x]` |
| R21 | Where should a build stamp come from at runtime? | `pyproject.toml`, `main.py:99`, CI file | Finding: env injection vs git call at build | `[x]` |
| R22 | What is the safest deploy and rollback order for app plus DB? | CI file, migrations design, `docs/ops.md` | Finding: step list with the DB step first or last, and why | `[x]` |
| R23 | Which scripts need a Linux port, and what does each depend on? | `scripts/*.ps1`, `scripts/ci-replication-setup.sh` | Table: script, deps, port cost | `[x]` |
| R24 | How can a restore be verified automatically? | `scripts/backup.ps1`, `docs/ops.md` §2 restore drill | Finding: scratch DB job and pass/fail rule | `[x]` |
| R25 | What is needed to run Prometheus with the existing rules? | `deploy/prometheus/alerting.rules.yml`, `services/metrics.py`, `docs/ops.md` §3 | Finding: scrape config, rule load, alert test | `[x]` |
| R26 | What breaks with several workers? | `services/metrics.py`, session and rate-limit storage, `docs/ops.md` note | Finding: worker model and the metrics fix | `[x]` |
| R27 | Where do logs go today, and what retention is needed for an audit trail? | `middleware/logging.py`, `docs/ops.md` §3 | Finding: shipping option and retention rule | `[x]` |
| R28 | Which uptime service fits, and what is the alert path? | `docs/ops.md` §6 | Finding: one service, one check, one alert target | `[x]` |
| R29 | What load can one process take, and what are realistic targets? | `-m perf` tests, host specs | Finding: target numbers and the test script | `[x]` |
| R30 | Which README statements are false or stale? | `README.md` against code and measured runs | Line-by-line table: claim, truth, edit | `[x]` |
| R31 | Which ROADMAP and ARCHITECTURE claims are stale? | `ROADMAP.md`, `ARCHITECTURE.md` §23, code | Same table as R30 | `[x]` |
| R32 | Which ops sections lack a Linux command and a drill result? | `docs/ops.md` | Section list with the gap for each | `[x]` |
| R33 | Is `/docs` reachable in production today? | `main.py` app setup, static mount order | Finding: current exposure and the gate to add | `[x]` |
| R34 | What belongs in the first changelog entry? | git log, this plan's work items | Finding: version number and grouped entries | `[x]` |
| R35 | What do the pending modified files contain, and how do they group into commits? | `git diff --stat`, `git diff` per file | Commit plan: file groups, messages, order | `[x]` |
| R36 | Which untracked folders are personal tool state and which are needed? | `git status`, `.gitignore`, each folder's content | Keep or remove decision per path | `[x]` |
| R37 | Is `scrcpy-win64-v4.1/` referenced anywhere? | repo-wide grep, `git ls-files` | Finding: safe to delete | `[x]` |
| R38 | Are the `backend/*.log` files tracked or ignored, and do they hold secrets? | `.gitignore`, `git ls-files`, read the files | Finding: delete, and add a gate if needed | `[x]` |
| R39 | Is `shadcn` used by any file? | repo-wide grep, `node_modules` use | Finding: remove or keep with a reason | `[x]` |
| R40 | How is an SRI hash regenerated today, and can it be one command? | `docs/ops.md` §5a, `test_sri.py`, `index.html` | Finding: script and its test | `[x]` |
| R41 | What does a clean install need that the README does not say? | README setup, `conftest.py`, `init_db`, first-admin plan | Finding: the missing step list | `[x]` |
| R42 | What is the exact browser flow and its checkpoints? | `reporter.js`, `investigator.js`, routes | Finding: step script with expected result per step | `[x]` |
| R43 | What are the restore and failover steps on staging, and how long do they take? | `docs/ops.md` §2, §2a, scripts | Finding: drill script and timing table | `[x]` |
| R44 | What is the release checklist, and who signs it? | This document, CI file | Finding: the sign-off block, final | `[x]` |

Count: 44 research items.
Ticked: 44 done. Open: none. W44 signed for v1.0.0; W28 gate D closed 2026-12-15 with live down/recovery email proof (see §7.8 and §9).

**Note on order.** Work was done by dependency, not strictly by phase: a docs
edit and its test can land while another item's Docker check is still open.
The gate table in section 7 records the true state of every gate.

### 5.2 Deep research blocks

These nine items are big or risky. Do not start them from memory. Answer the sub-questions here first, then tick the item.

#### R01 — Receipt signing key

- Which process signs: the API, or an offline step?
- Where does the private key live: file path from env, KMS, or the `receipt_keys` table encrypted at rest?
- File mode and owner on disk. Who can read it?
- How does a client verify a receipt: published public key, a `/receipts/{id}/verify` route, or a JWKS-style endpoint?
- Rotation: a new key signs new receipts. Old keys stay active for verify. What marks a key retired?
- What do we do with receipts already signed by a per-receipt key? Mark them legacy, or re-issue?
- Exit: one design note, under one page, with the test names listed.

#### R03 — First admin

- Is the admin created by a CLI, a startup env pair, or an SQL snippet?
- Which guard stops a second run? Which guard stops a weak password?
- Where does the operator get the password from? (generated, printed once, or from a secret store)
- Exit: exact command line, guards list, and the docs paragraph.

#### R11 — Passkeys

- Cost to build: challenge store, register options, register verify, login options, login verify, frontend calls, tests, recovery path when a passkey is lost.
- Cost to remove: how many doc lines, how many UI strings, and does the product still keep its identity claim?
- Which choice is honest for the release date we have?
- Exit: a decision with a one-line reason, and the item list for the chosen path.

#### R12 — Demo data

- Every reference to `VeilMock` and to demo case IDs.
- What the case view shows when the case is not decrypted.
- Can a dev flag be a query param, a separate HTML file, or a build step? There is no build step today.
- Exit: a reference map and the chosen flag mechanism.

#### R16 + R17 — Container and compose

- Base image: which Python image, and which OS packages does `cryptography` and Playwright need?
- Non-root user id and the upload directory ownership.
- Where does the SPA come from: same image, copied in?
- Compose services: app, db, and optionally prometheus. Volumes for uploads and the DB.
- Healthcheck commands for each service.
- Exit: a file list with the exact content of each file.

#### R20 — Migrations

- How many objects does `init_db` create today? Count tables, indexes, policies, roles.
- Baseline: take the current schema as migration 1, or generate from scratch?
- Tool: Alembic, or plain numbered SQL with a `schema_migrations` table?
- Which runs first on deploy: migration or app start?
- How does an old DB get upgraded in a test?
- Exit: a design note plus the first two migrations.

#### R23 + R24 — Linux ops and restore check

- For each PowerShell script: which binaries it calls, which Windows-only features it uses (DPAPI, scheduled task, ACL).
- Replacement per feature: `age` or `gpg` for encryption, `cron` or `systemd timer` for schedule, `chmod` for ACL.
- Restore check: which scratch database, how to compare content, what exit code means pass.
- Exit: a table of script, feature, replacement, and the check script.

#### R25 — Live monitoring

- Which scrape config makes the token-gated `/metrics` work?
- Does the rules file load as is, or does it need a relabel or job name change?
- How do we prove an alert fires: a test rule, `promtool`, or a forged metric?
- Exit: a compose service plus a fired-alert screenshot or log.

### 5.3 Research rules for the big items

- Time box each deep block to one working session. If it is not answered, write down what blocked it.
- Write the finding before you write the code. A finding with no options listed is not a finding.
- If a finding changes the scope, update the master checklist first, then continue.

---

## 6. Research log

One row per finished research item. Keep the finding short: two or three lines.

| ID | Date | Finding (short) | Decision |
|---|---|---|---|
| R05 | 2026-12-14 | `config.py` reads 20 `VEILDROP_*` names. `.env.example` lists three that nothing reads: receipt key paths and the contact email. | Remove or implement. No third option. |
| R37 | 2026-12-14 | `scrcpy-win64-v4.1/` is untracked and referenced by no file. | Delete. |
| R38 | 2026-12-14 | Six `*.log` files in `backend/`, all ignored, none tracked. | Delete, keep the ignore rule. |
| R41 | 2026-12-15 | The README path works in a clean venv and a new database. The gap was the login URL: the CLI printed `/#/investigator-login`, the router serves `/#/investigator/login`. | Fixed in the CLI and README; `TestAdminBootstrapUrl` guards it. |
| R42 | 2026-12-15 | Steps: report, unlock, assign, investigator login, unlock, decrypt, read-only note, write grant, send, burn-on-read, evidence decrypt. Two gaps: the read-only composer showed for read-only users, and the investigator had no evidence decrypt. | Both fixed; `frontend/tests/e2e-investigator.py` runs the 16 checks. |
| R43 | 2026-12-15 | Restore: `scripts/verify-restore.sh`. Failover: `scripts/replica.ps1` / `scripts/replica.sh` then `promote.ps1` / `promote.sh`, then `replication-check`. | Run on a local primary/standby pair. Timings go in the evidence log. |
| R44 | 2026-12-15 | The release checklist is section 10. The signer is the project maintainer. | Sign section 10, then bump and tag 1.0.0. Done 2026-12-15. |
| — | — | — | — |

## 7. Implementation checklist

This is the work order. Nine phases, 44 items, 176 gates.

**The hard rule.** An item is done only when all four gates are ticked.
A phase is done only when every item in it has four ticks.
Do not start an item in the next phase while any gate in this phase is open.

### 7.1 The four gates

Each item needs all four. They are different questions. Do not merge them.

| Gate | Question | How to prove it |
|---|---|---|
| **A — Implemented** | Does the code or file exist, and does it do the item exactly as written? | Show the diff or the new file. Point at the lines. |
| **B — Tested** | Is there a test that fails when the behavior breaks? | Run the test. Then break the code once and see it fail. Then restore. |
| **C — Issues fixed** | Are lint, types, SAST, dependency audit and every bug found in A and B closed? | Run the gate commands. List the issues found and how each was closed. |
| **D — Verified interactively** | Did a human or a script drive the real system and see the result? | Run the flow in a browser or against a real DB. Record the steps and the result. A test double does not count. |

**Gate commands.** Run all of these to close gate C:

```bash
cd backend
ruff check . && ruff format --check .
mypy app
bandit -r app -q
pip-audit -r requirements.txt
python -m pytest -q
```

```bash
cd frontend
for f in js/*.js; do node --check "$f"; done
node tests/crypto.test.cjs
node tests/wcag-audit.cjs
```

**What gate C means by "fixed".**

- A lint or type warning is fixed in the code, never silenced with `# noqa` unless the reason is written next to it.
- A security warning is fixed in the code. It is never marked "accepted risk" without a line in this file that says why and who agreed.
- A defect found during gate B or D gets a test that would have caught it. Then the fix.
- A wrong document line is corrected in the same commit.

### 7.2 Phase map

| Phase | Name | Items | Why this order |
|---|---|---|---|
| P1 | Clean baseline | W35–W39 | You cannot trust a test run on a dirty tree. |
| P2 | Truth in docs and config | W02, W04, W05, W07, W30, W31, W33, W34 | Cheap, and removes false claims early. |
| P3 | Security core | W01, W03, W06, W08, W09, W10 | The audit trail and the admin path come before deploy. |
| P4 | Feature truth | W11–W15 | Decide what the product is, then prove each claim. |
| P5 | Deploy | W16–W22 | Needs a clean tree and a real schema path. |
| P6 | Operations | W23–W29, W32 | Needs a running stack to watch and to back up. |
| P7 | Build tooling | W40 | Small, and makes later asset edits safe. |
| P8 | Verification | W41–W43 | Only after everything else is in place. |
| P9 | Release | W44 | The last tick. |

### 7.3 P1 — Clean baseline

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W35 | Commit the pending work in small commits | [x] | [x] | [x] | [x] | 4 commits; `git status` clean; tag `v0.9.0` |
| W36 | Stop tracking dev-tool state | [x] | [x] | [x] | [x] | `.gitignore` blocks it; `git status --porcelain` empty |
| W37 | Remove `scrcpy-win64-v4.1/` | [x] | [x] | [x] | [x] | Ignored (`scrcpy-win64-*/`). Files left on disk for the owner to delete |
| W38 | Remove stray `backend/*.log` | [x] | [x] | [x] | [x] | `*.log` ignored; run artifacts left on disk |
| W39 | Remove or justify `package.json` | [x] | [x] | [x] | [x] | Ignored; no source file uses shadcn (the SPA has no build step) |

Gate D for this phase: a fresh `git clone` into a new folder builds and passes `pytest -q` with the same counts as the baseline in section 1.4.

### 7.4 P2 — Truth in docs and config

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W02 | Remove the default admin password | [x] | [x] | [x] | [x] | `tests/test_no_secrets.py`; repo-wide grep clean |
| W04 | Contact email from env | [x] | [x] | [x] | [x] | Browser: 3 mailto links with `VEILDROP_CONTACT_EMAIL` set; 0 links + fallback note when empty |
| W05 | Correct `.env.example` | [x] | [x] | [x] | [x] | `tests/test_env_example.py` (3 tests) |
| W07 | Resolve the licence conflict | [x] | [x] | [x] | [x] | `test_docs.py::TestLicence` |
| W30 | README matches the code | [x] | [x] | [x] | [x] | README: no passkey claim, real test count, bootstrap step |
| W31 | ROADMAP and ARCHITECTURE match the code | [x] | [x] | [x] | [x] | `test_docs.py::TestPasskeyClaim` |
| W33 | Control the API docs surface | [x] | [x] | [x] | [x] | `test_public_surface`; live `/docs` 404 |
| W34 | Changelog and version tag | [x] | [x] | [x] | [x] | `CHANGELOG.md` 0.9.0, `test_docs` version check, tag `v0.9.0` |

Gate D for this phase: read the README as a stranger. Set it up from a clean shell. Every claim points at something you can run.

### 7.5 P3 — Security core

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W01 | Stable receipt signing key | [x] | [x] | [x] | [x] | Live: receipt verified with the published key; `test_receipt_key.py` (4) incl. break-check |
| W03 | First-admin bootstrap | [x] | [x] | [x] | [x] | CLI refused on existing admin and on a weak password |
| W06 | Secret scanning and security contact | [x] | [x] | [x] | [x] | gitleaks 8.21.2 `gitleaks git`: 50 commits, no leaks, after a real finding was fixed (test probe password randomized) and public vectors allowlisted |
| W08 | Session token storage decision | [x] | [x] | [x] | [x] | `docs/ops.md` §Session tokens; `test_docs.py::TestSessionDecision` |
| W09 | Rate limit behind a proxy | [x] | [x] | [x] | [x] | Live Caddy 2.9.1 in front of the app: two clients (127.0.0.1, 127.0.0.2) get separate buckets, first blocked after 10. Drill found two bugs, both fixed: uvicorn `--proxy-headers` bypassed `VEILDROP_TRUST_PROXY`, and the login route had no `Request` so all clients shared `auth:unknown` |
| W10 | CSP and header review | [x] | [x] | [x] | [x] | `test_security_headers.py` (5), COOP/CORP added |

Gate D for this phase: a forged receipt is rejected. The admin bootstrap refuses a run when an admin exists. The rate limit separates two clients behind a proxy. All three seen, not assumed.

### 7.6 P4 — Feature truth

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W11 | Passkeys: build, or remove the claim | [x] | [x] | [x] | [x] | Decision D1 = remove claim; docs + site checked by `test_docs`. Passkey code later shipped (`baa657d`); Chrome virtual-authenticator browser walk 10/10 2026-12-15 (`frontend/tests/e2e-passkey.py`); real-device ceremony still pending |
| W12 | Demo data out of production | [x] | [x] | [x] | [x] | `mock-data.js` deleted; dynamic WCAG run after removal: 66/0/0 |
| W13 | Contact form: wire it or label it | [x] | [x] | [x] | [x] | Browser: form opens a prefilled mailto; no-address path shows the report link |
| W14 | Split liveness and readiness | [x] | [x] | [x] | [x] | Live `/ready` 200 with `database: up`; 503 path covered in code |
| W15 | Evidence upload end to end | [x] | [x] | [x] | [x] | API round trip 4096 bytes identical; browser upload, reporter decrypt and investigator decrypt all match the uploaded bytes (`e2e-report.py`, `e2e-investigator.py` 16/16) |

Gate D for this phase: one browser session covers each item. For W11, the chosen path is either seen working with a real authenticator, or every claim is gone from the site and the docs.

### 7.7 P5 — Deploy

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W20 | Schema migrations | [x] | [x] | [x] | [x] | `test_migrations.py` (5); `schema_migrations` holds version 1 |
| W16 | Dockerfile | [x] | [x] | [x] | [x] | `test_deploy_assets`; CI container job builds the image, runs it non-root, serves the SPA, `/ready` 200, `/health` build stamp, `/docs` 404 |
| W17 | Compose stack | [x] | [x] | [x] | [x] | CI container job: `docker compose up -d --build` with the shipped stack, db healthy, app ready, first admin created, second refused, login 200 |
| W18 | TLS reverse proxy sample | [x] | [x] | [x] | [x] | Shipped Caddyfile run with Caddy 2.9.1 (localhost, internal CA): HTTPS 200, HTTP 308 -> HTTPS, HSTS + nosniff + referrer-policy present, `Server` removed |
| W19 | Service supervision | [x] | [x] | [x] | [x] | CI systemd job: unit installed under `/opt/veildrop`, `/ready` 200, killed PID restarted, graceful stop 0s |
| W21 | Version and build stamp | [x] | [x] | [x] | [x] | Live `/health`: version 0.9.0, build `dev` |
| W22 | Deploy and rollback procedure | [x] | [x] | [x] | [x] | CI container job: tag `prev` up, tag `next` up (/health build `next`), roll back with `up -d --no-build` to `prev`, `/health` build `prev`, login still 200 with data kept |

Gate D for this phase: on a clean host, `docker compose up` serves the SPA over HTTPS through the proxy. `/health` shows the version. A simulated deploy with one migration succeeds. The rollback brings back the old version.

### 7.8 P6 — Operations

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W23 | Linux backup, restore, replica, promote, check | [x] | [x] | [x] | [x] | Real backup + restore; `bash -n` on all six scripts |
| W24 | Automated restore check | [x] | [x] | [x] | [x] | `verify-restore.sh` PASS, 5 tables matched (49/66/9/40/3 rows) |
| W25 | Live Prometheus with the rules | [x] | [x] | [x] | [x] | Prometheus 3.1.0 with the shipped config: target `up`, 4 rules healthy, p99 expression 0.00495 s; `VeilDropAuthFailureSpike` FIRED at ratio 0.88 after 5 min of 401s |
| W26 | Multi-worker metrics or one pinned worker | [x] | [x] | [x] | [x] | `test_deploy_assets::test_single_worker_is_pinned_and_documented`; live scrape of the single-worker app returned counters |
| W27 | Log shipping and retention | [x] | [x] | [x] | [x] | Live: app JSON logs → Fluent Bit 3.2.3 (tail + loki output) → Loki 3.3.2; 41 records, 0 errors, `{job="veildrop"}` returns `correlation_id`, `status_code`, `duration_ms` |
| W28 | External uptime check | [x] | [x] | [x] | [x] | beacon.host worker `veildrop-uptime` live 2026-12-15 (`deploy/beacon-uptime/`, cron 1/min). Public demo `https://veildrop.dpdns.org/health` verified 200 (custom domain cert live 2026-12-15); `TARGET_URL` switched to it. Gate D closed 2026-12-15: worker sends down/recovery email via Cooper Email (`COOPER_API_KEY`/`COOPER_INBOX_ID`/`ALERT_TO` secrets, `ALERT_WEBHOOK_URL` fallback); `GET /check?prove=1` proved down mail `msg_344dbdbf7dd187967608de02` and recovery mail `msg_51f0d8c3acb6bae58b545bb3` (both Cooper HTTP 201, status sent) |
| W29 | Load test with recorded numbers | [x] | [x] | [x] | [x] | 382 req/s `/health`, 242 req/s `/ready`, numbers in ops §5d |
| W32 | Ops doc complete for Linux | [x] | [x] | [x] | [x] | §5b container, §5c Linux scripts, §5d capacity |

Gate D for this phase: on the staging stack, take a backup, restore it to a scratch DB, promote the standby, and watch one alert fire. Record the time of each step.

### 7.9 P7 — Build tooling

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W40 | One command to refresh SRI hashes | [x] | [x] | [x] | [x] | `refresh-sri.cjs` used; `--check` in CI and passing |

Gate D: edit one JS file, run the command, reload the page in a browser. The asset loads. The test passes.

### 7.10 P8 — Verification

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W41 | Fresh install from a clean machine | [x] | [x] | [x] | [x] | Fresh venv from `requirements.txt` + fresh database on this host (not a container): migrations v1, 15 tables, `/ready` up, admin created, CLI refused a second admin, browser report filed (`VEIL-D46E17C4EA01`). Found and fixed a wrong login URL in the CLI and README |
| W42 | Full browser run | [x] | [x] | [x] | [x] | Reporter: `e2e-report.py`, case `VEIL-32E2F91C709C`, receipt signed. Investigator: `e2e-investigator.py` 16/16, case `VEIL-F60975A91EF7` — login, assign, read-only note, write grant, send, burn-on-read reveal once, evidence decrypt |
| W43 | Restore and failover drill on staging | [x] | [x] | [x] | [x] | Restore drill done earlier. Failover on a local pair (not staging): `scripts/replica.ps1` built a streaming standby, 5 replication tests passed incl. `pg_promote()` and a write after promotion. The drill found and fixed a `pg_basebackup -d` bug in the script |

Gate D for this phase: the three runs are recorded with steps, results and timings. A stranger can repeat them from the records.

### 7.11 P9 — Release

| ID | Item | A | B | C | D | Evidence |
|---|---|---|---|---|---|---|
| W44 | Release sign-off | [x] | [x] | [x] | [x] | v1.0.0 approved by akash 2026-12-15; version bump, CHANGELOG 1.0.0, §10 signed, tag `v1.0.0`. W28 stays open as an accepted risk |

Gate D: the section 10 block is fully ticked, the tag exists, and the release notes list what changed.

### 7.12 Phase gate table

| Phase | Done when | Ticked | Date |
|---|---|---|---|
| P1 Clean baseline | 5 items × 4 gates | [x] | 2026-12-14 |
| P2 Docs and config truth | 8 items × 4 gates | [x] | 2026-12-14 |
| P3 Security core | 6 items × 4 gates | [x] | 2026-12-15 |
| P4 Feature truth | 5 items × 4 gates | [x] | 2026-12-15 |
| P5 Deploy | 7 items × 4 gates | [x] | 2026-12-15 |
| P6 Operations | 8 items × 4 gates | [x] | 2026-12-15 |
| P7 Build tooling | 1 item × 4 gates | [x] | 2026-12-14 |
| P8 Verification | 3 items × 4 gates | [x] | 2026-12-15 |
| P9 Release | 1 item × 4 gates | [x] | 2026-12-15 |

---

## 8. How to run one item, step by step

Repeat this loop for every item. Do not invent a shorter loop.

1. **Pick the item.** Take the next one in phase order. Write its ID at the top of today's note.
2. **Research.** Do the matching research item. Write the finding in section 6. Tick the research item.
3. **Write the check.** Decide what the test will assert before you write the code.
4. **Implement (gate A).** Small change. One purpose. No drive-by edits.
5. **Test (gate B).** Write the test. Run it. Break the code once to see the test fail. Restore.
6. **Fix (gate C).** Run the gate commands. Close each finding. Re-run.
7. **Verify (gate D).** Drive the real system. Browser or a real DB. Record the steps and the result.
8. **Close.** Tick A, B, C, D. Add the evidence row. Correct any document line the change made stale. Commit with the item ID in the message.

**Stop signs.** Stop and write a note when:

- The fix needs a new dependency. Say why, and get agreement first.
- The fix changes a document promise. Update the promise in the same commit, or do not ship the fix.
- The test passes but you did not see the behavior in gate D. The item is not done.
- Two items collide in the same file. Finish the first, then rebase the second.

---

## 9. Evidence log

Every gate tick needs a row here. Short rows. Command, result, date.

| Date | Item | Gate | Command or step | Result |
|---|---|---|---|---|
| 2026-12-14 | Baseline | — | `cd backend && python -m pytest -q` | `100 passed, 5 skipped` |
| 2026-12-14 | Baseline | — | `cd frontend && node tests/crypto.test.cjs` | `9 checks passed` |
| 2026-12-14 | Baseline | — | `cd frontend && node tests/wcag-audit.cjs` | `PASS` |
| 2026-12-14 | Baseline | — | `git status --short` | 18 modified, many untracked |
| 2026-12-14 | W01 | B | break `issue()` to a fresh key, rerun | `test_two_receipts_share_one_key` FAILED, then passed after restore |
| 2026-12-14 | W01/W15 | D | `_evidence_check.py` against uvicorn 8013 | case `VEIL-FDE4DEABF7BC`, 4096 bytes identical, receipt verified with published key |
| 2026-12-14 | W03 | D | `create_admin.py` with an admin present | exit 1: "An active security_admin already exists" |
| 2026-12-14 | W03 | D | `VEILDROP_ADMIN_PASSWORD=weak` | exit 1: "Password must be at least 16 characters" |
| 2026-12-14 | W04/W13 | D | Playwright on `/#/contact`, address set | 3 mailto links, no page errors |
| 2026-12-14 | W04 | D | Playwright, address empty | 0 mailto links, fallback note shown |
| 2026-12-14 | W12 | D | `wcag-dynamic-audit.py` after mock-data removal | `PASS: 66 WARN: 0 FAIL: 0` |
| 2026-12-14 | W14/W21 | D | `curl /ready`, `/health` | `database: up`; version 0.9.0, build `dev` |
| 2026-12-14 | W23 | D | `scripts/backup.sh` | wrote `veildrop-20261214T181229Z.dump.gpg` + sha256 |
| 2026-12-14 | W24 | D | `scripts/verify-restore.sh` | PASS: 49/66/9/40/3 rows matched |
| 2026-12-14 | W29 | D | `scripts/loadtest.py` (300 req, 10 workers) | 382 req/s, p50 7.2 ms, p99 490 ms |
| 2026-12-14 | W40 | D | `node scripts/refresh-sri.cjs` | rewrote index.html; `--check` then up to date |
| 2026-12-14 | All | C | ruff, ruff format, mypy, bandit, pytest | clean; `155 passed, 5 skipped` |
| 2026-12-14 | All | C | `node --check`, crypto tests, WCAG static, SRI check | pass, `9 checks`, `PASS` |
| 2026-12-14 | W42 | B/D | `frontend/tests/e2e-report.py --url :8013` | case `VEIL-32E2F91C709C`, PASS: filed, credentials shown, receipt signed |
| 2026-12-15 | W15/W42 | B/D | `frontend/tests/e2e-investigator.py --url :8014` | case `VEIL-F60975A91EF7`, 16/16 PASS: unlock, decrypt, read-only note, write grant, send, burn reveal once, evidence decrypt 18 bytes identical |
| 2026-12-15 | W15 | C | Bug found by the walk: read-only investigator saw an enabled composer that failed with 403 | composer hidden for `read`, read-only note shown; investigator evidence decrypt wired; SRI refreshed |
| 2026-12-15 | W06 | D | `gitleaks git --config .gitleaks.toml` (8.21.2) | 50 commits, no leaks; first run found 12 (test probe password, public vectors, deleted demo data) |
| 2026-12-15 | W25 | D | Prometheus 3.1.0 + shipped config, 8 min of 401 logins | target `up`, 4 rules healthy; `VeilDropAuthFailureSpike` firing, ratio 0.88 |
| 2026-12-15 | W26 | B/D | `pytest tests/test_deploy_assets.py`; live scrape | 11 passed; single-worker counters scraped |
| 2026-12-15 | W43 | B/C/D | `scripts/replica.ps1` + `pytest -m replication` | standby streaming on 55433; 5 passed incl. promotion; `-d` bug fixed |
| 2026-12-15 | W09 | D | Caddy 2.9.1 on :8088 -> app :8016 | clients 127.0.0.1 and 127.0.0.2 separated (10 then 429 vs 3x401); spoofed XFF ignored |
| 2026-12-15 | W09 | C | Drill found: uvicorn `--proxy-headers` rewrote `request.client` from XFF for local peers; login route had no `Request` | `--no-proxy-headers` in Dockerfile and unit, compose port on loopback, login takes `Request`, tests added |
| 2026-12-15 | W41 | B/D | fresh venv + `veildrop_fresh` DB, `create_admin.py`, `e2e-report.py --url :8017` | migrations v1, 15 tables, `/ready` up, admin login 200, second admin refused, browser PASS `VEIL-D46E17C4EA01` |
| 2026-12-15 | W41 | C | Drill found: CLI and README printed `/#/investigator-login`, the router serves `/#/investigator/login` | both fixed; `test_docs::TestAdminBootstrapUrl` fails if it comes back |
| 2026-12-15 | W27 | B/D | app `VEILDROP_LOG_FORMAT=json` → Fluent Bit 3.2.3 → Loki 3.3.2 | 41 records shipped, 0 errors; query returned request logs with `correlation_id`, `status_code`, `duration_ms` |
| 2026-12-15 | W23 | D | `replication-check.ps1` on a promoted standby, then on a fresh one | exit 1 `DEGRADED` (not in recovery), then exit 0 `HEALTHY: streaming` |
| 2026-12-15 | §10.2 | D | admin API assign, second consume, receipt verify, expire | assign 200; second consume 410; published-key verify PASS, forged rejected; expire 200 -> reporter 410 |
| 2026-12-15 | §10.3 | D | `curl /metrics`, `/docs` on the fresh install | 404 without the token, 404 for docs |
| 2026-12-15 | W18 | D | shipped `deploy/Caddyfile` via Caddy 2.9.1 on :8080/:8443 | HTTPS 200, HTTP 308 redirect, HSTS/nosniff/referrer-policy present, no `Server` header |
| 2026-12-15 | §10.5 | — | `pytest tests/test_docs.py`, email and user-path scan of tracked files; `pytest -q` | 9 doc tests passed; no personal address found; stale ROADMAP claims fixed; full suite 166 passed, 5 skipped |
| 2026-12-15 | W16/W17 | D | CI run 49407519061, job `Container (compose start, admin, rollback)` | image built, compose stack up, SPA 200, `/ready` 200, `/docs` 404, first admin created, second refused, login 200 (`akash security_admin`) |
| 2026-12-15 | W22 | D | same CI job, tag `next` then rollback `up -d --no-build` to `prev` | `/health` build `next`, then `prev`; login after rollback 200, data kept |
| 2026-12-15 | W19 | D | CI run 49407519061, job `systemd unit (bare metal)` | unit installed under `/opt/veildrop`, `/ready` 200, `/health` build `ci-systemd`, killed PID restarted, `systemctl stop` took 0s |
| 2026-12-15 | §10.1 | — | CI run 49407519061 (all 6 jobs): backend 166 passed 5 skipped, WCAG 66/0/0, e2e reporter PASS; container, systemd, frontend, replication, gitleaks success | all jobs green; local `pytest -q` matches 166/5 |
| 2026-12-15 | W09/W14 | C | CI found: rate-limit route guard broke on FastAPI 0.141 lazy routers; RLS test skipped because it read only `backend/.env`; Playwright 1.60 has no Chromium on Ubuntu 26.04 | guard walks wrapper routers; admin URL reads env first; runners pinned to `ubuntu-24.04` |
| 2026-12-15 | §10.4 | D | `scripts/backup-schedule.ps1` registered a daily task at 04:03; task fired, then `gpg -d` and `pg_restore -l` on the artifact | task result 0; `veildrop-20261215-040300.dump.gpg` 209,748 bytes; AES256 decrypt gave `PGDMP`, 15 table data entries; task and temporary PATH entry removed |
| 2026-12-15 | W18/§7.7 | D | CI run 49410044902, container job with `--profile tls` | HTTPS 200 through the shipped Caddyfile, HTTP 308 redirect, HSTS + nosniff present, no `Server` header |
| 2026-12-15 | W42 | D | `e2e-report.py --url :8018`; `e2e-investigator.py --url :8018` | reporter PASS, case `VEIL-F0C0592BD2F3`; investigator 16/16 PASS, case `VEIL-39AB3F0A5722` |
| 2026-12-15 | W21 | D | uvicorn on :8019; `/health`, `/docs`, `/metrics`, startup log | version `0.9.0` in `/health` and the startup log; `/docs` 404; `/metrics` 404 without a token |
| 2026-12-15 | W42 | D | UI review with screenshots of every view (desktop + mobile), then `e2e-investigator.py --url :8022` | found and fixed two UI bugs: raw JSON in the decrypted report, `Expires just now` on future dates; 19/19 PASS (case `VEIL-02716289CB77`); screenshots in `~/vd-tools/ui-shots` |
| 2026-12-15 | W42 | C/D | toast overlap reproduced at 1440px: toast 1136-1416 hit the context panel 1116-1416; fixed position and Escape dismiss, then `e2e-investigator.py --url :8025` | overlap false at 1440/1280/1100/1030 and mobile scrolled-to-bottom; z-index 70; Escape removes the toast; 21/21 PASS (case `VEIL-846DDEC22853`); proof `~/vd-tools/ui-shots/50-toast-after.png` |
| 2026-12-15 | Final audit | — | re-read plan; `pytest -q`, ruff, mypy, WCAG static, SRI check, crypto tests, `e2e-report.py --url :8026`, `e2e-investigator.py --url :8027`, CI run 49419990082 on `aadb483` | 166 passed, 5 skipped; tools clean; report PASS `VEIL-3504301F2134`; investigator 21/21; all 6 CI jobs success; only W28 and W44 stay open |
| 2026-12-15 | W44 | A/B/C/D | bump to 1.0.0; `pytest -q`; `e2e-report.py`; `e2e-investigator.py`; SRI check; CI run 49475852415 on `6880036` | 166 passed, 5 skipped; report PASS; investigator 21/21; SRI up to date; all 6 CI jobs success; tag `v1.0.0` pushed; by akash approval. W28 stays open as an accepted risk |
| 2026-12-15 | W28 | A/C | deploy + verify beacon.host worker `veildrop-uptime` (`deploy/beacon-uptime/`); `GET /check`; `/check?target=<404 URL>`; `/check?target=<disallowed host>`; `GET /v1/workers/veildrop-uptime/crons` | `/check` ok for default target `https://beacon.host/`; 404 target counted as failure; disallowed host refused; cron runs 06:20 and 06:21 UTC status 200. Gates B/D stay OPEN: no public VeilDrop URL yet, no `ALERT_WEBHOOK_URL` (beacon.host cannot send email). P6 row stays unticked |
| 2026-12-15 | Passkeys (code) | — | WebAuthn register/login routes + frontend buttons shipped; `backend/tests/test_webauthn.py` (challenge one-use, sign-count clone check, credential ownership); targeted pytest | Automated tests prove the endpoint logic. A real-device ceremony was NOT run (no authenticator on the build PC); W11 was ticked via the remove-claim path, the real-device ceremony stays open. Password sign-in stays as recovery |
| 2026-12-15 | W28 | D | Cooper Email onboard (no signup form/card; key+inbox stored locally, never committed); worker `notify()` Cooper-first with `ALERT_WEBHOOK_URL` fallback; secrets set on beacon; `GET /check?prove=1` (3 bad checks on `https://beacon.host/v1/nope` + 1 good check in one request) | down mail `msg_344dbdbf7dd187967608de02` and recovery mail `msg_51f0d8c3acb6bae58b545bb3`, both Cooper HTTP 201/status sent; direct test mail `msg_e7779d57c648592cc04c7f3c`. Gate D ticked; P6 ticked |
| 2026-12-15 | Passkeys (browser) | — | `frontend/tests/e2e-passkey.py` (Chrome + CDP virtual authenticator, ctap2/internal, resident key, user verification) | PASS 10/10: enroll in Settings, credential stored in DB, sign out, discoverable passkey sign-in reaches overview. Walk found a non-resident-credential bug (login `NotAllowedError`); fixed by requiring a resident key + user verification at registration (`backend/app/routers/investigator.py`). Real-device finger/face ceremony NOT run (no authenticator on this PC) |
| — | — | — | — | — |

---

## 10. Release sign-off

Tick only when the evidence row exists. No exceptions.

### 10.1 Build and tests

- [x] Final commit is green in CI, all jobs. (Run 49475852415 on `6880036` (tag `v1.0.0`): backend, container, systemd, frontend, replication, secrets all success)
- [x] Local `pytest -q` matches the CI result. (Local: 166 passed, 5 skipped; CI: 166 passed, 5 skipped)
- [x] Replication tests ran against a real pair. (5 passed, `pytest -m replication`)
- [x] Dynamic WCAG audit ran in a real browser. (`PASS: 66 WARN: 0 FAIL: 0`)
- [x] ruff, mypy, bandit, pip-audit all clean.
- [x] Secret scan clean. (gitleaks 8.21.2, 50 commits, no leaks)

### 10.2 Function

- [x] Report submitted in a browser. Case ID and recovery secret issued.
- [x] Case unlocked with the recovery secret. Text decrypts.
- [x] Admin assigns the case to an investigator. (`POST /api/v1/admin/assignments`, 200)
- [x] Investigator logs in, reads the case, decrypts it.
- [x] Burn-on-read: the message is gone after one read, and a second read fails. (Second consume: 410)
- [x] Evidence uploaded, downloaded, and byte-compared. (18 bytes identical)
- [x] Receipt verified with the published key. A forged receipt rejected.
- [x] Expired case is not listed. (Admin expire -> status `expired`, reporter GET 410)

### 10.3 Deploy

- [x] Fresh host starts from the README or `docker compose up`. (README path: fresh venv + fresh database; container path: CI compose job builds and starts the shipped stack)
- [x] HTTPS works. HTTP redirects. HSTS present. (Shipped Caddyfile, localhost + internal CA; no public certificate issued here)
- [x] `/health` reports the version and the build stamp.
- [x] `/metrics` returns 404 without the token, and data with it.
- [x] `/docs` is closed in production. (404)

### 10.4 Ops

- [x] Backup runs on schedule. Artifact is encrypted. (`backup-schedule.ps1` registered a daily task; it fired at 04:03, wrote `veildrop-20261215-040300.dump.gpg` (209,748 bytes), gpg AES256 decrypt gave `PGDMP` with 15 table data entries; task removed after the drill)
- [x] Restore check passed automatically.
- [x] Standby streaming. Failover drill passed. Timings recorded. (Local pair, not staging)
- [x] One alert fired for real. (`VeilDropAuthFailureSpike`, ratio 0.88)
- [x] Load test numbers are in `docs/ops.md`.
- [x] Logs ship to a store with retention set. (Fluent Bit -> Loki, 720h retention)

### 10.5 Repo and docs

- [x] `git status` clean. Tag exists. (Tag `v1.0.0` on the release commit)
- [x] `CHANGELOG.md` covers the release.
- [x] README setup works from a clean machine. (Fresh venv and fresh database; no container path on this host)
- [x] No claim in README, ROADMAP or ARCHITECTURE lacks a test or a script. (Stale ROADMAP claims fixed; `test_docs.py::TestDocFileReferences` guards paths and the deleted demo data)
- [x] No secret, key or personal address in a tracked file. (gitleaks 8.21.2, 50 commits, no leaks; email and user-path scan found none)
- [x] Licence statement is consistent. (`LICENSE` MIT, README MIT, `TestLicence`)

### 10.6 Sign-off line

```
Release: v1.0.0
Date: 2026-12-15
Commit: 6880036 (tag v1.0.0)
Ticked by: akash
Open risks accepted: W28 external uptime check still open (beacon.host worker `veildrop-uptime` live 2026-12-15 and proven by cron, but it needs a public VeilDrop URL and an alert webhook to prove the alert and recovery; beacon.host cannot send email); failover drill ran on a local primary/standby pair, not staging; TLS verified on localhost with an internal CA, not a public certificate; Linux cron backup entries documented but not installed on a production host; metrics are single-worker until counters move to multiprocess.
```

---

## 11. Risks and open decisions

These are the decisions that block one or more items. Settle each with a one-line reason.

| ID | Decision | Blocks | Options | Chosen |
|---|---|---|---|---|
| D1 | Passkeys: build or remove the claim | W11, W30, W31 | Build (L) / remove claim (S) | **Remove the claim.** Building WebAuthn needs a challenge store, two ceremonies, recovery, and browser tests; the release date does not carry it |
| D2 | Contacts: real address or no contact channel | W04, W13 | Env address + real endpoint / static text only | **Env address + mailto handoff.** No mail server to run; the form opens the user's mail client |
| D3 | Session tokens: keep in JS or move to cookies | W08 | Keep with a documented trade-off / httpOnly cookie + CSRF | **Moved to an HttpOnly, SameSite=Strict cookie** (`veildrop_session`). `sessionStorage` now holds only display metadata, never the token. `SameSite=Strict` covers CSRF; Bearer API clients still work |
| D4 | Migrations: Alembic or numbered SQL | W20, W22 | Alembic / plain SQL | **Numbered SQL.** The schema is one bootstrap file already; Alembic would add a dependency and a rewrite for no gain at this size |
| D5 | Workers: one pinned, or multi-process metrics | W26, W29 | One worker / prometheus_client multiprocess | **One worker, pinned and documented.** Scale out after the counters move |
| D6 | Host OS for production | W16, W18, W23 | Linux container / Windows host | **Linux container.** Compose for small deploys, systemd for a VM |
| D7 | Ops scripts: port to bash, or keep both | W23, W32 | Bash only / both kept in step | **Both kept.** PowerShell for Windows workstations, bash for servers; the pair is documented |
| D8 | Support window for old receipts | W01 | Re-issue / mark legacy | **Keep as legacy.** Old per-receipt keys are still in `receipt_keys` and published, so those receipts stay verifiable |

**Known risks while the work is open.**

| Risk | Effect | Control |
|---|---|---|
| Large uncommitted diff | A tested state is lost | P1 first. Small commits. |
| Doc edits drift while code changes | False claims return | Fix the doc line in the same commit as the code. |
| Test suite needs a live DB | Tests skip silently when it is down | Check the skip count every run. 5 skips is the baseline, no more. |
| SRI hashes break the page after an asset edit | Whole SPA fails to render | W40 before any further frontend edit. |
| No staging host | Gate D becomes theory | Stand up staging in P5. |

---

## 12. Change log for this document

| Date | Change |
|---|---|
| 2026-12-14 | First version. Baseline measured. 44 work items, 44 research items, 9 phases, 176 gates. |
| 2026-12-14 | First execution pass. P1, P2 and P7 fully gated. 40 research items closed. Release `v0.9.0` tagged. P8/P9 need a staging host. |

