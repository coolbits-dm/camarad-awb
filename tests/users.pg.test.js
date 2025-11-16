import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestClient, migrate } from './helpers/dbTestUtils.js';
import {
  ensureUserExists,
  getUserById
} from '../services/workspaceAuthService.js';

test('ensureUserExists inserts and updates users', async (t) => {
  const client = await createTestClient();
  await migrate(client);
  t.after(() => client.close());

  await ensureUserExists(client, 'user-one', {
    email: 'one@example.com',
    displayName: 'User One'
  });
  const created = await getUserById(client, 'user-one');
  assert.equal(created.id, 'user-one');
  assert.equal(created.email, 'one@example.com');
  assert.equal(created.display_name, 'User One');

  await ensureUserExists(client, 'user-one', {
    displayName: 'Updated Name'
  });
  const updated = await getUserById(client, 'user-one');
  assert.equal(updated.display_name, 'Updated Name');
  assert.equal(updated.email, 'one@example.com');
});
