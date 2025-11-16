import { pool } from '../db/client.js';
import { v4 as uuid } from 'uuid';

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }
  const normalized = email.trim().toLowerCase();
  return normalized.length ? normalized : null;
}

function ensureClient(client) {
  return client || pool;
}

export async function findUserById(client, userId) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT id, email, display_name, metadata, created_at, updated_at
       FROM users
      WHERE id = $1`,
    [userId]
  );
  return rows[0] || null;
}

export async function findUserByEmail(client, email) {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT id, email, display_name, metadata, created_at, updated_at
       FROM users
      WHERE email = $1`,
    [normalized]
  );
  return rows[0] || null;
}

export async function createUser(client, { email, displayName }) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw new Error('Valid email is required');
  }
  const runner = ensureClient(client);
  const id = uuid();
  await runner.query(
    `INSERT INTO users (id, email, display_name, metadata)
     VALUES ($1, $2, $3, '{}'::jsonb)`,
    [id, normalizedEmail, displayName || null]
  );
  return findUserById(runner, id);
}

export async function getOrCreateUserByEmail(client, email, displayName) {
  const runner = ensureClient(client);
  const existing = await findUserByEmail(runner, email);
  if (existing) {
    if (displayName && existing.display_name !== displayName) {
      await runner.query(
        `UPDATE users
            SET display_name = $2,
                updated_at = NOW()
          WHERE id = $1`,
        [existing.id, displayName]
      );
      return findUserById(runner, existing.id);
    }
    return existing;
  }
  return createUser(runner, { email, displayName });
}
