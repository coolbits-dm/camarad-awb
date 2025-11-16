export class WalletError extends Error {
  constructor(message, code = 'WALLET_ERROR') {
    super(message);
    this.name = 'WalletError';
    this.code = code;
  }
}

export class InsufficientFundsError extends WalletError {
  constructor(walletId, balance, requested) {
    super(
      `Insufficient funds: wallet ${walletId} has ${balance} cents, requested ${requested}`,
      'INSUFFICIENT_FUNDS'
    );
    this.walletId = walletId;
    this.balance = balance;
    this.requested = requested;
  }
}

export class WalletSuspendedError extends WalletError {
  constructor(walletId) {
    super(`Wallet ${walletId} is suspended`, 'WALLET_SUSPENDED');
    this.walletId = walletId;
  }
}

export class WalletClosedError extends WalletError {
  constructor(walletId) {
    super(`Wallet ${walletId} is closed`, 'WALLET_CLOSED');
    this.walletId = walletId;
  }
}
