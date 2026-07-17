-- Add tour-related fields to shifts table (GRAAAAAA-2097)
ALTER TABLE shifts
ADD COLUMN tour_id text REFERENCES tours(id) ON DELETE SET NULL,
ADD COLUMN tour_name text,
ADD COLUMN patient_count integer;

-- Add index on tour_id for faster joins
CREATE INDEX IF NOT EXISTS IF NOT EXISTS shifts_tour_id_idx ON shifts(tour_id);
