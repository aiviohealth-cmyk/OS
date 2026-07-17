-- Migration 0130: Add tenant_vollkostensaetze table
-- Track tenant-specific full cost rates for qualifications with validity periods

CREATE TABLE IF NOT EXISTS "tenant_vollkostensaetze" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "qualification_id" text NOT NULL REFERENCES "qualifications"("id") ON DELETE CASCADE,
  "rate_eur_per_hour" integer NOT NULL,
  "gueltig_ab" date NOT NULL,
  "gueltig_bis" date,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tenant_vollkostensaetze_tenant_id_idx" 
ON "tenant_vollkostensaetze" ("tenant_id");

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tenant_vollkostensaetze_qualification_id_idx" 
ON "tenant_vollkostensaetze" ("qualification_id");

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "tenant_vollkostensaetze_tenant_qualification_idx" 
ON "tenant_vollkostensaetze" ("tenant_id", "qualification_id");
