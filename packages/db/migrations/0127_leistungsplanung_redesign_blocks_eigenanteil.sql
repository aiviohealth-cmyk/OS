-- Migration 0127_leistungsplanung_redesign_blocks_eigenanteil.sql
-- Context: Leistungsplanung Redesign (GRAAAAAA-12249) — add pflegedienst_block_config,
--          kostentraeger_eigenanteil, extend einsaetze with Wunschzeit/override,
--          extend leistungsplanungen with signature/KV/pflegevertrag fields.
-- Related issue: GRAAAAAA-12251

-- ════════════════════════════════════════════════════════════════════════════
-- 1. pflegedienst_block_config — mandantenseitige default Tageszeit-Blöcke
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS pflegedienst_block_config (
  id            text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     text NOT NULL,
  name          text NOT NULL,
  zeitfenster_von  text NOT NULL,
  zeitfenster_bis  text NOT NULL,
  sort_order    integer NOT NULL DEFAULT 0,
  is_aktiviert  boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT pflegedienst_block_config_tenant_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS idx_pflege_block_config_tenant_sort
  ON pflegedienst_block_config (tenant_id, sort_order);

ALTER TABLE pflegedienst_block_config ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'pflegedienst_block_config'
      AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON pflegedienst_block_config
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 2. kostentraeger_eigenanteil — Eigenanteil split per patient
-- ════════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS kostentraeger_eigenanteil (
  id                text PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         text NOT NULL,
  patient_id        text NOT NULL
    REFERENCES patients(id) ON DELETE CASCADE,
  kostentraeger_id  text NOT NULL
    REFERENCES kostentraeger(id) ON DELETE RESTRICT,
  split_type        text NOT NULL DEFAULT 'percentage',
    -- 'percentage' = %-anteil, 'threshold' = schwellenwert in EUR
  split_value       numeric(10,2) NOT NULL DEFAULT 0,
    -- percentage (0–100) or threshold amount in EUR
  sort_order        integer NOT NULL DEFAULT 0,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT kostentraeger_eigenanteil_tenant_fkey
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS IF NOT EXISTS idx_ktr_eigenanteil_patient
  ON kostentraeger_eigenanteil (patient_id);

ALTER TABLE kostentraeger_eigenanteil ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'kostentraeger_eigenanteil'
      AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON kostentraeger_eigenanteil
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;

-- ════════════════════════════════════════════════════════════════════════════
-- 3. Extend einsaetze: Wunschzeit, Wunschzeit-Typ, kundenindividuell override
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS wunschzeit text;
ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS wunschzeit_typ text DEFAULT 'flex';
  -- 'flex' = flexible wish, 'fix' = fixed time (triggers conflict detection)
ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS kundenindividuell boolean NOT NULL DEFAULT false;
  -- true = client-specific override of pflegedienst default block

-- ════════════════════════════════════════════════════════════════════════════
-- 4. Extend leistungsplanungen: signature, KV, pflegevertrag tracking
-- ════════════════════════════════════════════════════════════════════════════
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_status text DEFAULT 'none';
  -- 'none' | 'sent' | 'signed' | 'uploaded'
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS pflegevertrag_generated_at timestamptz;
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_recipient jsonb;
  -- { name: string, email: string, type: 'patient' | 'kontakt' | 'other' }
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_document_type text DEFAULT 'kv';
  -- 'kv' | 'pflegevertrag' — which document type was signed
ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signed_document_id text;
  -- FK to patient_documents.id when signature results in stored document