-- Tasks table for DNQP Überleitung management

-- Create enum types
DO $$ BEGIN
  CREATE TYPE task_type AS ENUM ('reassessment_48h', 'hkp_alert', 'general');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type task_type NOT NULL,
  priority task_priority NOT NULL DEFAULT 'medium',
  status task_status NOT NULL DEFAULT 'pending',
  title TEXT NOT NULL,
  description TEXT,
  client_id TEXT REFERENCES patients(id) ON DELETE CASCADE,
  assignee_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS tasks_tenant_idx ON tasks(tenant_id);
CREATE INDEX IF NOT EXISTS tasks_client_idx ON tasks(client_id);
CREATE INDEX IF NOT EXISTS tasks_status_idx ON tasks(status);
CREATE INDEX IF NOT EXISTS tasks_due_date_idx ON tasks(due_date);
CREATE INDEX IF NOT EXISTS tasks_type_idx ON tasks(type);

-- RLS: Enable row level security
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Tenants can only see their own tasks
CREATE POLICY tenant_isolation_on_tasks ON tasks
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id', TRUE));
