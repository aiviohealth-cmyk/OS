-- Fix inclusive end-date semantics for pflegegrad_verlauf
-- Before: daterange(gueltig_ab, gueltig_bis, '[)') = exclusive end (overlap on same day)
-- After:  daterange(gueltig_ab, gueltig_bis, '[]') = inclusive end (no overlap, gueltig_bis = next.gueltig_ab - 1)

-- Drop the old constraint
ALTER TABLE pflegegrad_verlauf DROP CONSTRAINT no_overlap;

-- Migrate existing data: shift gueltig_bis back by 1 day (was stored with exclusive semantics)
UPDATE pflegegrad_verlauf
SET gueltig_bis = gueltig_bis - interval '1 day'
WHERE gueltig_bis IS NOT NULL;

-- Re-create constraint with inclusive semantics
ALTER TABLE pflegegrad_verlauf ADD CONSTRAINT no_overlap
EXCLUDE USING gist (
  patient_id WITH =,
  daterange(gueltig_ab, gueltig_bis, '[]') WITH &&
);