export class TokenError extends Error {
  constructor(message, code = 'TOKEN_ERROR') {
    super(message);
    this.name = 'TokenError';
    this.code = code;
  }
}

export class InsufficientTokensError extends TokenError {
  constructor(walletId, balance, requested) {
    super(
      `Insufficient cbT: wallet ${walletId} holds ${balance} tokens, requested ${requested}`,
      'INSUFFICIENT_TOKENS'
    );
    this.walletId = walletId;
    this.balance = balance;
    this.requested = requested;
  }
}

export class RateCardNotFoundError extends TokenError {
  constructor(service, model) {
    super(`No active rate card for service=${service} model=${model}`, 'RATE_CARD_NOT_FOUND');
    this.service = service;
    this.model = model;
  }
}

export default {
  TokenError,
  InsufficientTokensError,
  RateCardNotFoundError
};
