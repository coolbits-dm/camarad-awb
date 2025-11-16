import assert from 'node:assert/strict';
import { pool } from '../db/client.js';
import { credit, debit, computeBalance } from '../wallet/walletService.js';

async function resetWallet(walletId) {
  await pool.query('DELETE FROM wallet_audit WHERE wallet_id = $1', [walletId]);
  await pool.query('DELETE FROM sync_outbox WHERE wallet_id = $1', [walletId]);
  await pool.query(
    'DELETE FROM ledger_audit WHERE ledger_id IN (SELECT id FROM ledger_entries WHERE wallet_id = $1)',
    [walletId]
  );
  await pool.query('DELETE FROM ledger_entries WHERE wallet_id = $1', [walletId]);
  await pool.query('DELETE FROM wallets WHERE wallet_id = $1', [walletId]);
}

const walletId = `parallel_wallet_${Date.now()}`;
await resetWallet(walletId);

await credit(walletId, 1000, { reason: 'seed_parallel' });

const attempts = Array.from({ length: 5 }, () =>
  debit(walletId, 500, { reason: 'parallel' })
);

const results = await Promise.allSettled(attempts);
const fulfilled = results.filter((r) => r.status === 'fulfilled');
const rejected = results.filter((r) => r.status === 'rejected');

assert.ok(
  fulfilled.length <= 2,
  `Expected at most 2 successes, got ${fulfilled.length}`
);
assert.ok(
  rejected.length >= 1,
  'Expected at least one insufficient-funds rejection'
);

const after = await computeBalance(walletId);
assert.ok(after.balance >= 0, `Balance went negative: ${after.balance}`);
assert.ok(after.balance <= 10, `Balance higher than seed: ${after.balance}`);
