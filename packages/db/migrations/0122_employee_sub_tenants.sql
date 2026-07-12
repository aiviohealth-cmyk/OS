-- Migration 0122_employee_sub_tenants.sql
-- Context: Create employee_sub_tenants join table that was missing from sequential migrations (GRAAAAAA-11713)

CREATE TABLE IF NOT EXISTS "employee_sub_tenants" (
  "employee_id" uuid NOT NULL,
  "sub_tenant_id" uuid NOT NULL,
  CONSTRAINT "employee_sub_tenants_employee_id_sub_tenant_id_pk" PRIMARY KEY ("employee_id", "sub_tenant_id")
);