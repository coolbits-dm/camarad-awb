import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import {
  getTokenAccount,
  creditTokens,
  debitTokens,
  chargeTokensForUsage,
  listUsageEvents
} from '../token/tokenService.js';
import { InsufficientTokensError } from '../token/errors.js';

const { client } = await createTestDb();

const walletId = 'token_wallet_pg';

await creditTokens(walletId, 1000, { client, reason: 'seed_credit' });
let account = await getTokenAccount(walletId, { client });
assert.equal(account.balanceTokens, 1000);

await debitTokens(walletId, 400, { client, reason: 'manual_debit' });
account = await getTokenAccount(walletId, { client });
assert.equal(account.balanceTokens, 600);

const rateCardId = randomUUID();
await client.query(
  `INSERT INTO rate_cards
     (id, service, model, tokens_per_request, tokens_per_unit, metadata, active)
   VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
  [rateCardId, 'orchestrator', 'gpt-test', 50, 10, JSON.stringify({ tier: 'test' })]
);

const usage = await chargeTokensForUsage({
  walletId,
  service: 'orchestrator',
  model: 'gpt-test',
  units: 2,
  metadata: { invocationId: 'inv_123' },
  client
});

assert.equal(usage.tokensUsed, 70);
assert.equal(usage.rateCardId, rateCardId);
assert.ok(usage.usageEventId);

account = await getTokenAccount(walletId, { client });
assert.equal(account.balanceTokens, 530);

const usageEvents = await listUsageEvents(walletId, { client });
assert.equal(usageEvents.length, 1);
assert.equal(usageEvents[0].tokensUsed, 70);
assert.equal(usageEvents[0].rateCardId, rateCardId);

await assert.rejects(
  () => chargeTokensForUsage({ walletId, service: 'orchestrator', model: 'gpt-test', units: 1000, client }),
  (err) => err instanceof InsufficientTokensError && err.code === 'INSUFFICIENT_TOKENS'
);

await closeTestDb(client);
