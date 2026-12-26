-- 008_registration_invites: invite-gated self-service registration, and the
-- client-encrypted recovery vault for recipient keys.
--
-- Invite tokens are high-entropy random values. Only the SHA-256 of a token is
-- stored, so a database reader cannot redeem an invite. An invite is claimed by
-- one atomic UPDATE inside the account-creation transaction, so the same token
-- cannot create two accounts.
--
-- The recovery vault holds a second copy of the wrapped VDK2 private seed,
-- encrypted in the browser with a key derived from the offline recovery key.
-- The server stores ciphertext only. The KDF metadata (salt, algorithm) is not
-- secret and lives beside the blob so the browser can re-derive the key.

CREATE TABLE IF NOT EXISTS registration_invites (
    invite_id  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_hash BYTEA NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
    role       TEXT NOT NULL CHECK (role IN ('investigator', 'senior_investigator')),
    created_by UUID NOT NULL REFERENCES investigators(investigator_id),
    expires_at TIMESTAMPTZ NOT NULL,
    used_at    TIMESTAMPTZ,
    used_by    UUID REFERENCES investigators(investigator_id),
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_registration_invites_open
    ON registration_invites(expires_at) WHERE used_at IS NULL AND revoked_at IS NULL;

-- Primary vault metadata: how the stored primary wrapped blob was derived
-- (for example {"kdf": "argon2id-vault|v1", "salt": "<hex>"}). Empty for keys
-- created before this migration, which used the sign-in password directly.
ALTER TABLE recipient_keys ADD COLUMN IF NOT EXISTS vault_wrap_meta JSONB NOT NULL DEFAULT '{}'::jsonb;
-- Second copy of the wrapped private seed, encrypted with the offline
-- recovery key. NULL for existing keys: they have no recovery vault.
ALTER TABLE recipient_keys ADD COLUMN IF NOT EXISTS recovery_wrapped_key BYTEA;
ALTER TABLE recipient_keys ADD COLUMN IF NOT EXISTS recovery_wrap_meta JSONB NOT NULL DEFAULT '{}'::jsonb;
