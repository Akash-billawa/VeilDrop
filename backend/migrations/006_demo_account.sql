-- 006_demo_account: mark the shared public demo account.
-- is_demo = true clamps the account to the base investigator role when a
-- session is validated (auth.effective_role) and blocks account and key
-- changes in the API, so the public demo cannot escalate or change itself.
ALTER TABLE investigators ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT false;

-- The public demo sign-in on the hosted demo. Idempotent and limited to that row.
UPDATE investigators SET is_demo = true WHERE username = 'livecheck';
