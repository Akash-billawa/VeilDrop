<div align="center">
  <img src="docs/assets/social-preview.png" alt="VeilDrop — zero-knowledge anonymous reporting and secure evidence exchange" width="100%" />
  <br /><br />

  **Post-quantum-ready, zero-knowledge anonymous reporting and secure evidence exchange.**

  Nothing sensitive reaches the server in plaintext. Reporters encrypt in the browser.
  Investigators decrypt in the browser. The vault stores only ciphertext.

  [![CI](https://github.com/Akash-billawa/VeilDrop/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Akash-billawa/VeilDrop/actions/workflows/ci.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-3457d5.svg)](LICENSE)
  [![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](backend/pyproject.toml)
  [![FastAPI](https://img.shields.io/badge/FastAPI-0.141-009688?logo=fastapi&logoColor=white)](backend/app/main.py)
  [![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](ARCHITECTURE.md)
  [![Security Policy](https://img.shields.io/badge/Security-Policy-16794c.svg)](SECURITY.md)
  [![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2%20AA-8f4e04.svg)](ROADMAP.md)
</div>

---

## Why VeilDrop

Most reporting channels ask a whistleblower to trust the middleman. VeilDrop removes that trust requirement:

- **The server cannot read reports, messages, or evidence.** Encryption and decryption happen in the browser with the Web Crypto API.
- **No reporter account exists to leak.** A reporter gets a Case ID and a 7-part case code, then returns with them at any time.
- **Investigators keep their own keys.** Case keys are sealed to each active investigator's hybrid post-quantum recipient key in the reporter's browser.
- **Retention and destruction are enforced.** Cases expire on schedule, closed or expired cases refuse access, and burned messages erase their ciphertext.
- **The database enforces access too.** Forced PostgreSQL Row-Level Security backs up the application checks.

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

All screenshots use a temporary demo database and fictional sample content. They are stored in `docs/screenshots/`. The 1280×640 social preview is at `docs/assets/social-preview.png`.

## Features

| Area | What it does |
|---|---|
| **Client-side encryption** | AES-256-GCM + HKDF + versioned envelope protocol. Report text, messages, and evidence files encrypt in the browser with keys that never reach the server. |
| **Anonymous reporting** | No account required. A Case ID plus a 7-part case code (>190-bit entropy) unlock the case. The server stores only a SHA-256 hash of the key-derived access proof. |
| **Hybrid post-quantum envelopes** | Recipient envelopes use ML-KEM-768 + X25519 + AES-256-GCM. The reporter browser fetches active investigator keys, verifies the ML-DSA-65 organisation root signature, and seals the case key to each recipient. |
| **Investigator identity** | Argon2id password sign-in (16+ character policy with three character classes) and WebAuthn passkeys. Roles: investigator, senior investigator, security admin. Passkey origins come from `VEILDROP_WEBAUTHN_ORIGINS`. |
| **Case access control** | Every case-scoped reporter request requires the derived reporter proof. Closed or expired cases return `410 Gone` on both reporter and investigator routes. Burn and message actions require write or admin permission. |
| **Burn-on-read messages** | One-time reading is enforced server-side. After reveal, ciphertext, nonce, tag, and AAD are zeroed in the vault. |
| **Enforced retention** | Case expiry is applied lazily on read, swept in the background every 60 seconds, and rejected at submission when out of bounds. |
| **Database Row-Level Security** | Forced RLS on case data. A pool wrapper sets the session context per request, and middleware clears it after each request. |
| **Signed receipts and audit trail** | Ed25519-signed receipts tied to the post-quantum signing key ID. Audit events are signed by default and include SHA-256 content hashes. |
| **Evidence handling** | Bounded size and metadata validation, per-case file limits under a transaction-scoped advisory lock, content-addressed encrypted storage, and browser-side decryption. |
| **Hardening** | Rate limiting, security headers, HTTP-only session cookies, config-only origin allowlists, optional trusted-proxy handling, and suppressed access logs so case IDs stay out of logs. |
| **Accessibility and theming** | Keyboard command palette, focus management, light and dark themes, WCAG 2.2 AA audits. |
| **Resilience** | WAL streaming replication and failover scripts, health and readiness probes, and token-protected Prometheus metrics. |

## How It Works

```mermaid
sequenceDiagram
    autonumber
    actor R as Reporter (browser)
    participant V as VeilDrop vault
    actor I as Investigator (browser)

    R->>R: Encrypt report with random AES-256-GCM DEK
    R->>V: Fetch active recipient public keys
    V-->>R: Recipient keys + ML-DSA-65 org signature
    R->>R: Verify signature, wrap DEK with hybrid ML-KEM-768 + X25519
    R->>V: Send ciphertext, wrapped reporter key, recipient envelopes, proof hash
    V-->>R: Case ID + recovery receipt
    Note over R,V: Server stores ciphertext, wrapped keys, and a proof hash only
    I->>V: Sign in, fetch assigned case and own wrapped envelope
    V-->>I: Ciphertext + encrypted recipient envelope
    I->>I: Unlock local key with password, unwrap DEK, decrypt report and evidence
```

1. **Report** — The browser creates a random data encryption key (DEK), encrypts the report, and wraps the DEK with the case-code-derived key and every active investigator recipient key.
2. **Seal** — The server validates bounds and stores ciphertext, wrapped keys, and a hash of the reporter proof. It never sees the plaintext or DEK.
3. **Assign** — An admin assigns the case to an investigator. Assignment copies no key, because the reporter already sealed a recipient envelope to the investigator's public key.
4. **Investigate** — The investigator signs in, fetches the encrypted case, unlocks their local recipient key with their password, unwraps the DEK, and decrypts the report, conversation, and evidence in the browser.
5. **Return** — The reporter returns with the Case ID and 7-part case code to read replies, add evidence, or send burn-on-read messages.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+, FastAPI 0.141, asyncpg, Pydantic |
| Database | PostgreSQL 16 with forced Row-Level Security |
| Frontend | Vanilla JavaScript SPA — no framework, no build step |
| Cryptography | Web Crypto API, AES-256-GCM, HKDF-SHA-256, X25519, ML-KEM-768, ML-DSA-65, Ed25519, Argon2id, WebAuthn |
| Styling | Custom token-based design system with light and dark themes |
| CI | GitHub Actions — ruff, mypy, bandit, pip-audit, pytest, Playwright WCAG, end-to-end flows |
| Ops | Docker, Compose, Caddy TLS profile, Prometheus rules, streaming replication scripts |

## Getting Started

### Prerequisites

- Python 3.11+
- PostgreSQL 16+
- Node.js 22+ (for frontend tests only)

### Local Setup

```bash
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:

```env
VEILDROP_DATABASE_URL=postgresql://veildrop:veildrop@localhost:5432/veildrop
VEILDROP_SESSION_SECRET=<random-64-char-hex>
```

Start the server. The app initializes and migrates the schema on startup:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Open `http://127.0.0.1:8000`.

`--no-proxy-headers` stops uvicorn from rewriting the client address from untrusted
`X-Forwarded-For` headers. The app reads forwarded headers itself, and only when
`VEILDROP_TRUST_PROXY=1` is set behind a proxy you control.

Optional settings live in `backend/.env.example`, including passkey origins, CORS,
upload limits, metrics token, and receipt key paths. To run the full stack with PostgreSQL and Caddy:

```bash
cp deploy/env.example .env
docker compose up -d --build
```

### Create the First Admin

There is no default password and no seeded account. On a fresh database:

```bash
cd backend
python ../scripts/create_admin.py --username <name> --display-name "<name>"
```

The script prompts for a password or reads `VEILDROP_ADMIN_PASSWORD`. Passwords must
be 16+ characters with at least three character classes. The script refuses to run
when an active admin already exists. Create later investigators and admins through
the admin API or console.

### Reporter Flow

1. Open `/#/submit` and complete the guide. Title, summary, details, and evidence encrypt in the browser before upload.
2. Save the Case ID and 7-part case code shown once after sealing. The code is never stored by the server.
3. Return at `/#/access` with both to read replies, add evidence, or send burn-on-read messages.

### Investigator Flow

1. Sign in at `/#/investigator/login` with the Argon2id credentials an admin created.
2. Open Settings and register your hybrid recipient key. Your password derives a local key that wraps the private key material; the server stores only the wrapped blob.
3. An admin assigns cases through `POST /api/v1/admin/assignments`.
4. Open an assigned case and unlock with your own password. Legacy cases that predate recipient envelopes can still be opened with the reporter's case code.

## Security Model

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full threat model, cryptographic design, and data flow, and [SECURITY.md](SECURITY.md) for reporting a vulnerability.

Recent hardening changes are documented in [CHANGELOG.md](CHANGELOG.md) and [backend/migrations/004_hardening.sql](backend/migrations/004_hardening.sql):

- Reporter access proof required on every case-scoped request; server stores only its hash.
- Burn requires write permission, refuses closed or expired cases, and erases ciphertext on consume.
- Expiry enforced on read, on upload, on message send, and by a background sweeper.
- Forced Row-Level Security with per-request session context from a pool wrapper.
- Recipient-key envelopes sealed in the reporter browser; assignment never copies keys.
- Passkey origins taken from configuration; one-use challenge consumption is atomic.
- Evidence uploads validated and serialized under an advisory lock; receipts bind the PQ signing key ID.
- Access logs raised to warning level so case IDs stay out of server logs.

## Testing

```bash
# Backend tests (the replication tests skip without a standby pair)
cd backend
python -m pytest tests -q -m "not replication and not perf"

# Replication tests (requires primary + standby on 55432/55433)
python -m pytest -q -m replication

# Frontend crypto vectors
cd frontend
node tests/crypto.test.cjs

# End-to-end flows in a real browser (needs Playwright)
python tests/e2e-report.py
python tests/e2e-investigator.py

# WCAG audit
node tests/wcag-audit.cjs
```

After editing any frontend JavaScript or CSS, refresh the SRI hashes with:

```bash
node scripts/refresh-sri.cjs
```

## Project Structure

```
VeilDrop/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, lifespan, expiry sweeper, health/metrics
│   │   ├── config.py               # Env-driven settings
│   │   ├── database.py             # Schema, RLS session context, pool wrapper
│   │   ├── crypto/                 # AES-GCM, HPKE, HKDF, Ed25519, hybrid KEM, ML-DSA
│   │   ├── routers/                # reporter, investigator, admin, public endpoints
│   │   ├── services/               # auth, case, envelope, evidence, message, receipt, audit
│   │   └── middleware/             # logging, rate limiting, security headers
│   ├── migrations/                 # SQL migrations, including 004_hardening.sql
│   ├── tests/                      # crypto, auth, RLS, API, docs, deploy asset tests
│   └── requirements.txt
├── frontend/
│   ├── index.html                  # SPA shell with SRI-hashed assets
│   ├── js/                         # crypto, reporter, investigator, router, UI
│   ├── css/                        # design tokens, base, components, pages
│   └── tests/                      # crypto vectors, WCAG audit, e2e flows
├── scripts/                        # admin bootstrap, SRI refresh, replication, backup
├── deploy/                         # Docker/Caddy, systemd, Prometheus rules
├── docs/
│   ├── assets/                     # social preview image
│   ├── screenshots/                # README screenshots
│   └── ops.md                      # operations guide
├── ARCHITECTURE.md                 # Security architecture and threat model
├── CHANGELOG.md                    # Release notes
├── ROADMAP.md                      # Implementation status
└── SECURITY.md                     # Vulnerability disclosure policy
```

## Documentation

| Document | Purpose |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Threat model, cryptographic design, data flow, RLS |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability |
| [CHANGELOG.md](CHANGELOG.md) | Release notes and fixed issues |
| [ROADMAP.md](ROADMAP.md) | Implementation status and open items |
| [docs/ops.md](docs/ops.md) | Deployment, backups, replication, monitoring |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribution workflow and local checks |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Community standards |

## Roadmap

See [ROADMAP.md](ROADMAP.md) for phase-by-phase status. The open item for passkeys is a real-device ceremony test; automated tests cover the endpoint logic.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the focused checks for your change, and refresh SRI hashes after frontend edits. Brand assets are in `docs/assets/` and screenshots are in `docs/screenshots/`.

## License

MIT. See [LICENSE](LICENSE).
