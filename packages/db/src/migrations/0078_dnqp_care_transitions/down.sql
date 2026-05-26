-- Migration 0078: Rollback
-- Issue: GRAAAAAA-2741

-- RLS Policy entfernen
DROP POLICY IF EXISTS care_transitions_tenant_isolation ON care_transitions;

-- Tabellen löschen
DROP TABLE IF EXISTS care_transitions;

-- Enums löschen
DROP TYPE IF EXISTS care_transition_source_type;
DROP TYPE IF EXISTS care_transition_target_type;
DROP TYPE IF EXISTS care_transition_status;
