import { randomBytes } from 'node:crypto';
import { v4 as uuid } from 'uuid';
import { pool } from '../db/client.js';

const INVITE_TTL_HOURS = Number(
  process.env.WORKSPACE_INVITE_TTL_HOURS || '72'
);

function ensureClient(client) {
  return client || pool;
}

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }
  const trimmed = email.trim().toLowerCase();
  return trimmed.length ? trimmed : null;
}

export function generateInviteToken() {
  return randomBytes(24).toString('hex');
}

export async function createInvite({
  workspaceId,
  email,
  role,
  invitedBy,
  client
}) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new Error('Valid email is required to create an invite');
  }
  const runner = ensureClient(client);
  const token = generateInviteToken();
  const expiresAt = new Date(
    Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000
  );

  const { rows } = await runner.query(
    `INSERT INTO workspace_invites
       (id, workspace_id, email, role, token, invited_by, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, workspace_id, email, role, token, status, invited_by,
               created_at, expires_at, accepted_at`,
    [uuid(), workspaceId, normalizedEmail, role, token, invitedBy, expiresAt]
  );
  return rows[0];
}

export async function getInviteByToken(token, client) {
  if (!token) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT *
       FROM workspace_invites
      WHERE token = $1
      LIMIT 1`,
    [token]
  );
  return rows[0] || null;
}

export async function markAccepted(id, client) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `UPDATE workspace_invites
        SET status = 'accepted',
            accepted_at = NOW()
      WHERE id = $1
      RETURNING id, workspace_id, email, role, token, status, invited_by,
                created_at, expires_at, accepted_at`,
    [id]
  );
  return rows[0] || null;
}
