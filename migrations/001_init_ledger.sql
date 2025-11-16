CREATE TABLE IF NOT EXISTS ledger_entries (
  id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  event_type TEXT NOT NULL,
  amount INTEGER,
  currency TEXT,
  wallet_id TEXT NOT NULL DEFAULT 'default',
  cb_tokens_delta INTEGER NOT NULL,
  stripe_event_id TEXT UNIQUE NOT NULL,
  metadata JSONB
);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_wallet ON ledger_entries (wallet_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_created_at ON ledger_entries (created_at DESC);
