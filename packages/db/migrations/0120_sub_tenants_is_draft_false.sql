-- Migration 0120_sub_tenants_is_draft_false.sql
-- Context: Set is_draft=false for all existing sub-tenant (Teilmandanten) records
-- Board-Direktive: Entwurfstatus komplett verworfen (GRAAAAAA-11601)

UPDATE sub_tenants SET is_draft = false, updated_at = NOW() WHERE is_draft = true;