# VeilDrop PQ identity design (Step 2)

Status: for approval. No code changes yet in this step.
Decisions approved by owner: old v1/v2 reports stay readable; noble hybrid library approved; recipient registration replaces token-gated first-admin idea.

## 1. Rules kept

- Server stores only ciphertext. Server never sees case code, secret key, or plaintext.
- Submitters have no registration, email, phone, or password.
- Recipients have real registration with passkeys.
- Old reports stay readable. New format is added beside old formats.

## 2. Submitter model (no account)

1. Browser picks 7 random tokens (letters, digits, symbols) with `crypto.getRandomValues`. More than 190 bits entropy.
2. Browser shows words once. User must confirm save. Browser never stores words.
   - Keep words only in page memory. Clear on page close.
3. Browser derives keys with Argon2id: at least 64 MiB, t at least 3.
   - Salt: per-deployment salt from server config (public value, not secret) + domain labels.
   - Outputs (separate labels, never reused across jobs):
     - `mailbox_id`: hashed ID sent to server. Server stores only this ID.
     - `followup_secret`: secret for report follow-up keys.
     - `followup_keypair`: derived X25519 keypair for recipient replies to submitter.
4. Recipient replies are encrypted to the follow-up public key. Submitter opens replies with secret derived from words.
5. Lost words = lost access. No recovery. UX must say this before submit.
6. Anti-abuse, no identity:
   - Proof-of-work challenge per submit (server issues challenge, browser solves, server checks once, short life).
   - Rate limit key = HMAC hash of IP with rotating server secret. Never store raw IP. Never log IP.
   - Note: proof-of-work stops cheap spam. It does not prove a person. Document this limit.

## 3. Recipient model (real registration)

1. Registration page for recipients only. First admin bootstrap stays CLI-only on server host; web page needs an authenticated admin session or one-use setup token from server env. No open sign-up.
2. Login: passkey with user verification required. Password + recovery codes remain as backup.
3. Recovery codes: high-entropy codes, shown once at setup, stored server-side only as Argon2id hashes.
4. At registration, browser creates:
   - Hybrid KEM keypair: X25519 + ML-KEM-768, combined X-Wing style (approved noble library, pinned version, lockfile committed).
   - ML-DSA-65 signing keypair.
   - Private keys wrapped in browser: Argon2id-derived key + XChaCha20-Poly1305 (via pinned noble ciphers) or AES-256-GCM if WebCrypto path is chosen at implementation. Server stores only wrapped blob + public keys.
5. Organization root:
   - Root ML-DSA key stays offline. Optional SLH-DSA offline root later.
   - Root signs each recipient public key + investigator ID + expiry.
   - Browser verifies root signature before encrypting to a recipient. Bad signature = refuse to send.
   - Rotation: new root signs new keys; old root stays valid until expiry. Revocation: signed revocation list with expiry; browsers refuse revoked keys.
6. Key rotation: recipient makes new keypair, root signs it, old key marked retired. Old reports keep old wraps and stay readable with old private key until retired keys are deleted by owner choice.

Audit close-out (gaps from Step 1):
- `admin.py:162-187` stores only a public key sent by client. No private key custody there. Good.
- Investigator browser today has no own private key. It asks for reporter recovery secret (`investigator.js:963,1020`). Design B replaces this: investigator unwraps own key first, then decrypts. Reporter secret is no longer needed by investigator for new reports.

## 4. Report encryption (new envelope v3)

- Per-report random 256-bit content key.
- Data and files encrypted in chunks. Chunk index + total + file ID + report ID in AAD. Tamper or reorder fails.
- Content key wrapped to each recipient hybrid public key (HPKE-style).
- Also wrap/derive for submitter follow-up keypair so submitter can reopen own report.
- Versioned envelope: `{version, suite_id, kem_ct, wrapped_key, nonce, aad, ciphertext}`.
- AAD binds: version, suite_id, report ID, recipient ID, chunk index/total where used.
- Padding: ciphertext padded to size buckets (for example 1 KiB, 4 KiB, 16 KiB, 64 KiB, 256 KiB, 1 MiB, then next power-of-two). Server stores bucket size only, not true size. Browser sends bucket values only.
- Images: strip EXIF/metadata client-side by re-encode before encrypt. Documents: strip or warn; never trust browser file type. Server stores bucket type only.
- Malware: server cannot scan ciphertext. Document risk. Recipient opens files in sandbox/offline machine.

