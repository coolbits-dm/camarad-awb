-- 017_workspace_billing.sql
CREATE TABLE IF NOT EXISTS workspace_billing (
    workspace_id UUID PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    billing_email TEXT,
    billing_status TEXT NOT NULL DEFAULT 'none',
    trial_ends_at TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS workspace_billing_customer_id_idx
  ON workspace_billing(stripe_customer_id);

CREATE INDEX IF NOT EXISTS workspace_billing_subscription_id_idx
  ON workspace_billing(stripe_subscription_id);
