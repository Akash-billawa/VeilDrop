# Changelog

All notable changes to VeilDrop. Versions follow semantic versioning; the
version is served by `GET /api/v1/config`.

## Unreleased

### Added

- **Social preview tags.** `frontend/index.template.html` now carries
  Open Graph and Twitter card tags, with a 1200x630 card rendered from the
  brand logo by `scripts/make-og-card.py`. The build copies the card to a
  content-hashed name and writes the absolute URL into `index.html`, so link
  previews show the VeilDrop card instead of a bare URL.

## 1.2.0 — 2026-12-26

Hardening and post-quantum registration milestone. Existing accounts, v1
envelopes, and every earlier migration keep working.

### Added

- **Invite-gated self-registration.** `VEILDROP_REGISTRATION_MODE` takes
  `closed`, `invite` (default) or `open` and is published by
  `GET /api/v1/config`. A security admin mints a single-use link in Settings;
  the token is stored as a SHA-256 hash only, is claimed by one atomic SQL
  statement, and never appears in a log. The invite fixes the role:
  `investigator` or `senior_investigator`, never `security_admin`.
- **Client-side key vault with an offline recovery key.** Sign-up asks for a
  vault passphrase that is separate from the sign-in password, wraps the
  private seeds with Argon2id in the browser, and shows a 256-bit recovery key
  once (Crockford Base32, 13 groups of 4). Settings can re-open the stored
  recovery vault with that key and set a new passphrase. Raw `VDK2` seeds and
  the recovery key never reach the server and never enter browser storage.
- **IETF X-Wing v2 recipient envelopes (`VDK2`).** New cases wrap the case key
  with `ML-KEM-768 + X25519` through `@noble/post-quantum` 0.8.0, and the
  browser refuses a v2 case when the hybrid path is unavailable instead of
  falling back to v1. Older v1 envelopes still open.
- **`scripts/verify_pqc_transport.py`** checks a live host for TLS 1.3 and the
  hybrid `X25519MLKEM768` key exchange.
- **`scripts/sanitize_demo_account.py`** clears real content from a demo
  account and its cases before a public demo goes live.
- **RLS posture checks at startup (`check_rls_role_posture`).** The app reads
  `rolsuper` and `rolbypassrls` for its own database role, so a role that
  bypasses Row-Level Security is reported instead of silently trusted.

### Changed

- **Sessions are cookie-only.** `veildrop_session` is `HttpOnly`, `Secure` on
  HTTPS and `SameSite=Strict`, and no JSON response carries a raw token.
- **Database TLS follows `VEILDROP_DB_SSL_MODE`** with a production guard, and
  `verify-full` plus a `NOBYPASSRLS` application role is documented for
  self-hosted PostgreSQL.
- **`GET /health` and `GET /ready` are minimal.** `/health` answers
  `{"status":"ok"}`, `/ready` adds `"db":"ok"`, and neither publishes a
  version, build stamp or error detail. Every response carries
  `Cache-Control: no-store` and the server version header is stripped.
- **Public copy states exact algorithms and boundaries.** The landing page, the
  security page, the demo notice and the README now name the real
  construction (X-Wing, AES-256-GCM, ML-DSA-65 + Ed25519) and list the limits:
  classical WebPKI certificates and device sign-in keys, plaintext triage
  category and priority, the managed-database TLS mode, and the difference
  between the sign-in password, the vault passphrase and the offline recovery
  key. The README gains a live-demo section and a security architecture table.

### Security

- **The demo viewer account is locked at the API.** It cannot change its
  password or profile, enrol passkeys, rotate keys, send or reveal messages,
  or reach any admin route; those paths answer `403` regardless of case
  permission, while opening and decrypting assigned cases still works.
- **A v2 case never falls back to a classical-only path.** Missing hybrid
  support fails closed.

### Fixed

- **The "Recover vault with recovery key" button overflowed a 320 px viewport**
  in Settings. The long label now wraps on narrow screens.
- **Recovery errors are visible.** The vault recovery dialog wrote its error
  into a hidden field-error element; the message now appears in an alert box.

### Verified

- 403 backend tests pass (5 replication tests skip without a standby pair),
  22 frontend crypto checks, the PQ smoke test, and the browser walks:
  the report flow, 31 investigator checks, 12 registration and vault-recovery
  checks, and the layout contract from 320 to 1920 px in both themes.

## 1.1.2 — 2026-12-25

Fixes evidence uploads near the published size limit and decryption of large
files. **1.1.1 and earlier are affected.**

### Fixed

