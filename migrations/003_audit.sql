CREATE TABLE IF NOT EXISTS ledger_audit (
  id UUID PRIMARY KEY,
  ledger_id UUID REFERENCES ledger_entries(id) ON DELETE CASCADE,
  old_balance INTEGER,
  new_balance INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
