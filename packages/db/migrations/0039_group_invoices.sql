-- GRAAAAAA-856: Group Invoice (Sammelrechnung) — extend invoices table

ALTER TABLE "invoices"
  ADD COLUMN "invoice_target" varchar(10) NOT NULL DEFAULT 'single'
    CHECK ("invoice_target" IN ('single', 'group'));--> statement-breakpoint

ALTER TABLE "invoices"
  ADD COLUMN "group_id" text REFERENCES "tenant_groups"("id") ON DELETE SET NULL;--> statement-breakpoint

ALTER TABLE "invoices"
  ADD COLUMN "billed_to_address" jsonb;--> statement-breakpoint

CREATE INDEX "idx_invoices_group_id" ON "invoices" ("group_id");--> statement-breakpoint
