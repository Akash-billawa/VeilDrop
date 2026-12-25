-- 007_evidence_blob_storage: optional database storage for encrypted evidence.
--
-- VEILDROP_EVIDENCE_STORAGE=db stores each evidence row's ciphertext blob in
-- the database so evidence survives hosts with ephemeral disks (for example
-- the Render demo). Disk stays the default; this table stays empty unless
-- that mode is enabled. Only ciphertext is stored - never plaintext. The
-- same row-level security and expiry rules as encrypted_evidence apply: the
-- blob is deleted with its evidence row (case deletion cascades), and case
-- expiry keeps the row while denying access at the router level.

CREATE TABLE IF NOT EXISTS evidence_blobs (
    evidence_id         UUID PRIMARY KEY REFERENCES encrypted_evidence(evidence_id) ON DELETE CASCADE,
    data                BYTEA NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE evidence_blobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_blobs FORCE ROW LEVEL SECURITY;

-- ---------------------------------------------------------- evidence_blobs ---
DROP POLICY IF EXISTS reporter_access_evidence_blobs ON evidence_blobs;
CREATE POLICY reporter_access_evidence_blobs ON evidence_blobs
    FOR ALL
    USING (NULLIF(current_setting('app.investigator_id', true), '') IS NULL)
    WITH CHECK (NULLIF(current_setting('app.investigator_id', true), '') IS NULL);

DROP POLICY IF EXISTS investigator_select_evidence_blobs ON evidence_blobs;
CREATE POLICY investigator_select_evidence_blobs ON evidence_blobs
    FOR SELECT
    USING (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            JOIN encrypted_evidence ee ON ee.evidence_id = evidence_blobs.evidence_id
            WHERE ca.case_id = ee.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
        )
    );
