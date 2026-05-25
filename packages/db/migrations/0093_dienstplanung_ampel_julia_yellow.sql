-- Migration 0093: Fix Julia Klein Ampel to amber/yellow (GRAAAAAA-2627)
-- Problem: 0092 gave Julia 10 shifts × 4h = 40h IST vs SOLL 44.3h
--          diffPercent = (40-44.3)/44.3*100 = -9.7% → red in SollIstAmpel.tsx (threshold: <-5% = red)
-- Fix: 11 shifts × 4h = 44h IST → diffPercent = (44-44.3)/44.3*100 = -0.68% → within ±5% → amber/yellow
-- Result: Julia = gelb, Michael = rot, others = grün → all three Ampel states visible

DO $$
DECLARE
  v_tenant TEXT := 'sonnenschein-demo-001';
  v_julia   TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping', v_tenant;
    RETURN;
  END IF;

  SELECT id INTO v_julia
    FROM staff WHERE tenant_id = v_tenant AND email = 'julia.klein@sonnenschein.pflege' AND deleted_at IS NULL;

  IF v_julia IS NULL THEN
    RAISE NOTICE 'Julia Klein not found — skipping';
    RETURN;
  END IF;

  -- Remove all existing May 2026 shifts for Julia
  UPDATE shifts SET deleted_at = NOW()
  WHERE tenant_id = v_tenant
    AND shift_date BETWEEN '2026-05-01' AND '2026-05-31'
    AND staff_id = v_julia
    AND deleted_at IS NULL;

  -- 11 shifts × 4h = 44h → diffPercent = -0.68% → amber (within ±5% band)
  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_julia, d::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-04'), ('2026-05-06'), ('2026-05-08'),
    ('2026-05-11'), ('2026-05-13'), ('2026-05-15'),
    ('2026-05-18'), ('2026-05-20'), ('2026-05-22'),
    ('2026-05-25'), ('2026-05-27')
  ) AS t(d);

  RAISE NOTICE 'Julia Klein ampel fixed: 11×4h=44h/SOLL44.3h → diffPercent=-0.68%% → gelb';
END $$;

-- Same fix for test-tenant-001
DO $$
DECLARE
  v_tenant TEXT := 'test-tenant-001';
  v_julia   TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping', v_tenant;
    RETURN;
  END IF;

  SELECT id INTO v_julia
    FROM staff WHERE tenant_id = v_tenant AND email = 'julia.klein@sonnenschein.pflege' AND deleted_at IS NULL;

  IF v_julia IS NULL THEN
    RAISE NOTICE 'Julia Klein not found in % — skipping', v_tenant;
    RETURN;
  END IF;

  UPDATE shifts SET deleted_at = NOW()
  WHERE tenant_id = v_tenant
    AND shift_date BETWEEN '2026-05-01' AND '2026-05-31'
    AND staff_id = v_julia
    AND deleted_at IS NULL;

  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_julia, d::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-04'), ('2026-05-06'), ('2026-05-08'),
    ('2026-05-11'), ('2026-05-13'), ('2026-05-15'),
    ('2026-05-18'), ('2026-05-20'), ('2026-05-22'),
    ('2026-05-25'), ('2026-05-27')
  ) AS t(d);

  RAISE NOTICE 'Julia Klein ampel fixed for test-tenant-001';
END $$;
