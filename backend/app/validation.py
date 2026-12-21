from __future__ import annotations

import json
from typing import Any

# JSON documents that reach the server stay shallow. Python's json decoder and
# a recursive walk both hit the interpreter recursion limit on deeply nested
# input, which would turn a bad request into a 500 error.
MAX_JSON_DEPTH = 64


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
    """Check all keys and string values in a JSON value, and its depth.

    Iterative on purpose: a recursive walk would raise RecursionError on deep
    JSON and become a 500 error.
    """
    stack: list[tuple[Any, int]] = [(value, 0)]
    while stack:
        item, depth = stack.pop()
        if depth > MAX_JSON_DEPTH:
            return False
        if isinstance(item, str):
            if not is_storable_text(item):
                return False
        elif isinstance(item, dict):
            for key, child in item.items():
                if not isinstance(key, str) or not is_storable_text(key):
                    return False
                stack.append((child, depth + 1))
        elif isinstance(item, list):
            for child in item:
                stack.append((child, depth + 1))
    return True


def parse_json_bounded(raw: str, max_chars: int) -> Any:
    """Parse JSON with a size bound; raise ValueError on any bad input.

    RecursionError is caught too: json.loads raises it, not ValueError, on
    deeply nested input.
    """
    if not isinstance(raw, str) or len(raw) > max_chars:
        raise ValueError("JSON payload is too large")
    try:
        return json.loads(raw)
    except (ValueError, TypeError, RecursionError):
        raise ValueError("invalid JSON") from None
