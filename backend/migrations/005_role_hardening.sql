-- 005_role_hardening: only security_admin may read or change unassigned cases,
-- and only security_admin may add or change case envelopes.
--
-- A senior_investigator is a normal investigator for case access: the case
-- must be assigned to them. This stops a senior from assigning a case to
-- themselves and decrypting it with the recipient envelope the reporter
-- sealed to every active investigator key.

DROP POLICY IF EXISTS investigator_select_cases ON cases;
CREATE POLICY investigator_select_cases ON cases
    FOR SELECT
    USING (
        current_setting('app.role', true) = 'security_admin'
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
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = cases.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    )
    WITH CHECK (
        current_setting('app.role', true) = 'security_admin'
        OR EXISTS (
            SELECT 1 FROM case_assignments ca
            WHERE ca.case_id = cases.case_id
              AND ca.investigator_id = NULLIF(current_setting('app.investigator_id', true), '')::UUID
              AND ca.revoked_at IS NULL
              AND ca.permission IN ('write', 'admin')
        )
    );

DROP POLICY IF EXISTS admin_insert_envelopes ON case_envelopes;
CREATE POLICY admin_insert_envelopes ON case_envelopes
    FOR INSERT
    WITH CHECK (current_setting('app.role', true) = 'security_admin');

DROP POLICY IF EXISTS admin_update_envelopes ON case_envelopes;
CREATE POLICY admin_update_envelopes ON case_envelopes
    FOR UPDATE
    USING (current_setting('app.role', true) = 'security_admin')
    WITH CHECK (current_setting('app.role', true) = 'security_admin');
