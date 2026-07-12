-- Tenant configuration for PDF branding and DSGVO annex generation
-- Stores per-tenant: logo URL, address, Datenschutzbeauftragter info

CREATE TABLE IF NOT EXISTS "tenant_config" (
  "tenant_id" text PRIMARY KEY REFERENCES "tenants"("id") ON DELETE CASCADE,
  "logo_url" text,
  "strasse_hausnummer" varchar(255),
  "plz_ort" varchar(100),
  "telefon" varchar(30),
  "email" varchar(255),
  "datenschutzbeauftragter_name" varchar(200),
  "datenschutzbeauftragter_email" varchar(255),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);--> statement-breakpoint
