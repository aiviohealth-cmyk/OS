-- GRAAAAAA-856: Group Invoice (Sammelrechnung) — extend invoices table

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "invoice_target" varchar(10) NOT NULL DEFAULT 'single'
    CHECK ("invoice_target" IN ('single', 'group'));--> statement-breakpoint

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "group_id" text REFERENCES "tenant_groups"("id") ON DELETE SET NULL;--> statement-breakpoint

ALTER TABLE "invoices"
  ADD COLUMN IF NOT EXISTS "billed_to_address" jsonb;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "idx_invoices_group_id" ON "invoices" ("group_id");--> statement-breakpoint
