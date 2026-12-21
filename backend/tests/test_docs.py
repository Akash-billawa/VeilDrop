"""Documents must not drift back into claims the code does not keep."""

from __future__ import annotations

import pathlib
import re

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]

README = REPO_ROOT / "README.md"
LICENSE = REPO_ROOT / "LICENSE"
OPS = REPO_ROOT / "docs" / "ops.md"
ARCH = REPO_ROOT / "ARCHITECTURE.md"
ROADMAP = REPO_ROOT / "ROADMAP.md"


class TestLicence:
    def test_readme_and_licence_file_agree(self) -> None:
        assert LICENSE.read_text(encoding="utf-8").startswith("MIT License")
        readme = README.read_text(encoding="utf-8")
        assert "MIT" in readme, "README must name the licence the LICENSE file uses"
        assert "All rights reserved" not in readme, "README contradicts the MIT licence"


class TestPasskeyClaim:
    def test_architecture_marks_webauthn_as_shipped_with_device_ceremony_pending(self) -> None:
        text = ARCH.read_text(encoding="utf-8").lower()
        assert "webauthn / passkeys (shipped" in text, (
            "ARCHITECTURE must mark WebAuthn as shipped now that routes exist"
        )
        assert "real-device ceremony" in text, "ARCHITECTURE must keep the device ceremony open"
        assert "(not implemented)" not in text, "ARCHITECTURE still calls WebAuthn not implemented"

    def test_roadmap_marks_webauthn_device_ceremony_as_open(self) -> None:
        text = ROADMAP.read_text(encoding="utf-8").lower()
        assert "webauthn / passkeys" in text
        assert "real-device ceremony" in text and "own device" in text, "ROADMAP must keep the device ceremony open"
        assert "routes are not built" not in text, "ROADMAP still says passkey routes are not built"

    def test_public_site_makes_no_passkey_claim(self) -> None:
        site = (REPO_ROOT / "frontend" / "js-src" / "site.js").read_text(encoding="utf-8").lower()
        assert "passkey" not in site and "webauthn" not in site


class TestAdminBootstrapUrl:
    def test_bootstrap_points_at_a_route_the_router_serves(self) -> None:
        """A fresh install follows this line; a wrong hash sends the admin nowhere."""
        router = (REPO_ROOT / "frontend" / "js-src" / "main.js").read_text(encoding="utf-8")
        assert '"/investigator/login"' in router
        for path in (REPO_ROOT / "README.md", REPO_ROOT / "scripts" / "create_admin.py"):
            text = path.read_text(encoding="utf-8")
            assert "investigator-login" not in text, f"{path.name} names a route that does not exist"
            assert "#/investigator/login" in text, f"{path.name} must name the login route"


class TestChangelog:
    def test_covers_the_version_the_app_reports(self) -> None:
        from app import __version__

        text = (REPO_ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
        assert f"## {__version__}" in text, f"CHANGELOG has no entry for {__version__}"


class TestDocFileReferences:
    """A doc must not point at a repo path that does not exist."""

    DOCS = (README, ROADMAP, ARCH, REPO_ROOT / "frontend" / "README.md")
    PREFIXES = ("scripts/", "frontend/", "deploy/", "docs/", ".github/", "backend/")

    def test_backticked_paths_exist(self) -> None:
        missing = []
        for doc in self.DOCS:
            text = doc.read_text(encoding="utf-8")
            for token in re.findall(r"`([^`\s]+)`", text):
                if not token.startswith(self.PREFIXES):
                    continue
                if any(ch in token for ch in "*<>"):
                    continue
                if token.endswith(".env"):
                    continue
                if not (REPO_ROOT / token).exists():
                    missing.append(f"{doc.name}: {token}")
        assert not missing, "docs name paths that do not exist: " + ", ".join(missing)

    def test_no_doc_names_the_deleted_demo_data(self) -> None:
        for doc in self.DOCS:
            text = doc.read_text(encoding="utf-8")
            assert "mock-data.js" not in text, f"{doc.name} still names the deleted demo data file"
        site = (REPO_ROOT / "frontend" / "js-src" / "site.js").read_text(encoding="utf-8")
        assert "mock-data" not in site


class TestSessionDecision:
    def test_ops_documents_token_storage_and_its_risk(self) -> None:
        text = OPS.read_text(encoding="utf-8")
        assert "sessionStorage" in text
        assert "CSRF" in text
