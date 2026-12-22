from __future__ import annotations

import base64
import hashlib
import json
import pathlib
import re

import pytest

FRONTEND_DIR = pathlib.Path(__file__).resolve().parents[2] / "frontend"
INDEX_HTML = FRONTEND_DIR / "index.html"
MANIFEST = FRONTEND_DIR / "assets-manifest.json"

_TAG_RE = re.compile(r"<(link|script)\b(?P<tag>[^>]*)>")
_ATTR_RE = re.compile(r'\b(?P<name>href|src|integrity|crossorigin)="(?P<value>[^"]*)"')


def _sha384_b64(data: bytes) -> str:
    return base64.b64encode(hashlib.sha384(data).digest()).decode("ascii")


def _assets() -> dict[str, dict]:
    if not INDEX_HTML.exists():
        pytest.skip("frontend/index.html not found")
    html = INDEX_HTML.read_text(encoding="utf-8")
    assets: dict[str, dict] = {}
    for tag_match in _TAG_RE.finditer(html):
        attrs = dict(_ATTR_RE.findall(tag_match.group("tag")))
        path = attrs.get("href") or attrs.get("src")
        if not path:
            continue
        if not (path.startswith("css/") or path.startswith("js/")):
            continue
        assets[path.split("?")[0]] = {
            "integrity": attrs.get("integrity"),
            "crossorigin": attrs.get("crossorigin"),
        }
    return assets


def _manifest() -> dict:
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def _bytes_for_hash(path: pathlib.Path) -> bytes:
    raw = path.read_bytes()
    if path.suffix not in (".js", ".css", ".html"):
        return raw
    return raw.replace(bytes([13, 10]), bytes([10])).replace(bytes([13]), bytes([10]))


def _shipped_files() -> set[str]:
    shipped: set[str] = set()
    for folder, suffixes in (
        ("js", {".js"}),
        ("css", {".css"}),
        ("fonts", {".woff2"}),
        ("img", {".png"}),
    ):
        root = FRONTEND_DIR / folder
        if not root.is_dir():
            continue
        for path in root.rglob("*"):
            if path.is_file() and path.suffix in suffixes:
                shipped.add(path.relative_to(FRONTEND_DIR).as_posix())
    return shipped


class TestSRI:
    """Entry assets carry SRI in index.html; every shipped file is recorded in the build manifest."""

    def test_all_local_assets_have_sri(self):
        assets = _assets()
        assert assets, "no self-hosted css/js assets found in index.html"
        missing = [p for p, a in assets.items() if not a["integrity"]]
        assert not missing, f"assets missing SRI integrity: {missing}"

    def test_all_local_assets_have_crossorigin(self):
        assets = _assets()
        missing = [p for p, a in assets.items() if a["crossorigin"] != "anonymous"]
        assert not missing, f"assets missing crossorigin=anonymous: {missing}"

    def test_hashes_match_file_content(self):
        for path, attrs in _assets().items():
            fpath = FRONTEND_DIR / path
            assert fpath.is_file(), f"referenced asset does not exist: {path}"
            expected = "sha384-" + _sha384_b64(_bytes_for_hash(fpath))
            assert attrs["integrity"] == expected, f"SRI hash mismatch for {path}"

    def test_index_references_the_built_entry_and_styles(self):
        manifest = _manifest()
        referenced = set(_assets())
        expected = set(manifest["styles"]) | {manifest["entry"]["app"]}
        assert referenced == expected, (
            f"index.html assets {sorted(referenced)} != built entry/styles {sorted(expected)}"
        )
        for route in manifest["routes"].values():
            assert route not in referenced, "route bundles must not load with the landing page"

    def test_manifest_records_every_shipped_file(self):
        manifest = _manifest()
        files = set(manifest["files"])
        shipped = _shipped_files()
        assert shipped == files, (
            "shipped assets and manifest differ: "
            f"on disk only={sorted(shipped - files)}, manifest only={sorted(files - shipped)}"
        )
        for route in manifest["routes"].values():
            assert route in files, f"route bundle missing from manifest: {route}"
        assert manifest["entry"]["app"] in files

    def test_manifest_hashes_match_file_content(self):
        for path, expected in _manifest()["files"].items():
            fpath = FRONTEND_DIR / path
            assert fpath.is_file(), f"manifest asset does not exist: {path}"
            actual = "sha384-" + _sha384_b64(_bytes_for_hash(fpath))
            assert actual == expected, f"manifest hash mismatch for {path}"
