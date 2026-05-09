ALTER TABLE "users" ADD COLUMN "invite_token" text;
ALTER TABLE "users" ADD COLUMN "invite_token_expires_at" timestamp with time zone;
