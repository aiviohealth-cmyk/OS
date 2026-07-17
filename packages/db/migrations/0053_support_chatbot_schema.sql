-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create support_documents table for RAG
CREATE TABLE IF NOT EXISTS support_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  embedding VECTOR(1536) NOT NULL,
  tenant_scope TEXT NOT NULL CHECK (tenant_scope = 'global' OR tenant_scope LIKE 'tenant:%'),
  source_url TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for efficient vector similarity search
CREATE INDEX IF NOT EXISTS idx_support_documents_embedding ON support_documents USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create support_chat_sessions table
CREATE TABLE IF NOT EXISTS support_chat_sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security on support_chat_sessions
ALTER TABLE support_chat_sessions ENABLE ROW LEVEL SECURITY;

-- Create RLS policy to restrict access to tenant's own chat sessions
CREATE POLICY "user can view own chat sessions" ON support_chat_sessions
  FOR SELECT
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));

CREATE POLICY "user can insert own chat sessions" ON support_chat_sessions
  FOR INSERT
  WITH CHECK (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));

CREATE POLICY "user can update own chat sessions" ON support_chat_sessions
  FOR UPDATE
  USING (tenant_id = COALESCE(current_setting('app.current_tenant_id', true), ''));
