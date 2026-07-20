-- Migration: Dunning cases + events tables for configurable Mahnwesen (GRAAAAAA-765)
-- Implements dunning state machine: overdue → mahnung_1 → mahnung_2 → inkasso → abgeschrieben

CREATE TYPE "public"."dunning_stage" AS ENUM('overdue', 'mahnung_1', 'mahnung_2', 'inkasso', 'abgeschrieben');--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "dunning_cases" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL,
  "invoice_id" text NOT NULL,
  "stage" "dunning_stage" NOT NULL DEFAULT 'overdue',
  "days_overdue" integer NOT NULL DEFAULT 0,
  "total_open_cents" integer NOT NULL DEFAULT 0,
  "last_escalated_at" timestamptz,
  "next_action_at" timestamptz,
  "resolved_at" timestamptz,
  "metadata" jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "dunning_events" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "case_id" text NOT NULL,
  "tenant_id" text NOT NULL,
  "event_type" text NOT NULL,
  "from_stage" "dunning_stage",
  "to_stage" "dunning_stage",
  "triggered_by" text DEFAULT 'system',
  "notes" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);--> statement-breakpoint

ALTER TABLE "dunning_cases" ADD CONSTRAINT dunning_cases_tenant_id_fk FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "dunning_cases" ADD CONSTRAINT dunning_cases_invoice_id_fk FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE cascade;--> statement-breakpoint
ALTER TABLE "dunning_events" ADD CONSTRAINT dunning_events_case_id_fk FOREIGN KEY ("case_id") REFERENCES "dunning_cases"("id") ON DELETE cascade;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "dunning_cases_tenant_idx" ON "dunning_cases" ("tenant_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dunning_cases_invoice_idx" ON "dunning_cases" ("invoice_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dunning_cases_stage_idx" ON "dunning_cases" ("tenant_id", "stage");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dunning_events_case_idx" ON "dunning_events" ("case_id");--> statement-breakpoint

ALTER TABLE "dunning_cases" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dunning_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

CREATE POLICY "dunning_cases_tenant_isolation" ON "dunning_cases"
  USING (tenant_id = current_setting('app.current_tenant_id', true));--> statement-breakpoint
CREATE POLICY "dunning_events_tenant_isolation" ON "dunning_events"
  USING (tenant_id = current_setting('app.current_tenant_id', true));
