-- Migration 0015: Add sort_order to visits for deterministic pinboard ordering
-- Depends on: 0009_visits_table.sql (visits)

ALTER TABLE "visits" ADD COLUMN "sort_order" integer DEFAULT 0;
--> statement-breakpoint

CREATE INDEX "idx_visits_tour_id_sort_order" ON "visits" ("tour_id", "sort_order");
