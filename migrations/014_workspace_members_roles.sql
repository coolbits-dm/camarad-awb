-- 014_workspace_members_roles.sql
ALTER TABLE workspace_members
  ALTER COLUMN role SET DEFAULT 'member';

UPDATE workspace_members
   SET role = 'member'
 WHERE role IS NULL;

ALTER TABLE workspace_members
  ADD CONSTRAINT workspace_members_role_check
    CHECK (role IN ('owner', 'admin', 'member', 'viewer'));

CREATE UNIQUE INDEX IF NOT EXISTS workspace_owner_unique
  ON workspace_members (workspace_id)
  WHERE role = 'owner';

CREATE UNIQUE INDEX IF NOT EXISTS workspace_member_unique
  ON workspace_members (workspace_id, user_id);
