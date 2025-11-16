-- 015_workspace_invites.sql

CREATE TABLE IF NOT EXISTS workspace_invites (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending',
    invited_by TEXT NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ
);

ALTER TABLE workspace_invites
  ADD CONSTRAINT workspace_invites_role_check
  CHECK (role IN ('owner', 'admin', 'member', 'viewer'));

CREATE INDEX IF NOT EXISTS workspace_invites_workspace_id_idx
  ON workspace_invites(workspace_id);

CREATE INDEX IF NOT EXISTS workspace_invites_token_idx
  ON workspace_invites(token);
