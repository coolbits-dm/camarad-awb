import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import { createWorkspace } from '../services/workspaceService.js';
import {
  getOrCreateBillingCycle,
  resetBillingCycle,
  getBillingInfo
} from '../services/workspaceBillingService.js';
import { upsertWorkspaceLimit } from '../services/workspacePlanService.js';

async function seedWallet(client, workspaceId) {
  const walletId = randomUUID();
  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata, workspace_id)
     VALUES ($1, 0, 'active', 'workspace', '{}'::jsonb, $2)`,
    [walletId, workspaceId]
  );
  await client.query(
    `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
     VALUES ($1, 0, 0)
     ON CONFLICT (wallet_id) DO NOTHING`,
    [walletId]
  );
  return walletId;
}

async function insertUsage(client, walletId, tokensUsed, createdAt) {
  const usageId = randomUUID();
  await client.query(
    `INSERT INTO usage_events
       (id, wallet_id, tokens_used, service, model, metadata, created_at)
     VALUES ($1, $2, $3, 'service', 'model', '{}'::jsonb, $4)`,
    [usageId, walletId, tokensUsed, createdAt]
  );
}

test('billing cycle is created and reused', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const workspace = await createWorkspace(client, 'Billing-WS', 'billing-owner');
  await upsertWorkspaceLimit(client, workspace.id, 1000, true, {});

  const now = new Date('2025-01-01T00:00:00Z');
  const cycle = await getOrCreateBillingCycle(client, workspace.id, now);
  assert.equal(cycle.workspace_id, workspace.id);
  assert.ok(cycle.period_end);

  const cached = await getOrCreateBillingCycle(client, workspace.id, new Date('2025-02-01T00:00:00Z'));
  assert.equal(String(cycle.period_start), String(cached.period_start));
});

test('billing cycle reset can rollover remaining tokens', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const workspace = await createWorkspace(client, 'Billing-Rollover', 'billing-owner');
  await upsertWorkspaceLimit(client, workspace.id, 2000, true, {});
  await client.query(
    `UPDATE workspace_limits SET tokens_used = 500 WHERE workspace_id = $1`,
    [workspace.id]
  );
  await getOrCreateBillingCycle(client, workspace.id, new Date('2025-03-01T00:00:00Z'));

  const cycle = await resetBillingCycle(client, workspace.id, new Date('2025-04-01T00:00:00Z'), {
    allowRollover: true
  });
  const remaining = 1500;
  assert.equal(Number(cycle.rollover_tokens), remaining);

  const { rows } = await client.query(
    `SELECT tokens_used FROM workspace_limits WHERE workspace_id = $1`,
    [workspace.id]
  );
  assert.equal(rows[0].tokens_used, 0);
});

test('billing info reports usage within current period', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const workspace = await createWorkspace(client, 'Billing-Usage', 'billing-owner');
  await upsertWorkspaceLimit(client, workspace.id, 5000, true, {});
  const walletId = await seedWallet(client, workspace.id);
  const cycle = await getOrCreateBillingCycle(client, workspace.id, new Date('2025-05-01T00:00:00Z'));

  const insideDate = new Date(cycle.period_start);
  const outsideDate = new Date(cycle.period_end);
  await insertUsage(client, walletId, 120, insideDate);
  await insertUsage(client, walletId, 50, outsideDate);

  const info = await getBillingInfo(client, workspace.id);
  assert.equal(info.cycle.workspace_id, workspace.id);
  assert.equal(info.usage, 120);
  assert.ok(info.limit);
});
