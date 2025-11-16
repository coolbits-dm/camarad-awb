import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestDb } from './helpers/dbTestUtils.js';
import {
  getSummary,
  getRateCardMetrics,
  getDailyUsageMetrics
} from '../services/metricsDashboardService.js';

const { client } = await createTestDb();

await client.query(
  `INSERT INTO wallets (wallet_id, balance_cents, status, type)
   VALUES
     ('wallet_A', 5000, 'active', 'user'),
     ('wallet_B', 2500, 'active', 'user')`
);

await client.query(
  `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
   VALUES
     ('wallet_A', 100, 10),
     ('wallet_B', 50, 0)`
);

await client.query(
  `INSERT INTO rate_cards
     (id, service, model, tokens_per_request, tokens_per_unit, currency, amount_cents, metadata, active)
   VALUES
     ('00000000-0000-0000-0000-000000000111', 'orchestrator', 'gpt-x', 50, 5, 'usd', 1000, '{}'::jsonb, TRUE),
     ('00000000-0000-0000-0000-000000000222', 'analysis', 'sonnet', 20, NULL, 'usd', 500, '{}'::jsonb, TRUE)`
);

await client.query(
  `INSERT INTO usage_events
     (id, wallet_id, rate_card_id, service, model, tokens_used, cost_cents, metadata)
   VALUES
     ('00000000-0000-0000-0000-000000000aaa', 'wallet_A', '00000000-0000-0000-0000-000000000111', 'orchestrator', 'gpt-x', 75, 1500, '{}'::jsonb),
     ('00000000-0000-0000-0000-000000000bbb', 'wallet_B', '00000000-0000-0000-0000-000000000111', 'orchestrator', 'gpt-x', 30, 600, '{}'::jsonb),
     ('00000000-0000-0000-0000-000000000ccc', 'wallet_B', NULL, 'manual', 'custom', 10, NULL, '{}'::jsonb)`
);

await client.query(
  `INSERT INTO ledger_entries
     (id, created_at, event_type, amount, currency, wallet_id, cb_tokens_delta, stripe_event_id, metadata)
   VALUES
     ('00000000-0000-0000-0000-000000000111', NOW(), 'council_synthesis', 1000, 'usd', 'wallet_A', -100, 'evt_test_1', '{}'::jsonb)`
);

test('metrics summary aggregates balances and usage', async () => {
  const summary = await getSummary({ client });
  assert.equal(summary.totals.wallets.count, 2);
  assert.equal(summary.totals.wallets.balance_cents, 7500);
  assert.equal(summary.totals.tokens.balance_tokens, 150);
  assert.equal(summary.totals.tokens.reserved_tokens, 10);
  assert.equal(summary.totals.usage.events, 3);
  assert.equal(summary.totals.usage.tokens_spent, 115);
});

test('rate card metrics include usage counts', async () => {
  const metrics = await getRateCardMetrics({ client });
  const orchestrator = metrics.find((row) => row.service === 'orchestrator');
  assert.ok(orchestrator);
  assert.equal(orchestrator.usage_count, 2);
  assert.equal(orchestrator.tokens_used, 105);
});

test('daily usage metrics clamp days and aggregate totals', async () => {
  const usage = await getDailyUsageMetrics(7, { client });
  assert.equal(usage.days, 7);
  assert.ok(Array.isArray(usage.datapoints));
  assert.ok(usage.datapoints.length >= 1);
  const first = usage.datapoints[0];
  assert.ok(first.tokens_used >= 0);
});

// allow process exit to close the in-memory DB for this suite
