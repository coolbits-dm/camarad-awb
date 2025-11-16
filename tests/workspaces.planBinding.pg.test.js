import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import {
  createWorkspace,
  getWorkspace,
  updateWorkspacePlan
} from '../services/workspaceService.js';

test('workspace defaults to free plan', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const ws = await createWorkspace(client, 'Plan Default', 'owner-free');
  const fetched = await getWorkspace(client, ws.id);
  assert.equal(fetched.plan_id, 'free');
});

test('workspace plan can be updated', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  const ws = await createWorkspace(client, 'Plan Update', 'owner-plan');
  await updateWorkspacePlan(client, ws.id, 'pro');

  const fetched = await getWorkspace(client, ws.id);
  assert.equal(fetched.plan_id, 'pro');
});
