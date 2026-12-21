from __future__ import annotations

from typing import Any


def is_storable_text(value: str) -> bool:
    """Return True when value can be stored in a UTF8 PostgreSQL text column.

    PostgreSQL text cannot contain NUL (0x00), and PostgreSQL UTF8 rejects
    lone Unicode surrogates. A failure here would become a 500 error.
    """
    if "\x00" in value:
        return False
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        return False
    return True


def json_is_storable(value: Any) -> bool:
    """Check all keys and string values in a JSON value."""
    if isinstance(value, str):
        return is_storable_text(value)
    if isinstance(value, dict):
        return all(json_is_storable(k) and json_is_storable(v) for k, v in value.items())
    if isinstance(value, list):
        return all(json_is_storable(v) for v in value)
    return True
