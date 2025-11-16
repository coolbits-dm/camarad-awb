import { v4 as uuidv4 } from 'uuid';
import { pool } from '../db/client.js';

export async function writeAudit({
  wallet_id,
  action,
  amount_cents,
  before_balance_cents,
  after_balance_cents,
  source,
  correlation_id,
  metadata = {}
}) {
  const query = `
    INSERT INTO wallet_audit
      (id, wallet_id, action, amount_cents, before_balance_cents, after_balance_cents, source, correlation_id, metadata)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING id
  `;

  const id = uuidv4();

  const values = [
    id,
    wallet_id,
    action,
    amount_cents,
    before_balance_cents,
    after_balance_cents,
    source || null,
    correlation_id || null,
    JSON.stringify(metadata)
  ];

  const { rows } = await pool.query(query, values);
  return rows[0]?.id || id;
}
