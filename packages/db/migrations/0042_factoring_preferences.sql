-- Migration: Add factoring payment-term preferences to tenant_config
-- Stores per-tenant default payment term type and factoring days
-- so the next billing run can pre-fill the last chosen option.

ALTER TABLE tenant_config
  ADD COLUMN IF NOT EXISTS default_payment_term_type text
    CHECK (default_payment_term_type IN ('standard', 'factoring')),
  ADD COLUMN IF NOT EXISTS default_factoring_days integer
    CHECK (default_factoring_days IN (2, 7, 14, 21, 30));
