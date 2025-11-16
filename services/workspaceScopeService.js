import { pool } from '../db/client.js';

export class WorkspaceScopeError extends Error {
  constructor(message, code = 'WORKSPACE_SCOPE_ERROR') {
    super(message);
    this.name = 'WorkspaceScopeError';
    this.code = code;
  }
}

function getClient(options = {}) {
  return options.client || pool;
}

export async function assertWalletBelongsToWorkspace(workspaceId, walletId, options = {}) {
  if (!workspaceId) {
    throw new WorkspaceScopeError('workspaceId is required', 'WORKSPACE_ID_REQUIRED');
  }
  if (!walletId) {
    throw new WorkspaceScopeError('walletId is required', 'WALLET_ID_REQUIRED');
  }

  const client = getClient(options);
  const { rows } = await client.query(
    `SELECT workspace_id FROM wallets WHERE wallet_id = $1`,
    [walletId]
  );

  const wallet = rows[0];
  if (!wallet) {
    throw new WorkspaceScopeError(`Wallet ${walletId} not found`, 'WALLET_NOT_FOUND');
  }
  if (!wallet.workspace_id) {
    throw new WorkspaceScopeError(
      `Wallet ${walletId} is not mapped to a workspace`,
      'WORKSPACE_WALLET_UNASSIGNED'
    );
  }
  if (wallet.workspace_id !== workspaceId) {
    throw new WorkspaceScopeError(
      `Wallet ${walletId} belongs to a different workspace`,
      'WORKSPACE_SCOPE_MISMATCH'
    );
  }

  return wallet;
}
