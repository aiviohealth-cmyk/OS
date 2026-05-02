-- Enable RLS on all tenant-scoped tables
ALTER TABLE "patients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "kostentraeger" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "staff" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contracts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "contract_leistungen" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint

-- RLS Policy: patients - SELECT only rows matching current tenant
CREATE POLICY "rls_patients_select" ON "patients"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: patients - INSERT only for current tenant
CREATE POLICY "rls_patients_insert" ON "patients"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: patients - UPDATE only own tenant's rows
CREATE POLICY "rls_patients_update" ON "patients"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: patients - DELETE only own tenant's rows
CREATE POLICY "rls_patients_delete" ON "patients"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: kostentraeger - SELECT only rows matching current tenant
CREATE POLICY "rls_kostentraeger_select" ON "kostentraeger"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: kostentraeger - INSERT only for current tenant
CREATE POLICY "rls_kostentraeger_insert" ON "kostentraeger"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: kostentraeger - UPDATE only own tenant's rows
CREATE POLICY "rls_kostentraeger_update" ON "kostentraeger"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: kostentraeger - DELETE only own tenant's rows
CREATE POLICY "rls_kostentraeger_delete" ON "kostentraeger"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: staff - SELECT only rows matching current tenant
CREATE POLICY "rls_staff_select" ON "staff"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: staff - INSERT only for current tenant
CREATE POLICY "rls_staff_insert" ON "staff"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: staff - UPDATE only own tenant's rows
CREATE POLICY "rls_staff_update" ON "staff"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: staff - DELETE only own tenant's rows
CREATE POLICY "rls_staff_delete" ON "staff"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contracts - SELECT only rows matching current tenant
CREATE POLICY "rls_contracts_select" ON "contracts"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contracts - INSERT only for current tenant
CREATE POLICY "rls_contracts_insert" ON "contracts"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contracts - UPDATE only own tenant's rows
CREATE POLICY "rls_contracts_update" ON "contracts"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contracts - DELETE only own tenant's rows
CREATE POLICY "rls_contracts_delete" ON "contracts"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contract_leistungen - SELECT only rows matching current tenant
CREATE POLICY "rls_contract_leistungen_select" ON "contract_leistungen"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contract_leistungen - INSERT only for current tenant
CREATE POLICY "rls_contract_leistungen_insert" ON "contract_leistungen"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contract_leistungen - UPDATE only own tenant's rows
CREATE POLICY "rls_contract_leistungen_update" ON "contract_leistungen"
  FOR UPDATE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text))
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: contract_leistungen - DELETE only own tenant's rows
CREATE POLICY "rls_contract_leistungen_delete" ON "contract_leistungen"
  FOR DELETE
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: audit_events - SELECT only rows matching current tenant
CREATE POLICY "rls_audit_events_select" ON "audit_events"
  FOR SELECT
  USING ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint

-- RLS Policy: audit_events - INSERT only for current tenant
CREATE POLICY "rls_audit_events_insert" ON "audit_events"
  FOR INSERT
  WITH CHECK ("tenant_id" = COALESCE(current_setting('app.current_tenant_id', true), ''::text));--> statement-breakpoint
