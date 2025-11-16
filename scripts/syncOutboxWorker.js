import '../config/loadEnv.js';
import { pool } from '../db/client.js';
import { setTimeout as wait } from 'node:timers/promises';
import { info as logInfo, warn as logWarn, error as logError } from '../services/logService.js';
import * as cblmClient from '../clients/cblmClient.js';

async function processOutboxRow(row) {
  const payload = row.payload || {};
  const correlationId = payload.correlation_id || row.id;

  await cblmClient.postWalletSync(payload, { requestId: correlationId });
  await pool.query('DELETE FROM sync_outbox WHERE id = $1', [row.id]);

  logInfo('sync_outbox.sent', {
    requestId: correlationId,
    metadata: { walletId: row.wallet_id, eventType: row.event_type }
  });
}

function computeNextAttempt(retryCount) {
  const minutes = Math.min(60, Math.pow(2, retryCount));
  return `${minutes} minutes`;
}

async function markFailure(row, error) {
  const retry = row.retry_count + 1;
  const interval = computeNextAttempt(retry);

  await pool.query(
    `UPDATE sync_outbox
       SET retry_count = $1,
           last_error = $2,
           next_attempt_at = NOW() + ($3 || '1 minute')::interval,
           updated_at = NOW()
     WHERE id = $4`,
    [retry, error.message, interval, row.id]
  );
}

async function drainOnce() {
  const { rows } = await pool.query(
    `SELECT * FROM sync_outbox
       WHERE next_attempt_at <= NOW()
       ORDER BY created_at
       LIMIT 10`
  );

  for (const row of rows) {
    try {
      await processOutboxRow(row);
    } catch (err) {
      await markFailure(row, err);
      logWarn('sync_outbox.retry', {
        requestId: row.payload?.correlation_id || row.id,
        metadata: { error: err.message, attempt: row.retry_count + 1 }
      });
    }
  }
}

async function main() {
  while (true) {
    try {
      await drainOnce();
    } catch (err) {
      logError('sync_outbox.drain_error', { metadata: { error: err?.message } });
    }
    await wait(2000);
  }
}

main();
