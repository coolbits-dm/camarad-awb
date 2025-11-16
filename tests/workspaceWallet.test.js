import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import {
  assignWorkspaceWallet,
  getWorkspaceWallet,
  listWorkspaceWallets
} from '../services/workspaceWalletService.js';

const { client } = await createTestDb();

await client.query(
  `INSERT INTO workspaces (id, name, owner_user_id)
   VALUES 
     ('00000000-0000-0000-0000-000000000001', 'personal', 'owner_alpha'),
     ('00000000-0000-0000-0000-000000000002', 'business', 'owner_beta')
   ON CONFLICT (id) DO NOTHING`
);

test('assignWorkspaceWallet links a workspace to a wallet', async () => {
  const mapping = await assignWorkspaceWallet(
    {
      workspace: 'personal',
      walletId: 'wallet_workspace_A',
      ownerRef: 'user_alpha',
      displayName: 'Personal Workspace',
      metadata: { tier: 'personal' }
    },
    { client }
  );
  assert.equal(mapping.walletId, 'wallet_workspace_A');
  assert.equal(mapping.ownerRef, 'user_alpha');
  const fetched = await getWorkspaceWallet('personal', { client });
  assert.equal(fetched.walletId, 'wallet_workspace_A');
});

test('listWorkspaceWallets returns mappings', async () => {
  await assignWorkspaceWallet(
    { workspace: 'business', walletId: 'wallet_workspace_B' },
    { client }
  );
  const workspaces = await listWorkspaceWallets({ client });
  assert.ok(workspaces.find((row) => row.workspace === 'personal'));
  assert.ok(workspaces.find((row) => row.workspace === 'business'));
});

test.after(async () => {
  await closeTestDb(client);
});
