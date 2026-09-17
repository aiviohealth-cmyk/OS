-- Migration 0146: Fix pill_bg_tint column type — varchar(7) → text
-- GRAAAAAA-15166: rgba-Werte sind 19–20 Zeichen, varchar(7) reicht nicht.
ALTER TABLE qualifikationskatalog ALTER COLUMN pill_bg_tint TYPE text;
