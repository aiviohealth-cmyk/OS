-- Repair: ensure invite_token columns exist (0039 may have been recorded but not applied)
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "invite_token" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "invite_token_expires_at" timestamp with time zone;
