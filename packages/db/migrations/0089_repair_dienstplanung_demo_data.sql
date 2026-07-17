-- Migration 0089: Repair Dienstplanung demo data + staff uniqueness
-- Issue: GRAAAAAA-2627
-- Root cause: dienstplanung-demo seed was not idempotent — each run inserted new staff rows
-- (no unique constraint on (tenant_id, email)), causing hundreds of duplicate staff records.
-- Shifts referenced the FIRST run's staff IDs, but soll-ist returned all duplicates,
-- making KPI counts wrong and grid unreliable.
--
-- This migration:
-- 1. Deduplicates staff: keeps the oldest record per (tenant_id, email), reassigns shifts
-- 2. Adds a partial unique index to prevent future duplicates
-- 3. Re-seeds Dienstplanung shifts for 6+ staff in both demo tenants if missing

-- Step 1: Deduplicate staff — keep oldest per (tenant_id, email)
DO $$
DECLARE
  dup RECORD;
  canonical_id TEXT;
BEGIN
  -- For each duplicate group, find canonical (oldest) and reassign
  FOR dup IN
    SELECT tenant_id, email, MIN(created_at) AS min_created
    FROM staff
    WHERE email IS NOT NULL AND deleted_at IS NULL
    GROUP BY tenant_id, email
    HAVING COUNT(*) > 1
  LOOP
    -- Get canonical (oldest) staff ID for this tenant+email
    SELECT id INTO canonical_id
    FROM staff
    WHERE tenant_id = dup.tenant_id AND email = dup.email AND deleted_at IS NULL
    ORDER BY created_at ASC
    LIMIT 1;

    -- Reassign shifts from all duplicate staff to canonical
    UPDATE shifts
    SET staff_id = canonical_id
    WHERE staff_id IN (
      SELECT id FROM staff
      WHERE tenant_id = dup.tenant_id AND email = dup.email
        AND deleted_at IS NULL AND id != canonical_id
    );

    -- Reassign availability entries
    UPDATE availability
    SET staff_id = canonical_id
    WHERE staff_id IN (
      SELECT id FROM staff
      WHERE tenant_id = dup.tenant_id AND email = dup.email
        AND deleted_at IS NULL AND id != canonical_id
    );

    -- Soft-delete duplicates
    UPDATE staff
    SET deleted_at = NOW()
    WHERE tenant_id = dup.tenant_id AND email = dup.email
      AND deleted_at IS NULL AND id != canonical_id;

    RAISE NOTICE 'Deduped staff % / % → kept %', dup.tenant_id, dup.email, canonical_id;
  END LOOP;
END $$;

-- Step 2: Add partial unique index to prevent future duplicates
-- Partial: only for active staff (deleted_at IS NULL) with an email address
CREATE UNIQUE INDEX IF NOT EXISTS IF NOT EXISTS idx_staff_tenant_email_active
  ON staff (tenant_id, email)
  WHERE email IS NOT NULL AND deleted_at IS NULL;

-- Step 3: Ensure exactly 8 demo staff exist in sonnenschein-demo-001 tenant
-- (idempotent: skips if (tenant_id, email) already exists per the new unique index)
-- Guard: only runs on environments where the demo tenant exists (staging/prod, not CI test DB)
INSERT INTO staff (
  id, tenant_id, first_name, last_name, date_of_birth, gender, email,
  employment_type, weekly_hours, start_date, status, qualifications, created_at, updated_at
)
SELECT
  gen_random_uuid(), 'sonnenschein-demo-001', s.first_name, s.last_name, s.dob::date,
  s.gender, s.email, s.emp_type::employment_type, s.hours::numeric, s.start_dt::date,
  'active'::staff_status, s.qualifications, NOW(), NOW()
FROM (VALUES
  ('Sabine',  'Müller',   '1985-03-15', 'female', 'sabine.mueller@sonnenschein.pflege',  'vollzeit', '40', '2022-01-01', ARRAY['Pflegefachkraft', 'HK', 'Wundmanagerin']),
  ('Thomas',  'Schmidt',  '1978-07-22', 'male',   'thomas.schmidt@sonnenschein.pflege',  'vollzeit', '40', '2020-06-01', ARRAY['Pflegefachkraft', 'Praxisanleiter']),
  ('Andrea',  'Weber',    '1990-11-08', 'female', 'andrea.weber@sonnenschein.pflege',    'teilzeit', '30', '2023-03-15', ARRAY['Pflegefachkraft']),
  ('Michael', 'Becker',   '1995-02-14', 'male',   'michael.becker@sonnenschein.pflege',  'teilzeit', '25', '2024-01-10', ARRAY['Pflegehilfskraft']),
  ('Petra',   'Hoffmann', '1968-09-30', 'female', 'petra.hoffmann@sonnenschein.pflege',  'teilzeit', '20', '2019-08-01', ARRAY['Pflegefachkraft', 'Fachkraft für Palliative Care']),
  ('Julia',   'Klein',    '1998-05-19', 'female', 'julia.klein@sonnenschein.pflege',     'minijob',  '10', '2024-09-01', ARRAY['Alltagsbegleiter']),
  ('Stefan',  'Wagner',   '1982-12-03', 'male',   'stefan.wagner@sonnenschein.pflege',   'vollzeit', '40', '2021-04-01', ARRAY['Pflegefachkraft', 'Demenzbeauftragter']),
  ('Monika',  'Schulz',   '1975-06-27', 'female', 'monika.schulz@sonnenschein.pflege',   'vollzeit', '38', '2018-11-15', ARRAY['Pflegefachkraft', 'Ernährungsberatung'])
) AS s(first_name, last_name, dob, gender, email, emp_type, hours, start_dt, qualifications)
WHERE EXISTS (SELECT 1 FROM tenants WHERE id = 'sonnenschein-demo-001')
  AND NOT EXISTS (
    SELECT 1 FROM staff WHERE tenant_id = 'sonnenschein-demo-001' AND email = s.email AND deleted_at IS NULL
  );