- **Files up to the published limit now upload.** Size buckets above 1 MiB
  stepped in 256 KiB increments, and padding never grows past the published
  upload limit. A 4.5 MiB file now stays at 4.5 MiB instead of being padded to
  8 MiB against a 5 MiB db cap. The server also allows the small chunk framing
  overhead on top of the configured file limit, so every file up to the
  published limit, including a file exactly at the cap, can upload.
- **Files over 8 MiB (256+ chunks) now decrypt.** New client envelopes use a
  v4 header with a 32-bit chunk count instead of the v3 one-byte count that
  wrapped. Older v3 blobs stay readable, including affected blobs whose count
  wrapped past 255: the decoder walks the chunk records, checks the stored
  byte against the true count, and keeps all tamper, reorder and truncation
  checks.
- **Upload body and form limits match hex-encoded ciphertext.** Evidence is
  sent as hex (twice the ciphertext size), so the request body and multipart
  part limits now allow the full encoded payload plus framing.

## 1.1.1 — 2026-12-25

Fixes the live demo's missing-evidence report: Render's ephemeral disk wiped
uploaded evidence files while their database rows survived, so "Decrypt & view"
answered with a misleading "may have expired" message.

### Added

- **Database storage for encrypted evidence (`VEILDROP_EVIDENCE_STORAGE=db`).**
  Disk stays the default; the demo blueprint switches to `db`, storing each
  evidence blob (ciphertext only) in a new `evidence_blobs` table with the
  same row-level security and expiry rules, so files survive restarts and
  redeploys. Because a public demo accepts uploads from anyone, db mode caps
  a single file at 5 MiB (`VEILDROP_EVIDENCE_DB_MAX_FILE_BYTES`) and all
  stored ciphertext at 100 MiB (`VEILDROP_EVIDENCE_DB_TOTAL_CAP_BYTES`);
  `/api/v1/config` and `/api/v1/investigator/policy` publish the effective
  per-file limit.

### Fixed

- **A missing evidence file is no longer reported as "may have expired".**
  Evidence lists mark rows whose stored bytes are gone as unavailable,
  downloads answer 410 with "This file is no longer stored on this server",
  and the screens show exactly that message with Download and Decrypt & view
  disabled.
- **Truly expired cases only appear under "Closed / expired".** Case lists
  report the effective status immediately (a case past its retention date
  reads as expired without waiting for the sweeper), Overview's "Recently
  created" excludes expired cases, and the Cases page opens on the "Active"
  tab, so past-retention cases no longer surface on Overview or Needs
  attention.

## 1.1.0 — 2026-12-25

Everything merged since 1.0.0: hybrid post-quantum crypto behind pinned trust
anchors, passkey sign-in, seven-word case codes, a rebuilt frontend, a
view-only shared demo account, and a tagged release pipeline that publishes the
container image.

### Added

- **Hybrid post-quantum crypto (default).** New envelopes seal to ML-KEM-768
  combined with X25519; new receipts and audit events carry Ed25519 +
  ML-DSA-65 signatures and both must verify. Pre-upgrade v1 data and Ed25519
  receipts still verify. Browser-side ML-KEM sealing waits until WebCrypto
  ships ML-KEM.
- **Investigator recipient keys signed by an ML-DSA-65 org root.** The browser
  registers its recipient key in Settings and the server signs it with the org
  root; the public side is served by the recipient-keys endpoint.
- **Pinned trust anchors and on-device receipt verification.** The browser no
  longer trusts the root or receipt keys a response hands it: they are pinned
  in `frontend/js-src/trust-anchor.js`, written by
  `python scripts/export-trust-anchor.py`. A self-hoster regenerates them for
  their own keys (see `docs/ops.md` section 4).
- **Passkey sign-in for investigators (WebAuthn).** Enroll a passkey after
  password sign-in in Settings and sign in with it; the password stays as
  recovery. Challenges are one-use and expire after 5 minutes, and a sign-count
  check blocks cloned credentials. A real-device ceremony still needs a person
  at a browser; automated tests cover the endpoint logic.
- **Seven-word case codes.** New cases use a 7-word recovery code stretched
  with Argon2id; codes issued before the change still open their cases.
- **Envelope v3.** Large files are chunked, sizes are bucketed, and JPEG EXIF
  metadata is stripped before the browser seals the file.
- **Hashed, minified bundles loaded on demand.** The SPA loads the reporter or
  investigator bundle only on the views that need it, serves hashed files with
  immutable caching, and compresses responses.
