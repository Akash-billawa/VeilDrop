"""The browser must not trust keys the server hands it in the same response.

Two anchors are pinned in frontend/js-src/trust-anchor.js at build time:

  * orgRootPublicKeyHex  -- verifies investigator recipient keys
  * receiptEd25519PublicKeyHex / receiptMldsa65PublicKeyHex -- verify receipts

A compromised server would otherwise serve its own root, sign its own
investigator keys, and every reporter would seal to them. These tests fail if
the pinned anchor drifts from what the server actually signs with, or if the
client goes back to trusting the response.
"""

from __future__ import annotations

import pathlib
import re

import pytest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
ANCHOR_JS = REPO_ROOT / "frontend" / "js-src" / "trust-anchor.js"
REPORTER_JS = REPO_ROOT / "frontend" / "js-src" / "reporter.js"
INVESTIGATOR_JS = REPO_ROOT / "frontend" / "js-src" / "investigator.js"


def _provisioned_keys() -> tuple[bool, bool]:
    """Whether this checkout holds the deployment keys that the anchors pin.

    CI has no private keys (they are gitignored), so the server generates fresh
    ones on first use. Those cannot match the committed anchors, so the
    comparisons below only run where the real key files exist.
    """
    from app.config import get_settings
    from app.services import receipt as receipt_svc
    from app.services import recipient_keys as rk_svc

    settings = get_settings()
    root_exists = rk_svc._root_path().exists()
    receipt_sk = receipt_svc._resolve(settings.receipt_key_path)
    receipt_pq_sk, _ = receipt_svc._pq_paths()
    return root_exists, receipt_sk.exists() and receipt_pq_sk.exists()


ROOT_KEY_PROVISIONED, RECEIPT_KEYS_PROVISIONED = _provisioned_keys()


def _anchor() -> dict:
    text = ANCHOR_JS.read_text(encoding="utf-8")
    out = {}
    for key in ("orgRootPublicKeyHex", "receiptEd25519PublicKeyHex", "receiptMldsa65PublicKeyHex"):
        m = re.search(rf'{key}:\s*"([0-9a-fA-F]*)"', text)
        assert m, f"trust-anchor.js is missing {key}"
        out[key] = m.group(1)
    return out


class TestTrustAnchorIsPinned:
    def test_anchor_file_exists_and_is_populated(self):
        assert ANCHOR_JS.is_file(), "trust-anchor.js must be generated and committed"
        anchor = _anchor()
        assert len(anchor["orgRootPublicKeyHex"]) == 1952 * 2
        assert len(anchor["receiptEd25519PublicKeyHex"]) == 32 * 2
        assert len(anchor["receiptMldsa65PublicKeyHex"]) == 1952 * 2

    @pytest.mark.skipif(
        not ROOT_KEY_PROVISIONED,
        reason="Deployment org root key is not present in this checkout",
    )
    def test_anchor_matches_the_server_root(self):
        """The pinned root must be the root the server actually signs with."""
        from app.services import recipient_keys as rk_svc

        anchor = _anchor()
        assert anchor["orgRootPublicKeyHex"] == rk_svc.root_public_key_hex()

    @pytest.mark.skipif(
        not RECEIPT_KEYS_PROVISIONED,
        reason="Deployment receipt keys are not present in this checkout",
    )
    def test_anchor_matches_the_receipt_signing_key(self):
        from app.services import receipt as receipt_svc

        anchor = _anchor()
        _ed_sk, ed_pk, _pq_seed, pq_pk = receipt_svc.load_signing_key()
        assert anchor["receiptEd25519PublicKeyHex"] == ed_pk.hex()
        assert anchor["receiptMldsa65PublicKeyHex"] == pq_pk.hex()


class TestClientUsesThePinnedAnchor:
    def test_reporter_does_not_trust_the_response_root(self):
        src = REPORTER_JS.read_text(encoding="utf-8")
        assert "VeilTrustAnchor" in src, "reporter must read the pinned anchor"
        assert "orgRootPublicKeyHex" in src
        # The old code took the root straight from the response.
        assert "const rootPub = res.root_public_key ?" not in src

    def test_investigator_does_not_trust_the_response_root(self):
        src = INVESTIGATOR_JS.read_text(encoding="utf-8")
        assert "VeilTrustAnchor" in src
        assert "orgRootPublicKeyHex" in src
        assert "const rootPub = C.hexToBytes(kr.root_public_key);" not in src

    def test_receipt_badge_is_not_hardcoded_verified(self):
        src = REPORTER_JS.read_text(encoding="utf-8")
        assert "verifyReceipt(" in src, "receipt must be verified before showing Verified"
        assert "verifyHybridReceipt" in src
        # A receipt that fails must not render the verified badge.
        assert 'receiptState === "verified"' in src


class TestServerRefusesAnUnpinnedRoot:
    def test_mismatched_pin_raises(self, monkeypatch):
        from app.config import get_settings
        from app.services import recipient_keys as rk_svc

        monkeypatch.setenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", "00" * 1952)
        get_settings.cache_clear()
        rk_svc.reset_root_key_cache()
        try:
            with pytest.raises(RuntimeError, match="VEILDROP_ORG_ROOT_PUBLIC_KEY"):
                rk_svc.load_root_key()
        finally:
            monkeypatch.delenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", raising=False)
            get_settings.cache_clear()
            rk_svc.reset_root_key_cache()

    def test_matching_pin_loads(self, monkeypatch):
        from app.config import get_settings
        from app.services import recipient_keys as rk_svc

        # Read the real root first, with no pin in force.
        monkeypatch.delenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", raising=False)
        get_settings.cache_clear()
        rk_svc.reset_root_key_cache()
        real = rk_svc.root_public_key_hex()

        monkeypatch.setenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", real)
        get_settings.cache_clear()
        rk_svc.reset_root_key_cache()
        try:
            assert rk_svc.root_public_key_hex() == real
        finally:
            monkeypatch.delenv("VEILDROP_ORG_ROOT_PUBLIC_KEY", raising=False)
            get_settings.cache_clear()
            rk_svc.reset_root_key_cache()
