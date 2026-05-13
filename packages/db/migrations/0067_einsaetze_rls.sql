-- Migration 0067: RLS for einsaetze and einsatz_leistungen
-- Required for multi-tenant isolation (DSGVO compliance)

-- RLS for einsaetze
ALTER TABLE einsaetze ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'einsaetze'
      AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON einsaetze
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;

-- RLS for einsatz_leistungen
ALTER TABLE einsatz_leistungen ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'einsatz_leistungen'
      AND policyname = 'tenant_isolation'
  ) THEN
    EXECUTE $policy$
      CREATE POLICY tenant_isolation ON einsatz_leistungen
        USING (tenant_id = current_setting('app.current_tenant_id', true))
    $policy$;
  END IF;
END $$;
