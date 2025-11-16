import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import { ensureUserExists } from '../services/workspaceAuthService.js';
import { provisionWorkspace } from '../services/workspaceService.js';
import {
  createInvite,
  getInviteByToken,
  markAccepted
} from '../services/workspaceInviteService.js';
import { addMember as addWorkspaceMember } from '../services/workspaceMemberService.js';

test('workspace invites can be created and accepted', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  await ensureUserExists(client, 'owner-user');
  await ensureUserExists(client, 'join-user');

  const workspace = await provisionWorkspace(client, {
    name: 'Invite Workspace',
    ownerUserId: 'owner-user'
  });

  const invite = await createInvite({
    workspaceId: workspace.id,
    email: 'join@example.com',
    role: 'member',
    invitedBy: 'owner-user',
    client
  });

  assert.equal(invite.status, 'pending');
  assert.equal(invite.workspace_id, workspace.id);

  const fetched = await getInviteByToken(invite.token, client);
  assert.equal(fetched.id, invite.id);

  await addWorkspaceMember(client, workspace.id, 'join-user', 'member');
  const accepted = await markAccepted(invite.id, client);
  assert.equal(accepted.status, 'accepted');
  assert.ok(accepted.accepted_at);
});
