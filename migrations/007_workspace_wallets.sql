CREATE TABLE IF NOT EXISTS workspace_wallets (
  id UUID PRIMARY KEY,
  workspace TEXT NOT NULL UNIQUE,
  wallet_id TEXT NOT NULL REFERENCES wallets(wallet_id) ON DELETE CASCADE,
  owner_ref TEXT,
  display_name TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS workspace_wallets_wallet_id_idx
  ON workspace_wallets (wallet_id);

CREATE INDEX IF NOT EXISTS workspace_wallets_owner_ref_idx
  ON workspace_wallets (owner_ref);
