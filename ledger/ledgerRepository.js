import { eq, desc } from 'drizzle-orm';
import { getDb } from '../db/client.js';
import { ledgerEntries, CBT_SCALE } from '../db/schema.js';

function toStoredCbTokens(value) {
  if (!value) {
    return 0;
  }
  return Math.round(Number(value) * CBT_SCALE);
}

function fromStoredCbTokens(value) {
  if (!value) {
    return 0;
  }
  return Number(value) / CBT_SCALE;
}

function mapRow(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    createdAt: row.createdAt,
    eventType: row.eventType,
    amount: row.amount,
    currency: row.currency,
    walletId: row.walletId,
    cbT: fromStoredCbTokens(row.cbTokensDelta),
    stripeEventId: row.stripeEventId,
    metadata: row.metadata || null
  };
}

export class LedgerRepository {
  constructor(database = getDb()) {
    this.db = database;
  }

  async save(entry) {
    const payload = {
      id: entry.id,
      createdAt: entry.createdAt,
      eventType: entry.eventType,
      amount: entry.amount ?? null,
      currency: entry.currency ?? null,
      walletId: entry.walletId || 'default',
      cbTokensDelta: toStoredCbTokens(entry.cbT),
      stripeEventId: entry.stripeEventId,
      metadata: entry.metadata || null
    };

    const [result] = await this.db
      .insert(ledgerEntries)
      .values(payload)
      .onConflictDoNothing({ target: ledgerEntries.stripeEventId })
      .returning();

    if (!result) {
      return this.findByEventId(entry.stripeEventId);
    }

    return mapRow(result);
  }

  async findByEventId(stripeEventId) {
    const rows = await this.db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.stripeEventId, stripeEventId))
      .limit(1);
    return mapRow(rows[0]);
  }

  async findById(id) {
    const rows = await this.db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.id, id))
      .limit(1);
    return mapRow(rows[0]);
  }

  async listRecent(limit = 50) {
    const rows = await this.db
      .select()
      .from(ledgerEntries)
      .orderBy(desc(ledgerEntries.createdAt))
      .limit(limit);
    return rows.map(mapRow);
  }

  async listByWallet(walletId, limit = 50) {
    const rows = await this.db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.walletId, walletId))
      .orderBy(desc(ledgerEntries.createdAt))
      .limit(limit);
    return rows.map(mapRow);
  }

  async clear() {
    await this.db.delete(ledgerEntries);
  }
}

export default LedgerRepository;
