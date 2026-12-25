"""Deployment assets must exist and stay wired together."""

from __future__ import annotations

import pathlib
import re

import yaml

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
DOCKERFILE = REPO_ROOT / "Dockerfile"
COMPOSE = REPO_ROOT / "docker-compose.yml"
CADDYFILE = REPO_ROOT / "deploy" / "Caddyfile"
UNIT = REPO_ROOT / "deploy" / "veildrop.service"
PROM = REPO_ROOT / "deploy" / "prometheus" / "prometheus.yml"
RULES = REPO_ROOT / "deploy" / "prometheus" / "alerting.rules.yml"


def _compose() -> dict:
    return yaml.safe_load(COMPOSE.read_text(encoding="utf-8"))


class TestContainer:
    def test_image_runs_as_non_root_and_checks_readiness(self) -> None:
        text = DOCKERFILE.read_text(encoding="utf-8")
        assert "USER veildrop" in text
        assert "usermod -a -G 1000 veildrop" in text, "app user must be in group 1000 to read Render secret files"
        assert "/ready" in text, "healthcheck must use readiness, not liveness"
        assert "uvicorn" in text and "app.main:app" in text

    def test_app_server_does_not_trust_proxy_headers_itself(self) -> None:
        """uvicorn --proxy-headers rewrites request.client from any local peer,
        which bypasses VEILDROP_TRUST_PROXY; the app reads the header itself."""
        for path in (DOCKERFILE, UNIT):
            text = path.read_text(encoding="utf-8")
            assert "--no-proxy-headers" in text, f"{path.name} must disable uvicorn proxy headers"
            assert " --proxy-headers" not in text.replace("--no-proxy-headers", ""), path.name

    def test_compose_publishes_the_app_on_loopback_only(self) -> None:
        ports = _compose()["services"]["app"]["ports"]
        assert all(str(p).startswith("127.0.0.1:") for p in ports), ports

    def test_compose_wires_app_to_a_healthy_database(self) -> None:
        services = _compose()["services"]
        assert {"db", "app"} <= set(services)
        assert services["app"]["depends_on"]["db"]["condition"] == "service_healthy"
        assert "POSTGRES_PASSWORD" in str(services["db"]["environment"])

    def test_compose_keeps_data_and_keys_on_volumes(self) -> None:
        services = _compose()["services"]
        app_volumes = str(services["app"]["volumes"])
        assert "/app/data" in app_volumes
        assert "/app/config" in app_volumes, "receipt keys must survive a redeploy"

    def test_docs_are_off_in_the_container(self) -> None:
        services = _compose()["services"]
        assert services["app"]["environment"]["VEILDROP_DOCS_ENABLED"] == "0"

    def test_single_worker_is_pinned_and_documented(self) -> None:
        """Metrics are per process: no deploy asset may start more than one worker."""
        for path in (DOCKERFILE, UNIT):
            text = path.read_text(encoding="utf-8")
            for match in re.finditer(r"--workers[\"\s,]+(\d+)", text):
                assert match.group(1) == "1", f"{path.name} starts {match.group(1)} workers"
        services = _compose()["services"]
        assert "command" not in services["app"], "compose must not override the single-worker command"
        ops = (REPO_ROOT / "docs" / "ops.md").read_text(encoding="utf-8")
        assert "one worker" in ops.lower()


class TestProxyAndService:
    def test_caddy_terminates_tls(self) -> None:
        text = CADDYFILE.read_text(encoding="utf-8")
        assert "reverse_proxy app:8000" in text
        assert "Strict-Transport-Security" in text

    def test_systemd_unit_restarts_and_stops_cleanly(self) -> None:
        text = UNIT.read_text(encoding="utf-8")
        assert "Restart=on-failure" in text
        assert "KillSignal=SIGTERM" in text
        assert "EnvironmentFile=/opt/veildrop/backend/.env" in text
        assert "ReadWritePaths=/opt/veildrop/backend/data" in text


class TestCIRehearsals:
    """The deploy paths are rehearsed in CI on a Linux host with Docker."""

    CI = REPO_ROOT / ".github" / "workflows" / "ci.yml"

    def _runs(self, job: str) -> str:
        config = yaml.safe_load(self.CI.read_text(encoding="utf-8"))
        steps = config["jobs"][job]["steps"]
        return "\n".join(str(step.get("run", "")) for step in steps)

    def test_ci_starts_the_compose_stack_and_rolls_back(self) -> None:
        steps = self._runs("container")
        assert "docker compose up -d --build" in steps
        assert "create_admin.py" in steps
        assert "--no-build" in steps, "rollback step must reuse the previous tag"
        assert "--profile tls" in steps, "the TLS profile must be started and checked"

    def test_ci_runs_the_systemd_unit_on_linux(self) -> None:
        steps = self._runs("systemd")
        assert "deploy/veildrop.service" in steps
        assert "systemctl stop veildrop" in steps

    def test_startup_log_uses_the_package_version(self) -> None:
        main = (REPO_ROOT / "backend" / "app" / "main.py").read_text(encoding="utf-8")
        line = next(line for line in main.splitlines() if "Starting VeilDrop" in line)
        assert "__version__" in line, "startup log must report the same version as /health"


