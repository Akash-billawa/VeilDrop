-- Short-lived WebAuthn challenges. One row per ceremony, deleted on any
-- verify attempt, so a challenge can never be used twice. The raw challenge
-- is stored because the verify step needs the exact bytes to check the
-- client's signed response against; rows expire after 5 minutes.
CREATE TABLE IF NOT EXISTS webauthn_challenges (
    challenge       BYTEA PRIMARY KEY,
    investigator_id UUID REFERENCES investigators(investigator_id) ON DELETE CASCADE,
    purpose         TEXT NOT NULL CHECK (purpose IN ('register', 'login')),
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_expires ON webauthn_challenges(expires_at);
CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_inv ON webauthn_challenges(investigator_id);