-- Step 4: Seed shifts for current month (May 2026) for 6+ staff in sonnenschein-demo-001
-- Idempotent: uses DO NOTHING, no unique constraint on shifts so we check via subquery
-- Guard: only runs when the demo tenant exists (staging/prod, not CI test DB)
DO $$
DECLARE
  v_tenant TEXT := 'sonnenschein-demo-001';
  v_staff_ids TEXT[] := ARRAY(
    SELECT id FROM staff
    WHERE tenant_id = v_tenant AND deleted_at IS NULL
      AND email IN (
        'sabine.mueller@sonnenschein.pflege',
        'thomas.schmidt@sonnenschein.pflege',
        'andrea.weber@sonnenschein.pflege',
        'michael.becker@sonnenschein.pflege',
        'petra.hoffmann@sonnenschein.pflege',
        'julia.klein@sonnenschein.pflege',
        'stefan.wagner@sonnenschein.pflege',
        'monika.schulz@sonnenschein.pflege'
      )
    ORDER BY created_at ASC
  );
  v_sabine TEXT;
  v_thomas TEXT;
  v_andrea TEXT;
  v_michael TEXT;
  v_petra TEXT;
  v_julia TEXT;
  v_stefan TEXT;
  v_monika TEXT;
  d INT;
  v_date TEXT;
  v_dow INT;
BEGIN
  -- Skip entirely if this tenant doesn't exist (CI test environment)
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping shift seed', v_tenant;
    RETURN;
  END IF;

  -- Only seed if we have exactly 0 shifts for May 2026
  IF (SELECT COUNT(*) FROM shifts WHERE tenant_id = v_tenant
      AND shift_date >= '2026-05-01' AND shift_date <= '2026-05-31'
      AND deleted_at IS NULL) = 0 THEN

    IF array_length(v_staff_ids, 1) < 6 THEN
      RAISE NOTICE 'Not enough demo staff in % — skipping shift seed', v_tenant;
      RETURN;
    END IF;

    v_sabine  := v_staff_ids[1];
    v_thomas  := v_staff_ids[2];
    v_andrea  := v_staff_ids[3];
    v_michael := v_staff_ids[4];
    v_petra   := v_staff_ids[5];
    v_julia   := v_staff_ids[6];
    v_stefan  := v_staff_ids[7];
    v_monika  := v_staff_ids[8];

    FOR d IN 1..31 LOOP
      -- Check day exists in May 2026
      BEGIN
        v_date := make_date(2026, 5, d)::TEXT;
      EXCEPTION WHEN datetime_field_overflow THEN
        EXIT;
      END;
      v_dow := EXTRACT(DOW FROM v_date::DATE)::INT; -- 0=Sun, 6=Sat

      -- Sabine: morning every odd day
      IF d % 2 = 1 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_sabine, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      -- Thomas: afternoon odd weekdays
      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_thomas, v_date::DATE, 'afternoon', '13:00', '21:30', 'published', NOW(), NOW());
      END IF;

      -- Andrea: morning Mon/Wed/Fri odd days
      IF d % 2 = 1 AND v_dow IN (1, 3, 5) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_andrea, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      -- Michael: morning Tue/Thu odd days (ensures 6th row)
      IF d % 2 = 1 AND v_dow IN (2, 4) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_michael, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      -- Petra: morning every 3rd day
      IF d % 3 = 0 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_petra, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      -- Julia: morning Mon/Wed/Fri even days
      IF d % 2 = 0 AND v_dow IN (1, 3, 5) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_julia, v_date::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW());
      END IF;

      -- Stefan: evening odd weekdays
      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_stefan, v_date::DATE, 'evening', '15:00', '23:00', 'draft', NOW(), NOW());
      END IF;

      -- Monika: morning odd weekdays
      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_monika, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;
    END LOOP;

    RAISE NOTICE 'Shifts seeded for sonnenschein-demo-001 May 2026';
  ELSE
    RAISE NOTICE 'Shifts already exist for sonnenschein-demo-001 May 2026 — skipping';
  END IF;
