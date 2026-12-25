"""Database TLS settings: the asyncpg ssl argument and the production guard."""

from __future__ import annotations

import ssl

import pytest
from app.config import Settings, validate_db_ssl_settings
from app.database import ssl_arg_for


class TestSslArg:
    def test_disable_turns_ssl_off(self) -> None:
        assert ssl_arg_for("disable") is False

    @pytest.mark.parametrize("mode", ["allow", "prefer", "require"])
    def test_unverified_modes_pass_through(self, mode: str) -> None:
        assert ssl_arg_for(mode) == mode

    def test_verify_ca_checks_the_chain_not_the_name(self) -> None:
        ctx = ssl_arg_for("verify-ca")
        assert isinstance(ctx, ssl.SSLContext)
        assert ctx.check_hostname is False
        assert ctx.verify_mode == ssl.CERT_REQUIRED

    def test_verify_full_checks_the_name(self) -> None:
        ctx = ssl_arg_for("verify-full")
        assert isinstance(ctx, ssl.SSLContext)
        assert ctx.check_hostname is True
        assert ctx.verify_mode == ssl.CERT_REQUIRED

    def test_unknown_mode_is_refused(self) -> None:
        with pytest.raises(ValueError):
            ssl_arg_for("trust-me")


class TestProductionGuard:
    @pytest.fixture(autouse=True)
    def _clean_env(self, monkeypatch):
        monkeypatch.delenv("VEILDROP_ENV", raising=False)
        monkeypatch.delenv("RENDER", raising=False)
        monkeypatch.delenv("VEILDROP_DB_SSL_MODE", raising=False)

    def test_local_development_defaults_to_prefer(self) -> None:
        s = Settings()
        assert s.is_production is False
        assert s.effective_db_ssl_mode == "prefer"
        assert validate_db_ssl_settings(s) == "prefer"

    def test_production_defaults_to_verify_full(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_ENV", "production")
        s = Settings()
        assert s.is_production is True
        assert s.effective_db_ssl_mode == "verify-full"
        assert validate_db_ssl_settings(s) == "verify-full"

    def test_render_counts_as_production(self, monkeypatch) -> None:
        monkeypatch.setenv("RENDER", "true")
        s = Settings()
        assert s.is_production is True
        assert s.effective_db_ssl_mode == "verify-full"

    @pytest.mark.parametrize("mode", ["disable", "allow", "prefer"])
    def test_production_rejects_insecure_modes(self, monkeypatch, mode: str) -> None:
        monkeypatch.setenv("VEILDROP_ENV", "production")
        monkeypatch.setenv("VEILDROP_DB_SSL_MODE", mode)
        with pytest.raises(RuntimeError, match="not allowed in production"):
            validate_db_ssl_settings(Settings())

    def test_production_accepts_require(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_ENV", "production")
        monkeypatch.setenv("VEILDROP_DB_SSL_MODE", "require")
        assert validate_db_ssl_settings(Settings()) == "require"

    def test_unknown_mode_is_refused_at_startup(self, monkeypatch) -> None:
        monkeypatch.setenv("VEILDROP_DB_SSL_MODE", "sometimes")
        with pytest.raises(RuntimeError, match="VEILDROP_DB_SSL_MODE must be one of"):
            validate_db_ssl_settings(Settings())
