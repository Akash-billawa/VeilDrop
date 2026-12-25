"""WebAuthn passkeys: challenge flow, sign-count clone check, ownership.

The database store and the webauthn library verify step are monkeypatched,
so these tests prove our endpoint logic without a real authenticator.
A real-device ceremony still needs a person at a browser; these tests do
not claim that. Password sign-in must keep working as the recovery path.
"""

from __future__ import annotations

import json
import uuid
from types import SimpleNamespace
from unittest.mock import AsyncMock

import httpx
import pytest
import pytest_asyncio
import webauthn
from app.config import Settings, get_settings
from app.main import app
from app.middleware import rate_limit as rate_limit_module
from app.routers.investigator import require_session
from app.services import auth as auth_svc
from webauthn.helpers import bytes_to_base64url

INV = str(uuid.uuid4())
OTHER = str(uuid.uuid4())


@pytest_asyncio.fixture(scope="session")
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as http_client:
        yield http_client


@pytest.fixture(autouse=True)
def _no_db_rate_limit(monkeypatch):
    """The rate limiter writes to the real database bucket table.

    These tests share one client address and would exhaust the real
    bucket. Bypass only the storage check here; the decorator wiring
    (Request param, bucket key) stays covered by test_rate_limit.py.
    """

    async def fake_check(key: str, max_reqs: int, window: float) -> bool:
        return True

    async def fake_cleanup(window: float) -> None:
        return None

    monkeypatch.setattr(rate_limit_module, "_check", fake_check)
    monkeypatch.setattr(rate_limit_module, "_cleanup", fake_cleanup)


def _credential(credential_id: bytes = b"cred-1", challenge: bytes = b"challenge-bytes") -> dict:
    client_data = {
        "type": "webauthn.get",
        "challenge": bytes_to_base64url(challenge),
        "origin": "http://test",
        "crossOrigin": False,
    }
    return {
        "id": bytes_to_base64url(credential_id),
        "rawId": bytes_to_base64url(credential_id),
        "type": "public-key",
        "response": {
            "clientDataJSON": bytes_to_base64url(json.dumps(client_data).encode()),
            "authenticatorData": bytes_to_base64url(b"auth-data"),
            "signature": bytes_to_base64url(b"sig"),
            "userHandle": None,
        },
    }


def _stored(investigator_id: str = INV, sign_count: int = 0, credential_id: bytes = b"cred-1") -> dict:
    return {
        "credential_id": credential_id,
        "investigator_id": investigator_id,
        "public_key": b"stored-public-key",
        "sign_count": sign_count,
    }


def _session_override():
    async def _fake():
        return {
            "session_id": "session-1",
            "investigator_id": INV,
            "role": "investigator",
            "username": "alice",
        }

    app.dependency_overrides[require_session] = _fake
    return _fake


class TestSignCount:
    def test_zero_counter_authenticator_passes(self) -> None:
        assert auth_svc.sign_count_is_fresh(0, 0) is True

    def test_rising_counter_passes(self) -> None:
        assert auth_svc.sign_count_is_fresh(0, 5) is True
        assert auth_svc.sign_count_is_fresh(5, 6) is True

    def test_stale_counter_fails(self) -> None:
        assert auth_svc.sign_count_is_fresh(5, 5) is False
        assert auth_svc.sign_count_is_fresh(5, 4) is False


class TestConfig:
    def test_rp_id_defaults_to_localhost(self, monkeypatch) -> None:
        monkeypatch.delenv("VEILDROP_WEBAUTHN_RP_ID", raising=False)
        assert Settings().webauthn_rp_id == "localhost"


class TestLoginOptions:
    async def test_options_are_public_and_challenge_stored(self, client, monkeypatch) -> None:
        created = {}

        async def fake_create(challenge, purpose, investigator_id=None):
            created["challenge"] = challenge
            created["purpose"] = purpose

        monkeypatch.setattr(auth_svc, "create_webauthn_challenge", fake_create)
        resp = await client.post("/api/v1/investigator/auth/passkey/login/options")
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert body["rpId"] == get_settings().webauthn_rp_id
        assert body["allowCredentials"] == []
        assert created["purpose"] == "login"
        assert created["challenge"]