END $$;

-- Step 5: Same shift seed for test-tenant-001 (board demo user tenant)
-- Guard: only runs when the tenant exists (staging/prod, not CI test DB)
DO $$
DECLARE
  v_tenant TEXT := 'test-tenant-001';
  v_staff_ids TEXT[] := ARRAY(
    SELECT id FROM staff
    WHERE tenant_id = v_tenant AND deleted_at IS NULL
      AND email IN (
        'sabine.mueller@sonnenschein.pflege',
        'thomas.schmidt@sonnenschein.pflege',
        'andrea.weber@sonnenschein.pflege',
        'michael.becker@sonnenschein.pflege',
        'petra.hoffmann@sonnenschein.pflege',
        'julia.klein@sonnenschein.pflege',
        'stefan.wagner@sonnenschein.pflege',
        'monika.schulz@sonnenschein.pflege'
      )
    ORDER BY created_at ASC
  );
  v_sabine TEXT;
  v_thomas TEXT;
  v_andrea TEXT;
  v_michael TEXT;
  v_petra TEXT;
  v_julia TEXT;
  v_stefan TEXT;
  v_monika TEXT;
  d INT;
  v_date TEXT;
  v_dow INT;
BEGIN
  -- Skip entirely if this tenant doesn't exist (CI test environment)
  IF NOT EXISTS (SELECT 1 FROM tenants WHERE id = v_tenant) THEN
    RAISE NOTICE 'Tenant % not found — skipping shift seed', v_tenant;
    RETURN;
  END IF;

  -- Only if fewer than 6 distinct demo staff have shifts in May 2026
  IF (SELECT COUNT(DISTINCT staff_id) FROM shifts WHERE tenant_id = v_tenant
      AND shift_date >= '2026-05-01' AND shift_date <= '2026-05-31'
      AND deleted_at IS NULL
      AND staff_id IN (SELECT id FROM staff WHERE tenant_id = v_tenant AND deleted_at IS NULL
                       AND email LIKE '%@sonnenschein.pflege')) < 6 THEN

    IF array_length(v_staff_ids, 1) IS NULL OR array_length(v_staff_ids, 1) < 6 THEN
      RAISE NOTICE 'Not enough demo staff in % — skipping shift seed', v_tenant;
      RETURN;
    END IF;

    v_sabine  := v_staff_ids[1];
    v_thomas  := v_staff_ids[2];
    v_andrea  := v_staff_ids[3];
    v_michael := v_staff_ids[4];
    v_petra   := v_staff_ids[5];
    v_julia   := v_staff_ids[6];
    v_stefan  := v_staff_ids[7];
    v_monika  := v_staff_ids[8];

    -- First soft-delete any existing stale shifts for these staff
    UPDATE shifts SET deleted_at = NOW()
    WHERE tenant_id = v_tenant
      AND shift_date >= '2026-05-01' AND shift_date <= '2026-05-31'
      AND staff_id = ANY(v_staff_ids)
      AND deleted_at IS NULL;

    FOR d IN 1..31 LOOP
      BEGIN
        v_date := make_date(2026, 5, d)::TEXT;
      EXCEPTION WHEN datetime_field_overflow THEN
        EXIT;
      END;
      v_dow := EXTRACT(DOW FROM v_date::DATE)::INT;

      IF d % 2 = 1 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_sabine, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_thomas, v_date::DATE, 'afternoon', '13:00', '21:30', 'published', NOW(), NOW());
      END IF;

      IF d % 2 = 1 AND v_dow IN (1, 3, 5) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_andrea, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      IF d % 2 = 1 AND v_dow IN (2, 4) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_michael, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      IF d % 3 = 0 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_petra, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;

      IF d % 2 = 0 AND v_dow IN (1, 3, 5) THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_julia, v_date::DATE, 'morning', '08:00', '12:00', 'published', NOW(), NOW());
      END IF;

      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_stefan, v_date::DATE, 'evening', '15:00', '23:00', 'draft', NOW(), NOW());
      END IF;

      IF d % 2 = 1 AND v_dow BETWEEN 1 AND 5 THEN
        INSERT INTO shifts (id, tenant_id, staff_id, shift_date, shift_type, start_time, end_time, status, created_at, updated_at)
        VALUES (gen_random_uuid(), v_tenant, v_monika, v_date::DATE, 'morning', '06:00', '14:30', 'published', NOW(), NOW());
      END IF;
    END LOOP;

    RAISE NOTICE 'Shifts seeded for test-tenant-001 May 2026';
  ELSE
    RAISE NOTICE 'Sufficient shifts already exist for test-tenant-001 May 2026 — skipping';
  END IF;
END $$;
