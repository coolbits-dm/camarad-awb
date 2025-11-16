import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { createTestDb, closeTestDb } from './helpers/dbTestUtils.js';
import { ledgerEntries } from '../db/schema.js';

const { db, client } = await createTestDb();

const ledgerId = randomUUID();
await db.insert(ledgerEntries).values({
  id: ledgerId,
  eventType: 'unit_test',
  walletId: 'wallet_unit',
  cbTokensDelta: 0,
  stripeEventId: 'evt_unit',
  metadata: { source: 'db.test' }
});

const rows = await db
  .select()
  .from(ledgerEntries)
  .where(eq(ledgerEntries.id, ledgerId));

assert.equal(rows.length, 1);
assert.equal(rows[0].walletId, 'wallet_unit');

await closeTestDb(client);
