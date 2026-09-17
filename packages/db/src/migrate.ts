import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.resolve(__dirname, "../migrations");

// Idempotent column repairs — run before Drizzle so missing columns never block startup.
// Covers cases where __drizzle_migrations has a hash recorded but the SQL never applied.
const REPAIR_SQL = [
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token text",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS invite_token_expires_at timestamptz",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS screenshot_opt_in boolean NOT NULL DEFAULT false",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_number integer",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS tenant_number integer",
  // RBAC: roles[] column — lost in merge conflict (GRAAAAAA-1914 root cause)
  "ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'pflegehilfe'",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS roles user_role[] NOT NULL DEFAULT ARRAY[]::user_role[]",
  // Stripe billing columns (0018_stripe_billing.sql) — may not have applied on staging DB
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN CREATE TYPE subscription_status AS ENUM('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused'); END IF; END $$",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS subscription_status subscription_status",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS grace_period_end timestamptz",
  // Set trialing for any tenants with null subscription_status so billing middleware allows access
  "UPDATE tenants SET subscription_status = 'trialing', trial_ends_at = now() + INTERVAL '365 days' WHERE subscription_status IS NULL",
  // Additional Stripe + tenant columns that Drizzle schema expects (0018, 0038)
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS stripe_customer_id text",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS stripe_subscription_id text",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS current_period_end timestamptz",
  "CREATE TABLE IF NOT EXISTS user_holding_memberships (id text PRIMARY KEY DEFAULT gen_random_uuid(), user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, holding_id text NOT NULL, roles text[] NOT NULL DEFAULT ARRAY['holding_viewer']::text[], created_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT unique_user_holding UNIQUE (user_id, holding_id))",
  "CREATE TABLE IF NOT EXISTS holdings (id text PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(255) NOT NULL, holding_name varchar(255), holding_address jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS holding_id text REFERENCES holdings(id) ON DELETE SET NULL",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_invoice_target varchar(10) NOT NULL DEFAULT 'self'",
  // tenant_config columns (0027, 0042, 0046)
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS self_service_enabled boolean NOT NULL DEFAULT true",
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS availability_feature_enabled boolean NOT NULL DEFAULT true",
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS aktivierte_lk_ids TEXT[] NOT NULL DEFAULT '{}'",
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS default_payment_term_type text",
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS default_factoring_days integer",
  // vehicle_type enum + new values (0046 + 1942 fix)
  "DO $$ BEGIN CREATE TYPE vehicle_type AS ENUM ('pkw', 'e_pkw', 'transporter', 'kleinbus', 'roller', 'fahrrad', 'e-bike', 'other'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TYPE vehicle_type ADD VALUE IF NOT EXISTS 'e_pkw'",
  "ALTER TYPE vehicle_type ADD VALUE IF NOT EXISTS 'kleinbus'",
  "ALTER TYPE vehicle_type ADD VALUE IF NOT EXISTS 'roller'",
  "DO $$ BEGIN CREATE TYPE vehicle_status AS ENUM ('active', 'inactive', 'in_maintenance'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  // vehicles table (0046)
  "CREATE TABLE IF NOT EXISTS vehicles (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name TEXT NOT NULL, license_plate TEXT, type vehicle_type NOT NULL DEFAULT 'pkw', capacity_persons INTEGER NOT NULL DEFAULT 1, notes TEXT, status vehicle_status NOT NULL DEFAULT 'active', created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS vehicles_tenant_id_idx ON vehicles (tenant_id)",
  // privatleistungen + leistungsgrundlagen (0054)
  "CREATE TABLE IF NOT EXISTS privatleistungen (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name VARCHAR(255) NOT NULL, description TEXT, unit_type TEXT NOT NULL DEFAULT 'einsatz', base_price_cents INTEGER NOT NULL DEFAULT 0, time_minutes INTEGER, is_aktiviert BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP NOT NULL DEFAULT NOW(), updated_at TIMESTAMP NOT NULL DEFAULT NOW())",
  "CREATE INDEX IF NOT EXISTS idx_privatleistungen_tenant_id ON privatleistungen(tenant_id)",
  "ALTER TABLE tenant_config ADD COLUMN IF NOT EXISTS leistungsgrundlagen TEXT[] NOT NULL DEFAULT ARRAY['sgb_xi', 'sgb_v']::TEXT[]",
  // pflegedienst_punktwerte (0057) — journal-gap: timestamp mismatch inserted migration out-of-order; table absent on staging; GET /api/v1/settings/tenant/punktwerte returns HTTP 500
  "CREATE TABLE IF NOT EXISTS pflegedienst_punktwerte (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, bundesland TEXT NOT NULL, sgb_typ sgb_type_lk NOT NULL, punktwert_cent_x10000 INTEGER NOT NULL, gueltig_ab DATE NOT NULL, gueltig_bis DATE, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), CONSTRAINT pflegedienst_punktwerte_unique UNIQUE (tenant_id, bundesland, sgb_typ, gueltig_ab))",
  "CREATE INDEX IF NOT EXISTS pflegedienst_punktwerte_tenant_id_idx ON pflegedienst_punktwerte (tenant_id, gueltig_ab DESC)",
  // vehicle_logbook + vehicle_driver_assignments (0055)
  "DO $$ BEGIN CREATE TYPE vehicle_logbook_reason AS ENUM ('tour', 'maintenance', 'private_use', 'other'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE vehicle_logbook_status AS ENUM ('active', 'completed', 'cancelled'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE vehicle_driver_assignment_status AS ENUM ('active', 'inactive'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "CREATE TABLE IF NOT EXISTS vehicle_logbook (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, vehicle_id TEXT NOT NULL, user_id TEXT NOT NULL, reason vehicle_logbook_reason NOT NULL DEFAULT 'other', status vehicle_logbook_status NOT NULL DEFAULT 'active', started_at TIMESTAMPTZ NOT NULL DEFAULT now(), ended_at TIMESTAMPTZ, start_mileage INTEGER, end_mileage INTEGER, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS vehicle_logbook_tenant_id_idx ON vehicle_logbook (tenant_id)",
  "CREATE INDEX IF NOT EXISTS vehicle_logbook_vehicle_id_idx ON vehicle_logbook (vehicle_id)",
  "CREATE TABLE IF NOT EXISTS vehicle_driver_assignments (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, vehicle_id TEXT NOT NULL, user_id TEXT NOT NULL, status vehicle_driver_assignment_status NOT NULL DEFAULT 'active', valid_from TIMESTAMPTZ NOT NULL DEFAULT now(), valid_to TIMESTAMPTZ, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS vehicle_driver_assignments_tenant_id_idx ON vehicle_driver_assignments (tenant_id)",
  "CREATE INDEX IF NOT EXISTS vehicle_driver_assignments_vehicle_id_idx ON vehicle_driver_assignments (vehicle_id)",
  // gkv_directory (0047) — missing from staging due to migration ordering gap
  "CREATE TABLE IF NOT EXISTS gkv_directory (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(255) NOT NULL, short_name VARCHAR(100), ik_nummer VARCHAR(9), type VARCHAR(50), active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
  "CREATE INDEX IF NOT EXISTS idx_gkv_directory_name ON gkv_directory (name)",
  "CREATE INDEX IF NOT EXISTS idx_gkv_directory_ik ON gkv_directory (ik_nummer)",
  // gkv_directory location fields (0110) — street/postal_code/city absent if table was created via repair SQL or migration was journal-recorded without applying (GRAAAAAA-8727)
  "ALTER TABLE gkv_directory ADD COLUMN IF NOT EXISTS street VARCHAR(255)",
  "ALTER TABLE gkv_directory ADD COLUMN IF NOT EXISTS postal_code VARCHAR(10)",
  "ALTER TABLE gkv_directory ADD COLUMN IF NOT EXISTS city VARCHAR(100)",
  // sub_tenants (0059) — missing from staging; hash may be recorded without table creation
  "CREATE TABLE IF NOT EXISTS sub_tenants (id text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name varchar(255) NOT NULL, address jsonb, contact_person varchar(255), phone_number varchar(20), email varchar(255), is_active boolean NOT NULL DEFAULT true, is_draft boolean NOT NULL DEFAULT false, created_at timestamp NOT NULL DEFAULT now(), updated_at timestamp NOT NULL DEFAULT now())",
  // GRAAAAAA-11601: clear all draft sub-tenants — Entwurfstatus vollständig verworfen
  "UPDATE sub_tenants SET is_draft = false, updated_at = NOW() WHERE is_draft = true",
  // GRAAAAAA-12045: sub_tenants organisationsdaten — journal-gap safety net
  "ALTER TABLE sub_tenants ADD COLUMN IF NOT EXISTS rechtsform varchar(100)",
  "ALTER TABLE sub_tenants ADD COLUMN IF NOT EXISTS ik_nummer varchar(20)",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS sub_tenant_id text REFERENCES sub_tenants(id) ON DELETE CASCADE",
  "ALTER TABLE billing_claims ADD COLUMN IF NOT EXISTS sub_tenant_id text REFERENCES sub_tenants(id) ON DELETE CASCADE",
  "ALTER TABLE tours ADD COLUMN IF NOT EXISTS sub_tenant_id text REFERENCES sub_tenants(id) ON DELETE CASCADE",
  // tours vehicle_id + deleted_at (journal-gap: columns in Drizzle schema but absent on staging — causes all tours queries to fail)
  "ALTER TABLE tours ADD COLUMN IF NOT EXISTS vehicle_id text REFERENCES vehicles(id) ON DELETE SET NULL",
  "ALTER TABLE tours ADD COLUMN IF NOT EXISTS deleted_at timestamptz",
  // users reset token columns (0105) — journal-gap safety net: hash may be recorded but ALTER never applied
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_hash text",
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expiry timestamptz",
  // users settings column (belt-and-suspenders: in base migration but journal-gap can cause absence)
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS settings jsonb DEFAULT '{}'::jsonb",
  // sub_tenant_id on users + vehicles (0076) — same migration-gap pattern as 0059
  "ALTER TABLE users ADD COLUMN IF NOT EXISTS sub_tenant_id text REFERENCES sub_tenants(id) ON DELETE SET NULL",
  "CREATE INDEX IF NOT EXISTS idx_users_sub_tenant_id ON users (sub_tenant_id)",
  "ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS sub_tenant_id text REFERENCES sub_tenants(id) ON DELETE SET NULL",
  "CREATE INDEX IF NOT EXISTS idx_vehicles_sub_tenant_id ON vehicles (sub_tenant_id)",
  // staff hourly_rate + cost_center (0078) — may be missing if migration journal not updated
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS hourly_rate numeric(10, 4)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS cost_center varchar(50)",
  // staff MUSS-Felder + staff_qualifications (0074) — same journal-gap pattern
  "DO $$ BEGIN CREATE TYPE primary_qualification_type AS ENUM ('pflegefachkraft', 'pflegehilfskraft', 'pflegeassistent', 'auszubildende', 'honorarkraft', 'sonstige'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE qualification_category_type AS ENUM ('berufsabschluss', 'zusatzqualifikation', 'fortbildung', 'impfnachweis', 'sprachnachweis'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE impf_typ_type AS ENUM ('covid', 'hepatitis_b', 'masern', 'tuberkulose', 'influenza'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE driver_license_class_type AS ENUM ('none', 'b', 'be', 'c1', 'c1e'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS primary_qualification primary_qualification_type DEFAULT 'pflegehilfskraft'",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS driver_license_class driver_license_class_type DEFAULT 'none'",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS home_latitude DOUBLE PRECISION",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS home_longitude DOUBLE PRECISION",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS languages TEXT[]",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS self_service_pin_hash TEXT",
  "ALTER TABLE staff_qualifications ADD COLUMN IF NOT EXISTS qualification_category qualification_category_type DEFAULT 'berufsabschluss'",
  "ALTER TABLE staff_qualifications ADD COLUMN IF NOT EXISTS impf_typ impf_typ_type",
  "ALTER TABLE staff_qualifications ADD COLUMN IF NOT EXISTS expiry_date DATE",
  // staff Vollkostensatz/Lohnbuchhaltung (0079) — same journal-gap pattern
  "DO $$ BEGIN CREATE TYPE salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE tax_class_type AS ENUM ('1', '2', '3', '4', '5', '6'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE religious_affiliation_type AS ENUM ('none', 'roman_catholic', 'protestant', 'jewish', 'islamic', 'free_church', 'other'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS salutation salutation_type DEFAULT 'keine_angabe'",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS mobile_phone varchar(20)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS emergency_contact jsonb",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS tax_id varchar(20)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS social_security_number varchar(30)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS tax_class tax_class_type",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS religious_affiliation religious_affiliation_type DEFAULT 'none'",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS health_insurance varchar(100)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS iban varchar(34)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS bic varchar(11)",
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS gross_salary_cents integer",
  // tenant_leistungskomplex_overrides (0077) — missing from staging; same journal-gap pattern as 0073/0076/0078/0079
  "CREATE TABLE IF NOT EXISTS tenant_leistungskomplex_overrides (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, lk_id TEXT NOT NULL REFERENCES leistungskomplexe(id) ON DELETE CASCADE, custom_time_minutes INTEGER, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), CONSTRAINT unique_tenant_lk UNIQUE (tenant_id, lk_id))",
  "CREATE INDEX IF NOT EXISTS tenant_lk_overrides_tenant_idx ON tenant_leistungskomplex_overrides (tenant_id)",
  "CREATE INDEX IF NOT EXISTS tenant_lk_overrides_lk_idx ON tenant_leistungskomplex_overrides (lk_id)",
  // patients metadata fields (0082) — journal-gap: migration ran locally but hash mismatch on staging; all 4 columns absent
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS schluessel_nummer TEXT",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS sprach_präferenz TEXT DEFAULT 'de'",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS besuchs_hinweise TEXT",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS diagnoses JSONB",
  // patients spoken_languages (0084, renamed from 0081) — journal-gap: hash recorded under old number, SQL never applied on staging
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS spoken_languages TEXT[] DEFAULT ARRAY[]::TEXT[]",
  // patients columns from 0027 + 0049 — may be absent on staging due to journal-gap; seed-demo fails without them
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS lat_microdeg INTEGER",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS lng_microdeg INTEGER",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS behandlungspflege_budget_cents INTEGER",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS versorgungsbeginn DATE",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS versorgungsende DATE",
  // NRW LK catalog data (0083+0085) — pricing_model column missing on staging (0083 journal-gap); must ADD COLUMN before INSERT
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pricing_model') THEN CREATE TYPE pricing_model AS ENUM ('fixed', 'per_minute'); END IF; END $$",
  "ALTER TABLE leistungskomplexe ADD COLUMN IF NOT EXISTS pricing_model pricing_model NOT NULL DEFAULT 'fixed'",
  "INSERT INTO leistungskomplexe (bundesland, lk_number, name, sgb_type_lk, base_price_cents, time_minutes, valid_from, pricing_model) VALUES ('NRW','01a','Grundpflege - Teilleistung - Körperpflege','XI',2845,25,'2024-01-01','fixed'),('NRW','01b','Grundpflege - Teilleistung - Kontinenzförderung','XI',1490,10,'2024-01-01','fixed'),('NRW','02','Grundpflege - Vollleistung','XI',4840,45,'2024-01-01','fixed'),('NRW','03a','Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel','XI',2345,15,'2024-01-01','fixed'),('NRW','03b','Behandlungspflege - Kompressionstherapie, Wundbehandlung','XI',2890,20,'2024-01-01','fixed'),('NRW','03c','Behandlungspflege - Katheteraustausch, Stomaversorgung','XI',3450,25,'2024-01-01','fixed'),('NRW','04a','Hauswirtschaftliche Versorgung - Reinigung Wohnung','XI',1995,25,'2024-01-01','fixed'),('NRW','04b','Hauswirtschaftliche Versorgung - Wäscheversorgung','XI',1345,15,'2024-01-01','fixed'),('NRW','04c','Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln','XI',1595,20,'2024-01-01','fixed'),('NRW','04d','Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten','XI',1795,20,'2024-01-01','fixed'),('NRW','05a','Betreuung - Beaufsichtigung & Anleitung (grundsätzlich)','XI',1445,15,'2024-01-01','fixed') ON CONFLICT ON CONSTRAINT leistungskomplexe_bundesland_lk_number_valid_from_unique DO NOTHING",
  // care_plans.created_by FK: drop old staff FK, add users FK (GRAAAAAA-2539)
  "ALTER TABLE care_plans DROP CONSTRAINT IF EXISTS care_plans_created_by_staff_id_fk",
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'care_plans_created_by_users_id_fk') THEN ALTER TABLE care_plans ADD CONSTRAINT care_plans_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT; END IF; END $$",
  // vehicle_logbook.tour_id (0063) — journal-gap: migration 0063 added tour_id to vehicle_logbook but hash was
  // already recorded; column absent on staging causes Drizzle .select() to fail with HTTP 500 (GRAAAAAA-2558)
  "ALTER TABLE vehicle_logbook ADD COLUMN IF NOT EXISTS tour_id TEXT REFERENCES tours(id) ON DELETE SET NULL",
  "CREATE INDEX IF NOT EXISTS vehicle_logbook_tour_id_idx ON vehicle_logbook (tour_id)",
  // employee_sub_tenants (GRAAAAAA-2565) — table defined in Drizzle schema but never reached via incremental migrations;
  // PUT /api/v1/users/:id/scope fails with 500 when attempting DELETE on missing table
  "CREATE TABLE IF NOT EXISTS employee_sub_tenants (employee_id uuid NOT NULL, sub_tenant_id uuid NOT NULL, CONSTRAINT employee_sub_tenants_employee_id_sub_tenant_id_pk PRIMARY KEY (employee_id, sub_tenant_id))",
  // GRAAAAAA-2580: Fix demo user placeholder names — replace placeholder names with realistic German names
  "UPDATE users SET first_name = 'Anna', last_name = 'Müller' WHERE email = 'gf@sonnenschein.pflege' AND (first_name = 'Demo' OR first_name = 'Geschäftsführung' OR last_name = 'Board')",
  "UPDATE users SET first_name = 'Stefan', last_name = 'Becker' WHERE email = 'pdl@sonnenschein.pflege' AND (first_name = 'Pflegedienstleitung' OR last_name = 'Dienstleitung')",
  "UPDATE users SET first_name = 'Lisa', last_name = 'Schmidt' WHERE email = 'pflege1@sonnenschein.pflege' AND (first_name = 'Pflege' OR last_name = 'Kraft')",
  "UPDATE users SET first_name = 'Tobias', last_name = 'Wagner' WHERE email = 'pflege2@sonnenschein.pflege' AND (first_name = 'Pflege' OR last_name = 'Kraft')",
  "UPDATE users SET first_name = 'Sandra', last_name = 'Hoffmann' WHERE email = 'admin@sonnenschein.pflege' AND (first_name = 'Demo' OR last_name = 'Board')",
  "UPDATE users SET first_name = 'Markus', last_name = 'Klein' WHERE email = 'pflege3@sonnenschein.pflege' AND (first_name = 'Pflege' OR last_name = 'Kraft')",
  "UPDATE users SET first_name = 'Julia', last_name = 'Bauer' WHERE email = 'pdl2@sonnenschein.pflege' AND (first_name = 'Pflege' OR last_name = 'Dienstleitung')",
  "UPDATE users SET first_name = 'Christoph', last_name = 'Weber' WHERE email = 'gf2@sonnenschein.pflege' AND (first_name = 'Geschäftsführung' OR last_name = 'Führung')",
  // GRAAAAAA-2579 FIX: Correct email domain — staging uses @aivio.test not @sonnenschein.pflege
  "UPDATE users SET first_name = 'Michael', last_name = 'Wagner' WHERE email = 'board@aivio.test' AND (first_name = 'Demo' OR last_name = 'Board')",
  "UPDATE users SET first_name = 'Anna', last_name = 'Müller' WHERE email = 'gf@aivio.test' AND last_name IN ('Führung', 'GF')",
  "UPDATE users SET first_name = 'Stefan', last_name = 'Becker' WHERE email = 'pdl@aivio.test' AND last_name IN ('Dienstleitung', 'PDL')",
  "UPDATE users SET first_name = 'Lisa', last_name = 'Schmidt' WHERE email = 'pflege@aivio.test' AND last_name IN ('Kraft', 'Pflege')",
  // Create staff records with qualifications for staging demo users (idempotent via NOT EXISTS)
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Michael', 'Wagner', 'sonstige' FROM users u WHERE u.email = 'board@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Anna', 'Müller', 'sonstige' FROM users u WHERE u.email = 'gf@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Stefan', 'Becker', 'pflegefachkraft' FROM users u WHERE u.email = 'pdl@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Lisa', 'Schmidt', 'pflegefachkraft' FROM users u WHERE u.email = 'pflege@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  // Update staff name for board user if already exists with wrong name
  "UPDATE staff SET first_name = 'Michael', last_name = 'Wagner' WHERE user_id = (SELECT id FROM users WHERE email = 'board@aivio.test') AND (first_name = 'Demo' OR last_name = 'Board')",
  // Add 4 more demo users to reach 8 — idempotent via NOT EXISTS
  "INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, role, active, roles) SELECT gen_random_uuid()::text, u.tenant_id, 'tobias.wagner@aivio.test', u.password_hash, 'Tobias', 'Wagner', 'pflegehilfe', true, ARRAY[]::user_role[] FROM users u WHERE u.email = 'board@aivio.test' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'tobias.wagner@aivio.test')",
  "INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, role, active, roles) SELECT gen_random_uuid()::text, u.tenant_id, 'sandra.hoffmann@aivio.test', u.password_hash, 'Sandra', 'Hoffmann', 'billing', true, ARRAY[]::user_role[] FROM users u WHERE u.email = 'board@aivio.test' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'sandra.hoffmann@aivio.test')",
  "INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, role, active, roles) SELECT gen_random_uuid()::text, u.tenant_id, 'markus.klein@aivio.test', u.password_hash, 'Markus', 'Klein', 'caregiver', true, ARRAY[]::user_role[] FROM users u WHERE u.email = 'board@aivio.test' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'markus.klein@aivio.test')",
  "INSERT INTO users (id, tenant_id, email, password_hash, first_name, last_name, role, active, roles) SELECT gen_random_uuid()::text, u.tenant_id, 'julia.bauer@aivio.test', u.password_hash, 'Julia', 'Bauer', 'coordinator', true, ARRAY[]::user_role[] FROM users u WHERE u.email = 'board@aivio.test' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'julia.bauer@aivio.test')",
  // Create staff records for the 4 new users
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Tobias', 'Wagner', 'pflegehilfskraft' FROM users u WHERE u.email = 'tobias.wagner@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Sandra', 'Hoffmann', 'sonstige' FROM users u WHERE u.email = 'sandra.hoffmann@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Markus', 'Klein', 'pflegefachkraft' FROM users u WHERE u.email = 'markus.klein@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  "INSERT INTO staff (id, tenant_id, user_id, first_name, last_name, primary_qualification) SELECT gen_random_uuid()::text, u.tenant_id, u.id, 'Julia', 'Bauer', 'pflegefachkraft' FROM users u WHERE u.email = 'julia.bauer@aivio.test' AND NOT EXISTS (SELECT 1 FROM staff WHERE user_id = u.id)",
  // GRAAAAAA-2622: Seed SIS-Assessments for demo patients that have none (idempotent, staging repair)
  // Targets only the demo tenant (via board@aivio.test), uses pdl@aivio.test staff as creator
  'DO $$ DECLARE v_staff_id TEXT; BEGIN SELECT s.id INTO v_staff_id FROM staff s JOIN users u ON u.id = s.user_id WHERE u.email = \'pdl@aivio.test\' LIMIT 1; IF v_staff_id IS NOT NULL THEN INSERT INTO sis_assessments (id, tenant_id, patient_id, assessment_date, thematic_field_1, thematic_field_2, thematic_field_3, thematic_field_4, thematic_field_5, thematic_field_6, individual_risk, main_problem, created_by, created_at) SELECT gen_random_uuid()::text, p.tenant_id, p.id, \'2026-01-15\', \'{"title":"Kognition und Kommunikation","level":2,"notes":"Leichte Einschränkungen in der verbalen Kommunikation"}\'::jsonb, \'{"title":"Mobilität und Beweglichkeit","level":3,"notes":"Eingeschränkte Gehfähigkeit, Gehhilfe erforderlich"}\'::jsonb, \'{"title":"Verhaltensweisen und psychische Problemlagen","level":1,"notes":"Keine wesentlichen Verhaltensauffälligkeiten"}\'::jsonb, \'{"title":"Selbstversorgung","level":3,"notes":"Deutliche Einschränkungen bei Körperpflege und Ankleiden"}\'::jsonb, \'{"title":"Krankheits- und Therapiebewältigung","level":2,"notes":"Unterstützung bei Medikamentengabe erforderlich"}\'::jsonb, \'{"title":"Gestaltung des Alltagslebens und sozialer Kontakte","level":1,"notes":"Familiäres Umfeld vorhanden, Tagesstruktur weitgehend erhalten"}\'::jsonb, \'{"sturzrisiko":true,"dekubitusrisiko":false,"schmerz":"mittel"}\'::jsonb, \'Multimorbidität mit Schwerpunkt Mobilität und Selbstversorgung\', v_staff_id, now() FROM patients p WHERE p.tenant_id = (SELECT tenant_id FROM users WHERE email = \'board@aivio.test\' LIMIT 1) AND p.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM sis_assessments sa WHERE sa.patient_id = p.id); END IF; END $$',
  // shifts tour fields (0071, renamed from 0069) — journal-gap: migration hash mismatch may have prevented columns
  // from applying on staging; causes HTTP 500 on all /api/v1/shifts queries (GRAAAAAA-2627 root cause)
  "ALTER TABLE shifts ADD COLUMN IF NOT EXISTS tour_id text REFERENCES tours(id) ON DELETE SET NULL",
  "CREATE INDEX IF NOT EXISTS shifts_tour_id_idx ON shifts(tour_id)",
  "ALTER TABLE shifts ADD COLUMN IF NOT EXISTS tour_name text",
  "ALTER TABLE shifts ADD COLUMN IF NOT EXISTS patient_count integer",
  // care_plans Freigabe-Status columns (0027_leistungsplanung_module.sql) — may be absent if migration
  // ran with a journal-gap or if estimates table FK caused the ALTER TABLE to roll back (GRAAAAAA-2668)
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS lp_status text NOT NULL DEFAULT 'draft'; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS approved_by_user_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS approved_at timestamptz; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS freigabe_note text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS linked_estimate_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  // care_plans SIS-optional columns (GRAAAAAA-2668 repair v4) — each statement in own DO block so
  // FK errors or type mismatches don't abort the connection for subsequent statements.
  // FK constraints removed from column-add statements (added separately below with EXCEPTION guards).
  "DO $$ BEGIN CREATE TYPE plan_source AS ENUM ('sis', 'hkp_verordnung', 'pflegevertrag', 'kostenvoranschlag', 'manuell'); EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ALTER COLUMN sis_id DROP NOT NULL; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS plan_source plan_source NOT NULL DEFAULT 'sis'; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS hkp_verordnung_id uuid; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS pflegevertrag_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS kostenvoranschlag_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE care_plans ADD COLUMN IF NOT EXISTS manual_reason text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN ALTER TABLE hkp_verordnungen ADD COLUMN IF NOT EXISTS care_plan_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN CREATE INDEX IF NOT EXISTS hkp_verordnungen_care_plan_idx ON hkp_verordnungen (care_plan_id); EXCEPTION WHEN OTHERS THEN null; END $$",
  // verordnungen.care_plan_id — was in migration 0027 CREATE TABLE but may have been added to the file
  // after staging was initially set up; repair idempotently here (GRAAAAAA-2668)
  "DO $$ BEGIN ALTER TABLE verordnungen ADD COLUMN IF NOT EXISTS care_plan_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  // patient_contacts (GRAAAAAA-2598 Bug 4 + GRAAAAAA-7482 BUG-2) — table defined in schema but never reached via incremental migrations; old migration may have created table with relationship_type (varchar) instead of relationship (enum)
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contact_relationship') THEN CREATE TYPE contact_relationship AS ENUM ('family', 'friend', 'legal_guardian', 'doctor', 'tandem_care', 'other'); END IF; END $$",
  "ALTER TYPE contact_relationship ADD VALUE IF NOT EXISTS 'tandem_care'",
  "CREATE TABLE IF NOT EXISTS patient_contacts (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, first_name VARCHAR(100) NOT NULL, last_name VARCHAR(100) NOT NULL, relationship contact_relationship NOT NULL, phone VARCHAR(20), email VARCHAR(255), is_primary BOOLEAN NOT NULL DEFAULT false, notes TEXT, consent_given_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS patient_contacts_patient_id_idx ON patient_contacts (patient_id)",
  // patient_contacts relationship column migration (old schema used relationship_type varchar)
  "DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_contacts' AND column_name = 'relationship_type') AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_contacts' AND column_name = 'relationship') THEN ALTER TABLE patient_contacts ALTER COLUMN relationship_type TYPE contact_relationship USING relationship_type::contact_relationship; ALTER TABLE patient_contacts RENAME COLUMN relationship_type TO relationship; END IF; END $$",
  // DNQP Demenz (GRAAAAAA-2860): visits fields added after 0099 ran on staging
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'mood_status') THEN CREATE TYPE mood_status AS ENUM ('happy', 'calm', 'anxious', 'agitated', 'depressed', 'neutral', 'unknown'); END IF; END $$",
  "ALTER TABLE visits ADD COLUMN IF NOT EXISTS dementia_note TEXT",
  "ALTER TABLE visits ADD COLUMN IF NOT EXISTS mood_status mood_status",
  // GRAAAAAA-2860 migration 0091_early_thunderbird skipped on staging due to timestamp ordering
  // (0096_equipment_checklist was merged first with a later timestamp, so drizzle skipped 0091-0100)
  "DO $$ BEGIN CREATE TYPE hkp_status AS ENUM('active', 'expired', 'expiring_soon', 'none'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE skin_status AS ENUM('ok', 'redness', 'lesion', 'decubitus_1', 'decubitus_2', 'decubitus_3', 'decubitus_4'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "DO $$ BEGIN CREATE TYPE narcotic_administration_status AS ENUM('administered', 'cancelled', 'error'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS hkp_status hkp_status",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS hkp_expiry_date date",
  "ALTER TABLE patient_assessments ADD COLUMN IF NOT EXISTS interval_days numeric(5)",
  "CREATE TABLE IF NOT EXISTS angehoerige_access (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, client_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, email text NOT NULL, consent_date timestamptz NOT NULL, consent_documented_by text NOT NULL REFERENCES staff(id) ON DELETE RESTRICT, created_at timestamptz DEFAULT now() NOT NULL, deleted_at timestamptz)",
  "CREATE TABLE IF NOT EXISTS biography (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, client_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, lebensgeschichte text, vorlieben jsonb, ressourcen text, kommunikation text, soziales_netz text, created_at timestamptz DEFAULT now() NOT NULL, updated_at timestamptz DEFAULT now() NOT NULL, deleted_at timestamptz)",
  "CREATE TABLE IF NOT EXISTS biography_entry (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, biography_id uuid NOT NULL REFERENCES biography(id) ON DELETE CASCADE, feld text NOT NULL, inhalt text NOT NULL, autor_typ text NOT NULL, timestamp timestamptz DEFAULT now() NOT NULL)",
  "CREATE TABLE IF NOT EXISTS caregiver_education (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, client_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, education_date date NOT NULL, topic text NOT NULL, attendee text NOT NULL, comprehension_confirmed boolean DEFAULT false NOT NULL, educated_by text REFERENCES staff(id) ON DELETE SET NULL, created_at timestamptz DEFAULT now() NOT NULL, updated_at timestamptz DEFAULT now() NOT NULL)",
  "CREATE TABLE IF NOT EXISTS skin_assessments (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, client_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, assessment_date date NOT NULL, regions jsonb, risk_factors jsonb, created_by text NOT NULL REFERENCES staff(id) ON DELETE RESTRICT, created_at timestamptz DEFAULT now() NOT NULL, updated_at timestamptz DEFAULT now() NOT NULL)",
  "CREATE TABLE IF NOT EXISTS skin_photos (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, client_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, skin_assessment_id uuid REFERENCES skin_assessments(id) ON DELETE CASCADE, photo_url text NOT NULL, taken_at timestamptz NOT NULL, consent_confirmed boolean DEFAULT false NOT NULL, consent_type text, taken_by text REFERENCES staff(id) ON DELETE SET NULL, created_at timestamptz DEFAULT now() NOT NULL)",
  "CREATE TABLE IF NOT EXISTS narcotic_prescriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, hkp_verordnung_id uuid NOT NULL REFERENCES hkp_verordnungen(id) ON DELETE CASCADE, praeparat_name text NOT NULL, wirkstoff text NOT NULL, menge numeric(10,2) NOT NULL, einheit text NOT NULL, dosierung text NOT NULL, verordnungsdatum timestamptz DEFAULT now() NOT NULL, gueltig_ab timestamptz NOT NULL, gueltig_bis timestamptz NOT NULL, apotheken_id text, status text DEFAULT 'active' NOT NULL, created_at timestamptz DEFAULT now() NOT NULL, updated_at timestamptz DEFAULT now() NOT NULL)",
  "CREATE TABLE IF NOT EXISTS narcotic_administrations (id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, prescription_id uuid NOT NULL REFERENCES narcotic_prescriptions(id) ON DELETE RESTRICT, praeparat_name text NOT NULL, wirkstoff text NOT NULL, menge numeric(10,2) NOT NULL, einheit text NOT NULL, zeitpunkt timestamptz NOT NULL, status narcotic_administration_status DEFAULT 'administered' NOT NULL, pflegekraft_id uuid NOT NULL, pflegekraft_signatur text NOT NULL, notizen text, created_at timestamptz DEFAULT now() NOT NULL, updated_at timestamptz DEFAULT now() NOT NULL)",
  // patients.salutation from migration 0086 (also skipped)
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'salutation_type') THEN CREATE TYPE salutation_type AS ENUM ('herr', 'frau', 'divers', 'keine_angabe'); END IF; END $$",
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS salutation salutation_type DEFAULT 'keine_angabe'",
  // annex_type + annex_action (0020_dsgvo_annex_module) — may already exist if drizzle/ schema was applied separately
  "DO $$ BEGIN CREATE TYPE \"public\".\"annex_type\" AS ENUM('A', 'B', 'C', 'D'); EXCEPTION WHEN duplicate_object THEN NULL; END $$",
  "DO $$ BEGIN CREATE TYPE \"public\".\"annex_action\" AS ENUM('signed', 'revoked', 'acknowledged'); EXCEPTION WHEN duplicate_object THEN NULL; END $$",
  // DNQP tables from 0099 (also skipped due to timestamp): dementia_profiles, care_continuity, tour_protocol_entries
  "CREATE TABLE IF NOT EXISTS dementia_profiles (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, client_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, cognitive_score INTEGER, assessment_date DATE NOT NULL, assessed_by TEXT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT, biography_data JSONB, interventions JSONB, next_assessment_date DATE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), deleted_at TIMESTAMPTZ)",
  "DO $$ BEGIN CREATE INDEX IF NOT EXISTS idx_dementia_profiles_client_tenant ON dementia_profiles(client_id, tenant_id) WHERE deleted_at IS NULL; EXCEPTION WHEN OTHERS THEN null; END $$",
  "CREATE TABLE IF NOT EXISTS care_continuity (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, client_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, primary_caregiver_id TEXT NOT NULL REFERENCES staff(id) ON DELETE RESTRICT, active_since DATE, change_alert_enabled BOOLEAN DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), deleted_at TIMESTAMPTZ)",
  "DO $$ BEGIN CREATE INDEX IF NOT EXISTS idx_care_continuity_client_tenant ON care_continuity(client_id, tenant_id) WHERE deleted_at IS NULL; EXCEPTION WHEN OTHERS THEN null; END $$",
  "DO $$ BEGIN CREATE INDEX IF NOT EXISTS idx_care_continuity_primary_caregiver ON care_continuity(primary_caregiver_id); EXCEPTION WHEN OTHERS THEN null; END $$",
  // care_interruptions + patient_care_periods (0080) — journal-gap: may have been skipped if timestamp ordering or hash mismatch
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'interruption_type') THEN CREATE TYPE interruption_type AS ENUM('KRANKENHAUS', 'REHABILITATION', 'KURZZEITPFLEGE', 'URLAUB_KLIENT', 'SONSTIGES'); END IF; END $$",
  "CREATE TABLE IF NOT EXISTS patient_care_periods (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, start_date DATE NOT NULL, end_date DATE, reason_for_interruption TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS patient_care_periods_patient_id_idx ON patient_care_periods (patient_id)",
  "CREATE TABLE IF NOT EXISTS care_interruptions (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, care_period_id TEXT, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, type interruption_type NOT NULL, start_date DATE NOT NULL, end_date DATE, notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS care_interruptions_patient_id_idx ON care_interruptions (patient_id)",
  // pflegegrad_verlauf tenant_id (GRAAAAAA-7482 BUG-1a) — migration 0081_add_tenant_id_to_pflegegrad_verlauf skipped due to journal-gap; table exists but tenant_id column missing
  "ALTER TABLE pflegegrad_verlauf ADD COLUMN IF NOT EXISTS tenant_id text NOT NULL DEFAULT '' REFERENCES tenants(id) ON DELETE CASCADE",
  "CREATE INDEX IF NOT EXISTS idx_pflegegrad_verlauf_tenant ON pflegegrad_verlauf(tenant_id)",
  "UPDATE pflegegrad_verlauf SET tenant_id = (SELECT tenant_id FROM patients WHERE patients.id = pflegegrad_verlauf.patient_id) WHERE tenant_id = ''",
  // doctors_directory (0095) — full-text search for doctors registry (KBV Arztsuche)
  "CREATE TABLE IF NOT EXISTS doctors_directory (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), lanr VARCHAR(9) UNIQUE, bsnr VARCHAR(9), vorname VARCHAR(100), nachname VARCHAR(100) NOT NULL, fachgebiet VARCHAR(100), praxis_name VARCHAR(255), street VARCHAR(255), postal_code VARCHAR(10), city VARCHAR(100), phone VARCHAR(30), bundesland VARCHAR(50), active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), search_vector tsvector)",
  "CREATE INDEX IF NOT EXISTS doctors_directory_postal_code_idx ON doctors_directory (postal_code)",
  "CREATE INDEX IF NOT EXISTS doctors_directory_bundesland_idx ON doctors_directory (bundesland)",
  "CREATE INDEX IF NOT EXISTS doctors_directory_name_idx ON doctors_directory (nachname, vorname)",
  // doctors_directory search_vector for full-text search (0106) — journal-gap: migration exists but may not apply on fresh test DBs
  "ALTER TABLE doctors_directory ADD COLUMN IF NOT EXISTS search_vector tsvector",
  "CREATE INDEX IF NOT EXISTS doctors_directory_gin_idx ON doctors_directory USING GIN(search_vector)",
  // doctors_directory.titel (0115) — journal-gap safety net
  "ALTER TABLE doctors_directory ADD COLUMN IF NOT EXISTS titel VARCHAR(20)",
  // doctors + patient_doctors (0064) — journal-gap safety net: table may not exist if migration
  // hash was recorded but CREATE TABLE never executed on staging (GRAAAAAA-9206 root cause)
  "CREATE TABLE IF NOT EXISTS doctors (id TEXT PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, lanr TEXT, nachname TEXT NOT NULL, vorname TEXT, fachgebiet TEXT, strasse TEXT, plz TEXT, ort TEXT, telefon TEXT, fax TEXT, bsnr TEXT, created_at TIMESTAMP NOT NULL DEFAULT now(), updated_at TIMESTAMP NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS doctors_tenant_id_idx ON doctors (tenant_id)",
  "CREATE TABLE IF NOT EXISTS patient_doctors (patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE, doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE, tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, is_hausarzt BOOLEAN NOT NULL DEFAULT false, gueltig_von DATE, gueltig_bis DATE, created_at TIMESTAMP NOT NULL DEFAULT now(), updated_at TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT patient_doctors_unique UNIQUE (patient_id, doctor_id))",
  "CREATE INDEX IF NOT EXISTS patient_doctors_patient_id_idx ON patient_doctors (patient_id)",
  "CREATE INDEX IF NOT EXISTS patient_doctors_doctor_id_idx ON patient_doctors (doctor_id)",
  // doctors.titel (0114) — journal-gap safety net
  "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS titel TEXT",
  // doctors.vorname + titel nullable (0114/0119) — belt-and-suspenders; safe on any version
  "ALTER TABLE doctors ALTER COLUMN vorname DROP NOT NULL",
  "ALTER TABLE doctors ALTER COLUMN titel DROP NOT NULL",
  // doctors.praxis_name + unique index (0125/0126) — GRAAAAAA-11853
  // 0126 replaces partial index (WHERE lanr IS NOT NULL) with non-partial so ON CONFLICT (tenant_id, lanr) works
  "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS praxis_name TEXT",
  "DROP INDEX IF EXISTS doctors_tenant_lanr_unique",
  "CREATE UNIQUE INDEX IF NOT EXISTS doctors_tenant_lanr_unique ON doctors (tenant_id, lanr)",
  // doctors.central_directory_id + copied_at (0123) — GRAAAAAA-9206 journal-gap safety net
  "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS central_directory_id text REFERENCES doctors_directory(id) ON DELETE SET NULL",
  "ALTER TABLE doctors ADD COLUMN IF NOT EXISTS copied_at timestamptz",
  "CREATE INDEX IF NOT EXISTS idx_doctors_central_directory_id ON doctors (central_directory_id) WHERE central_directory_id IS NOT NULL",
  // tenants.doctor_sync_notification_dismissed_at (0124) — GRAAAAAA-9206 journal-gap safety net
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS doctor_sync_notification_dismissed_at timestamptz",
  "CREATE INDEX IF NOT EXISTS idx_tenants_doctor_sync_dismissed ON tenants (doctor_sync_notification_dismissed_at)",
  // tenants TI-Konnektivität (0127) — GRAAAAAA-12298 journal-gap safety net: migration hash recorded but
  // columns absent on staging (confirmed in CI run 29419695795 + 29424692276); kim_address triggers seed failure
  "DO $$ BEGIN CREATE TYPE ti_gateway_provider AS ENUM ('rise', 'famedly', 'akquinet', 'eigener'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS kim_address varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS ti_gateway_provider ti_gateway_provider",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS smcb_card_id varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS approved_kassen jsonb DEFAULT '[]'::jsonb",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_name varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_ik varchar(9)",
  // patient_contacts address + marker fields (0109) — GRAAAAAA-8746
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS street varchar(255)",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS postal_code varchar(10)",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS city varchar(100)",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS is_emergency_contact boolean DEFAULT false NOT NULL",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS is_legal_guardian boolean DEFAULT false NOT NULL",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS has_power_of_attorney boolean DEFAULT false NOT NULL",
  "ALTER TABLE patient_contacts ADD COLUMN IF NOT EXISTS is_billing_recipient boolean DEFAULT false NOT NULL",
  // patients.kostentraeger_selbstanteil (0109) — GRAAAAAA-8746
  "ALTER TABLE patients ADD COLUMN IF NOT EXISTS kostentraeger_selbstanteil boolean DEFAULT false NOT NULL",
  // doctors_directory search_vector population with German umlaut normalization (GRAAAAAA-8815)
  "UPDATE doctors_directory SET search_vector = setweight(to_tsvector('german', coalesce(nachname, '') || ' ' || coalesce(vorname, '') || ' ' || coalesce(fachgebiet, '') || ' ' || coalesce(city, '') || ' ' || coalesce(praxis_name, '')), 'A') WHERE search_vector IS NULL OR search_vector = ''",
  // doctors_directory trigger to auto-update search_vector on changes
  "CREATE OR REPLACE FUNCTION doctors_directory_search_vector_update() RETURNS trigger AS $$ BEGIN NEW.search_vector := setweight(to_tsvector('german', coalesce(NEW.nachname, '') || ' ' || coalesce(NEW.vorname, '') || ' ' || coalesce(NEW.fachgebiet, '') || ' ' || coalesce(NEW.city, '') || ' ' || coalesce(NEW.praxis_name, '')), 'A'); RETURN NEW; END $$ LANGUAGE plpgsql",
  "CREATE TRIGGER doctors_directory_search_vector_trigger BEFORE INSERT OR UPDATE ON doctors_directory FOR EACH ROW EXECUTE FUNCTION doctors_directory_search_vector_update()",
  // gkv_directory seed — idempotent insert of all major Kassen (GRAAAAAA-8727)
  // seed-demo.ts skips if ANY entry exists, so staging may have stale/incomplete data from old seed runs
  `INSERT INTO gkv_directory (name, type, active)
   SELECT t.name, t.type, true
   FROM (VALUES
     ('AOK Bayern','AOK'),
     ('AOK Rheinland/Hamburg','AOK'),
     ('AOK NordWest','AOK'),
     ('AOK Nordost','AOK'),
     ('AOK Baden-Württemberg','AOK'),
     ('AOK Sachsen-Anhalt','AOK'),
     ('AOK PLUS','AOK'),
     ('AOK Hessen','AOK'),
     ('AOK Niedersachsen','AOK'),
     ('Techniker Krankenkasse','TK'),
     ('Barmer','Barmer'),
     ('DAK-Gesundheit','DAK'),
     ('KKH – Kaufmännische Krankenkasse','KKH'),
     ('HEK – Hanseatische Krankenkasse','HEK'),
     ('IKK Classic','IKK'),
     ('IKK Südwest','IKK'),
     ('BKK VBU','BKK'),
     ('BIG direkt gesund','BIG'),
     ('hkk – Handelskrankenkasse','hkk'),
     ('Pronova BKK','BKK'),
     ('Siemens BKK','BKK'),
     ('Bosch BKK','BKK'),
     ('mhplus BKK','BKK'),
     ('vivida BKK','BKK'),
     ('Audi BKK','BKK'),
     ('BKK firmus','BKK'),
     ('energie-BKK','BKK'),
     ('Debeka BKK','BKK'),
     ('Knappschaft','Knappschaft'),
     ('KNAPPSCHAFT','Knappschaft')
   ) AS t(name, type)
   WHERE NOT EXISTS (SELECT 1 FROM gkv_directory WHERE gkv_directory.name = t.name)`,
  // doctors_directory seed — idempotent NRW demo doctors (GRAAAAAA-8727)
  // lanr is UNIQUE so ON CONFLICT DO NOTHING is safe; adds missing doctors without touching existing ones
  `INSERT INTO doctors_directory (lanr, bsnr, vorname, nachname, fachgebiet, praxis_name, street, postal_code, city, phone, bundesland)
   VALUES
     ('123456789','987654321','Michael','Schmidt','Allgemeinmedizin','Gemeinschaftspraxis am Markt','Marktstraße 15','40210','Düsseldorf','+49 211 1234567','NRW'),
     ('234567890','876543210','Anna','Müller','Pädiatrie','Kinderarztpraxis Müller','Berliner Allee 42','40212','Düsseldorf','+49 211 2345678','NRW'),
     ('345678901','765432109','Thomas','Weber','Orthopädie','Orthopädie am Rhein','Königsallee 88','40215','Düsseldorf','+49 211 3456789','NRW'),
     ('456789012','654321098','Sabine','Wagner','Gynäkologie','Frauenarztpraxis Wagner','Schadowstraße 23','40211','Düsseldorf','+49 211 4567890','NRW'),
     ('567890123','543210987','Peter','Becker','Kardiologie','Herzzentrum Düsseldorf','Moorenstraße 5','40225','Düsseldorf','+49 211 5678901','NRW'),
     ('678901234','432109876','Claudia','Hoffmann','Dermatologie','Hautarztpraxis Hoffmann','Friedrichstraße 67','40217','Düsseldorf','+49 211 6789012','NRW'),
     ('789012345','321098765','Martin','Schulz','HNO','HNO-Praxis Schulz','Oststraße 34','40211','Düsseldorf','+49 211 7890123','NRW'),
     ('890123456','210987654','Julia','Fischer','Neurologie','Neurologie Fischer','Graf-Adolf-Straße 12','40210','Düsseldorf','+49 211 8901234','NRW'),
     ('901234567','109876543','Andreas','Klein','Psychiatrie','Psychiatrische Praxis Klein','Bastionstraße 8','40213','Düsseldorf','+49 211 9012345','NRW'),
     ('112233445','098765432','Stefanie','Richter','Allgemeinmedizin','Hausarztpraxis Richter','Ackerstraße 56','40233','Düsseldorf','+49 211 0123456','NRW'),
     ('223344556','887766554','Markus','Zimmermann','Urologie','Urologie Zimmermann','Erkrather Straße 102','40233','Düsseldorf','+49 211 1122334','NRW'),
     ('334455667','776655443','Nicole','Braun','Augenheilkunde','Augenarztpraxis Braun','Volmerswerter Straße 23','40219','Düsseldorf','+49 211 2233445','NRW'),
     ('445556677','665544332','Frank','Krüger','Chirurgie','Chirurgie Krüger','Münsterstraße 78','40476','Düsseldorf','+49 211 3344556','NRW'),
     ('556667788','554433221','Kerstin','Lehmann','Gastroenterologie','Magen-Darm-Praxis Lehmann','Luegallee 45','40545','Düsseldorf','+49 211 4455667','NRW'),
     ('667778899','443322110','Ralf','Scholz','Radiologie','Radiologie Scholz','Theodor-Heuss-Allee 33','40472','Düsseldorf','+49 211 5566778','NRW'),
     ('778889900','332211009','Monika','Hartmann','Endokrinologie','Endokrinologie Hartmann','Kaiserswerther Straße 112','40474','Düsseldorf','+49 211 6677889','NRW'),
     ('889990011','221100998','Dirk','Werner','Sportmedizin','Sportmedizin Werner','Am Hülserhof 18','40472','Düsseldorf','+49 211 7788990','NRW'),
     ('990001122','110099887','Birgit','Koch','Pneumologie','Lungenfacharzt Koch','Roßstraße 1','40476','Düsseldorf','+49 211 8899001','NRW'),
     ('101112131','009988776','Holger','Vogel','Allgemeinmedizin','Praxis Vogel','Hansaallee 67','40549','Düsseldorf','+49 211 9900112','NRW'),
     ('202122232','998877665','Silvia','Bergmann','Diabetologie','Diabetes-Zentrum Bergmann','Rather Straße 34','40476','Düsseldorf','+49 211 0011223','NRW'),
     ('303132333','887766554','Jürgen','Fuchs','Nuklearmedizin','Nuklearmedizin Fuchs','Universitätsstraße 1','40225','Düsseldorf','+49 211 1122335','NRW'),
     ('404142434','776655443','Petra','Groß','Mikrobiologie','Labor Groß','Moorenstraße 12','40225','Düsseldorf','+49 211 2233446','NRW'),
     ('505152535','665544332','Wolfgang','Jung','Onkologie','Onkologie Jung','Südring 15','40225','Düsseldorf','+49 211 3344557','NRW'),
     ('606162636','554433221','Angelika','Lange','Rheumatologie','Rheumatologie Lange','Klever Straße 89','40477','Düsseldorf','+49 211 4455668','NRW'),
     ('707172737','443322110','Bernd','Schmitt','Notfallmedizin','Notfallpraxis Schmitt','Brehmstraße 5','40477','Düsseldorf','+49 211 5566779','NRW')
   ON CONFLICT (lanr) DO NOTHING`,
  // 0118 journal-gap: Warstein/Soest/Arnsberg seed + titel UPDATE (migration registered late — idempotent fallback)
  "ALTER TABLE doctors_directory ADD COLUMN IF NOT EXISTS titel varchar(50)",
  `UPDATE doctors_directory SET titel = 'Dr.', updated_at = now() WHERE titel IS NULL AND fachgebiet IN ('Allgemeinmedizin','Innere Medizin','Pädiatrie','Gynäkologie','Orthopädie','Neurologie','Psychiatrie','Dermatologie','HNO','Augenheilkunde','Urologie','Chirurgie','Radiologie','Anästhesiologie','Gastroenterologie','Pulmologie','Onkologie','Rheumatologie','Endokrinologie','Diabetologie','Nephrologie','Angiologie','Sportmedizin','Notfallmedizin','Schmerztherapie','Psychotherapie','Kardiologie','Hausarzt','Internist')`,
  `INSERT INTO doctors_directory (id, lanr, nachname, vorname, titel, fachgebiet, praxis_name, street, postal_code, city, phone, bundesland, active) VALUES
   (gen_random_uuid(), '951000001', 'Krüger',   'Hans',     'Dr.', 'Allgemeinmedizin', 'Allgemeinmedizin Krüger',    'Hauptstraße 12',  '59581', 'Warstein', '+49 2902-123456', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000002', 'Schulz',   'Monika',   'Dr.', 'Innere Medizin',   'Internistische Praxis Schulz','Bahnhofstraße 5', '59581', 'Warstein', '+49 2902-234567', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000003', 'Becker',   'Wolfgang', 'Dr.', 'Kardiologie',      'Kardiologie Becker',         'Ringstraße 34',   '59581', 'Warstein', '+49 2902-345678', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000004', 'Neumann',  'Sabine',   'Dr.', 'Neurologie',       'Neurologie Neumann',         'Gartenstraße 8',  '59581', 'Warstein', '+49 2902-456789', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000005', 'Vogel',    'Andreas',  'Dr.', 'Orthopädie',       'Orthopädie Warstein',        'Bachstraße 22',   '59581', 'Warstein', '+49 2902-567890', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000006', 'Hoffmann', 'Dieter',   'Dr.', 'HNO',              'HNO-Praxis Hoffmann',        'Lindenstraße 15', '59494', 'Soest',    '+49 2921-123456', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000007', 'Lange',    'Karin',    'Dr.', 'Chirurgie',        'Chirurgie Soest',            'Feldstraße 42',   '59494', 'Soest',    '+49 2921-234567', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000008', 'Schmitt',  'Bernd',    'Dr.', 'Gynäkologie',      'Gynäkologie Schmitt',        'Dorfstraße 7',    '59494', 'Soest',    '+49 2921-345678', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000009', 'Werner',   'Angelika', 'Dr.', 'Dermatologie',     'Hautarztpraxis Soest',       'Waldstraße 19',   '59494', 'Soest',    '+49 2921-456789', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000010', 'Jäger',    'Ralf',     'Dr.', 'Radiologie',       'Radiologie am Markt',        'Marktplatz 3',    '59494', 'Soest',    '+49 2921-567890', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000011', 'Peters',   'Claudia',  'Dr.', 'Gastroenterologie','Gastroenterologie Peters',   'Ruhrstraße 28',   '59821', 'Arnsberg', '+49 2931-123456', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000012', 'Koch',     'Michael',  'Dr.', 'Geriatrie',        'Geriatrie im Sauerland',     'Möhneweg 11',     '59821', 'Arnsberg', '+49 2931-234567', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000013', 'Lehmann',  'Ute',      'Dr.', 'Pulmologie',       'Lungenpraxis Lehmann',       'Apfelweg 6',      '59821', 'Arnsberg', '+49 2931-345678', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000014', 'Böhm',     'Stefan',   'Dr.', 'Onkologie',        'Onkologie Arnsberg',         'Kirchstraße 55',  '59821', 'Arnsberg', '+49 2931-456789', 'Nordrhein-Westfalen', true),
   (gen_random_uuid(), '951000015', 'Martin',   'Gisela',   'Dr.', 'Anästhesiologie',  'Narkosepraxis Martin',       'Schulstraße 77',  '59821', 'Arnsberg', '+49 2931-567890', 'Nordrhein-Westfalen', true)
   ON CONFLICT (lanr) DO NOTHING`,
  // TI connectivity columns (GRAAAAAA-12552 / GRAAAAAA-12298) — hash for 0127_ti_connectivity was
  // recorded on staging DB but SQL never applied (migration-drift); repair idempotently here.
  "DO $$ BEGIN CREATE TYPE ti_gateway_provider AS ENUM ('rise', 'famedly', 'akquinet', 'eigener'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS kim_address varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS ti_gateway_provider ti_gateway_provider",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS smcb_card_id varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS approved_kassen jsonb DEFAULT '[]'::jsonb",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_name varchar(255)",
  "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS billing_agency_ik varchar(9)",
  // Qualifikationskatalog (0128-0131 journal-gap: GRAAAAAA-12335) — tables absent on staging
  "DO $$ BEGIN CREATE TYPE bundesland_type AS ENUM ('BW','BY','BE','BB','HB','HH','HE','MV','NI','NW','RP','SL','SN','ST','SH','TH'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  // qualification_category_type already exists via 0074 repair above — add new values idempotently
  "ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'basiskompetenzen'",
  "ALTER TYPE qualification_category_type ADD VALUE IF NOT EXISTS 'spezialkompetenzen'",
  "CREATE TABLE IF NOT EXISTS qualifications (id text PRIMARY KEY DEFAULT gen_random_uuid(), bundesland bundesland_type NOT NULL, name varchar(255) NOT NULL, description text, category qualification_category_type NOT NULL DEFAULT 'berufsabschluss', recommended_vollkostensatz_eur_per_hour integer, created_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_qualifications_bundesland ON qualifications (bundesland)",
  "CREATE INDEX IF NOT EXISTS idx_qualifications_category ON qualifications (category)",
  "CREATE INDEX IF NOT EXISTS idx_qualifications_name ON qualifications (name)",
  "CREATE TABLE IF NOT EXISTS employee_qualifications (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, staff_id text NOT NULL REFERENCES staff(id) ON DELETE CASCADE, qualification_id text NOT NULL REFERENCES qualifications(id) ON DELETE CASCADE, issued_at date, expires_at date, certificate_storage_key text, notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_employee_qualifications_tenant ON employee_qualifications (tenant_id)",
  "CREATE INDEX IF NOT EXISTS idx_employee_qualifications_staff ON employee_qualifications (staff_id)",
  "CREATE INDEX IF NOT EXISTS idx_employee_qualifications_qualification ON employee_qualifications (qualification_id)",
  "CREATE INDEX IF NOT EXISTS idx_employee_qualifications_expires ON employee_qualifications (expires_at)",
  "CREATE TABLE IF NOT EXISTS employee_qualification_documents (id text PRIMARY KEY DEFAULT gen_random_uuid(), employee_qualification_id text NOT NULL REFERENCES employee_qualifications(id) ON DELETE CASCADE, storage_key text NOT NULL, filename text NOT NULL, mimetype text, uploaded_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS employee_qualification_documents_employee_qualification_id_idx ON employee_qualification_documents (employee_qualification_id)",
  "CREATE TABLE IF NOT EXISTS tenant_vollkostensaetze (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, qualification_id text NOT NULL REFERENCES qualifications(id) ON DELETE CASCADE, rate_eur_per_hour integer NOT NULL, gueltig_ab date NOT NULL, gueltig_bis date, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS tenant_vollkostensaetze_tenant_id_idx ON tenant_vollkostensaetze (tenant_id)",
  "CREATE INDEX IF NOT EXISTS tenant_vollkostensaetze_qualification_id_idx ON tenant_vollkostensaetze (qualification_id)",
  "CREATE INDEX IF NOT EXISTS tenant_vollkostensaetze_tenant_qualification_idx ON tenant_vollkostensaetze (tenant_id, qualification_id)",
  "DO $$ BEGIN ALTER TABLE qualifications ADD CONSTRAINT qualifications_bundesland_name_unique UNIQUE (bundesland, name); EXCEPTION WHEN duplicate_table THEN null; WHEN others THEN null; END $$",
  // Seed 48 Qualifikationsdaten (3 pro Bundesland × 16) — idempotent via ON CONFLICT
  `INSERT INTO qualifications (bundesland, name, description, recommended_vollkostensatz_eur_per_hour) VALUES
   ('BW','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',45),
   ('BW','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',32),
   ('BW','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',48),
   ('BY','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',45),
   ('BY','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',32),
   ('BY','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',48),
   ('BE','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',46),
   ('BE','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',33),
   ('BE','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',49),
   ('BB','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',42),
   ('BB','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',30),
   ('BB','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',45),
   ('HB','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',44),
   ('HB','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',32),
   ('HB','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',47),
   ('HH','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',47),
   ('HH','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',34),
   ('HH','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',50),
   ('HE','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',45),
   ('HE','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',32),
   ('HE','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',48),
   ('MV','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',40),
   ('MV','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',29),
   ('MV','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',43),
   ('NI','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',44),
   ('NI','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',31),
   ('NI','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',47),
   ('NW','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',46),
   ('NW','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',33),
   ('NW','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',49),
   ('RP','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',43),
   ('RP','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',31),
   ('RP','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',46),
   ('SL','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',43),
   ('SL','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',31),
   ('SL','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',46),
   ('SN','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',41),
   ('SN','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',30),
   ('SN','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',44),
   ('ST','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',40),
   ('ST','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',29),
   ('ST','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',43),
   ('SH','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',44),
   ('SH','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',32),
   ('SH','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',47),
   ('TH','Examinierte Pflegefachkraft','Abgeschlossene Ausbildung als Pflegefachmann/-frau (3-jährig)',41),
   ('TH','Pflegefachassistenz','Assistenzkraft in der Pflege mit grundlegender Qualifikation',30),
   ('TH','Behandlungspflege §37 Abs. 2 SGB V','Qualifikation für Behandlungspflege nach SGB V',44)
   ON CONFLICT ON CONSTRAINT qualifications_bundesland_name_unique DO NOTHING`,
  // GRAAAAAA-12731: Seed test LP-Plan for TestLeistungsplan,Maria on staging.
  // Idempotent: exits early if patient absent (prod) or plan already exists.
  // Also ensures care_plan_status enum has uppercase values in case of schema drift.
  `DO $$ BEGIN ALTER TYPE care_plan_status ADD VALUE IF NOT EXISTS 'ACTIVE'; EXCEPTION WHEN OTHERS THEN null; END $$`,
  `DO $$ BEGIN ALTER TYPE care_plan_status ADD VALUE IF NOT EXISTS 'EXPIRED'; EXCEPTION WHEN OTHERS THEN null; END $$`,
  `DO $$ BEGIN ALTER TYPE care_plan_status ADD VALUE IF NOT EXISTS 'SUPERSEDED'; EXCEPTION WHEN OTHERS THEN null; END $$`,
  `DO $$
DECLARE
  v_patient_id text := 'eef96ab5-97f0-46f3-8ec9-fd93e5c44d65';
  v_tenant_id text;
  v_user_id text;
BEGIN
  SELECT tenant_id INTO v_tenant_id FROM patients WHERE id = v_patient_id LIMIT 1;
  IF v_tenant_id IS NULL THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM care_plans WHERE patient_id = v_patient_id) THEN RETURN; END IF;
  SELECT id INTO v_user_id FROM users WHERE tenant_id = v_tenant_id LIMIT 1;
  IF v_user_id IS NULL THEN RETURN; END IF;
  INSERT INTO care_plans (id, tenant_id, patient_id, valid_from, status, lp_status, plan_source, created_by)
  VALUES (gen_random_uuid()::text, v_tenant_id, v_patient_id, '2026-07-01', 'ACTIVE', 'draft', 'manuell', v_user_id);
END $$`,
  // GRAAAAAA-12682: Seed leistungsplanung + blocks + einsaetze for Maria (eef96ab5) on staging.
  // Idempotent: exits early if leistungsplanung already exists for this patient OR patient absent.
  `DO $$
DECLARE
  v_patient_id text := 'eef96ab5-97f0-46f3-8ec9-fd93e5c44d65';
  v_tenant_id text;
  v_lp_id text;
  v_block_morgen text;
  v_block_vormittag text;
  v_block_abend text;
BEGIN
  SELECT tenant_id INTO v_tenant_id FROM patients WHERE id = v_patient_id LIMIT 1;
  IF v_tenant_id IS NULL THEN RETURN; END IF;
  IF EXISTS (SELECT 1 FROM leistungsplanungen WHERE patient_id = v_patient_id) THEN RETURN; END IF;

  -- Create leistungsplanung
  v_lp_id := gen_random_uuid()::text;
  INSERT INTO leistungsplanungen (id, tenant_id, patient_id, version, status, valid_from)
  VALUES (v_lp_id, v_tenant_id, v_patient_id, 1, 'entwurf', '2026-07-01');

  -- Create blocks
  v_block_morgen   := gen_random_uuid()::text;
  v_block_vormittag := gen_random_uuid()::text;
  v_block_abend    := gen_random_uuid()::text;

  INSERT INTO leistungsplanung_blocks (id, tenant_id, leistungsplanung_id, name, zeitfenster_start, zeitfenster_end, reihenfolge)
  VALUES
    (v_block_morgen,    v_tenant_id, v_lp_id, 'Morgen',    '06:00', '09:00', 1),
    (v_block_vormittag, v_tenant_id, v_lp_id, 'Vormittag', '09:00', '12:00', 2),
    (v_block_abend,     v_tenant_id, v_lp_id, 'Abend',     '18:00', '21:00', 4);

  -- Create einsaetze for Morgen block (Mo-Fr, kleine Morgentoilette SGB XI §36)
  INSERT INTO leistungsplanung_einsaetze (id, tenant_id, block_id, sgb_paragraf, wochentag_bitmask, wunschzeit_typ, reihenfolge)
  VALUES
    (gen_random_uuid()::text, v_tenant_id, v_block_morgen, 'SGB XI §36', 31, 'fix', 1),
    (gen_random_uuid()::text, v_tenant_id, v_block_morgen, 'SGB XI §36', 31, 'flex', 2);

  -- Create einsaetze for Vormittag block (Mo-Sa, SGB XI §36)
  INSERT INTO leistungsplanung_einsaetze (id, tenant_id, block_id, sgb_paragraf, wochentag_bitmask, wunschzeit_typ, reihenfolge)
  VALUES
    (gen_random_uuid()::text, v_tenant_id, v_block_vormittag, 'SGB XI §36', 63, 'flex', 1);

  -- Create einsaetze for Abend block (täglich, Pflegegeld §37)
  INSERT INTO leistungsplanung_einsaetze (id, tenant_id, block_id, sgb_paragraf, wochentag_bitmask, wunschzeit_typ, reihenfolge)
  VALUES
    (gen_random_uuid()::text, v_tenant_id, v_block_abend, 'SGB XI §37', 127, 'fix', 1);
END $$`,
  // GRAAAAAA-12775: migrations 0107 + 0127 + 0128 have journal-gaps on staging.
  // Drizzle SELECT includes ALL schema columns → HTTP 500 if any table/column is absent.
  // Add everything idempotently: tables first, then column extensions.

  // From 0127: pflegedienst_block_config (mandant-wide default Tageszeit-Blöcke)
  "CREATE TABLE IF NOT EXISTS pflegedienst_block_config (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, name text NOT NULL, zeitfenster_von text NOT NULL, zeitfenster_bis text NOT NULL, sort_order integer NOT NULL DEFAULT 0, is_aktiviert boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE UNIQUE INDEX IF NOT EXISTS idx_pflege_block_config_tenant_sort ON pflegedienst_block_config (tenant_id, sort_order)",
  "ALTER TABLE pflegedienst_block_config ENABLE ROW LEVEL SECURITY",
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'pflegedienst_block_config' AND policyname = 'tenant_isolation') THEN EXECUTE $p$ CREATE POLICY tenant_isolation ON pflegedienst_block_config USING (tenant_id = current_setting('app.current_tenant_id', true)) $p$; END IF; END $$",

  // From 0127: kostentraeger_eigenanteil (Eigenanteil split per patient)
  "CREATE TABLE IF NOT EXISTS kostentraeger_eigenanteil (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, patient_id text NOT NULL REFERENCES patients(id) ON DELETE CASCADE, kostentraeger_id text NOT NULL REFERENCES kostentraeger(id) ON DELETE RESTRICT, split_type text NOT NULL DEFAULT 'percentage', split_value numeric(10,2) NOT NULL DEFAULT 0, sort_order integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_ktr_eigenanteil_patient ON kostentraeger_eigenanteil (patient_id)",
  "ALTER TABLE kostentraeger_eigenanteil ENABLE ROW LEVEL SECURITY",
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'kostentraeger_eigenanteil' AND policyname = 'tenant_isolation') THEN EXECUTE $p$ CREATE POLICY tenant_isolation ON kostentraeger_eigenanteil USING (tenant_id = current_setting('app.current_tenant_id', true)) $p$; END IF; END $$",

  // From 0127: extend einsaetze with Wunschzeit fields
  "ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS wunschzeit text",
  "ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS wunschzeit_typ text DEFAULT 'flex'",
  "ALTER TABLE einsaetze ADD COLUMN IF NOT EXISTS kundenindividuell boolean NOT NULL DEFAULT false",

  // From 0128: wunschzeit_typ enum (used by leistungsplanung_einsaetze)
  "DO $$ BEGIN CREATE TYPE wunschzeit_typ AS ENUM ('flex', 'fix'); EXCEPTION WHEN duplicate_object THEN null; END $$",

  // From 0128: leistungsplanung_blocks (LP-version-specific block groupings)
  "CREATE TABLE IF NOT EXISTS leistungsplanung_blocks (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, leistungsplanung_id text NOT NULL REFERENCES leistungsplanungen(id) ON DELETE CASCADE, name text NOT NULL, zeitfenster_start text NOT NULL, zeitfenster_end text NOT NULL, reihenfolge integer NOT NULL DEFAULT 0, is_custom boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_lp_blocks_lp_id ON leistungsplanung_blocks (leistungsplanung_id)",
  "ALTER TABLE leistungsplanung_blocks ENABLE ROW LEVEL SECURITY",
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leistungsplanung_blocks' AND policyname = 'tenant_isolation') THEN EXECUTE $p$ CREATE POLICY tenant_isolation ON leistungsplanung_blocks USING (tenant_id = current_setting('app.current_tenant_id', true)) $p$; END IF; END $$",

  // From 0128: leistungsplanung_einsaetze (LP-version-specific service entries)
  "CREATE TABLE IF NOT EXISTS leistungsplanung_einsaetze (id text PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, block_id text NOT NULL REFERENCES leistungsplanung_blocks(id) ON DELETE CASCADE, sgb_paragraf text, leistungskomplex_id text REFERENCES leistungskomplexe(id) ON DELETE RESTRICT, wochentag_bitmask integer NOT NULL, wunschzeit text, wunschzeit_typ wunschzeit_typ NOT NULL DEFAULT 'flex', reihenfolge integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())",
  "CREATE INDEX IF NOT EXISTS idx_lp_einsaetze_block_id ON leistungsplanung_einsaetze (block_id)",
  "ALTER TABLE leistungsplanung_einsaetze ENABLE ROW LEVEL SECURITY",
  "DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'leistungsplanung_einsaetze' AND policyname = 'tenant_isolation') THEN EXECUTE $p$ CREATE POLICY tenant_isolation ON leistungsplanung_einsaetze USING (tenant_id = current_setting('app.current_tenant_id', true)) $p$; END IF; END $$",

  // From 0107: care_plan_id on leistungsplanungen
  // Added without FK reference so this succeeds even if care_plans is created later in migrations.
  // FK constraint omitted here; the 0107 migration file adds it but was never journaled — REPAIR_SQL
  // ensures the column always exists so Drizzle schema SELECT * never fails on a fresh DB.
  "DO $$ BEGIN ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS care_plan_id text; EXCEPTION WHEN OTHERS THEN null; END $$",
  "CREATE INDEX IF NOT EXISTS leistungsplanungen_care_plan_id_idx ON leistungsplanungen (care_plan_id)",

  // From 0127: signature/KV/pflegevertrag tracking on leistungsplanungen
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_status text DEFAULT 'none'",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_generated_at timestamptz",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS pflegevertrag_generated_at timestamptz",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_recipient jsonb",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signature_document_type text DEFAULT 'kv'",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signed_document_id text",

  // From 0128: kv_status + signatur_token on leistungsplanungen
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS kv_status text DEFAULT 'entwurf'",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_token text",
  "ALTER TABLE leistungsplanungen ADD COLUMN IF NOT EXISTS signatur_expires_at timestamptz",
  // GRAAAAAA-13520: migrations 0138–0140 journal-gap safety net — columns added by PR #1796
  // but migrations not registered in _journal.json, so Drizzle skips them on deploy.
  // These idempotent repairs ensure staging DB always matches the Drizzle schema types.
  "ALTER TABLE qualifications ADD COLUMN IF NOT EXISTS is_system boolean NOT NULL DEFAULT false",
  "CREATE INDEX IF NOT EXISTS idx_qualifications_is_system ON qualifications (is_system)",
  "ALTER TABLE tenant_vollkostensaetze DROP COLUMN IF EXISTS gueltig_bis",
  // GRAAAAAA-14421: migration 0142 — staff handzeichen + qualifications shortcode
  "ALTER TABLE staff ADD COLUMN IF NOT EXISTS handzeichen varchar(3)",
  "ALTER TABLE qualifications ADD COLUMN IF NOT EXISTS shortcode varchar(10)",
  // GRAAAAAA-15166: qualifikationskatalog — central pill catalog with pillBgTint as text (not varchar(7))
  // If the table already exists with pill_bg_tint varchar(7), the ALTER COLUMN TYPE text fixes it.
  "DO $$ BEGIN CREATE TYPE pill_color_family AS ENUM ('red','blue','teal','gray_dark','gray','yellow','purple','neutral'); EXCEPTION WHEN duplicate_object THEN null; END $$",
  "CREATE TABLE IF NOT EXISTS qualifikationskatalog (id text PRIMARY KEY DEFAULT gen_random_uuid(), bundesland bundesland_type NOT NULL, code varchar(20) NOT NULL, langform varchar(255) NOT NULL, pill_color_family pill_color_family, pill_text_color varchar(7), pill_bg_color varchar(7), pill_bg_tint text, sort_order text, created_at timestamptz NOT NULL DEFAULT now(), CONSTRAINT qualifikationskatalog_bundesland_code_unique UNIQUE (bundesland, code))",
  // Fix existing columns that were created as varchar(7) — safe no-op if already text
  "ALTER TABLE qualifikationskatalog ALTER COLUMN pill_bg_tint TYPE text",
  // Seed NRW katalog idempotently
  `INSERT INTO qualifikationskatalog (bundesland, code, langform, pill_color_family, pill_text_color, pill_bg_color, pill_bg_tint, sort_order) VALUES
   ('NW','PPFK','Palliativ Pflegefachkraft','red','#B83A3A','#7C2727','rgba(184,58,58,.13)','01'),
   ('NW','PFK','Pflegefachkraft','blue','#3D4FAE','#2A3878','rgba(61,79,174,.13)','02'),
   ('NW','PFA LG3','Pflegefachassistenz','teal','#2A8C8C','#1E6363','rgba(42,140,140,.13)','03'),
   ('NW','MFA LG3','Medizinische*r Fachangestellte*r','teal','#2A8C8C','#1E6363','rgba(42,140,140,.13)','04'),
   ('NW','PH LG1','Pflegehelfer*in (LG1)','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','05'),
   ('NW','PH LG2','Pflegehelfer*in (LG2)','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','06'),
   ('NW','PA','Pflegeassistenz','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','07'),
   ('NW','PK','Pflegekraft','gray_dark','#4A5468','#2F3644','rgba(74,84,104,.13)','08'),
   ('NW','HWK','Hauswirtschaftskraft','yellow','#B87A1A','#7A4F0E','rgba(184,122,26,.13)','09'),
   ('NW','BK','Betreuungskraft','purple','#A0357A','#6E2554','rgba(160,53,122,.13)','10'),
   ('NW','AUS','in Ausbildung','gray','#6B7280','#374151','rgba(107,114,128,.13)','11'),
   ('NW','FSJ-BJD','FSJ / BFD','gray','#6B7280','#374151','rgba(107,114,128,.13)','12'),
   ('NW','KEINE','Keine Angabe','neutral',NULL,NULL,NULL,'99')
    ON CONFLICT (bundesland, code) DO NOTHING`,
  // GRAAAAAA-14991: staff.primary_qualification column type — enum → text (for catalog codes)
  "DO $$ BEGIN ALTER TABLE staff ALTER COLUMN primary_qualification TYPE text; EXCEPTION WHEN others THEN END $$",
  "ALTER TABLE staff ALTER COLUMN primary_qualification DROP DEFAULT",
  // Migrate existing enum values to corresponding catalog codes (safe after TYPE text)
  "UPDATE staff SET primary_qualification = 'PFK' WHERE primary_qualification = 'pflegefachkraft'",
  "UPDATE staff SET primary_qualification = 'PH LG1' WHERE primary_qualification = 'pflegehilfskraft'",
  "UPDATE staff SET primary_qualification = 'PA' WHERE primary_qualification = 'pflegeassistent'",
  "UPDATE staff SET primary_qualification = 'AUS' WHERE primary_qualification = 'auszubildende'",
  "UPDATE staff SET primary_qualification = 'PK' WHERE primary_qualification = 'honorarkraft'",
  "UPDATE staff SET primary_qualification = 'KEINE' WHERE primary_qualification = 'sonstige'",
  "ALTER TABLE staff ALTER COLUMN primary_qualification SET DEFAULT 'KEINE'",
];

export async function runMigrations(connectionString: string): Promise<void> {
  const client = postgres(connectionString, { max: 1 });
  const db = drizzle(client);
  for (const sql of REPAIR_SQL) {
    try {
      await client.unsafe(sql);
    } catch (_e) {
      // ignore — column already exists or table not yet created (will be handled by migrations)
    }
  }
  await migrate(db, { migrationsFolder });
  await client.end();
}

// Script entrypoint: node packages/db/dist/migrate.js
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) throw new Error("DATABASE_URL is required");
  console.log("Running migrations from:", migrationsFolder);
  await runMigrations(connectionString);
  console.log("Migrations complete.");
}