class TestLoginVerify:
    async def test_success_creates_session_and_updates_count(self, client, monkeypatch) -> None:
        seen = {}

        async def fake_consume(challenge, purpose, investigator_id=None):
            seen["consumed_challenge"] = challenge
            return challenge

        async def fake_get(credential_id):
            seen["lookup"] = credential_id
            return _stored(sign_count=3)

        async def fake_update(credential_id, sign_count):
            seen["updated"] = (credential_id, sign_count)

        async def fake_create_session(investigator_id):
            seen["session_for"] = investigator_id
            return {"session_token": "tok-1", "session_id": "s1", "expires_at": "2099-01-01T00:00:00Z"}

        async def fake_get_investigator(investigator_id):
            return {
                "investigator_id": investigator_id,
                "username": "alice",
                "role": "investigator",
                "active": True,
            }

        def fake_verify(**kwargs):
            seen["verify_public_key"] = kwargs["credential_public_key"]
            seen["verify_current"] = kwargs["credential_current_sign_count"]
            return SimpleNamespace(new_sign_count=4, credential_id=b"cred-1")

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        monkeypatch.setattr(auth_svc, "update_webauthn_sign_count", fake_update)
        monkeypatch.setattr(auth_svc, "create_session", fake_create_session)
        monkeypatch.setattr(auth_svc, "get_investigator", fake_get_investigator)
        monkeypatch.setattr(webauthn, "verify_authentication_response", fake_verify)

        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": _credential()},
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        # The token travels only in the HttpOnly cookie, never in the body.
        assert "session_token" not in body
        assert "tok-1" not in resp.text
        assert "veildrop_session=tok-1" in resp.headers.get("set-cookie", "")
        assert body["investigator_id"] == INV
        assert body["username"] == "alice"
        assert seen["lookup"] == b"cred-1"
        assert seen["verify_public_key"] == b"stored-public-key"
        assert seen["verify_current"] == 3
        assert seen["updated"] == (b"cred-1", 4)

    async def test_demo_account_cannot_sign_in_with_a_passkey(self, client, monkeypatch) -> None:
        """A demo viewer uses the published credentials only, never a passkey."""
        calls: dict[str, object] = {}

        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        async def fake_get(credential_id):
            return _stored(sign_count=3)

        async def fake_get_investigator(investigator_id):
            return {
                "investigator_id": investigator_id,
                "username": "livecheck",
                "role": "investigator",
                "active": True,
                "is_demo": True,
            }

        async def fake_create_session(investigator_id):
            calls["session"] = investigator_id
            return {"session_token": "tok-demo", "session_id": "s9", "expires_at": "2099-01-01T00:00:00Z"}

        async def fake_update(credential_id, sign_count):
            calls["updated"] = (credential_id, sign_count)

        def fake_verify(**kwargs):
            return SimpleNamespace(new_sign_count=4, credential_id=b"cred-1")

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        monkeypatch.setattr(auth_svc, "get_investigator", fake_get_investigator)
        monkeypatch.setattr(auth_svc, "create_session", fake_create_session)
        monkeypatch.setattr(auth_svc, "update_webauthn_sign_count", fake_update)
        monkeypatch.setattr(webauthn, "verify_authentication_response", fake_verify)

        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": _credential()},
        )
        assert resp.status_code == 401, resp.text
        assert "session_token" not in resp.text
        assert "veildrop_session" not in resp.headers.get("set-cookie", "")
        assert calls == {}

    async def test_unknown_credential_rejected(self, client, monkeypatch) -> None:
        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        async def fake_get(credential_id):
            return None

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": _credential()},
        )
        assert resp.status_code == 401

    async def test_malformed_credential_id_is_rejected_without_500(self, client, monkeypatch) -> None:
        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        lookup = AsyncMock()
        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", lookup)
        credential = _credential()
        credential["id"] = ["a"]
        credential["rawId"] = ["a"]
        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": credential},
        )
        assert resp.status_code == 401
        lookup.assert_not_called()

    async def test_consumed_challenge_cannot_be_reused(self, client, monkeypatch) -> None:
        async def fake_consume(challenge, purpose, investigator_id=None):
            return None

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": _credential()},
        )
        assert resp.status_code == 401

    async def test_stale_sign_count_rejected(self, client, monkeypatch) -> None:
        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        async def fake_get(credential_id):
            return _stored(sign_count=7)

        def fake_verify(**kwargs):
            return SimpleNamespace(new_sign_count=7, credential_id=b"cred-1")

        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        monkeypatch.setattr(webauthn, "verify_authentication_response", fake_verify)
        resp = await client.post(
            "/api/v1/investigator/auth/passkey/login/verify",
            json={"credential": _credential()},
        )
        assert resp.status_code == 401


