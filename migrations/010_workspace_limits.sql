-- 010_workspace_limits.sql
CREATE TABLE IF NOT EXISTS workspace_limits (
    workspace_id UUID PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    monthly_token_limit BIGINT NOT NULL,
    tokens_used BIGINT NOT NULL DEFAULT 0,
    hard_cap BOOLEAN NOT NULL DEFAULT TRUE,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_limits_updated_at
    ON workspace_limits(updated_at);
