import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import {
  ensureUserExists,
  getUserWorkspaceRole,
  assertMember,
  assertRole
} from '../services/workspaceAuthService.js';
import { WorkspaceAccessDeniedError } from '../services/workspaceAuthErrors.js';
import { provisionWorkspace, addMember } from '../services/workspaceService.js';

test('workspace auth enforces membership and roles', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  await ensureUserExists(client, 'owner-user');
  await ensureUserExists(client, 'admin-user');
  await ensureUserExists(client, 'member-user');
  await ensureUserExists(client, 'viewer-user');
  await ensureUserExists(client, 'outsider');

  const workspace = await provisionWorkspace(client, {
    name: 'Auth Workspace',
    ownerUserId: 'owner-user'
  });

  await addMember(client, workspace.id, 'admin-user', 'admin');
  await addMember(client, workspace.id, 'member-user', 'member');
  await addMember(client, workspace.id, 'viewer-user', 'viewer');

  const ownerRole = await assertMember(client, workspace.id, 'owner-user');
  assert.equal(ownerRole, 'owner');

  const adminRole = await getUserWorkspaceRole(
    client,
    workspace.id,
    'admin-user'
  );
  assert.equal(adminRole, 'admin');

  const memberRole = await assertRole(client, workspace.id, 'member-user', [
    'owner',
    'admin',
    'member'
  ]);
  assert.equal(memberRole, 'member');

  await assert.rejects(
    () => assertMember(client, workspace.id, 'outsider'),
    WorkspaceAccessDeniedError
  );

  await assert.rejects(
    () =>
      assertRole(client, workspace.id, 'viewer-user', [
        'owner',
        'admin',
        'member'
      ]),
    WorkspaceAccessDeniedError
  );
});
