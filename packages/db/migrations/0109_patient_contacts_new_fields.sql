-- Ensure contact_relationship enum exists (missing on fresh CI DB since 0053_patient_contacts is not journal-registered)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_relationship') THEN
    CREATE TYPE contact_relationship AS ENUM ('family', 'friend', 'legal_guardian', 'doctor', 'tandem_care', 'other');
  END IF;
END $$;

ALTER TYPE contact_relationship ADD VALUE IF NOT EXISTS 'tandem_care';

-- Create patient_contacts if it does not exist (fresh CI DB: 0053 not in journal)
CREATE TABLE IF NOT EXISTS "patient_contacts" (
  "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "patient_id" TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  "first_name" VARCHAR(100) NOT NULL,
  "last_name" VARCHAR(100) NOT NULL,
  "relationship" contact_relationship NOT NULL,
  "phone" VARCHAR(20),
  "email" VARCHAR(255),
  "is_primary" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "street" VARCHAR(255),
  "postal_code" VARCHAR(10),
  "city" VARCHAR(100),
  "is_emergency_contact" BOOLEAN NOT NULL DEFAULT false,
  "is_legal_guardian" BOOLEAN NOT NULL DEFAULT false,
  "has_power_of_attorney" BOOLEAN NOT NULL DEFAULT false,
  "is_billing_recipient" BOOLEAN NOT NULL DEFAULT false,
  "consent_given_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add new fields to existing patient_contacts tables (no-op if just created above)
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "street" varchar(255);
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "postal_code" varchar(10);
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "city" varchar(100);
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "is_emergency_contact" boolean DEFAULT false NOT NULL;
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "is_legal_guardian" boolean DEFAULT false NOT NULL;
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "has_power_of_attorney" boolean DEFAULT false NOT NULL;
ALTER TABLE "patient_contacts" ADD COLUMN IF NOT EXISTS "is_billing_recipient" boolean DEFAULT false NOT NULL;

ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "kostentraeger_selbstanteil" boolean DEFAULT false NOT NULL;

CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_contacts_patient_idx" ON "patient_contacts" ("patient_id");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_contacts_is_emergency_idx" ON "patient_contacts" ("is_emergency_contact");
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "patient_contacts_is_legal_guardian_idx" ON "patient_contacts" ("is_legal_guardian");
