-- Migration 0014: Wire up FK constraints between tours, visits, and check_events
-- Depends on: 0009_visits_table.sql (visits), 0010_tours_module.sql (tours, check_events)
-- Applies the deferred FK constraints that couldn't be set when tables were created independently.

-- visits.tour_id → tours.id
ALTER TABLE "visits"
  ADD CONSTRAINT "visits_tour_id_fk"
  FOREIGN KEY ("tour_id") REFERENCES "tours"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint

-- check_events.visit_id → visits.id
ALTER TABLE "check_events"
  ADD CONSTRAINT "check_events_visit_id_fk"
  FOREIGN KEY ("visit_id") REFERENCES "visits"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

-- Index for tours-by-visit lookup
CREATE INDEX "visits_tour_id_idx" ON "visits" ("tour_id");
