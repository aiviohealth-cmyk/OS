-- Migration 0085: Seed NRW Leistungskomplex catalog (reference data)
-- Issue: GRAAAAAA-2262 — LK list empty because NRW_LK_DATA in seed-demo.ts was never inserted
-- Also ensures pricing_model column exists (0083 had journal-gap on staging)
-- This is idempotent via ON CONFLICT DO NOTHING (unique on bundesland, lk_number, valid_from)

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pricing_model') THEN
    CREATE TYPE pricing_model AS ENUM ('fixed', 'per_minute');
  END IF;
END $$;

ALTER TABLE leistungskomplexe
  ADD COLUMN IF NOT EXISTS pricing_model pricing_model NOT NULL DEFAULT 'fixed';

INSERT INTO leistungskomplexe (bundesland, lk_number, name, sgb_type_lk, base_price_cents, time_minutes, valid_from, pricing_model)
VALUES
  ('NRW', '01a', 'Grundpflege - Teilleistung - Körperpflege',                   'XI', 2845, 25, '2024-01-01', 'fixed'),
  ('NRW', '01b', 'Grundpflege - Teilleistung - Kontinenzförderung',              'XI', 1490, 10, '2024-01-01', 'fixed'),
  ('NRW', '02',  'Grundpflege - Vollleistung',                                   'XI', 4840, 45, '2024-01-01', 'fixed'),
  ('NRW', '03a', 'Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel', 'XI', 2345, 15, '2024-01-01', 'fixed'),
  ('NRW', '03b', 'Behandlungspflege - Kompressionstherapie, Wundbehandlung',     'XI', 2890, 20, '2024-01-01', 'fixed'),
  ('NRW', '03c', 'Behandlungspflege - Katheteraustausch, Stomaversorgung',       'XI', 3450, 25, '2024-01-01', 'fixed'),
  ('NRW', '04a', 'Hauswirtschaftliche Versorgung - Reinigung Wohnung',           'XI', 1995, 25, '2024-01-01', 'fixed'),
  ('NRW', '04b', 'Hauswirtschaftliche Versorgung - Wäscheversorgung',            'XI', 1345, 15, '2024-01-01', 'fixed'),
  ('NRW', '04c', 'Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln', 'XI', 1595, 20, '2024-01-01', 'fixed'),
  ('NRW', '04d', 'Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten',  'XI', 1795, 20, '2024-01-01', 'fixed'),
  ('NRW', '05a', 'Betreuung - Beaufsichtigung & Anleitung (grundsätzlich)',      'XI', 1445, 15, '2024-01-01', 'fixed')
ON CONFLICT ON CONSTRAINT leistungskomplexe_bundesland_lk_number_valid_from_unique DO NOTHING;
