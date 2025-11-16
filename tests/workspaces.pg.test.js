import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import {
  createWorkspace,
  listWorkspaces,
  listWorkspacesForUser,
  addMember,
  listMembers
} from '../services/workspaceService.js';

test('M18 create workspace', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const ws = await createWorkspace(client, 'Alpha', 'andrei');
  assert.equal(ws.name, 'Alpha');

  const list = await listWorkspaces(client);
  assert.equal(list.length, 1);
});

test('M18 add member', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const ws = await createWorkspace(client, 'WS1', 'andrei');
  await addMember(client, ws.id, 'ciuc', 'admin');

  const members = await listMembers(client, ws.id);
  assert.equal(members.length, 1);
  assert.equal(members[0].role, 'admin');
});

test('listWorkspacesForUser filters membership', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(async () => {
    await client.close();
  });

  const wsOwner = await createWorkspace(client, 'OwnerWS', 'owner-user');
  await addMember(client, wsOwner.id, 'owner-user', 'owner');
  const wsMember = await createWorkspace(client, 'MemberWS', 'different-owner');
  await addMember(client, wsMember.id, 'member-user', 'member');

  const ownerList = await listWorkspacesForUser(client, 'owner-user');
  assert.equal(ownerList.length, 1);
  assert.equal(ownerList[0].id, wsOwner.id);

  const memberList = await listWorkspacesForUser(client, 'member-user');
  assert.equal(memberList.length, 1);
  assert.equal(memberList[0].id, wsMember.id);
});
