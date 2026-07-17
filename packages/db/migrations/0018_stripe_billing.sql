-- Stripe EU subscription integration
-- Adds subscription_status enum, Stripe fields to tenants, and stripe_webhook_events for idempotency

DO $$ BEGIN
CREATE TYPE "public"."subscription_status" AS ENUM('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused');
EXCEPTION WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint

ALTER TABLE "tenants"
  ADD COLUMN IF NOT EXISTS "stripe_customer_id" text UNIQUE,
  ADD COLUMN IF NOT EXISTS "stripe_subscription_id" text UNIQUE,
  ADD COLUMN IF NOT EXISTS "subscription_status" "subscription_status",
  ADD COLUMN IF NOT EXISTS "trial_ends_at" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "current_period_end" timestamp with time zone,
  ADD COLUMN IF NOT EXISTS "grace_period_end" timestamp with time zone;--> statement-breakpoint

-- Backfill 30-day trial for existing tenants that have no subscription yet
DO $$ BEGIN
UPDATE "tenants"
  SET "trial_ends_at" = now() + INTERVAL '30 days',
      "subscription_status" = 'trialing',
      "updated_at" = now()
  WHERE "stripe_customer_id" IS NULL;--> statement-breakpoint
EXCEPTION WHEN others THEN null;
END $$;

-- Idempotency store for Stripe webhook events (keyed on Stripe event ID)
CREATE TABLE IF NOT EXISTS "stripe_webhook_events" (
  "id" text PRIMARY KEY NOT NULL,
  "type" text NOT NULL,
  "processed" boolean NOT NULL DEFAULT false,
  "processed_at" timestamp with time zone,
  "error" text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "stripe_webhook_events_type_idx" ON "stripe_webhook_events" ("type");--> statement-breakpoint
