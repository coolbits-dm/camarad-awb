import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import { createWorkspace } from '../services/workspaceService.js';
import {
  creditForWorkspace,
  debitForWorkspace
} from '../wallet/walletService.js';
import { chargeTokensForUsageWithWorkspace } from '../token/tokenService.js';
import { WorkspaceScopeError } from '../services/workspaceScopeService.js';
import { upsertWorkspaceLimit } from '../services/workspacePlanService.js';

test('workspace wallet scope enforcement', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const wsA = await createWorkspace(client, 'WS-A', 'owner-a');
  const wsB = await createWorkspace(client, 'WS-B', 'owner-b');
  await upsertWorkspaceLimit(client, wsA.id, 100, true, {});
  await upsertWorkspaceLimit(client, wsB.id, 100, true, {});

  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, workspace_id)
     VALUES ($1, 0, 'active', 'user', $2)`,
    ['wallet_ws_a', wsA.id]
  );

  await creditForWorkspace(wsA.id, 'wallet_ws_a', 500, {}, { client });

  await assert.rejects(
    () => debitForWorkspace(wsB.id, 'wallet_ws_a', 100, {}, { client }),
    (err) =>
      err instanceof WorkspaceScopeError &&
      err.code === 'WORKSPACE_SCOPE_MISMATCH'
  );
});

test('token usage enforces workspace boundaries', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const ws = await createWorkspace(client, 'WS-TOK', 'owner-token');
  const otherWs = await createWorkspace(client, 'WS-OTHER', 'owner-other');
  const walletId = 'wallet_tokens';

  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, workspace_id)
     VALUES ($1, 0, 'active', 'user', $2)`,
    [walletId, ws.id]
  );

  await client.query(
    `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
     VALUES ($1, 100, 0)
     ON CONFLICT (wallet_id) DO UPDATE SET balance_tokens = EXCLUDED.balance_tokens`,
    [walletId]
  );

  const rateCardId = randomUUID();
  await client.query(
    `INSERT INTO rate_cards
       (id, service, model, tokens_per_request, tokens_per_unit, currency, amount_cents, metadata, active)
     VALUES ($1, 'workspace', 'default', 10, 0, 'usd', 100, '{}'::jsonb, TRUE)`,
    [rateCardId]
  );
  await upsertWorkspaceLimit(client, ws.id, 50, true, {});
  await upsertWorkspaceLimit(client, otherWs.id, 50, true, {});

  await chargeTokensForUsageWithWorkspace({
    workspaceId: ws.id,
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
        workspaceId: otherWs.id,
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
      err instanceof WorkspaceScopeError &&
      err.code === 'WORKSPACE_SCOPE_MISMATCH'
  );
});
