import { randomUUID } from 'node:crypto';

export class LedgerService {
  constructor(repository, tariffsModule) {
    this.repository = repository;
    this.tariffs = tariffsModule;
  }

  buildEntry(normalizedEvent) {
    if (!normalizedEvent) {
      return null;
    }

    const stripeEventId = normalizedEvent.stripeEventId || normalizedEvent.id;
    const eventType = normalizedEvent.eventType || normalizedEvent.type;
    const walletId = normalizedEvent.walletId || 'default';
    const amount = normalizedEvent.amount ?? null;
    const currency = normalizedEvent.currency ?? null;
    const rawObject = normalizedEvent.rawObject || normalizedEvent.object || null;

    return {
      id: randomUUID(),
      createdAt: new Date(),
      eventType,
      amount,
      currency,
      walletId,
      cbT: this.tariffs.getTariff(eventType),
      stripeEventId,
      metadata: {
        source: normalizedEvent.source || null,
        raw: rawObject,
        payload: normalizedEvent.rawEvent || null
      }
    };
  }

  async recordEvent(normalizedEvent) {
    const entry = this.buildEntry(normalizedEvent);
    if (!entry) {
      return null;
    }

    return this.repository.save(entry);
  }
}

export default LedgerService;
