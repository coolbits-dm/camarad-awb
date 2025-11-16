import { randomUUID } from 'node:crypto';
import { pool } from '../db/client.js';
import { computeBalance } from '../wallet/walletService.js';
import { getTokenAccount } from '../token/tokenService.js';

function normalizeWorkspace(workspace) {
  if (!workspace || typeof workspace !== 'string') {
    throw new Error('workspace name is required');
  }
  return workspace.trim();
}

function toNumber(value) {
  if (!value && value !== 0) {
    return 0;
  }
  return Number(value);
}

function mapRow(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    workspace: row.workspace,
    workspaceId: row.workspace_id,
    walletId: row.wallet_id,
    ownerRef: row.owner_ref,
    displayName: row.display_name,
    metadata: row.metadata || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    wallet: row.wallet_id
      ? {
          status: row.wallet_status,
          type: row.wallet_type,
          balance_cents: toNumber(row.balance_cents)
        }
      : null,
    tokens: row.wallet_id
      ? {
          balance_tokens: toNumber(row.balance_tokens),
          reserved_tokens: toNumber(row.reserved_tokens),
          updated_at: row.tokens_updated_at
        }
      : null
  };
}

export async function listWorkspaceWallets(options = {}) {
  const client = options.client || pool;
  const { rows } = await client.query(
    `SELECT ww.*,
            w.status AS wallet_status,
            w.type AS wallet_type,
            w.balance_cents,
            t.balance_tokens,
            t.reserved_tokens,
            t.updated_at AS tokens_updated_at
       FROM workspace_wallets ww
       LEFT JOIN wallets w ON w.wallet_id = ww.wallet_id
       LEFT JOIN cb_tokens t ON t.wallet_id = ww.wallet_id
       ORDER BY ww.workspace`
  );
  return rows.map(mapRow);
}

export async function getWorkspaceWallet(workspace, options = {}) {
  const normalized = normalizeWorkspace(workspace);
  const client = options.client || pool;
  const { rows } = await client.query(
    `SELECT ww.*,
            w.status AS wallet_status,
            w.type AS wallet_type,
            w.balance_cents,
            t.balance_tokens,
            t.reserved_tokens,
            t.updated_at AS tokens_updated_at
       FROM workspace_wallets ww
       LEFT JOIN wallets w ON w.wallet_id = ww.wallet_id
       LEFT JOIN cb_tokens t ON t.wallet_id = ww.wallet_id
      WHERE ww.workspace = $1
      LIMIT 1`,
    [normalized]
  );
  return mapRow(rows[0]);
}

export async function assignWorkspaceWallet({ workspace, walletId, ownerRef, displayName, metadata }, options = {}) {
  const normalized = normalizeWorkspace(workspace);
  if (!walletId || typeof walletId !== 'string') {
    throw new Error('walletId is required');
  }

  await computeBalance(walletId, { client: options.client });
  await getTokenAccount(walletId, { client: options.client }).catch(() => null);

  const payloadMetadata =
    metadata && typeof metadata === 'object' ? metadata : {};

  const client = options.client || pool;
  const workspaceRecord = await client.query(
    `SELECT id FROM workspaces
      WHERE id::text = $1 OR name = $1
      LIMIT 1`,
    [normalized]
  );
  const workspaceId = workspaceRecord.rows[0]?.id || null;

  await client.query(
    `INSERT INTO workspace_wallets (id, workspace, workspace_id, wallet_id, owner_ref, display_name, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (workspace)
     DO UPDATE SET
       workspace_id = COALESCE(EXCLUDED.workspace_id, workspace_wallets.workspace_id),
       wallet_id = EXCLUDED.wallet_id,
       owner_ref = EXCLUDED.owner_ref,
       display_name = EXCLUDED.display_name,
       metadata = EXCLUDED.metadata,
       updated_at = NOW()`,
    [
      randomUUID(),
      normalized,
      workspaceId,
      walletId,
      ownerRef || null,
      displayName || null,
      JSON.stringify(payloadMetadata)
    ]
  );

  if (workspaceId) {
    await client.query(
      `UPDATE wallets
         SET workspace_id = $1
       WHERE wallet_id = $2`,
      [workspaceId, walletId]
    );
  }

  return getWorkspaceWallet(normalized, options);
}
