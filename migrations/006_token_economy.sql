CREATE TABLE IF NOT EXISTS cb_tokens (
  wallet_id TEXT PRIMARY KEY REFERENCES wallets(wallet_id) ON DELETE CASCADE,
  balance_tokens INTEGER NOT NULL DEFAULT 0,
  reserved_tokens INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_cards (
  id UUID PRIMARY KEY,
  service TEXT NOT NULL,
  model TEXT NOT NULL,
  tokens_per_request INTEGER NOT NULL,
  tokens_per_unit INTEGER,
  currency TEXT,
  amount_cents INTEGER,
  metadata JSONB,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS token_ledger (
  id UUID PRIMARY KEY,
  wallet_id TEXT NOT NULL REFERENCES cb_tokens(wallet_id) ON DELETE CASCADE,
  delta_tokens INTEGER NOT NULL,
  reason TEXT NOT NULL,
  source TEXT,
  correlation_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS usage_events (
  id UUID PRIMARY KEY,
  wallet_id TEXT NOT NULL REFERENCES cb_tokens(wallet_id) ON DELETE CASCADE,
  rate_card_id UUID REFERENCES rate_cards(id),
  service TEXT,
  model TEXT,
  tokens_used INTEGER NOT NULL,
  cost_cents INTEGER,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_token_ledger_wallet ON token_ledger (wallet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_usage_events_wallet ON usage_events (wallet_id, created_at DESC);
