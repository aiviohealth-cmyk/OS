-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create support_documents table
CREATE TABLE support_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  embedding VECTOR(1536),
  tenant_scope TEXT NOT NULL CHECK (tenant_scope = 'global' OR tenant_scope LIKE 'tenant:%'),
  source_url TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index on embedding using ivfflat
CREATE INDEX ON support_documents USING ivfflat (embedding vector_cosine_ops);

-- Create support_chat_sessions table
CREATE TABLE support_chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  messages JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add RLS policies (simplified, actual policies would be more detailed)
-- ALTER TABLE support_chat_sessions ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Users can access their own sessions" ON support_chat_sessions
--   FOR ALL USING (tenant_id = current_setting('app.current_tenant')::UUID);