class TestMonitoring:
    def test_prometheus_loads_the_shipped_rules(self) -> None:
        config = yaml.safe_load(PROM.read_text(encoding="utf-8"))
        assert any("alerting.rules.yml" in path for path in config["rule_files"])
        scrape = config["scrape_configs"][0]
        assert scrape["metrics_path"] == "/metrics"
        assert scrape["authorization"]["credentials_file"].endswith("metrics-token")

    def test_rules_file_parses(self) -> None:
        parsed = yaml.safe_load(RULES.read_text(encoding="utf-8"))
        assert parsed["groups"], "alerting rules file has no groups"


class TestRenderBlueprint:
    """render.yaml provisions the free demo tier only (see its header)."""

    RENDER = REPO_ROOT / "render.yaml"

    def _config(self) -> dict:
        return yaml.safe_load(self.RENDER.read_text(encoding="utf-8"))

    def test_free_demo_web_service(self) -> None:
        services = self._config()["services"]
        assert len(services) == 1
        svc = services[0]
        assert svc["type"] == "web"
        assert svc["runtime"] == "docker"
        assert svc["plan"] == "free"
        assert svc["healthCheckPath"] == "/ready"

    def test_database_is_linked_and_secrets_are_generated(self) -> None:
        env = {v["key"]: v for v in self._config()["services"][0]["envVars"]}
        assert env["VEILDROP_DATABASE_URL"]["fromDatabase"]["name"] == "veildrop-demo-db"
        assert env["VEILDROP_SESSION_SECRET"]["generateValue"] is True
        assert env["VEILDROP_TRUST_PROXY"]["value"] == "1"
        assert env["VEILDROP_DOCS_ENABLED"]["value"] == "0"
        dbs = self._config()["databases"]
        assert dbs[0]["name"] == "veildrop-demo-db"
        assert dbs[0]["plan"] == "free"

    def test_docker_port_follows_render_port_env(self) -> None:
        text = DOCKERFILE.read_text(encoding="utf-8")
        assert "${PORT:-8000}" in text
        assert "--no-proxy-headers" in text


class TestImageSecrets:
    """The published image carries code and assets, never credentials."""

    ALLOWED_COPY_SOURCES = {
        "backend/requirements.txt",
        "backend/app",
        "backend/migrations",
        "frontend",
        "scripts/create_admin.py",
    }

    def _copy_sources(self) -> set[str]:
        sources: set[str] = set()
        for line in DOCKERFILE.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped.upper().startswith("COPY "):
                continue
            parts = stripped.split()
            sources.update(part for part in parts[1:-1])
        return sources

    def test_dockerfile_copies_only_the_allowlist(self) -> None:
        sources = self._copy_sources()
        assert sources <= self.ALLOWED_COPY_SOURCES, sources - self.ALLOWED_COPY_SOURCES

    def test_dockerfile_never_copies_the_build_context_root(self) -> None:
        for line in DOCKERFILE.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            assert not stripped.upper().startswith("ADD "), "use COPY, not ADD"
            if stripped.upper().startswith("COPY "):
                assert stripped.split()[-1] != ".", "COPY must name explicit paths"
                assert " .." not in stripped and stripped.split()[1] != ".."

    def test_dockerignore_excludes_env_keys_and_tests(self) -> None:
        entries = {
            line.strip()
            for line in (REPO_ROOT / ".dockerignore").read_text(encoding="utf-8").splitlines()
            if line.strip() and not line.startswith("#")
        }
        required = {
            ".env",
            ".env.*",
            "backend/config",
            "backend/data",
            "backend/tests",
            "frontend/tests",
            "*.pem",
            "*.key",
        }
        assert required <= entries, required - entries

    def test_image_bakes_no_secret_values(self) -> None:
        text = DOCKERFILE.read_text(encoding="utf-8")
        assert "ARG " not in text, "the image must take no build arguments"
        env_lines = [line for line in text.splitlines() if line.strip().startswith(("ENV ", "LABEL "))]
        for line in env_lines:
            upper = line.upper()
            for word in ("SECRET", "PASSWORD", "TOKEN"):
                assert word not in upper, f"{word} must not be baked into the image: {line}"
