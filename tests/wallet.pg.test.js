import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import LedgerRepository from '../ledger/ledgerRepository.js';
import { applyLedgerEntry, computeBalance } from '../wallet/walletService.js';

const { db, client } = await createTestDb();
const repository = new LedgerRepository(db);

const seedEntry = await repository.save({
  id: randomUUID(),
  createdAt: new Date(),
  eventType: 'seed_credit',
  amount: 0,
  currency: 'usd',
  walletId: 'wallet_pg',
  cbT: -5,
  stripeEventId: 'evt_wallet_pg_seed',
  metadata: { seed: true }
});

await applyLedgerEntry(seedEntry, { client });

const ledgerEntry = await repository.save({
  id: randomUUID(),
  createdAt: new Date(),
  eventType: 'council_synthesis',
  amount: 5000,
  currency: 'usd',
  walletId: 'wallet_pg',
  cbT: 2,
  stripeEventId: 'evt_wallet_pg',
  metadata: { test: true }
});

await applyLedgerEntry(ledgerEntry, { client });
const balanceAfterDebit = await computeBalance('wallet_pg', { client });
assert.equal(balanceAfterDebit.balance, 3);

const creditEntry = await repository.save({
  id: randomUUID(),
  createdAt: new Date(),
  eventType: 'credit_event',
  amount: 0,
  currency: 'usd',
  walletId: 'wallet_pg',
  cbT: -1,
  stripeEventId: 'evt_wallet_pg_credit',
  metadata: { credit: true }
});

await applyLedgerEntry(creditEntry, { client });
const balanceAfterCredit = await computeBalance('wallet_pg', { client });
assert.equal(balanceAfterCredit.balance, 4);

await closeTestDb(client);
