import { creditTokens, debitTokens } from '../token/tokenService.js';
import { TokenError } from '../token/errors.js';
import { suspendWallet, activateWallet } from '../wallet/walletService.js';
import { WalletError } from '../wallet/errors.js';

const ACTIONS = {
  FREEZE: 'freeze_wallet',
  UNFREEZE: 'unfreeze_wallet',
  GRANT: 'grant_tokens',
  REVOKE: 'revoke_tokens'
};

function normalizeWalletId(walletId) {
  return walletId || 'default';
}

function normalizeTokens(tokens) {
  if (!Number.isInteger(tokens)) {
    throw new TokenError('tokens must be an integer');
  }
  if (tokens <= 0) {
    throw new TokenError('tokens must be positive');
  }
  return tokens;
}

export async function processControlCommand(command, options = {}) {
  if (!command || typeof command !== 'object') {
    throw new Error('Control command payload missing');
  }

  const action = command.action;
  const walletId = normalizeWalletId(command.walletId);
  const client = options.client;
  const reason = command.reason || 'control-plane';
  const metadata = command.metadata && typeof command.metadata === 'object' ? command.metadata : {};

  switch (action) {
    case ACTIONS.FREEZE:
      await suspendWallet(walletId, reason, { client });
      return { action, walletId, status: 'suspended' };

    case ACTIONS.UNFREEZE:
      await activateWallet(walletId, { client });
      return { action, walletId, status: 'active' };

    case ACTIONS.GRANT: {
      const amount = normalizeTokens(Number(command.tokens));
      await creditTokens(walletId, amount, {
        client,
        reason,
        metadata: { ...metadata, source: 'cblm_control' }
      });
      return { action, walletId, tokens: amount };
    }

    case ACTIONS.REVOKE: {
      const amount = normalizeTokens(Number(command.tokens));
      await debitTokens(walletId, amount, {
        client,
        reason,
        metadata: { ...metadata, source: 'cblm_control' }
      });
      return { action, walletId, tokens: -amount };
    }

    default:
      throw new Error(`Unsupported control action: ${action}`);
  }
}

export { ACTIONS as CONTROL_ACTIONS };