class TestRegister:
    async def test_options_need_session(self, client) -> None:
        resp = await client.post("/api/v1/investigator/auth/passkey/register/options")
        assert resp.status_code == 401

    async def test_options_with_session(self, client, monkeypatch) -> None:
        _session_override()
        try:

            async def fake_list(investigator_id):
                return []

            async def fake_create(challenge, purpose, investigator_id=None):
                assert investigator_id == INV
                assert purpose == "register"

            monkeypatch.setattr(auth_svc, "list_webauthn_credentials", fake_list)
            monkeypatch.setattr(auth_svc, "create_webauthn_challenge", fake_create)
            resp = await client.post("/api/v1/investigator/auth/passkey/register/options")
            assert resp.status_code == 200, resp.text
            body = resp.json()
            assert body["rp"]["id"] == get_settings().webauthn_rp_id
            assert body["user"]["name"] == "alice"
            assert body["challenge"]
        finally:
            app.dependency_overrides.clear()

    async def test_verify_stores_credential(self, client, monkeypatch) -> None:
        _session_override()
        stored_args = {}

        async def fake_consume(challenge, purpose, investigator_id=None):
            assert investigator_id == INV
            return challenge

        async def fake_get(credential_id):
            return None

        async def fake_store(investigator_id, credential_id, public_key, credential_type, transports=None):
            stored_args.update(
                investigator_id=investigator_id,
                credential_id=credential_id,
                public_key=public_key,
                credential_type=credential_type,
            )

        def fake_verify(**kwargs):
            return SimpleNamespace(
                credential_id=b"cred-1",
                credential_public_key=b"new-public-key",
                credential_type=SimpleNamespace(value="public-key"),
            )

        try:
            monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
            monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
            monkeypatch.setattr(auth_svc, "store_webauthn_credential", fake_store)
            monkeypatch.setattr(webauthn, "verify_registration_response", fake_verify)
            resp = await client.post(
                "/api/v1/investigator/auth/passkey/register/verify",
                json={"credential": _credential()},
            )
            assert resp.status_code == 200, resp.text
            assert stored_args == {
                "investigator_id": INV,
                "credential_id": b"cred-1",
                "public_key": b"new-public-key",
                "credential_type": "public-key",
            }
        finally:
            app.dependency_overrides.clear()

    async def test_verify_rejects_credential_owned_by_another_user(self, client, monkeypatch) -> None:
        _session_override()

        async def fake_consume(challenge, purpose, investigator_id=None):
            return challenge

        async def fake_get(credential_id):
            return _stored(investigator_id=OTHER)

        store = AsyncMock()
        monkeypatch.setattr(auth_svc, "consume_webauthn_challenge", fake_consume)
        monkeypatch.setattr(auth_svc, "get_webauthn_credential", fake_get)
        monkeypatch.setattr(auth_svc, "store_webauthn_credential", store)
        monkeypatch.setattr(
            webauthn,
            "verify_registration_response",
            lambda **kwargs: SimpleNamespace(
                credential_id=b"cred-1",
                credential_public_key=b"pk",
                credential_type=SimpleNamespace(value="public-key"),
            ),
        )
        try:
            resp = await client.post(
                "/api/v1/investigator/auth/passkey/register/verify",
                json={"credential": _credential()},
            )
            assert resp.status_code == 400
            store.assert_not_called()
        finally:
            app.dependency_overrides.clear()
