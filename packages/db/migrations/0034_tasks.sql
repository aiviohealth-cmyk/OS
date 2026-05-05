-- Migration: Tasks table for Aufgaben-Management (GRAAAAAA-994)
CREATE TYPE "task_status" AS ENUM ('open', 'done');

CREATE TABLE IF NOT EXISTS "tasks" (
  "id" text PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "tenant_id" text NOT NULL REFERENCES "tenants"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "description" text,
  "due_date" timestamptz,
  "assignee_user_id" text REFERENCES "users"("id") ON DELETE SET NULL,
  "created_by_user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "status" "task_status" NOT NULL DEFAULT 'open',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "tasks_tenant_id_idx" ON "tasks" ("tenant_id");
CREATE INDEX IF NOT EXISTS "tasks_assignee_user_id_idx" ON "tasks" ("assignee_user_id");
CREATE INDEX IF NOT EXISTS "tasks_created_by_user_id_idx" ON "tasks" ("created_by_user_id");
