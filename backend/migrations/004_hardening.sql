-- 004_hardening: reporter proof authentication, true burn-on-read purge,
-- enforced row-level security, and per-receipt PQ signing key binding.

-- Reporter proof hash: a SHA-256 over a client-derived proof. The raw proof
-- never reaches the database; legacy rows stay NULL and are refused by the
-- reporter API until a proof is presented by a client that has the secret.
ALTER TABLE cases ADD COLUMN IF NOT EXISTS reporter_proof_hash BYTEA;

-- Bind each receipt to the exact ML-DSA key that signed it, so rotating the
-- receipt key does not change which PQ key a verifier is handed.
ALTER TABLE signed_receipts
    ADD COLUMN IF NOT EXISTS pq_signing_key_id UUID REFERENCES receipt_keys(key_id);

-- Burn-on-read: erase ciphertext bytes of messages already consumed before
-- this migration. Consumed rows keep only timing metadata for audit.
UPDATE encrypted_messages
   SET ciphertext = ''::BYTEA,
       nonce = ''::BYTEA,
       tag = ''::BYTEA,
       aad = ''::BYTEA
 WHERE consumed_at IS NOT NULL;

-- Row-level security is enforced for the table owner as well (FORCE), and the
-- application sets app.investigator_id / app.role per request connection.
ALTER TABLE cases FORCE ROW LEVEL SECURITY;
ALTER TABLE encrypted_messages FORCE ROW LEVEL SECURITY;
ALTER TABLE encrypted_evidence FORCE ROW LEVEL SECURITY;
ALTER TABLE case_envelopes FORCE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------- cases ---
DROP POLICY IF EXISTS reporter_access_cases ON cases;
CREATE POLICY reporter_access_cases ON cases
    FOR ALL
    USING (NULLIF(current_setting('app.investigator_id', true), '') IS NULL)
    WITH CHECK (NULLIF(current_setting('app.investigator_id', true), '') IS NULL);

DROP POLICY IF EXISTS investigator_select_cases ON cases;
CREATE POLICY investigator_select_cases ON cases
    FOR SELECT
    USING (
        current_setting('app.role', true) IN ('senior_investigator', 'security_admin')
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = cases.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
        )
    );

DROP POLICY IF EXISTS investigator_update_cases ON cases;
CREATE POLICY investigator_update_cases ON cases
    FOR UPDATE
    USING (
        current_setting('app.role', true) IN ('senior_investigator', 'security_admin')
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = cases.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    )
    WITH CHECK (
        current_setting('app.role', true) IN ('senior_investigator', 'security_admin')
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = cases.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    );

-- ----------------------------------------------------- encrypted_messages ---
DROP POLICY IF EXISTS reporter_access_messages ON encrypted_messages;
CREATE POLICY reporter_access_messages ON encrypted_messages
    FOR ALL
    USING (NULLIF(current_setting('app.investigator_id', true), '') IS NULL)
    WITH CHECK (NULLIF(current_setting('app.investigator_id', true), '') IS NULL);

DROP POLICY IF EXISTS investigator_select_messages ON encrypted_messages;
CREATE POLICY investigator_select_messages ON encrypted_messages
    FOR SELECT
    USING (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = encrypted_messages.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
        )
    );

DROP POLICY IF EXISTS investigator_insert_messages ON encrypted_messages;
CREATE POLICY investigator_insert_messages ON encrypted_messages
    FOR INSERT
    WITH CHECK (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = encrypted_messages.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    );

DROP POLICY IF EXISTS investigator_update_messages ON encrypted_messages;
CREATE POLICY investigator_update_messages ON encrypted_messages
    FOR UPDATE
    USING (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = encrypted_messages.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    )
    WITH CHECK (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = encrypted_messages.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    );

-- ------------------------------------------------------ encrypted_evidence ---
DROP POLICY IF EXISTS reporter_access_evidence ON encrypted_evidence;
CREATE POLICY reporter_access_evidence ON encrypted_evidence
    FOR ALL
    USING (NULLIF(current_setting('app.investigator_id', true), '') IS NULL)
    WITH CHECK (NULLIF(current_setting('app.investigator_id', true), '') IS NULL);

DROP POLICY IF EXISTS investigator_select_evidence ON encrypted_evidence;
CREATE POLICY investigator_select_evidence ON encrypted_evidence
    FOR SELECT
    USING (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = encrypted_evidence.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
        )
    );

-- ----------------------------------------------------------- case_envelopes ---
DROP POLICY IF EXISTS reporter_access_envelopes ON case_envelopes;
CREATE POLICY reporter_access_envelopes ON case_envelopes
    FOR ALL
    USING (NULLIF(current_setting('app.investigator_id', true), '') IS NULL)
    WITH CHECK (NULLIF(current_setting('app.investigator_id', true), '') IS NULL);

DROP POLICY IF EXISTS investigator_select_envelopes ON case_envelopes;
CREATE POLICY investigator_select_envelopes ON case_envelopes
    FOR SELECT
    USING (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = case_envelopes.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
        )
    );

DROP POLICY IF EXISTS admin_insert_envelopes ON case_envelopes;
CREATE POLICY admin_insert_envelopes ON case_envelopes
    FOR INSERT
    WITH CHECK (current_setting('app.role', true) IN ('senior_investigator', 'security_admin'));

DROP POLICY IF EXISTS admin_update_envelopes ON case_envelopes;
CREATE POLICY admin_update_envelopes ON case_envelopes
    FOR UPDATE
    USING (current_setting('app.role', true) IN ('senior_investigator', 'security_admin'))
    WITH CHECK (current_setting('app.role', true) IN ('senior_investigator', 'security_admin'));
