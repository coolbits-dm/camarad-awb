import { pool } from '../db/client.js';
import {
  NotAuthenticatedError,
  WorkspaceAccessDeniedError
} from './workspaceAuthErrors.js';

function ensureClient(client) {
  return client || pool;
}

function normalizeUserId(userId) {
  if (!userId || typeof userId !== 'string') {
    return null;
  }
  const trimmed = userId.trim();
  return trimmed.length ? trimmed : null;
}

export async function getUserById(client, userId) {
  const normalized = normalizeUserId(userId);
  if (!normalized) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT id, email, display_name, metadata, created_at, updated_at
       FROM users
      WHERE id = $1`,
    [normalized]
  );
  return rows[0] || null;
}

export async function ensureUserExists(client, userId, profile = {}) {
  const normalized = normalizeUserId(userId);
  if (!normalized) {
    throw new NotAuthenticatedError('Valid user id is required');
  }
  const runner = ensureClient(client);
  await runner.query(
    `INSERT INTO users (id, email, display_name, metadata)
     VALUES ($1, $2, $3, COALESCE($4, '{}'::jsonb))
     ON CONFLICT (id)
     DO UPDATE SET
       email = COALESCE(EXCLUDED.email, users.email),
       display_name = COALESCE(EXCLUDED.display_name, users.display_name),
       metadata = COALESCE(EXCLUDED.metadata, users.metadata),
       updated_at = NOW()`,
    [
      normalized,
      profile.email || null,
      profile.displayName || null,
      profile.metadata ? JSON.stringify(profile.metadata) : null
    ]
  );
  return getUserById(runner, normalized);
}

export async function getUserWorkspaceRole(client, workspaceId, userId) {
  const normalized = normalizeUserId(userId);
  if (!normalized || !workspaceId) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT role
       FROM workspace_members
      WHERE workspace_id = $1
        AND user_id = $2
      LIMIT 1`,
    [workspaceId, normalized]
  );
  return rows[0]?.role || null;
}

export async function assertMember(client, workspaceId, userId) {
  const normalized = normalizeUserId(userId);
  if (!normalized) {
    throw new NotAuthenticatedError();
  }
  if (!workspaceId) {
    throw new WorkspaceAccessDeniedError('Workspace id required');
  }
  const role = await getUserWorkspaceRole(client, workspaceId, normalized);
  if (!role) {
    throw new WorkspaceAccessDeniedError(
      `User ${normalized} does not belong to workspace ${workspaceId}`
    );
  }
  return role;
}

export async function assertRole(
  client,
  workspaceId,
  userId,
  allowedRoles = []
) {
  const role = await assertMember(client, workspaceId, userId);
  if (allowedRoles.length && !allowedRoles.includes(role)) {
    throw new WorkspaceAccessDeniedError(
      `Role ${role} is not allowed. Required: ${allowedRoles.join(', ')}`
    );
  }
  return role;
}
