-- GRAAAAAA-856: Allow claim_id to be NULL for group invoices (Sammelrechnung)
-- Group invoices span multiple billing_claims and have no single claim FK.

ALTER TABLE "invoices"
  ALTER COLUMN "claim_id" DROP NOT NULL;--> statement-breakpoint
