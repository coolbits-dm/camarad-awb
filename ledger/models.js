export class LedgerEntry {
  constructor({
    id,
    ts,
    walletId = null,
    eventType,
    amount = null,
    currency = null,
    raw = null,
    cbT = 0
  }) {
    this.id = id;
    this.ts = ts;
    this.walletId = walletId;
    this.eventType = eventType;
    this.amount = amount;
    this.currency = currency;
    this.raw = raw;
    this.cbT = cbT;
  }
}

export default LedgerEntry;
