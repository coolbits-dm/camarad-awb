-- 016_workspace_plan.sql
ALTER TABLE workspaces
  ADD COLUMN IF NOT EXISTS plan_id TEXT NOT NULL DEFAULT 'free';
