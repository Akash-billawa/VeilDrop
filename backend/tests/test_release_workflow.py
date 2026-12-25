"""The release workflow only runs for version tags and publishes what it promises."""

from __future__ import annotations

import pathlib
import re

import yaml

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
RELEASE = REPO_ROOT / ".github" / "workflows" / "release.yml"
IMAGE = "ghcr.io/akash-billawa/veildrop"
SOURCE_URL = "https://github.com/Akash-billawa/VeilDrop"


def _config() -> dict:
    return yaml.safe_load(RELEASE.read_text(encoding="utf-8"))


def _on(config: dict) -> dict:
    # YAML 1.1 loads the bare key "on" as the boolean True.
    return config.get("on") or config.get(True) or {}


def _steps(job: str) -> list:
    return list(_config()["jobs"][job]["steps"])


def _runs(job: str) -> str:
    return "\n".join(str(step.get("run", "")) for step in _steps(job))


class TestTriggerAndPermissions:
    def test_runs_only_for_v_prefixed_tag_pushes(self) -> None:
        triggers = _on(_config())
        assert set(triggers) == {"push"}, "release must not run on branches or pull requests"
        assert triggers["push"] == {"tags": ["v*"]}

    def test_default_token_permissions_are_read_only(self) -> None:
        assert _config()["permissions"] == {"contents": "read"}

    def test_only_the_image_job_can_write_packages(self) -> None:
        jobs = _config()["jobs"]
        assert jobs["image"]["permissions"] == {"contents": "read", "packages": "write"}
        for name, job in jobs.items():
            if name == "image":
                continue
            assert "packages" not in (job.get("permissions") or {}), f"job {name} must not write packages"

    def test_only_the_release_job_can_write_contents(self) -> None:
        jobs = _config()["jobs"]
        assert jobs["release"]["permissions"] == {"contents": "write"}
        for name, job in jobs.items():
            if name == "release":
                continue
            perms = job.get("permissions") or {}
            assert perms.get("contents", "read") == "read", f"job {name} must not write contents"

    def test_version_and_tests_jobs_inherit_the_read_only_default(self) -> None:
        jobs = _config()["jobs"]
        assert "permissions" not in jobs["version"]
        assert "permissions" not in jobs["tests"]

    def test_depends_on_no_other_secret_than_the_token(self) -> None:
        text = RELEASE.read_text(encoding="utf-8")
        assert "workflow_dispatch" not in text
        used = set(re.findall(r"secrets\.([A-Za-z0-9_]+)", text))
        assert used == {"GITHUB_TOKEN"}, f"release must not depend on other secrets: {sorted(used)}"


class TestVersionGate:
    def test_tag_must_equal_the_app_version(self) -> None:
        run = _runs("version")
        assert "backend/app/__init__.py" in run
        assert "backend/pyproject.toml" in run
        assert "GITHUB_REF_NAME" in run
        assert "tag {tag} does not match app version" in run
        assert "sys.exit" in run

    def test_every_later_job_needs_the_version_gate(self) -> None:
        jobs = _config()["jobs"]
        assert jobs["tests"]["needs"] == "version"
        assert set(jobs["image"]["needs"]) == {"version", "tests"}
        assert jobs["release"]["needs"] == "image"


class TestTestsRunBeforePublishing:
    def test_backend_suite_runs(self) -> None:
        run = _runs("tests")
        for needle in (
            "pip install -r backend/requirements-dev.txt",
            "ruff check .",
            "ruff format --check .",
            "mypy app",
            "bandit -r app",
            "pip-audit -r backend/requirements.txt",
            "python -m pytest -q",
        ):
            assert needle in run, needle
        services = _config()["jobs"]["tests"]["services"]
        assert services["postgres"]["image"] == "postgres:16"

    def test_frontend_checks_run(self) -> None:
        run = _runs("tests")
        for needle in (
            "node --check",
            "npm ci --prefix frontend",
            "node scripts/build-frontend.cjs",
            "git diff --exit-code",
            "node frontend/tests/crypto.test.cjs",
            "node frontend/tests/receipt-verify.test.cjs",
            "node frontend/tests/wcag-audit.cjs",
            "node scripts/refresh-sri.cjs --check",
        ):
            assert needle in run, needle


class TestImage:
    def test_pushes_version_and_latest_to_ghcr(self) -> None:
        text = RELEASE.read_text(encoding="utf-8")
        assert IMAGE in text
        run = _runs("image")
        assert 'VERSION="${GITHUB_REF_NAME#v}"' in run
        assert '"$IMAGE_NAME:$VERSION"' in run
        assert '"$IMAGE_NAME:latest"' in run
        assert "docker login ghcr.io" in run
        assert "docker push" in run

    def test_image_carries_the_oci_source_label(self) -> None:
        run = _runs("image")
        assert SOURCE_URL in run
        assert "org.opencontainers.image.source=" in run


class TestReleaseNotes:
    def test_release_notes_come_from_the_changelog(self) -> None:
        run = _runs("release")
        assert "CHANGELOG.md" in run
        assert "gh release create" in run
        assert "--notes-file" in run
        assert "GH_TOKEN" in str(_steps("release"))
