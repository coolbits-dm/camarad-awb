import { pool } from '../db/client.js';
import { v4 as uuid } from 'uuid';

function ensureClient(client) {
  return client || pool;
}

export async function listByUserId(client, userId) {
  if (!userId) {
    return [];
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT id, workspace_id, user_id, role, created_at
       FROM workspace_members
      WHERE user_id = $1
      ORDER BY created_at ASC`,
    [userId]
  );
  return rows;
}

export async function getMember(client, workspaceId, userId) {
  if (!workspaceId || !userId) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT id, workspace_id, user_id, role, created_at
       FROM workspace_members
      WHERE workspace_id = $1 AND user_id = $2
      LIMIT 1`,
    [workspaceId, userId]
  );
  return rows[0] || null;
}

export async function addMember(client, workspaceId, userId, role = 'member') {
  const runner = ensureClient(client);
  const id = uuid();
  const { rows } = await runner.query(
    `INSERT INTO workspace_members (id, workspace_id, user_id, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (workspace_id, user_id)
     DO UPDATE SET role = EXCLUDED.role,
                   created_at = workspace_members.created_at
     RETURNING id, workspace_id, user_id, role, created_at`,
    [id, workspaceId, userId, role]
  );
  return rows[0];
}
