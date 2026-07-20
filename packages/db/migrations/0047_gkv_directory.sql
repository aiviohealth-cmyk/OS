-- Create gkv_directory table
CREATE TABLE IF NOT EXISTS gkv_directory (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(100),
  ik_nummer VARCHAR(9), -- 9-stellig (Institutionskennzeichen)
  type VARCHAR(50), -- z.B. "AOK", "TK", "Barmer"
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_gkv_directory_name ON gkv_directory (name);
CREATE INDEX IF NOT EXISTS idx_gkv_directory_ik ON gkv_directory (ik_nummer);