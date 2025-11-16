import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import { createWorkspace } from '../services/workspaceService.js';
import { WorkspaceQuotaError } from '../services/workspaceQuotaErrors.js';
import {
  upsertWorkspaceLimit,
  getWorkspaceLimit
} from '../services/workspacePlanService.js';
import { chargeTokensForUsageWithWorkspace } from '../token/tokenService.js';

async function seedWallet(client, workspaceId, walletId = randomUUID()) {
  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, workspace_id)
     VALUES ($1, 0, 'active', 'user', $2)`,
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

async function seedRateCard(client) {
  const rateCardId = randomUUID();
  await client.query(
    `INSERT INTO rate_cards
       (id, service, model, tokens_per_request, tokens_per_unit, currency, amount_cents, metadata, active)
     VALUES ($1, 'workspace', 'default', 10, 0, 'usd', 100, '{}'::jsonb, TRUE)`,
    [rateCardId]
  );
}

test('workspace limits can be configured and queried', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const workspace = await createWorkspace(client, 'PlanA', 'owner-plan');
  await upsertWorkspaceLimit(client, workspace.id, 1000, true, { tier: 'pro' });
  const limit = await getWorkspaceLimit(client, workspace.id);
  assert.equal(limit.monthly_token_limit, 1000);
  assert.equal(limit.metadata.tier, 'pro');
});

test('workspace token usage respects limits', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const workspace = await createWorkspace(client, 'UsageWS', 'owner-usage');
  const walletId = await seedWallet(client, workspace.id, 'wallet_usage');
  await client.query(
    `UPDATE cb_tokens SET balance_tokens = 100 WHERE wallet_id = $1`,
    [walletId]
  );
  await seedRateCard(client);

  await upsertWorkspaceLimit(client, workspace.id, 15, true, {});

  await chargeTokensForUsageWithWorkspace({
    workspaceId: workspace.id,
    walletId,
    service: 'workspace',
    model: 'default',
    units: 1,
    metadata: {},
    source: 'test',
    reason: 'usage',
    correlationId: randomUUID(),
    client
  });

  await assert.rejects(
    () =>
      chargeTokensForUsageWithWorkspace({
        workspaceId: workspace.id,
        walletId,
        service: 'workspace',
        model: 'default',
        units: 1,
        metadata: {},
        source: 'test',
        reason: 'usage',
        correlationId: randomUUID(),
        client
      }),
    (err) =>
      err instanceof WorkspaceQuotaError &&
      err.code === 'WORKSPACE_LIMIT_EXCEEDED'
  );
});
