# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| 0.1.x | Yes |

## Reporting a Vulnerability

If you discover a security vulnerability in VeilDrop, please report it responsibly.

**Do not open a public GitHub issue for security vulnerabilities.**

Use GitHub's private vulnerability reporting instead:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**.
3. Include a description, steps to reproduce, potential impact, and a suggested fix if you have one.

A private advisory keeps the report out of public view until a fix ships. You
should receive a response within 72 hours. We will work with you to understand
and address the issue before any public disclosure.

Do not send live case IDs, recovery secrets, or plaintext evidence in any
report. Describe the issue with synthetic data.

## Security Measures

VeilDrop implements the following security controls:

- **Client-side encryption** — All sensitive content is encrypted in the browser before transmission
- **Zero-knowledge architecture** — The server never has access to plaintext content or encryption keys
- **Row-Level Security** — PostgreSQL RLS policies enforce per-role data access
- **Argon2id password hashing** — with server-side, expiring sessions (WebAuthn / passkeys are planned, not shipped)
- **Rate limiting** — Per-IP rate limiting on all API endpoints
- **Security headers** — CSP, HSTS, X-Content-Type-Options, and more
- **SRI integrity** — All frontend assets have Subresource Integrity hashes
- **Signed receipts** — Ed25519-signed audit trail for every submission
- **Burn-on-read** — Messages self-destruct after viewing
- **Structured logging** — JSON audit logs for all state changes
- **Dependency scanning** — pip-audit runs in CI to catch known CVEs
