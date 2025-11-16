-- 011_workspace_policies.sql
CREATE TABLE IF NOT EXISTS workspace_policies (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    value JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (workspace_id, key)
);

CREATE INDEX IF NOT EXISTS idx_workspace_policies_ws
    ON workspace_policies (workspace_id);