- **A viewer demo box on the investigator login page**, shown only when the
  server has both `VEILDROP_DEMO_VIEWER_USERNAME` and
  `VEILDROP_DEMO_VIEWER_PASSWORD` set and the username names an active
  `is_demo` account. `GET /api/v1/config` publishes them only in that case,
  so the account behind them must be read-only, and it is exempt from the
  per-username sign-in lockout so strangers cannot lock visitors out of the
  demo (the per-IP sign-in limit still applies).
- **Release workflow (`.github/workflows/release.yml`).** Pushing a `v*` tag
  checks that the tag matches the app version, runs the backend and frontend
  tests, pushes `ghcr.io/akash-billawa/veildrop:<version>` and `:latest` with
  OCI labels, and opens a GitHub Release from this file.
- **Free Render demo blueprint** and container support for pinned keys on hosts
  with ephemeral disks: the image user joins group 1000 so it can read Render
  secret files.
- **Design system documentation, a component sheet with a contrast report, and
  the OFL licences for the self-hosted fonts.**

### Changed

- **The frontend was rebuilt around design tokens and calmer flows:** the
  landing page, the submit flow and case-created screen, the public sub-pages
  and the investigator console, with self-hosted fonts and a CSP `style-src`
  that no longer needs `unsafe-inline`. Copy on logging, retention and the
  demo matches what the code keeps, and the retention timeline is interactive.
- **Investigator sessions live in an `HttpOnly`, `Secure` (on HTTPS),
  `SameSite=Strict` cookie** named `veildrop_session`; `sessionStorage` keeps
  display metadata only, and API clients can still send a Bearer token.
- **`GET /api/v1/config` publishes the quick-exit URL, upload limits and
  hosting provider names** from deployment settings; the provider names are
  empty unless `VEILDROP_HOSTING_PROVIDERS` is set.
- **The shared demo account is view-only.** The server refuses sending
  messages and consuming burn-on-read messages from it regardless of the case
  permission, while opening and decrypting cases still works; the investigator
  console disables those controls and says why.
- **Proof tests and coverage grew:** post-quantum known-answer tests, tests
  that no IP address or secret is logged, a landing-layout contract in CI, and
  browser walks for the report flow, the investigator console, the passkey
  endpoints and the dashboard audit.
- The internal planning documents are no longer part of the public repo; the
  README carries fresh screenshots and a social preview.

### Fixed

- **Overview search really hides rows.** The filter set `hidden` on
  `.case-row` rows, but their `display: flex` rule overrode the browser's
  `[hidden]` style, so non-matching rows stayed on screen, and the counter
  counted a case twice when it appeared in both "Recently created" and
  "Expiring soonest". A global `[hidden]` rule hides them and the counter
  counts distinct cases.
- **The Settings search box no longer autofills with the signed-in handle.**
  A hidden username field above the input keeps the browser from treating the
  search box as a login form.
- **A case with an investigator envelope can still be opened with the
  reporter's case code**, and the console explains when that fallback is the
  only way in.
- **Layout and wording fixes:** the audit table no longer overflows at 768px,
  the landing hero aligns at tablet widths, the mobile component sheet fits,
  the investigator console holds together on desktop and mobile, evidence
  downloads work, long key wrapping wraps, and mixed-character case codes are
  handled.
- **The skip link focuses the main landmark without rewriting the route
  hash.**

### Security

- **No IP addresses or case paths in logs, and rate-limit keys are hashed.**
- **Hardened input handling:** request body limits, strict JSON parsing, admin
  input validation and evidence storage bounds; NUL and surrogate characters
  are rejected instead of raising 500s; validation errors no longer echo the
  input; malformed passkey credential IDs are refused without a server error.
- **Case assignment and admin case access are restricted to security admins.**
- **HTML escaping became the default.** Dynamic values in the reporter and
  investigator views are escaped through an auto-escaping helper, and a guard
  test fails if new code bypasses it.
- **A test fails if inline styles appear** in frontend HTML or JavaScript,
  keeping the CSP free of `unsafe-inline` for styles.
- **Sign-in hardening:** login timing and lockout behaviour were tightened,
  alongside input limits and safer static-file handling.

## 1.0.0 — 2026-12-15

Builds on 0.9.0. This release closes the deploy, operations, and verification
gaps in the production-readiness pass. The external uptime check (W28) stays
open: it needs a public host and a monitor account.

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
gaps in the production-readiness pass are closed except where noted below.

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
- `CHANGELOG.md` (release notes).

### Changed

- The contact address comes from `VEILDROP_CONTACT_EMAIL` through
  `GET /api/v1/config`; the contact form opens a prefilled `mailto:` instead of
  pretending to send.
- `backend/.env.example` lists only variables the code reads, and names the
  receipt key files the app actually uses.
- README, ARCHITECTURE, SECURITY and the frontend README now say that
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
