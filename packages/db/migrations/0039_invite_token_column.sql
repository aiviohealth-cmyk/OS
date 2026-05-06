ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "invite_token" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "invite_token_expires_at" timestamp with time zone;
