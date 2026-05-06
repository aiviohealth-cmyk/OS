-- Up
CREATE TYPE leistungsplan_status AS ENUM ('entwurf', 'freigegeben', 'archiviert');
CREATE TYPE frequenz_typ AS ENUM ('taeglich', '3x_woechentlich', 'woechentlich', 'nach_bedarf');
CREATE TYPE plan_einsatz_status AS ENUM ('geplant', 'uebernommen', 'abgesagt');

CREATE TABLE leistungsplaene (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  status leistungsplan_status NOT NULL DEFAULT 'entwurf',
  version INTEGER NOT NULL DEFAULT 1,
  gueltig_ab DATE NOT NULL,
  gueltig_bis DATE,
  pflegegrad_stufe INTEGER NOT NULL CHECK (pflegegrad_stufe BETWEEN 1 AND 5),
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE leistungsplan_positionen (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  plan_id TEXT NOT NULL REFERENCES leistungsplaene(id) ON DELETE CASCADE,
  lk_id TEXT NOT NULL REFERENCES leistungskomplexe(id) ON DELETE RESTRICT,
  frequenz_typ frequenz_typ NOT NULL,
  frequenz_wert INTEGER NOT NULL DEFAULT 1,
  price_cents INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE plan_einsaetze (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES leistungsplaene(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  planned_date DATE NOT NULL,
  lk_nummern JSONB NOT NULL DEFAULT '[]',
  dauer_min INTEGER NOT NULL DEFAULT 30,
  status plan_einsatz_status NOT NULL DEFAULT 'geplant',
  visit_id TEXT REFERENCES visits(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_leistungsplaene_tenant ON leistungsplaene(tenant_id);
CREATE INDEX idx_leistungsplaene_patient ON leistungsplaene(patient_id);
CREATE INDEX idx_leistungsplan_positionen_plan ON leistungsplan_positionen(plan_id);
CREATE INDEX idx_plan_einsaetze_plan ON plan_einsaetze(plan_id);
CREATE INDEX idx_plan_einsaetze_patient ON plan_einsaetze(patient_id);
CREATE INDEX idx_plan_einsaetze_date ON plan_einsaetze(planned_date);

-- Down
DROP TABLE IF EXISTS plan_einsaetze;
DROP TABLE IF EXISTS leistungsplan_positionen;
DROP TABLE IF EXISTS leistungsplaene;
DROP TYPE IF EXISTS plan_einsatz_status;
DROP TYPE IF EXISTS frequenz_typ;
DROP TYPE IF EXISTS leistungsplan_status;
