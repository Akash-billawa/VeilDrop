from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

# Load .env from the backend directory (one level up from this file)
_env_path = Path(__file__).parent.parent / ".env"
if _env_path.exists():
    for _line in _env_path.read_text().splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip())


@dataclass(frozen=True)
class Settings:
    host: str = field(default_factory=lambda: os.getenv("VEILDROP_HOST", "127.0.0.1"))
    port: int = field(default_factory=lambda: int(os.getenv("VEILDROP_PORT", "8000")))
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "VEILDROP_DATABASE_URL",
            "postgresql://veildrop:veildrop@localhost:5432/veildrop",
        )
    )
    database_max_connections: int = field(default_factory=lambda: int(os.getenv("VEILDROP_DB_MAX_CONN", "10")))
    # Deployment mode. "production" (or any Render host, which sets RENDER=true)
    # turns on strict transport rules: the database link must use TLS with
    # certificate verification.
    environment: str = field(default_factory=lambda: os.getenv("VEILDROP_ENV", "").strip().lower())
    # Database TLS mode: disable, allow, prefer, require, verify-ca, verify-full.
    # Empty means verify-full in production and prefer for local development.
    db_ssl_mode: str = field(default_factory=lambda: os.getenv("VEILDROP_DB_SSL_MODE", "").strip().lower())
    # Optional CA bundle (PEM file path) used to verify the database server.
    db_ssl_root_cert: str = field(default_factory=lambda: os.getenv("VEILDROP_DB_SSL_ROOT_CERT", "").strip())
    # PostgreSQL ignores row level security when the connected role is a
    # superuser or has BYPASSRLS. The app checks this at startup. Off by
    # default so a managed database user (for example Render's owner role)
    # still boots; set it to 1 on a self-hosted database with a dedicated
    # app role to make a finding stop the start instead of only warning.
    require_strict_rls: bool = field(
        default_factory=lambda: (
            os.getenv("VEILDROP_REQUIRE_STRICT_RLS", "").strip().lower() in {"1", "true", "yes", "on"}
        )
    )
    # Who may create an account on this deployment. "closed" refuses all
    # self-service registration; "invite" requires a single-use admin invite;
    # "open" lets anyone register as a plain investigator. Default "invite":
    # a public deployment must not accept anonymous sign-ups.
    registration_mode: str = field(
        default_factory=lambda: os.getenv("VEILDROP_REGISTRATION_MODE", "invite").strip().lower()
    )
    log_level: str = field(default_factory=lambda: os.getenv("VEILDROP_LOG_LEVEL", "INFO"))
    log_format: str = field(default_factory=lambda: os.getenv("VEILDROP_LOG_FORMAT", "text"))
    # /metrics is disabled unless a token is set: an open metrics endpoint leaks
    # route inventory and traffic volume. Set VEILDROP_METRICS_TOKEN and have the
    # scraper send it as `Authorization: Bearer <token>`.
    metrics_token: str = field(default_factory=lambda: os.getenv("VEILDROP_METRICS_TOKEN", ""))

    session_secret: str = field(default_factory=lambda: os.getenv("VEILDROP_SESSION_SECRET", ""))
    session_expire_minutes: int = field(default_factory=lambda: int(os.getenv("VEILDROP_SESSION_EXPIRE_MIN", "480")))
    session_idle_minutes: int = field(default_factory=lambda: int(os.getenv("VEILDROP_SESSION_IDLE_MIN", "30")))

    default_case_ttl_days: int = field(default_factory=lambda: int(os.getenv("VEILDROP_DEFAULT_TTL_DAYS", "30")))
    max_case_ttl_days: int = field(default_factory=lambda: int(os.getenv("VEILDROP_MAX_TTL_DAYS", "90")))
    max_upload_size: int = field(default_factory=lambda: int(os.getenv("VEILDROP_MAX_UPLOAD_SIZE", "104857600")))
    max_files_per_case: int = field(default_factory=lambda: int(os.getenv("VEILDROP_MAX_FILES_PER_CASE", "20")))
    # Where encrypted evidence bytes live. "disk" (default) writes
    # upload_dir/<case_id>/<sha256>.enc files; "db" stores the ciphertext blob
    # in the evidence_blobs table so evidence survives hosts with ephemeral
    # disks (the Render demo). Ciphertext only, never plaintext, both modes.
    evidence_storage: str = field(
        default_factory=lambda: os.getenv("VEILDROP_EVIDENCE_STORAGE", "disk").strip().lower()
    )
    # db mode only: anyone can reach a public deployment, so a single blob is
    # capped at 5 MiB and all stored ciphertext together at the total cap.
    # Uploads over either limit are refused. Disk mode keeps only
    # max_upload_size / max_files_per_case.
    evidence_db_max_file_bytes: int = field(
        default_factory=lambda: int(os.getenv("VEILDROP_EVIDENCE_DB_MAX_FILE_BYTES", str(5 * 1024 * 1024)))
    )
    evidence_db_total_cap_bytes: int = field(
        default_factory=lambda: int(os.getenv("VEILDROP_EVIDENCE_DB_TOTAL_CAP_BYTES", str(100 * 1024 * 1024)))
    )

    rate_limit_case_per_min: int = field(default_factory=lambda: int(os.getenv("VEILDROP_RATE_CASE", "5")))
    rate_limit_auth_per_min: int = field(default_factory=lambda: int(os.getenv("VEILDROP_RATE_AUTH", "10")))
    # Per-account login lockout, independent of the caller's IP address.
    # Counts failures for every username, real or not, so the lockout does
    # not reveal which accounts exist.
    login_failure_limit: int = field(default_factory=lambda: int(os.getenv("VEILDROP_LOGIN_FAILURE_LIMIT", "10")))
    login_lockout_minutes: int = field(default_factory=lambda: int(os.getenv("VEILDROP_LOGIN_LOCKOUT_MIN", "15")))
    # Salt for hashed rate-limit bucket keys. Raw IPs are never stored.
    # Rotate by changing this value; old buckets expire by cleanup.
    # Falls back to session_secret when unset (see rate_limit module).
    rate_limit_salt: str = field(default_factory=lambda: os.getenv("VEILDROP_RATE_SALT", ""))
    # Public per-deployment salt for case-code key derivation. Not secret:
    # the browser mixes it into the Argon2id salt. Empty is allowed (the
    # browser then uses a fixed label-derived salt); changing it makes all
    # previously issued case codes stop deriving the same keys, so only
    # rotate together with a code cut-off decision.
    case_code_salt: str = field(default_factory=lambda: os.getenv("VEILDROP_CASE_CODE_SALT", ""))
    # Offline org-root ML-DSA key used to sign recipient public keys.
    # Set VEILDROP_ORG_ROOT_KEY_PATH to a file outside the web root in
    # production; when unset a key is generated next to the receipt key.
    org_root_key_path: str = field(default_factory=lambda: os.getenv("VEILDROP_ORG_ROOT_KEY_PATH", ""))
    # Public half of the org root, hex. When set, the server refuses to sign
    # recipient keys with any other root: a server that generated its own root
    # would be signing keys the browser does not trust (the client pins this
    # same value in trust-anchor.js). Leave empty only for local development.
    org_root_public_key: str = field(
        default_factory=lambda: os.getenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", "").strip().lower()
    )

    upload_dir: str = field(default_factory=lambda: os.getenv("VEILDROP_UPLOAD_DIR", "data/uploads"))

    # Ed25519 receipt signing. The private key stays on the server; the public
    # half is published so anyone can verify a receipt without asking us.
    receipt_key_path: str = field(
        default_factory=lambda: os.getenv("VEILDROP_RECEIPT_KEY_PATH", "config/receipt_signing_key.pem")
    )
    receipt_verify_key_path: str = field(
        default_factory=lambda: os.getenv("VEILDROP_RECEIPT_VERIFY_KEY_PATH", "config/receipt_verify_key.pem")
    )
    # Optional offline-root signature over the receipt key pair. The root
    # private key never sits on the web server; an operator signs the pair
    # offline with scripts/sign-receipt-key.py and places only the .sig file.
    receipt_root_sig_path: str = field(default_factory=lambda: os.getenv("VEILDROP_RECEIPT_ROOT_SIG_PATH", ""))
    receipt_root_public_key: str = field(default_factory=lambda: os.getenv("VEILDROP_RECEIPT_ROOT_PUBLIC_KEY", ""))

    # Public site contact address, rendered by the SPA from GET /api/v1/config.
    # Empty means the site shows no address and no mailto links.
    contact_email: str = field(default_factory=lambda: os.getenv("VEILDROP_CONTACT_EMAIL", ""))
    # Hosting providers named in public privacy copy (example: "Cloudflare and
    # Render"). Empty keeps the copy generic ("the hosting provider for this
    # site"), so a self-hosted instance never names providers it does not use.
    hosting_providers: str = field(default_factory=lambda: os.getenv("VEILDROP_HOSTING_PROVIDERS", "").strip())
    # Neutral page opened by the reporter flow's Quick exit button. The button
    # replaces the current history entry with this URL; it does not erase the
    # browser history that led here, and the UI says so.
    quick_exit_url: str = field(
        default_factory=lambda: os.getenv("VEILDROP_QUICK_EXIT_URL", "https://www.wikipedia.org/").strip()
    )
    # "Viewer demo" box on the investigator login page. Shown only when BOTH
    # are set and the username names an active is_demo account; GET
    # /api/v1/config then publishes them so visitors can sign in to the shared
    # view-only demo account. That account is also exempt from the per-username
    # sign-in lockout (the per-IP auth limit still applies). Use a read-only
    # demo account: these values are public by design. Never log them.
    demo_viewer_username: str = field(default_factory=lambda: os.getenv("VEILDROP_DEMO_VIEWER_USERNAME", "").strip())
    demo_viewer_password: str = field(default_factory=lambda: os.getenv("VEILDROP_DEMO_VIEWER_PASSWORD", "").strip())

    # Interactive API docs are developer tools. Off unless asked for.
    docs_enabled: bool = field(default_factory=lambda: os.getenv("VEILDROP_DOCS_ENABLED", "0") == "1")

    # Trust X-Forwarded-For from a reverse proxy in front of the app. Off by
    # default: a direct client can set that header and pick its own rate-limit
    # bucket.
    trust_proxy: bool = field(default_factory=lambda: os.getenv("VEILDROP_TRUST_PROXY", "0") == "1")

    # Header the trusted proxy sets to the single real client IP. Empty means
    # fall back to the rightmost X-Forwarded-For entry. Set to CF-Connecting-IP
    # behind Cloudflare: Cloudflare sets it and rejects requests where a client
    # supplies it, so a caller cannot pick its own rate-limit bucket.
    trusted_client_ip_header: str = field(default_factory=lambda: os.getenv("VEILDROP_TRUSTED_CLIENT_IP_HEADER", ""))

    # Build stamp for logs and release tags (git sha or release id). Set at
    # build time. /health does not report it.
    build_stamp: str = field(default_factory=lambda: os.getenv("VEILDROP_BUILD", ""))

    # WebAuthn (passkeys). RP ID must equal the host the SPA is served from:
    # "localhost" for local development, the public host name in production
    # (render.yaml sets veildrop.dpdns.org for the demo). Password sign-in
    # stays available as the recovery path.
    webauthn_rp_id: str = field(default_factory=lambda: os.getenv("VEILDROP_WEBAUTHN_RP_ID", "localhost"))
    webauthn_rp_name: str = field(default_factory=lambda: os.getenv("VEILDROP_WEBAUTHN_RP_NAME", "VeilDrop"))
    # Exact browser origins allowed to complete passkey ceremonies. When empty
    # the app derives them from the RP ID only: https://<rp_id> in production,
    # localhost/127.0.0.1 on the configured port for local development. It never
    # reads the request Host header.
    webauthn_origins: list[str] = field(
        default_factory=lambda: _parse_origins(os.getenv("VEILDROP_WEBAUTHN_ORIGINS", ""))
    )

    # Hybrid post-quantum envelope (ML-KEM-768 + X25519) is v2 and the default
    # for new server-side envelopes. v1 stays readable for stored data.
    crypto_active_version: int = field(default_factory=lambda: int(os.getenv("VEILDROP_CRYPTO_VERSION", "2")))
    argon2_time_cost: int = field(default_factory=lambda: int(os.getenv("VEILDROP_ARGON2_TIME", "3")))
    argon2_memory_cost: int = field(default_factory=lambda: int(os.getenv("VEILDROP_ARGON2_MEMORY", "65536")))
    argon2_parallelism: int = field(default_factory=lambda: int(os.getenv("VEILDROP_ARGON2_PARALLEL", "4")))

    # The SPA is served same-origin by this app, so no cross-origin allowance is
    # needed by default. Empty means "no cross-origin requests permitted".
    # Wildcard is rejected outright in get_settings(): the API is authenticated
    # with credentials, and `*` + credentials lets any site drive it.
    cors_origins: list[str] = field(default_factory=lambda: _parse_origins(os.getenv("VEILDROP_CORS_ORIGINS", "")))

    @property
    def is_production(self) -> bool:
        """True on a real deployment. Render sets RENDER=true for every service."""
        return self.environment in ("production", "prod") or bool(os.getenv("RENDER"))

    @property
    def effective_db_ssl_mode(self) -> str:
        """Configured database TLS mode, or the safe default for this deployment."""
        return self.db_ssl_mode or ("verify-full" if self.is_production else "prefer")

    @property
    def effective_max_upload_size(self) -> int:
        """Per-file upload cap the app actually enforces and publishes.

        db mode shrinks the public upload surface to the blob cap; disk mode
        keeps max_upload_size.
        """
        if self.evidence_storage == "db":
            return min(self.max_upload_size, self.evidence_db_max_file_bytes)
        return self.max_upload_size


