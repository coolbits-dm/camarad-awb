ALTER TABLE wallets
  RENAME COLUMN balance TO balance_cents;

ALTER TABLE wallets
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active';

ALTER TABLE wallets
  ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'user';

ALTER TABLE wallets
  ADD COLUMN IF NOT EXISTS metadata JSONB;

CREATE TABLE IF NOT EXISTS wallet_audit (
  id UUID PRIMARY KEY,
  wallet_id TEXT NOT NULL,
  action TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  before_balance_cents INTEGER NOT NULL,
  after_balance_cents INTEGER NOT NULL,
  source TEXT,
  correlation_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
