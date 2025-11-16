export class Wallet {
  constructor({ id = 'default', balance_cbT = 0, createdAt = Date.now(), updatedAt = Date.now() }) {
    this.id = id;
    this.balance_cbT = balance_cbT;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }
}

export default Wallet;
