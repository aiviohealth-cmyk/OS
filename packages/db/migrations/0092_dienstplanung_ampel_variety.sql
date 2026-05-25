-- Migration 0091: Dienstplanung Ampel variety for demo
-- Issue: GRAAAAAA-2627
-- Problem: All demo employees showed green Ampel after 0089.
-- Fix: Adjust Julia Klein → gelb (Knapp) and Michael Becker → rot (Kritisch)
--   so the demo shows all three traffic-light states.
--
-- Math (May 2026, weeks = 31/7 ≈ 4.4286):
--   Julia Klein: SOLL = 10 × 4.4286 = 44.3h, 10 shifts × 4h = 40h → ratio 0.903 → gelb
--   Michael Becker: SOLL = 25 × 4.4286 = 110.7h, 7 shifts × 8.5h = 59.5h → ratio 0.537 → rot

DO $$
DECLARE
  v_tenant TEXT := 'sonnenschein-demo-001';
  v_julia   TEXT;
  v_michael TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping', v_tenant;
    RETURN;
  END IF;

  SELECT id INTO v_julia
    FROM staff WHERE tenant_id = v_tenant AND email = 'julia.klein@sonnenschein.pflege' AND deleted_at IS NULL;
  SELECT id INTO v_michael
    FROM staff WHERE tenant_id = v_tenant AND email = 'michael.becker@sonnenschein.pflege' AND deleted_at IS NULL;

  IF v_julia IS NULL OR v_michael IS NULL THEN
    RAISE NOTICE 'Demo staff not found — skipping ampel variety';
    RETURN;
  END IF;

  -- Remove all existing May 2026 shifts for these two employees
  UPDATE shifts SET deleted_at = NOW()
  WHERE tenant_id = v_tenant
    AND shift_date BETWEEN '2026-05-01' AND '2026-05-31'
    AND staff_id IN (v_julia, v_michael)
    AND deleted_at IS NULL;

  -- Julia Klein: 10 shifts × 4h = 40h → ratio 40/44.3 ≈ 0.903 → gelb (Knapp)
  -- Mon/Wed/Fri spread across first three weeks + one extra Monday
  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_julia, d::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-04'), ('2026-05-06'), ('2026-05-08'),
    ('2026-05-11'), ('2026-05-13'), ('2026-05-15'),
    ('2026-05-18'), ('2026-05-20'), ('2026-05-22'),
    ('2026-05-25')
  ) AS t(d);

  -- Michael Becker: 7 shifts × 8.5h = 59.5h → ratio 59.5/110.7 ≈ 0.537 → rot (Kritisch)
  -- Scattered Tue/Thu to look realistic
  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_michael, d::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-05'), ('2026-05-07'),
    ('2026-05-12'), ('2026-05-14'),
    ('2026-05-19'), ('2026-05-21'),
    ('2026-05-26')
  ) AS t(d);

  RAISE NOTICE 'Ampel variety applied: julia=gelb (10×4h=40h/44.3h), michael=rot (7×8.5h=59.5h/110.7h)';
END $$;

-- Same adjustment for test-tenant-001 (board demo user tenant)
DO $$
DECLARE
  v_tenant TEXT := 'test-tenant-001';
  v_julia   TEXT;
  v_michael TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping', v_tenant;
    RETURN;
  END IF;

  SELECT id INTO v_julia
    FROM staff WHERE tenant_id = v_tenant AND email = 'julia.klein@sonnenschein.pflege' AND deleted_at IS NULL;
  SELECT id INTO v_michael
    FROM staff WHERE tenant_id = v_tenant AND email = 'michael.becker@sonnenschein.pflege' AND deleted_at IS NULL;

  IF v_julia IS NULL OR v_michael IS NULL THEN
    RAISE NOTICE 'Demo staff not found in % — skipping', v_tenant;
    RETURN;
  END IF;

  UPDATE shifts SET deleted_at = NOW()
  WHERE tenant_id = v_tenant
    AND shift_date BETWEEN '2026-05-01' AND '2026-05-31'
    AND staff_id IN (v_julia, v_michael)
    AND deleted_at IS NULL;

  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_julia, d::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-04'), ('2026-05-06'), ('2026-05-08'),
    ('2026-05-11'), ('2026-05-13'), ('2026-05-15'),
    ('2026-05-18'), ('2026-05-20'), ('2026-05-22'),
    ('2026-05-25')
  ) AS t(d);

  INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
  SELECT gen_random_uuid(), v_tenant, v_michael, d::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW()
  FROM (VALUES
    ('2026-05-05'), ('2026-05-07'),
    ('2026-05-12'), ('2026-05-14'),
    ('2026-05-19'), ('2026-05-21'),
    ('2026-05-26')
  ) AS t(d);

  RAISE NOTICE 'Ampel variety applied for test-tenant-001';
END $$;
