-- Migration 0077: Rollback
-- Issue: GRAAAAAA-2741

-- RLS Policies entfernen
DROP POLICY IF EXISTS dementia_assessments_tenant_isolation ON dementia_assessments;
DROP POLICY IF EXISTS relationship_biography_tenant_isolation ON relationship_biography;

-- Tabellen löschen
DROP TABLE IF EXISTS relationship_biography;
DROP TABLE IF EXISTS dementia_assessments;
