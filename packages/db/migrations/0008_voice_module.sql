-- Voice-to-Doku Agent (Phase 2) — migration 0008
-- Fixes: Replace stale RLS policies from 0005 (used wrong app.tenant_id setting)
--        with consistent app.current_tenant_id used across the rest of the schema.
-- Adds:  doc_entry_id index on voice_transcriptions for efficient draft lookup.

-- Fix voice_transcriptions RLS policy
DROP POLICY IF EXISTS "tenant_isolation" ON "voice_transcriptions";
--> statement-breakpoint

CREATE POLICY "rls_voice_transcriptions_select" ON "voice_transcriptions"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_voice_transcriptions_insert" ON "voice_transcriptions"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_voice_transcriptions_update" ON "voice_transcriptions"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_voice_transcriptions_delete" ON "voice_transcriptions"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

-- Fix doc_entries RLS policy (also used wrong setting name in 0005)
DROP POLICY IF EXISTS "tenant_isolation" ON "doc_entries";
--> statement-breakpoint

CREATE POLICY "rls_doc_entries_select" ON "doc_entries"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_doc_entries_insert" ON "doc_entries"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_doc_entries_update" ON "doc_entries"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_doc_entries_delete" ON "doc_entries"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

-- Fix sis_assessments, care_plans, doc_templates RLS policies
DROP POLICY IF EXISTS "tenant_isolation" ON "sis_assessments";
--> statement-breakpoint
DROP POLICY IF EXISTS "tenant_isolation" ON "care_plans";
--> statement-breakpoint
DROP POLICY IF EXISTS "tenant_isolation" ON "doc_templates";
--> statement-breakpoint
DROP POLICY IF EXISTS "tenant_isolation" ON "care_plan_items";
--> statement-breakpoint

CREATE POLICY "rls_sis_assessments_select" ON "sis_assessments"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_sis_assessments_insert" ON "sis_assessments"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_care_plans_select" ON "care_plans"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_care_plans_insert" ON "care_plans"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_doc_templates_select" ON "doc_templates"
  FOR SELECT
  USING ("tenant_id" IS NULL OR "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

CREATE POLICY "rls_doc_templates_insert" ON "doc_templates"
  FOR INSERT
  WITH CHECK ("tenant_id" IS NULL OR "tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));
--> statement-breakpoint

-- Performance index: voice_transcriptions lookup by doc_entry_id
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "voice_transcriptions_doc_entry_idx"
  ON "voice_transcriptions" ("doc_entry_id");
--> statement-breakpoint

-- Performance index: doc_entries lookup by source (voice vs manual)
CREATE INDEX IF NOT EXISTS IF NOT EXISTS "doc_entries_source_idx"
  ON "doc_entries" (((content->>'source')));
