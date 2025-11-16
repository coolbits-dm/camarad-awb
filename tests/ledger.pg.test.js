import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import LedgerRepository from '../ledger/ledgerRepository.js';

const { db, client } = await createTestDb();
const repository = new LedgerRepository(db);

const baseEntry = {
  id: randomUUID(),
  createdAt: new Date(),
  eventType: 'council_synthesis',
  amount: 1234,
  currency: 'usd',
  walletId: 'wallet_pg',
  cbT: 2.14,
  stripeEventId: 'evt_repo_1',
  metadata: { source: 'ledger.pg.test' }
};

const saved = await repository.save(baseEntry);
assert.equal(saved.walletId, 'wallet_pg');
assert.equal(saved.stripeEventId, 'evt_repo_1');

const duplicate = await repository.save(baseEntry);
assert.equal(duplicate.id, saved.id);

const list = await repository.listRecent(10);
assert.ok(Array.isArray(list));
assert.equal(list.length, 1);
assert.equal(list[0].stripeEventId, 'evt_repo_1');

await closeTestDb(client);