REGISTRATION_MODES = ("closed", "invite", "open")

DB_SSL_MODES = ("disable", "allow", "prefer", "require", "verify-ca", "verify-full")
# Modes that do not prove the server's identity. A public deployment must not
# use them: anyone able to intercept the link could read the traffic.
DB_SSL_INSECURE_MODES = frozenset({"disable", "allow", "prefer"})


def validate_db_ssl_settings(s: Settings) -> str:
    """Return the effective database TLS mode, or refuse an unsafe setup."""
    mode = s.effective_db_ssl_mode
    if mode not in DB_SSL_MODES:
        raise RuntimeError(f"VEILDROP_DB_SSL_MODE must be one of {', '.join(DB_SSL_MODES)} (got {mode!r})")
    if s.is_production and mode in DB_SSL_INSECURE_MODES:
        raise RuntimeError(
            f"VEILDROP_DB_SSL_MODE={mode!r} is not allowed in production: the database link "
            "would not be encrypted or the server would not be verified. Use "
            "'require', 'verify-ca' or 'verify-full' (the default)."
        )
    return mode


def _parse_origins(raw: str) -> list[str]:
    return [o.strip() for o in raw.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    if not s.session_secret:
        raise RuntimeError("VEILDROP_SESSION_SECRET must be set in production")
    if "*" in s.cors_origins:
        raise RuntimeError(
            "VEILDROP_CORS_ORIGINS must not be '*': this API is credentialed, "
            "so a wildcard origin would let any website issue authenticated "
            "requests on a logged-in investigator's behalf. List exact origins "
            "(e.g. https://veildrop.example), or leave it empty — the SPA is "
            "served same-origin and needs no CORS allowance."
        )
    if s.evidence_storage not in ("disk", "db"):
        raise RuntimeError('VEILDROP_EVIDENCE_STORAGE must be "disk" or "db"')
    if s.registration_mode not in REGISTRATION_MODES:
        raise RuntimeError(f"VEILDROP_REGISTRATION_MODE must be one of {', '.join(REGISTRATION_MODES)}")
    validate_db_ssl_settings(s)
    return s
