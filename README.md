# VeilDrop

Post-quantum-ready zero-knowledge anonymous reporting and secure evidence exchange platform.

All sensitive content is encrypted in the browser before transmission. The server stores only ciphertext. Investigators sign in with Argon2id credentials and decrypt content client-side. Passkeys (WebAuthn) are shipped; the password stays as recovery.

## Features

- **Client-side encryption** — AES-256-GCM + HKDF + HPKE envelope protocol; keys never leave the browser
- **Zero-knowledge server** — database stores only ciphertext and wrapped keys; server cannot read reports
- **Anonymous reporting** — reporters access cases via Case ID + 256-bit Recovery Secret, no account required
- **Investigator identity** — Argon2id password login with server-side sessions and role-based access. Passkeys (WebAuthn) are shipped for sign-in; the Argon2id password stays as recovery. See [ROADMAP.md](ROADMAP.md).
- **Burn-on-read** — messages self-destruct after viewing
- **Signed receipts** — Ed25519-signed audit trail for every submission
- **Post-quantum ready** — ML-KEM-768 + X25519 hybrid HPKE registered, activated when browser support lands
- **WCAG 2.2 AA** — full accessibility compliance (84/0/0 static audit, 66/0/0 dynamic audit)
- **Row-Level Security** — PostgreSQL RLS policies enforce per-role data access at the database layer
- **Streaming replication** — WAL-based primary + standby with automated failover scripts

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.11+ / FastAPI 0.141 / asyncpg |
| Database | PostgreSQL 16 with Row-Level Security |
| Frontend | Vanilla JavaScript SPA (no frameworks, no build step) |
| Crypto | Web Crypto API — AES-256-GCM, HKDF, X25519, Ed25519, HPKE |
| CSS | Custom design system with tokens, light/dark theme |
| CI | GitHub Actions — ruff, mypy, bandit, pip-audit, pytest, Playwright WCAG |

## Getting Started

### Prerequisites

- Python 3.11+
- PostgreSQL 16+
- Node.js 22+ (for frontend tests only)

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```env
VEILDROP_DATABASE_URL=postgresql://veildrop:veildrop@localhost:5432/veildrop
VEILDROP_SESSION_SECRET=<random-64-char-hex>
```

Initialize the database and start the server:

```bash
python -c "import asyncio; from app.database import create_pool, init_db; asyncio.run(init_db(asyncio.run(create_pool())))"
uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

`--no-proxy-headers` keeps uvicorn from rewriting the client address from
`X-Forwarded-For`. The app reads that header itself, and only when
`VEILDROP_TRUST_PROXY=1` is set behind a proxy you control.

The app is available at `http://127.0.0.1:8000`.

### Reporter Flow

1. Open the app and submit a report — title and body are encrypted in the browser before upload
2. Receive a Case ID and 256-bit Recovery Secret — store these securely
3. Use the Case ID to send follow-up messages or evidence

### Investigator Flow

1. Sign in at `/#/investigator/login` with the Argon2id credentials an admin created
2. An admin assigns cases via `POST /api/v1/admin/assignments`
3. Enter your Recovery Secret to derive decryption keys and read encrypted messages

### First Admin

There is no default password and no seeded account. Create the first
`security_admin` once, on a fresh database:

```bash
cd backend
python ../scripts/create_admin.py --username <name> --display-name "<name>"
```

The script prompts for a password (or reads `VEILDROP_ADMIN_PASSWORD`), requires
16+ characters with at least three character classes, and refuses to run when an
active admin already exists. Later admins are created through
`POST /api/v1/admin/investigators` with an admin session.

### Health and Readiness

```
GET /health   liveness: process up, reports version and build stamp
GET /ready    readiness: database reachable, 503 when it is not
GET /metrics  Prometheus text, needs Authorization: Bearer $VEILDROP_METRICS_TOKEN
```

## Running Tests

```bash
# Backend tests (the replication tests skip without a standby pair)
cd backend
python -m pytest -q

# Replication tests (requires primary + standby on 55432/55433)
python -m pytest -q -m replication

# Frontend crypto tests
cd frontend
node tests/crypto.test.cjs

# End-to-end reporter flow in a real browser (needs Playwright)
python tests/e2e-report.py

# WCAG audit
node tests/wcag-audit.cjs
```

## Project Structure

```
VeilDrop/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, middleware, health/metrics
│   │   ├── config.py            # Env-driven settings
│   │   ├── database.py          # Schema (12+ tables with RLS), connection pool
│   │   ├── crypto/              # AES-GCM, HPKE, HKDF, Ed25519, hybrid KEM
│   │   ├── routers/             # reporter, investigator, admin endpoints
│   │   ├── services/            # auth, case, envelope, evidence, message, receipt
│   │   └── middleware/          # logging, rate limiting, security headers
│   ├── tests/                   # tests (crypto, auth, replication, SRI, docs, deploy assets)
│   └── requirements.txt
├── frontend/
│   ├── index.html               # SPA shell with SRI-hashed assets
│   ├── js/                      # crypto, reporter, investigator, router, UI
│   ├── css/                     # design tokens, base, components, pages
│   └── tests/                   # crypto vectors, WCAG audit
├── scripts/                     # backup, replication, failover (PowerShell + bash)
├── deploy/                      # Prometheus alerting rules
├── .github/workflows/ci.yml    # CI: SAST + tests + replication + WCAG
├── ARCHITECTURE.md              # Security architecture and threat model
└── ROADMAP.md                   # Implementation progress
```

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full security architecture, threat model, and cryptographic design.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for implementation status across all 12 phases.

## License

MIT. See [LICENSE](LICENSE).
