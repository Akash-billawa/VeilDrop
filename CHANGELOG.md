# Changelog

All notable changes to VeilDrop. Versions follow semantic versioning; the
version is served by `GET /health`.

## Unreleased

- **Passkey sign-in for investigators (WebAuthn).** Enroll a passkey after
  password sign-in in Settings; sign in with the passkey, with the password
  kept as recovery. Challenges are one-use and expire in 5 minutes, and a
  sign-count check blocks cloned credentials. A real-device ceremony still
  needs a person at a browser; automated tests cover the endpoint logic.

## 1.0.0 — 2026-12-15

Builds on 0.9.0. This release closes the deploy, operations, and verification
gaps listed in `docs/COMPLETION-PLAN.md`. The external uptime check (W28)
stays open: it needs a public host and a monitor account. See
`docs/RELEASE-HANDOFF-1.0.0.md`.

### Fixed

- **Rate-limit bypass through `X-Forwarded-For` closed.** uvicorn's default
  `--proxy-headers` rewrites the client address for any local peer, so
  `VEILDROP_TRUST_PROXY=0` did not stop a direct caller from picking its own
  bucket. The Dockerfile and the systemd unit now run uvicorn with
  `--no-proxy-headers`, and the compose app port is bound to loopback only.
  `VEILDROP_TRUST_PROXY` is the only switch that reads the header.
- **Login rate limit is per client again.** The login route did not take a
  `Request`, so every failed login from every client shared one `auth:unknown`
  bucket: ten bad logins a minute from anywhere locked everyone out. A test now
  fails if any `@rate_limit` route forgets the `Request` parameter.
- **The bootstrap CLI points at the real login page.** `create_admin.py` and
  the README printed `/#/investigator-login`; the router serves
  `/#/investigator/login`. A docs test now fails if the wrong hash returns.
- **`scripts/replica.ps1` works on PostgreSQL 17.** `pg_basebackup -d <db>`
  failed with "missing \"=\" after ..."; it now passes `dbname=<db>`.
- **The live RLS role test runs in CI.** It read the admin URL only from a local `backend/.env` file, so it skipped on CI even though the workflow sets `VEILDROP_POSTGRES_ADMIN_URL`. It now checks the environment first.
- **CI runners are pinned to Ubuntu 24.04.** `ubuntu-latest` moved to 26.04, where Playwright 1.60 cannot install Chromium, so the browser audits failed.
- **The rate-limit route guard works on FastAPI 0.141.** Newer FastAPI keeps included routers inside wrapper entries, so the guard found no routes and failed in CI. It now walks the wrappers.
- **Toasts no longer cover the case context panel.** Toasts now sit at the bottom center of the page, or just left of the 300px context panel on the case page. The narrow layout leaves space under the panel, and Escape dismisses a toast.
- **The investigator console shows the decrypted report as fields.** It printed the raw JSON object. It now shows Category, Title, Summary and Details, like the reporter view.
- **Future expiry times no longer say "just now".** The overview rows now show the expiry date (or "in Nd" for the next week) instead of `Expires just now`.
- **The startup log reports the real version.** It printed `v0.1.0` while `/health` reported the package version. A test now guards the line.
- **Read-only investigators no longer see a message composer.** The
  investigator console showed the composer to every assigned user, and the
  send failed with 403. The composer is now hidden for `read` assignments and
  a short note says why.

### Added

- **Investigators can decrypt evidence in the browser.** After unlocking the
  conversation with the reporter's recovery secret, the evidence dialog
  enables "Decrypt & view" and saves the plaintext file. The sealed ciphertext
  copy is still available.
- `frontend/tests/e2e-investigator.py` drives the full investigator walk in a
  real browser: login, assign, unlock, read-only note, write grant, send,
  burn-on-read reveal once, and evidence decrypt.
- **CI rehearses both deploy paths on Linux.** A container job builds the
  compose stack, creates the first admin, refuses a second, logs in, deploys a
  new tag, and rolls back to the previous tag with data kept. The same job
  starts the TLS profile and checks HTTPS, the HTTP redirect, HSTS and the
  removed `Server` header. A systemd job installs the unit under
  `/opt/veildrop`, starts it, kills the process to prove the restart rule, and
  stops it gracefully.

## 0.9.0 — 2026-12-14

Release candidate for the production-readiness pass. The security and deploy
gaps listed in `docs/COMPLETION-PLAN.md` are closed except where that document
says otherwise.

### Security

- **Receipts use one stable Ed25519 key** (`VEILDROP_RECEIPT_KEY_PATH`). The
  keypair is created once with owner-only permissions, registered once in
  `receipt_keys`, and published by `GET /api/v1/receipts/keys` so a third party
  can verify a receipt without asking the server. Previously every receipt was
  signed by a throwaway key and the public half was handed to the caller.
- **No default admin password.** `scripts/create_admin.py` creates the first
  `security_admin`, refuses weak passwords, and refuses to run when an active
  admin already exists. The password that was printed in the README is gone,
  and `tests/test_no_secrets.py` fails if it comes back.
- **Interactive API docs are off** unless `VEILDROP_DOCS_ENABLED=1`.
- **Rate-limit bucketing honours `X-Forwarded-For` only with
  `VEILDROP_TRUST_PROXY=1`**, so a client cannot pick its own bucket.
- Added `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy` and
  `X-Permitted-Cross-Domain-Policies`; a test pins the whole header set.
- CI runs gitleaks; `SECURITY.md` points at private vulnerability reporting.

### Added

- `GET /ready` (database readiness), `GET /api/v1/config` (non-secret runtime
  settings for the SPA).
- Versioned schema migrations: `backend/migrations/NNN_*.sql` plus
  `schema_migrations`, applied at startup in one transaction each.
- Container and service packaging: `Dockerfile`, `docker-compose.yml`
  (app, PostgreSQL, optional Caddy TLS, optional Prometheus), `deploy/Caddyfile`,
  `deploy/veildrop.service`, `deploy/prometheus/prometheus.yml`.
- Linux operations scripts: `backup.sh`, `restore.sh`, `verify-restore.sh`,
  `replica.sh`, `promote.sh`, `replication-check.sh`.
- `scripts/refresh-sri.cjs`: one command to refresh SRI hashes and bump only the
  assets that changed. CI checks that `index.html` is current.
- `scripts/loadtest.py` with recorded capacity numbers in `docs/ops.md`.
- `CHANGELOG.md`, and `docs/COMPLETION-PLAN.md` (the work plan and gate log).

### Changed

- The contact address comes from `VEILDROP_CONTACT_EMAIL` through
  `GET /api/v1/config`; the contact form opens a prefilled `mailto:` instead of
  pretending to send.
- `backend/.env.example` lists only variables the code reads, and names the
  receipt key files the app actually uses.
- README, ROADMAP, ARCHITECTURE, SECURITY and the frontend README now say that
  passkeys (WebAuthn) are planned, not shipped.

### Removed

- `frontend/js/mock-data.js` and its script tag: no demo case data ships in the
  production bundle.
- The unshipped passkey claims from the documents, and the design brief PDF.
- Workstation tooling and the device-test bundle from version control
  (`.gitignore` now covers them).

### Fixed

- `pg_restore` used to ignore object errors and still exit 0. `restore.sh` runs
  with `--exit-on-error`, and `verify-restore.sh` creates the scratch database
  with the app role as owner (PostgreSQL 15+ needs it).
- Burn-on-read consume takes the case id, and evidence upload reads the
  multipart form with the configured size limit.
