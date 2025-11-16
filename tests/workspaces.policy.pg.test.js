import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import { createWorkspace } from '../services/workspaceService.js';
import {
  WorkspaceBlockedActionError,
  WorkspaceAgentNotAllowedError,
  WorkspaceModelNotAllowedError,
  WorkspaceDailyLimitExceededError
} from '../services/workspacePolicyErrors.js';
import { setPolicies } from '../services/workspacePolicyService.js';
import { upsertWorkspaceLimit } from '../services/workspacePlanService.js';
import { chargeTokensForUsageWithWorkspace } from '../token/tokenService.js';

async function seedRateCard(client, service, model, tokensPerRequest = 10) {
  const rateCardId = randomUUID();
  await client.query(
    `INSERT INTO rate_cards
       (id, service, model, tokens_per_request, tokens_per_unit, currency, amount_cents, metadata, active)
     VALUES ($1, $2, $3, $4, 0, 'usd', 100, '{}'::jsonb, TRUE)`,
    [rateCardId, service, model, tokensPerRequest]
  );
}

async function seedWorkspaceContext(client, name) {
  const workspace = await createWorkspace(client, name, `${name}-owner`);
  const walletId = randomUUID();
  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata, workspace_id)
     VALUES ($1, 0, 'active', 'user', '{}'::jsonb, $2)`,
    [walletId, workspace.id]
  );
  await client.query(
    `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
     VALUES ($1, 1000, 0)
     ON CONFLICT (wallet_id)
     DO UPDATE SET balance_tokens = 1000, reserved_tokens = 0`,
    [walletId]
  );
  await upsertWorkspaceLimit(client, workspace.id, 10000, true, { tier: 'test' });
  return { workspace, walletId };
}

test('workspace policies block specific actions', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const { workspace, walletId } = await seedWorkspaceContext(client, 'WS-POLICY-A');
  await seedRateCard(client, 'policy', 'default', 10);
  await setPolicies(client, workspace.id, { blocked_actions: ['token.usage'] });

  await assert.rejects(
    () =>
      chargeTokensForUsageWithWorkspace({
        workspaceId: workspace.id,
        walletId,
        service: 'policy',
        model: 'default',
        units: 1,
        metadata: { agentType: 'system' },
        client
      }),
    (err) => err instanceof WorkspaceBlockedActionError
  );
});

test('agent type policies control access', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const { workspace, walletId } = await seedWorkspaceContext(client, 'WS-POLICY-B');
  await seedRateCard(client, 'policy', 'default', 10);
  await setPolicies(client, workspace.id, { allow_agent_types: ['system'] });

  const allowed = await chargeTokensForUsageWithWorkspace({
    workspaceId: workspace.id,
    walletId,
    service: 'policy',
    model: 'default',
    units: 1,
    metadata: { agentType: 'system' },
    client
  });
  assert.ok(allowed.tokensUsed > 0);

  await assert.rejects(
    () =>
      chargeTokensForUsageWithWorkspace({
        workspaceId: workspace.id,
        walletId,
        service: 'policy',
        model: 'default',
        units: 1,
        metadata: { agentType: 'external' },
        client
      }),
    (err) => err instanceof WorkspaceAgentNotAllowedError
  );
});

test('model restrictions prevent blocked models', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const { workspace, walletId } = await seedWorkspaceContext(client, 'WS-POLICY-C');
  await seedRateCard(client, 'policy', 'safe-model', 10);
  await seedRateCard(client, 'policy', 'blocked-model', 10);
  await setPolicies(client, workspace.id, { model_restrictions: ['blocked-model'] });

  await assert.rejects(
    () =>
      chargeTokensForUsageWithWorkspace({
        workspaceId: workspace.id,
        walletId,
        service: 'policy',
        model: 'blocked-model',
        units: 1,
        metadata: { agentType: 'system' },
        client
      }),
    (err) => err instanceof WorkspaceModelNotAllowedError
  );
});

test('daily max usage caps token consumption', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const { workspace, walletId } = await seedWorkspaceContext(client, 'WS-POLICY-D');
  await seedRateCard(client, 'policy', 'default', 20);
  await setPolicies(client, workspace.id, { max_daily_usage: 30 });

  const first = await chargeTokensForUsageWithWorkspace({
    workspaceId: workspace.id,
    walletId,
    service: 'policy',
    model: 'default',
    units: 1,
    metadata: { agentType: 'system' },
    client
  });
  assert.ok(first.tokensUsed > 0);

  await assert.rejects(
    () =>
      chargeTokensForUsageWithWorkspace({
        workspaceId: workspace.id,
        walletId,
        service: 'policy',
        model: 'default',
        units: 1,
        metadata: { agentType: 'system' },
        client
      }),
    (err) => err instanceof WorkspaceDailyLimitExceededError
  );
});
