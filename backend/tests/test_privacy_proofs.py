"""Privacy proofs for Step 4 of the PQ identity plan.

These tests assert the claims the design makes, in executable form:

* the server never receives a case code, secret, or plaintext - it only
  ever stores the ciphertext hex the browser sends;
* rate-limit buckets store a salted HMAC digest, never a raw IP;
* request logs carry the route template only - no real path, no
  client IP, no user agent.

If a future change breaks one of these, the matching test fails.
"""

from __future__ import annotations

import os
import pathlib

from app.config import get_settings
from app.middleware import logging as log_mw
from app.middleware.rate_limit import bucket_key
from starlette.requests import Request

_REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]


def _request(path: str = "/api/v1/reporter/cases/VEIL-SECRET123", ip: str = "203.0.113.9") -> Request:
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": path,
            "headers": [],
            "client": (ip, 5000),
            "scheme": "http",
            "server": ("test", 80),
            "query_string": b"",
        }
    )


class TestServerNeverReceivesSecrets:
    """The vault stores ciphertext only; secrets never touch the server."""

    def test_report_wizard_has_no_code_or_secret_field(self) -> None:

        reporter = (_REPO_ROOT / "frontend/js-src/reporter.js").read_text(encoding="utf-8")
        # The browser derives the KEK/DEK locally and sends only ciphertext.
        assert "encryptObject" in reporter
        assert "bytesToHex(blob)" in reporter
        # No submission path may send the case code or the secret upstream.
        assert 'efd.append("case_code"' not in reporter
        assert 'efd.append("secret"' not in reporter
        assert 'efd.append("plaintext"' not in reporter

    def test_backend_schemas_have_no_secret_fields(self) -> None:

        for name in ("reporter.py", "investigator.py", "admin.py"):
            src = (_REPO_ROOT / f"backend/app/routers/{name}").read_text(encoding="utf-8")
            assert "case_code" not in src, name
            assert "recovery_secret" not in src, name
            assert "plaintext" not in src, name

    def test_evidence_store_persists_caller_bytes_verbatim(self) -> None:
        """ev_svc.store writes exactly the bytes it was given (ciphertext)."""
        import inspect

        from app.services import evidence

        src = inspect.getsource(evidence.store)
        assert "await f.write(encrypted_data)" in src
        # The caller-supplied size is normalised to a bucket before storage.
        assert "stored_size = size_bucket(original_size)" in src


class TestRateLimitStoresNoIp:
    def test_bucket_key_has_no_raw_ip(self) -> None:
        key = bucket_key("reporter_upload", _request(ip="203.0.113.9"))
        assert "203.0.113.9" not in key
        assert "203.0.113" not in key
        limit_type, digest = key.split(":", 1)
        assert limit_type == "reporter_upload"
        assert len(digest) == 32
        int(digest, 16)  # hex only

    def test_bucket_key_differs_for_different_ips(self) -> None:
        a = bucket_key("auth", _request(ip="203.0.113.9"))
        b = bucket_key("auth", _request(ip="198.51.100.7"))
        assert a != b

    def test_bucket_key_is_stable_for_same_ip(self) -> None:
        a = bucket_key("auth", _request(ip="203.0.113.9"))
        b = bucket_key("auth", _request(ip="203.0.113.9"))
        assert a == b

    def test_bucket_key_uses_salt_rotation(self) -> None:
        before = bucket_key("auth", _request(ip="203.0.113.9"))
        os.environ["VEILDROP_RATE_SALT"] = "rotated-test-salt-0001"
        get_settings.cache_clear()
        try:
            after = bucket_key("auth", _request(ip="203.0.113.9"))
            assert before != after
        finally:
            os.environ.pop("VEILDROP_RATE_SALT", None)
            get_settings.cache_clear()


class TestLogsCarryNoIpOrCasePath:
    def test_allowed_extra_has_no_ip_or_agent(self) -> None:
        assert "client_ip" not in log_mw.JsonFormatter.ALLOWED_EXTRA
        assert "user_agent" not in log_mw.JsonFormatter.ALLOWED_EXTRA
        assert "path" in log_mw.JsonFormatter.ALLOWED_EXTRA

    def test_route_template_hides_case_id(self) -> None:
        req = _request(path="/api/v1/reporter/cases/VEIL-SECRET123")
        # Unmatched route falls back to a fixed label, never the real path.
        assert log_mw._route_template(req) == "__unmatched__"

    def test_log_formatter_drops_secret_like_extras(self) -> None:
        import logging

        record = logging.LogRecord("test", logging.INFO, __file__, 10, "hello", (), None)
        record.__dict__["client_ip"] = "203.0.113.9"
        record.__dict__["user_agent"] = "Mozilla/5.0"
        record.__dict__["case_id"] = "VEIL-SECRET123"
        out = log_mw.JsonFormatter().format(record)
        assert "203.0.113.9" not in out
        assert "Mozilla/5.0" not in out
        assert "VEIL-SECRET123" not in out
