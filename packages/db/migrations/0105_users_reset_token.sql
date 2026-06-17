--- Add password reset token fields to users table
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_token_hash" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_token_expiry" timestamptz;
