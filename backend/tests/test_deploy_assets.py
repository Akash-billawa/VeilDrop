"""Deployment assets must exist and stay wired together."""

from __future__ import annotations

import pathlib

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
        assert "/ready" in text, "healthcheck must use readiness, not liveness"
        assert '"uvicorn"' in text and '"app.main:app"' in text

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
