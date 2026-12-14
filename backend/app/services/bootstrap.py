from __future__ import annotations

from ..database import get_pool
from ..services import auth

# Long enough that an offline guess is not the cheap path. The hash is Argon2id,
# but a short password is still the weak link.
MIN_PASSWORD_LENGTH = 16

# Passwords that appear in guides, demos, and previous versions of this repo.
BLOCKED_PASSWORDS = {
    "password",
    "password123",
    "changeme",
    "changeme123",
    "admin",
    "admin123",
    "veildrop",
    "veildrop123",
    "letmein",
    "changeme12345678",
    "veildrop-changeme",
    "veildrop-password",
}


def validate_admin_password(password: str) -> None:
    """Raise ValueError when a bootstrap password is too weak to use."""
    if len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"Password must be at least {MIN_PASSWORD_LENGTH} characters")
    if password.lower() in BLOCKED_PASSWORDS:
        raise ValueError("That password is on the blocked list")
    classes = sum(
        [
            any(c.islower() for c in password),
            any(c.isupper() for c in password),
            any(c.isdigit() for c in password),
            any(not c.isalnum() for c in password),
        ]
    )
    if classes < 3:
        raise ValueError("Password must mix upper case, lower case, digits and symbols (at least three kinds)")


async def create_first_admin(
    username: str,
    password: str,
    display_name: str | None = None,
) -> dict:
    """Create the first security_admin. Refuses once an active admin exists.

    This is the only supported way to get a first admin on a fresh install.
    There is no shipped default password: a default password in a public repo
    is a login for every install that forgot to change it.
    """
    validate_admin_password(password)
    if not username.strip():
        raise ValueError("Username is required")

    pool = await get_pool()
    async with pool.acquire() as conn:
        active_admins = await conn.fetchval(
            "SELECT count(*) FROM investigators WHERE role = 'security_admin' AND active"
        )
    if active_admins:
        raise RuntimeError(
            "An active security_admin already exists. Use POST /api/v1/admin/investigators "
            "to add more, or deactivate the existing one first."
        )

    return await auth.create_investigator(
        username=username.strip(),
        password=password,
        role="security_admin",
        display_name=display_name,
    )
