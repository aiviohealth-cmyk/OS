-- DSGVO: store consent timestamp on admin users created via signup
-- Nullable because existing staff/invited users do not go through the signup consent flow
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "consent_given_at" timestamp with time zone;
