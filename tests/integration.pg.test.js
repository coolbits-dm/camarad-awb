import assert from 'node:assert/strict';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import LedgerRepository from '../ledger/ledgerRepository.js';
import { LedgerService } from '../ledger/ledgerService.js';
import { applyLedgerEntry, computeBalance, credit } from '../wallet/walletService.js';
import * as tariffs from '../ledger/tariffs.js';

const { db, client } = await createTestDb();
const repository = new LedgerRepository(db);
const ledgerService = new LedgerService(repository, tariffs);

await credit('wallet_integration', 1000, {}, { client });

const normalizedEvent = {
  stripeEventId: 'evt_integration',
  eventType: 'council_synthesis',
  walletId: 'wallet_integration',
  amount: 9900,
  currency: 'usd',
  source: 'integration-test',
  rawObject: { sample: true },
  rawEvent: { id: 'evt_integration' }
};

const ledgerEntry = await ledgerService.recordEvent(normalizedEvent);
await applyLedgerEntry(ledgerEntry, { client });
const balance = await computeBalance('wallet_integration', { client });
assert.equal(balance.walletId, 'wallet_integration');
const expected = 10 - tariffs.getTariff('council_synthesis');
assert.ok(Math.abs(balance.balance - expected) < 1e-6);

await closeTestDb(client);