## 5. Server and delivery hardening (from audit)

- Logging: log route template only, never real path with case ID. Drop IP and user-agent from logs.
- Rate limit: hashed bucket key only, rotate secret, never log key. Rate-limit all reporter routes (get, message, upload, download), not only create.
- Slow-request log: method + template only, no case path.
- Frontend: remove Google Fonts. Self-host fonts or use system fonts. Remove font hosts from CSP.
- CSP: `script-src 'self'` stays. Remove `'unsafe-inline'` for styles in a later commit. Add COEP `require-corp` after fonts are local. Keep HSTS, `Referrer-Policy: no-referrer`, COOP/CORP, `no-store` on sensitive routes. Live site today already sends HSTS, no-referrer, COOP/CORP, CSP, no-store (checked 2026-12-15). Missing today: COEP.
- SRI: keep `integrity` on all local css/js (test exists).
- Errors: generic user errors. No exception text to user. No secrets in logs.
- Session: move investigator session out of sessionStorage to memory or HttpOnly cookie in later commit. Reporter secrets: memory only, never storage.
- Tor: document optional onion service setup for self-hosters. Not possible on free Render demo (no Tor process). Docs only in this step.
- Releases: reproducible build steps documented; ML-DSA signing added later when release process is defined. Do not claim it until done.

## 6. Libraries (pinned at implementation, not in design step)

- `@noble/post-quantum` for ML-KEM-768 + ML-DSA-65. Approved by owner. Audit limit: self-audit yes, full independent audit no. Hybrid use limits harm. Pin exact version + lockfile.
- `@noble/curves` for X25519. `@noble/hashes` for SHA-256/HKDF. `hash-wasm` for Argon2id in browser.
- WebCrypto for AES-256-GCM + random bytes where native.
- Never hand-write primitives. Combiner must follow X-Wing style from library docs, with cross-check vectors against server hybrid code.

## 7. Migration (no break for old reports)

- v1 and v2 reports: keep readers. No re-encryption needed (server cannot decrypt anyway).
- New reports: v3 envelope only, after tests pass.
- Case code flow: new submitters use a 7-part mixed-character code. Old 7-word and hex secret flows keep working for old cases until owner chooses cut-off. No stored report breaks.
- DB: additive migrations only. New columns/tables for wrapped recipient keys, root signatures, revocation, recovery code hashes, PoW challenges. Old rows untouched.

## 8. Tests planned (Step 4)

- Known-answer: ML-KEM-768, ML-DSA-65, Argon2id, AEAD chunk.
- Envelope: round-trip, tamper each region, wrong key, replay across reports (AAD must fail).
- Server path test: request handlers never receive case code, secret key, or plaintext.
- Privacy test: rate-limit + logging code stores no raw IP, no case path, no user-agent.
- Old v1/v2 sample reports still decrypt (regression).

## 9. Manual risks (owner must handle)

- Host-served JS trust: server can serve changed JS. Signing/reproducible builds reduce, not remove, this risk.
- Endpoint device: malware or shoulder surfing on submitter/recipient PC defeats encryption.
- Lost case words = lost case for submitter. Lost recovery codes + lost passkey = lost recipient access.
- Root key custody: offline root must be kept safe by owner. Loss = cannot sign new keys.
- Free demo limits: Render free tier sleeps, DB expires. Not for real case files.

## 10. Order of work after approval

1. Logging + rate-limit privacy fix (small, safe).
2. Fonts/CSP/COEP fix.
3. Browser libs pinned + Argon2id + case code flow (dual reader).
4. Recipient wrapped PQ keys + root signing + registration page.
5. Envelope v3 + chunking + padding + EXIF strip.
6. Tests (Step 4), then small commits per item.
