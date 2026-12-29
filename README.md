<div align="center">
  <img src="docs/assets/social-preview.png" alt="VeilDrop — zero-knowledge anonymous reporting and secure evidence exchange" width="100%" />
  <br /><br />

  **Zero-knowledge anonymous reporting and secure evidence exchange, with client-side hybrid post-quantum encryption.**

  Nothing sensitive reaches the server in plaintext. Reporters encrypt in the browser.
  Investigators decrypt in the browser. The vault stores only ciphertext.

  [![CI](https://github.com/Akash-billawa/VeilDrop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Akash-billawa/VeilDrop/actions/workflows/ci.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-3457d5.svg)](LICENSE)
  [![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](backend/pyproject.toml)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi&logoColor=white)](backend/app/main.py)
  [![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](ARCHITECTURE.md)
  [![Security Policy](https://img.shields.io/badge/Security-Policy-16794c.svg)](SECURITY.md)
  ![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2%20AA-8f4e04.svg)
</div>

---

## Overview

VeilDrop is a self-hosted channel for confidential reports. A reporter needs no
account: the browser seals the report, the evidence files, and every message
with AES-256-GCM, then wraps the case key for each active investigator with
IETF X-Wing (`ML-KEM-768 + X25519`). The server stores ciphertext, wrapped keys,
and a hash of the reporter's access proof. Investigator keys stay on the
investigator's device, wrapped by a vault passphrase that never leaves the
browser.

- **The server cannot read reports, messages, or evidence.** Encryption and decryption happen in the browser.
- **No reporter account exists to leak.** A reporter receives a Case ID and a 7-part case code, then returns with them at any time.
- **Investigators keep their own keys.** Cases are sealed to each investigator's hybrid recipient key in the reporter's browser; assignment copies no key.
- **Retention and destruction are enforced.** Cases expire on schedule, expired cases refuse access, and burned messages erase their ciphertext.
- **Forced PostgreSQL Row-Level Security** backs up the application checks on all case and evidence tables.

## Live demo

The public instance runs at **https://veildrop.dpdns.org**.

It is a demonstration service: do not submit real or sensitive reports. Cases
expire and can no longer be opened; their ciphertext stays in storage.

Visitors can inspect the investigator workflow with the shared viewer account
(`livecheck`). Its credentials appear on the investigator sign-in page
(`#/investigator/login`). The account is read-only and the server enforces
that: password and profile changes, passkeys, key rotation, sending messages,
burn-on-read and reveal, and every admin route answer `403` for it. Opening and
decrypting cases assigned to it still works.

## Security architecture

| Layer | Implemented in VeilDrop | Status / boundary |
|---|---|---|
| Content encryption | Browser-side AES-256-GCM with a fresh 96-bit IV per message and versioned AAD. Report text, two-way burn-on-read messages, and `VDV4` size-bucketed chunked evidence (no filenames sent or stored). | Live. Plaintext never reaches the server. |
| Post-quantum key exchange | IETF X-Wing (`ML-KEM-768 + X25519`) in the browser via `@noble/post-quantum` 0.8.0, `VDK2` (v2) envelopes. Older v1 envelopes still open. | Live. Verification fails closed: a v2 case is never decrypted with a classical-only path. |
| Signatures | `ML-DSA-65 + Ed25519` on receipts and on the organisation root that signs recipient keys. Trust anchors are pinned in the client. | Live. Both signatures must verify. |
| Transport | TLS 1.3 at the Cloudflare edge with hybrid `X25519MLKEM768` key exchange, strict OWASP headers, CSP `script-src 'self'; style-src 'self'`, no inline scripts or styles, and a check script for the live handshake. | Key exchange is hybrid post-quantum. The certificate chain comes from the classical WebPKI: no public CA issues post-quantum certificates yet. |
| Database | PostgreSQL with forced RLS on `cases`, `encrypted_messages`, `encrypted_evidence`, `case_envelopes`, `evidence_blobs`. `asyncpg` TLS is enforced in production. | Live, with a runtime `rolsuper`/`rolbypassrls` posture check. The managed Render database uses `sslmode=require`; `verify-full` with `VEILDROP_DB_SSL_ROOT_CERT` and a dedicated `NOBYPASSRLS` role are the documented self-hosted posture. |
| Authentication | Argon2id passwords, WebAuthn passkeys, `HttpOnly` + `SameSite=Strict` cookie sessions with no raw token in JSON. | Live. Passkeys sign with classical keys; they are not exposed to harvest-now-decrypt-later because they never leave the device. |
| Account registration | Invite-gated self-registration (`VEILDROP_REGISTRATION_MODE=invite`), single-use SHA-256-hashed invite tokens claimed atomically, a separate client-side vault passphrase, and a 256-bit offline recovery key. | Live. Invite role is limited to investigator and senior investigator; `security_admin` can never be issued by invite. |
| Demo safety | One `is_demo` viewer account, blocked at the API for every write path. | Live. |
| Observability | `GET /health` returns `{"status":"ok"}`; `GET /ready` adds a database check. `Cache-Control: no-store`, server version headers stripped, no case IDs or IP addresses in logs. | Live. |

## Security boundaries

These limits are real and are stated on the site as well:

- **Public TLS certificates and WebAuthn passkeys still use classical signatures.** No public certificate authority issues post-quantum certificates yet, and no post-quantum WebAuthn signature standard is deployed.
- **Case triage metadata is stored in plaintext.** The category and priority in `cases.reporter_meta` let the service route and sort cases. Report text, messages, and evidence stay ciphertext-only.
- **Managed PostgreSQL uses `sslmode=require`** on Render, because the internal certificate is self-signed. Self-hosted deployments should use `verify-full` with `VEILDROP_DB_SSL_ROOT_CERT` and a `NOBYPASSRLS` application role.
- **Three secrets, three jobs.** The sign-in password authenticates to the server (Argon2id). The vault passphrase unlocks the private keys in the browser and is never sent. The offline recovery key re-opens the vault when the passphrase is lost. The server holds none of them, and staff cannot reset the last two.
- **No system is guaranteed unattackable.** VeilDrop is built to make compromise difficult, expensive, detectable, and limited in blast radius. No part of it has been independently audited yet.

## Quick start

Requirements: Python 3.11+, PostgreSQL 16+, and Node.js 22+ (frontend build and tests only).

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:

```env
VEILDROP_DATABASE_URL=postgresql://veildrop:veildrop@localhost:5432/veildrop
VEILDROP_SESSION_SECRET=<random-64-char-hex>
```

Start the server. The schema and migrations apply on startup:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Open `http://127.0.0.1:8000`. Create the first admin, since there is no seeded account:

```bash
cd backend
python ../scripts/create_admin.py --username <name> --display-name "<name>"
```

### Key settings

| Variable | Default | What it does |
|---|---|---|
| `VEILDROP_ENV` | empty (development) | `production` turns on strict transport rules. A Render host counts as production. |
| `VEILDROP_DB_SSL_MODE` | `verify-full` in production, `prefer` locally | Database TLS mode. The app refuses to start in production with `disable`, `allow`, or `prefer`. |
| `VEILDROP_REGISTRATION_MODE` | `invite` | `closed` refuses sign-up, `invite` needs a single-use link from a security admin, `open` lets anyone create an investigator account. |
| `VEILDROP_OWNER_USERNAME` | empty | Exact username of the protected owner account (case-sensitive): it cannot be given an expiry. Empty protects no account. |
| `VEILDROP_EVIDENCE_STORAGE` | `disk` | `db` keeps encrypted evidence in the database so it survives hosts with ephemeral disks. |

More settings are in `backend/.env.example`; the full list, with defaults and
production notes, is in `docs/ops.md`.

## Deployment

- **Render**: `render.yaml` defines the service with `VEILDROP_EVIDENCE_STORAGE=db`. Set `VEILDROP_REGISTRATION_MODE=invite` and the demo viewer variables. Set `VEILDROP_OWNER_USERNAME` in the Render dashboard (the Blueprint carries it with sync: false).
- **Docker Compose**: `cp deploy/env.example .env` then `docker compose up -d --build`.
- **Operations**: backups, restore checks, streaming replication, monitoring, and the pre-deploy checklist are in `docs/ops.md`.

Useful scripts:

| Script | Purpose |
|---|---|
| `scripts/verify_pqc_transport.py` | Checks the live host for TLS 1.3 and the hybrid `X25519MLKEM768` key exchange. |
| `scripts/sanitize_demo_account.py` | Strips real content from a demo account and its cases before a public demo goes live. |
| `scripts/create_admin.py` | Creates the first security admin; refuses weak passwords and a second active admin. |
| `scripts/refresh-sri.cjs` | Recomputes asset hashes and SRI digests after a frontend change. |
| `scripts/build-frontend.cjs` | Bundles the JavaScript and CSS into hashed, SRI-checked files. |

## Screenshots

![VeilDrop landing page](docs/screenshots/01-landing-light.png)

| Reporter flow | Investigator console |
| :---: | :---: |
| ![Submit wizard with encrypted evidence](docs/screenshots/04-submit-wizard.png) | ![Investigator overview dashboard](docs/screenshots/08-investigator-overview.png) |
| ![Case credentials shown once after sealing](docs/screenshots/05-case-created.png) | ![Decrypted case workspace](docs/screenshots/10-investigator-case.png) |
| ![Reporter conversation with investigator reply](docs/screenshots/06-reporter-workspace.png) | ![Encrypted evidence tab](docs/screenshots/12-investigator-evidence.png) |
| ![Reporter evidence tab](docs/screenshots/06b-reporter-evidence.png) | ![Security center and live policy](docs/screenshots/13-investigator-security.png) |

<details>
<summary><strong>More screenshots</strong> — dark mode, site security page, case list, settings, and audit log</summary>
<br />

| | |
| :---: | :---: |
| ![Landing page in dark mode](docs/screenshots/02-landing-dark.png) | ![Public security page](docs/screenshots/03-security.png) |
| ![Investigator case list](docs/screenshots/09-investigator-cases.png) | ![Investigator settings](docs/screenshots/11-investigator-settings.png) |
| ![Investigator audit log](docs/screenshots/14-investigator-audit.png) | ![Investigator login](docs/screenshots/07-sign-in.png) |

</details>

All screenshots use a temporary demo database and fictional content.

## How it works

```mermaid
sequenceDiagram
    autonumber
    actor R as Reporter (browser)
    participant V as VeilDrop vault
    actor I as Investigator (browser)

    R->>R: Encrypt report with a random AES-256-GCM DEK
    R->>V: Fetch active recipient public keys
    V-->>R: Recipient keys + ML-DSA-65 org signature
    R->>R: Verify the pinned org root, wrap the DEK with X-Wing (ML-KEM-768 + X25519)
    R->>V: Send ciphertext, wrapped reporter key, recipient envelopes, proof hash
    V-->>R: Case ID + signed receipt
    Note over R,V: The vault stores ciphertext, wrapped keys, and a proof hash only
    I->>V: Sign in, fetch an assigned case and own wrapped envelope
    V-->>I: Ciphertext + encrypted recipient envelope
    I->>I: Unlock the local vault with the vault passphrase, unwrap the DEK, decrypt
```

1. **Report** — the browser creates a random data encryption key (DEK), encrypts the report, and wraps the DEK with the case-code-derived key and every active investigator recipient key.
2. **Seal** — the server validates bounds and stores ciphertext, wrapped keys, and a hash of the reporter proof. It never sees plaintext or the DEK.
3. **Assign** — a security admin assigns the case. Assignment copies no key, because the reporter already sealed an envelope to the investigator's public key.
4. **Investigate** — the investigator signs in, unlocks the local vault with the vault passphrase, unwraps the DEK, and decrypts the report, conversation, and evidence in the browser.
5. **Return** — the reporter returns with the Case ID and 7-part case code to read replies, add evidence, or send burn-on-read messages.

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+, FastAPI 0.141, asyncpg, Pydantic |
| Database | PostgreSQL 16 with forced Row-Level Security |
| Frontend | Vanilla JavaScript SPA, bundled with esbuild into hashed, SRI-checked files |
| Cryptography | WebCrypto and `@noble/post-quantum` 0.8.0 — AES-256-GCM, HKDF-SHA-256, X-Wing (ML-KEM-768 + X25519), ML-DSA-65 + Ed25519, Argon2id, WebAuthn |
| Styling | Token-based design system, light and dark themes, no inline styles |
| CI | GitHub Actions — ruff, mypy, bandit, pip-audit, pytest, Playwright layout and end-to-end flows |
| Ops | Docker, Compose, Caddy TLS profile, Prometheus rules, streaming replication scripts |

## Testing

```bash
# Backend tests (replication tests skip without a standby pair)
cd backend
python -m pytest -q

# Frontend crypto vectors and PQ smoke test
cd frontend
node tests/crypto.test.cjs
node tests/pq-smoke.cjs

# Browser walks (need Playwright and Chromium)
python tests/e2e-report.py
python tests/e2e-investigator.py
python tests/e2e-registration.py
python tests/layout-test.py

# Accessibility audit
node tests/wcag-audit.cjs
```

After a frontend change, rebuild and check the hashes:

```bash
node scripts/build-frontend.cjs
node scripts/refresh-sri.cjs --check
```

## Project structure

```
VeilDrop/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, lifespan, expiry sweeper, health/metrics
│   │   ├── config.py               # Env-driven settings
│   │   ├── database.py             # Schema, RLS session context, pool wrapper
│   │   ├── crypto/                 # AES-GCM, HKDF, Ed25519, hybrid KEM, ML-DSA
│   │   ├── routers/                # reporter, investigator, admin, public endpoints
│   │   ├── services/               # auth, registration, invites, case, envelope, evidence, message, receipt, audit
│   │   └── middleware/             # logging, rate limiting, security headers
│   ├── migrations/                 # Versioned SQL migrations
│   ├── tests/                      # crypto, auth, RLS, API, docs, deploy asset tests
│   └── requirements.txt
├── frontend/
│   ├── index.template.html         # SPA shell; build writes index.html with SRI hashes
│   ├── js-src/                     # crypto, site, reporter, investigator, router, UI
│   ├── css-src/                    # design tokens, base, components, pages
│   └── tests/                      # crypto vectors, PQ smoke, layout, WCAG, e2e flows
├── scripts/                        # admin bootstrap, build, SRI refresh, transport check, backups
├── deploy/                         # Docker/Caddy, systemd, Prometheus rules
├── docs/
│   ├── assets/                     # social preview image
│   ├── screenshots/                # README screenshots
│   └── ops.md                      # operations guide
├── ARCHITECTURE.md                 # Threat model and cryptographic design
├── CHANGELOG.md                    # Release notes
└── SECURITY.md                     # Vulnerability disclosure policy
```

## Documentation

| Document | Purpose |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Threat model, cryptographic design, data flow, RLS |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability |
| [CHANGELOG.md](CHANGELOG.md) | Release notes and fixed issues |
| [docs/ops.md](docs/ops.md) | Deployment, backups, replication, monitoring |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribution workflow and local checks |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Community standards |

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the
focused checks for your change, and rebuild plus refresh the hashes after a
frontend edit.

## License

MIT. See [LICENSE](LICENSE).
