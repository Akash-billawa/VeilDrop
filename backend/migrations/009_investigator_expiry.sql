-- Account expiry: NULL means the account never expires.
ALTER TABLE investigators ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
