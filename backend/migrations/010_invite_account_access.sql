-- Account access attached to a registration invite: when the account created from
-- this invite stops being able to sign in, counted from registration.
-- NULL in both columns means the created account never expires.
ALTER TABLE registration_invites ADD COLUMN IF NOT EXISTS account_access_hours INTEGER;
ALTER TABLE registration_invites ADD COLUMN IF NOT EXISTS account_access_until TIMESTAMPTZ;
