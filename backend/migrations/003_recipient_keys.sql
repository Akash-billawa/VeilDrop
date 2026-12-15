-- Recipient (investigator) post-quantum identity keys. Public keys only:
-- private seeds never leave the investigator's browser (they are stored
-- only as a client-side wrapped blob). The ML-DSA-65 root signature binds
-- the public keys to the investigator identity; clients verify it before
-- sealing anything to these keys. One active key per investigator.
CREATE TABLE IF NOT EXISTS recipient_keys (
    key_id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    investigator_id     UUID NOT NULL REFERENCES investigators(investigator_id) ON DELETE CASCADE,
    mlkem_public_key    BYTEA NOT NULL CHECK (octet_length(mlkem_public_key) = 1184),
    mldsa_public_key    BYTEA NOT NULL CHECK (octet_length(mldsa_public_key) = 1952),
    x25519_public_key   BYTEA NOT NULL CHECK (octet_length(x25519_public_key) = 32),
    wrapped_private_key BYTEA NOT NULL,
    root_signature      BYTEA NOT NULL CHECK (octet_length(root_signature) = 3309),
    algorithm           TEXT NOT NULL,
    active              BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    retired_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_recipient_keys_inv ON recipient_keys(investigator_id, active);
CREATE UNIQUE INDEX IF NOT EXISTS uq_recipient_keys_one_active
    ON recipient_keys(investigator_id) WHERE active;
