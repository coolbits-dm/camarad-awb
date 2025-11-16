-- 009_workspace_isolation.sql
ALTER TABLE wallets
  ADD COLUMN IF NOT EXISTS workspace_id UUID;

DO $$
BEGIN
  ALTER TABLE wallets
    ADD CONSTRAINT wallets_workspace_id_fkey
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE RESTRICT;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE workspace_wallets
  ADD COLUMN IF NOT EXISTS workspace_id UUID;

DO $$
BEGIN
  ALTER TABLE workspace_wallets
    ADD CONSTRAINT workspace_wallets_workspace_id_fkey
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS workspace_wallets_workspace_unique
  ON workspace_wallets(workspace_id);
