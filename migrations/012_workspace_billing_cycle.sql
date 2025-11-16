-- 012_workspace_billing_cycle.sql
CREATE TABLE IF NOT EXISTS workspace_billing_cycle (
    workspace_id UUID PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    period_start TIMESTAMP NOT NULL,
    period_end   TIMESTAMP NOT NULL,
    rollover_tokens BIGINT DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
