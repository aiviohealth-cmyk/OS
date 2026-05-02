-- Tourenplanung: vehicles, tour_plan_snapshots, tour_vehicle_assignments
-- GRAAAAAA-747

-- ───────────────────────────────────────────────────────────────────────────────
-- Enums
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TYPE "vehicle_type" AS ENUM ('pkw', 'transporter', 'fahrrad', 'e-bike', 'other');
--> statement-breakpoint

CREATE TYPE "vehicle_status" AS ENUM ('active', 'inactive', 'in_maintenance');
--> statement-breakpoint

CREATE TYPE "tour_plan_snapshot_status" AS ENUM ('draft', 'published');
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- vehicles
-- Stammdaten für Fahrzeuge pro Mandant.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "vehicles" (
  "id"               TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"        TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "name"             TEXT NOT NULL,
  "license_plate"    TEXT,
  "type"             vehicle_type NOT NULL,
  "capacity_persons" INTEGER NOT NULL DEFAULT 1,
  "notes"            TEXT,
  "status"           vehicle_status NOT NULL DEFAULT 'active',
  "created_at"       TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at"       TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "vehicles_tenant_id_idx"
  ON "vehicles" ("tenant_id");
--> statement-breakpoint

ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY "vehicles_tenant_isolation"
  ON "vehicles"
  USING (
    "tenant_id" = current_setting('app.current_tenant_id', true)
  );
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- tour_plan_snapshots
-- Versionierte Snapshots des Tourplans pro Datum und Mandant.
-- versionNumber wird von der Applikation per MAX()+1 in einer Transaktion gesetzt.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "tour_plan_snapshots" (
  "id"                  TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"           TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "plan_date"           DATE NOT NULL,
  "version_number"      INTEGER NOT NULL DEFAULT 1,
  "status"              tour_plan_snapshot_status NOT NULL DEFAULT 'draft',
  "label"               TEXT NOT NULL,
  "snapshot_data"       JSONB NOT NULL,
  "auto_assigned"       BOOLEAN NOT NULL DEFAULT FALSE,
  "created_at"          TIMESTAMPTZ NOT NULL DEFAULT now(),
  "published_at"        TIMESTAMPTZ,
  "created_by_staff_id" TEXT REFERENCES staff(id) ON DELETE SET NULL,
  CONSTRAINT "tour_plan_snapshots_tenant_date_version" UNIQUE ("tenant_id", "plan_date", "version_number")
);
--> statement-breakpoint

CREATE INDEX "tour_plan_snapshots_tenant_date_idx"
  ON "tour_plan_snapshots" ("tenant_id", "plan_date");
--> statement-breakpoint

CREATE INDEX "tour_plan_snapshots_tenant_status_idx"
  ON "tour_plan_snapshots" ("tenant_id", "status");
--> statement-breakpoint

ALTER TABLE "tour_plan_snapshots" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY "tour_plan_snapshots_tenant_isolation"
  ON "tour_plan_snapshots"
  USING (
    "tenant_id" = current_setting('app.current_tenant_id', true)
  );
--> statement-breakpoint

-- ───────────────────────────────────────────────────────────────────────────────
-- tour_vehicle_assignments
-- Verknüpft Touren mit Fahrzeugen pro Tag.
-- ───────────────────────────────────────────────────────────────────────────────

CREATE TABLE "tour_vehicle_assignments" (
  "id"                   TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  "tenant_id"            TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  "tour_id"              TEXT NOT NULL REFERENCES tours(id) ON DELETE CASCADE,
  "vehicle_id"           TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  "assigned_date"        DATE NOT NULL,
  "assigned_by_staff_id" TEXT REFERENCES staff(id) ON DELETE SET NULL,
  "created_at"           TIMESTAMPTZ NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX "tour_vehicle_assignments_tenant_date_idx"
  ON "tour_vehicle_assignments" ("tenant_id", "assigned_date");
--> statement-breakpoint

CREATE INDEX "tour_vehicle_assignments_tour_id_idx"
  ON "tour_vehicle_assignments" ("tour_id");
--> statement-breakpoint

CREATE INDEX "tour_vehicle_assignments_vehicle_id_idx"
  ON "tour_vehicle_assignments" ("vehicle_id");
--> statement-breakpoint

ALTER TABLE "tour_vehicle_assignments" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY "tour_vehicle_assignments_tenant_isolation"
  ON "tour_vehicle_assignments"
  USING (
    "tenant_id" = current_setting('app.current_tenant_id', true)
  );
--> statement-breakpoint
