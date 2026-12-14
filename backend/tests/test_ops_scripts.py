"""Operations scripts must at least parse, and must stay executable."""

from __future__ import annotations

import os
import pathlib
import shutil
import subprocess

import pytest

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
SCRIPTS = REPO_ROOT / "scripts"

BASH_SCRIPTS = sorted(SCRIPTS.glob("*.sh"))
PS_SCRIPTS = sorted(SCRIPTS.glob("*.ps1"))


def _bash() -> str | None:
    """Git Bash on Windows: C:\\Windows\\System32\\bash.exe is WSL and cannot
    read C:/ paths, so prefer the Git installation explicitly."""
    if os.name != "nt":
        return shutil.which("bash")
    for candidate in (
        r"C:\Program Files\Git\bin\bash.exe",
        r"C:\Program Files\Git\usr\bin\bash.exe",
        r"C:\Program Files (x86)\Git\bin\bash.exe",
    ):
        if pathlib.Path(candidate).exists():
            return candidate
    return shutil.which("bash")


BASH = _bash()


@pytest.mark.skipif(BASH is None, reason="bash not available")
@pytest.mark.parametrize("script", BASH_SCRIPTS, ids=lambda p: p.name)
def test_bash_syntax(script: pathlib.Path) -> None:
    # bash on Windows rejects backslash paths (it reads them as escapes).
    # noqa: S603 - BASH is a fixed interpreter path and the argument is a repo file
    result = subprocess.run([BASH, "-n", script.as_posix()], capture_output=True, text=True)  # noqa: S603
    assert result.returncode == 0, f"{script.name}: {result.stderr}"


def test_documented_linux_scripts_exist() -> None:
    names = {path.name for path in BASH_SCRIPTS}
    for required in (
        "backup.sh",
        "restore.sh",
        "replica.sh",
        "promote.sh",
        "replication-check.sh",
        "verify-restore.sh",
    ):
        assert required in names, f"missing scripts/{required}"


def test_scripts_start_with_a_shebang() -> None:
    for script in BASH_SCRIPTS:
        first = script.read_text(encoding="utf-8").splitlines()[0]
        assert first.startswith("#!/usr/bin/env bash"), f"{script.name} has no bash shebang"
