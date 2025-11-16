import { v4 as uuidv4 } from 'uuid';
import { pool } from '../db/client.js';
import { CBT_SCALE } from '../db/schema.js';
import { writeAudit } from './auditService.js';
import {
  InsufficientFundsError,
  WalletSuspendedError,
  WalletClosedError,
  WalletError
} from './errors.js';
import { CBLM_ENABLED } from '../config/featureFlags.js';
import { incrementCounter } from '../services/metricsService.js';
import { info as logInfo, error as logError } from '../services/logService.js';
import * as cblmClient from '../clients/cblmClient.js';
import { assertWalletBelongsToWorkspace } from '../services/workspaceScopeService.js';

function tokensToCents(tokens) {
  if (!tokens) {
    return 0;
  }
  return Math.round(Number(tokens) * CBT_SCALE);
}

function fromStoredCents(value) {
  if (!value) {
    return 0;
  }
  return Number(value) / CBT_SCALE;
}

async function ensureWalletRow(client, walletId) {
  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata)
     VALUES ($1, 0, 'active', 'user', '{}'::jsonb)
     ON CONFLICT (wallet_id) DO NOTHING`,
    [walletId]
  );
}

export async function getWalletForUpdate(walletId, client) {
  await ensureWalletRow(client, walletId);
  const { rows } = await client.query(
    `SELECT * FROM wallets WHERE wallet_id = $1 FOR UPDATE`,
    [walletId]
  );

  const wallet = rows[0];
  if (!wallet) {
    throw new WalletError(`Wallet ${walletId} not found`, 'WALLET_NOT_FOUND');
  }

  if (wallet.status === 'suspended') {
    throw new WalletSuspendedError(walletId);
  }

  if (wallet.status === 'closed') {
    throw new WalletClosedError(walletId);
  }

  return wallet;
}

async function withTransaction(options, handler) {
  const externalClient = options?.client || null;
  let client = externalClient;
  let started = false;

  if (!client) {
    client = await pool.connect();
    await client.query('BEGIN');
    started = true;
  }

  try {
    const result = await handler(client);
    if (started) {
      await client.query('COMMIT');
      client.release();
    }
    return result;
  } catch (err) {
    if (started && client) {
      await client.query('ROLLBACK');
      client.release();
    }
    throw err;
  }
}

async function insertLedgerEntry(client, { walletId, deltaCents, eventType, stripeEventId, metadata }) {
  const ledgerId = uuidv4();
  await client.query(
    `INSERT INTO ledger_entries
       (id, event_type, amount, currency, wallet_id, cb_tokens_delta, stripe_event_id, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      ledgerId,
      eventType,
      deltaCents,
      'cents',
      walletId,
      0,
      stripeEventId,
      JSON.stringify(metadata || {})
    ]
  );
  return ledgerId;
}

async function insertSyncOutbox(client, { walletId, deltaCents, afterBalance, correlationId, metadata }) {
  const outboxId = uuidv4();
  await client.query(
    `INSERT INTO sync_outbox
       (id, wallet_id, event_type, payload)
     VALUES ($1, $2, $3, $4)`,
    [
      outboxId,
      walletId,
      'wallet_change',
      JSON.stringify({
        walletId,
        delta_cents: deltaCents,
        balance_cents: Number(afterBalance),
        correlation_id: correlationId,
        metadata: metadata || {}
      })
    ]
  );
  return outboxId;
}

export async function credit(walletId, amountCents, metadata = {}, options = {}) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new WalletError('Credit amount must be a positive integer (cents)');
  }

  const correlationId = options.correlation_id || uuidv4();

  return withTransaction(options, async (client) => {
    const wallet = await getWalletForUpdate(walletId, client);
    const beforeBalance = BigInt(wallet.balance_cents);
    const delta = BigInt(amountCents);
    const afterBalance = beforeBalance + delta;

    await client.query(
      `UPDATE wallets SET balance_cents = $1, updated_at = NOW() WHERE wallet_id = $2`,
      [afterBalance.toString(), walletId]
    );

    const ledgerId = !options.skipLedger
      ? await insertLedgerEntry(client, {
          walletId,
          deltaCents: amountCents,
          eventType: 'wallet.credit',
          stripeEventId: options.stripe_event_id || correlationId,
          metadata
        })
      : null;

    await insertSyncOutbox(client, {
      walletId,
      deltaCents: amountCents,
      afterBalance,
      correlationId,
      metadata
    });

    await writeAudit({
      wallet_id: walletId,
      action: 'credit',
      amount_cents: amountCents,
      before_balance_cents: Number(beforeBalance),
      after_balance_cents: Number(afterBalance),
      source: options.source,
      correlation_id: correlationId,
      metadata
    });

    return {
      walletId,
      before: Number(beforeBalance),
      after: Number(afterBalance),
      delta: amountCents,
      correlation_id: correlationId,
      ledgerId
    };
  });
}

export async function debit(walletId, amountCents, metadata = {}, options = {}) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new WalletError('Debit amount must be a positive integer (cents)');
  }

  const correlationId = options.correlation_id || uuidv4();

  return withTransaction(options, async (client) => {
    const wallet = await getWalletForUpdate(walletId, client);
    const beforeBalance = BigInt(wallet.balance_cents);
    const delta = BigInt(amountCents);

    if (beforeBalance < delta) {
      throw new InsufficientFundsError(walletId, Number(beforeBalance), amountCents);
    }

    const afterBalance = beforeBalance - delta;

    await client.query(
      `UPDATE wallets SET balance_cents = $1, updated_at = NOW() WHERE wallet_id = $2`,
      [afterBalance.toString(), walletId]
    );

    const ledgerId = !options.skipLedger
      ? await insertLedgerEntry(client, {
          walletId,
          deltaCents: -amountCents,
          eventType: 'wallet.debit',
          stripeEventId: options.stripe_event_id || correlationId,
          metadata
        })
      : null;

    await insertSyncOutbox(client, {
      walletId,
      deltaCents: -amountCents,
      afterBalance,
      correlationId,
      metadata
    });

    await writeAudit({
      wallet_id: walletId,
      action: 'debit',
      amount_cents: amountCents,
      before_balance_cents: Number(beforeBalance),
      after_balance_cents: Number(afterBalance),
      source: options.source,
      correlation_id: correlationId,
      metadata
    });

    return {
      walletId,
      before: Number(beforeBalance),
      after: Number(afterBalance),
      delta: -amountCents,
      correlation_id: correlationId,
      ledgerId
    };
  });
}

export async function creditForWorkspace(workspaceId, walletId, amountCents, metadata = {}, options = {}) {
  await assertWalletBelongsToWorkspace(workspaceId, walletId, { client: options.client });
  return credit(walletId, amountCents, metadata, options);
}

export async function debitForWorkspace(workspaceId, walletId, amountCents, metadata = {}, options = {}) {
  await assertWalletBelongsToWorkspace(workspaceId, walletId, { client: options.client });
  return debit(walletId, amountCents, metadata, options);
}

export async function applyLedgerEntry(entry, options = {}) {
  if (!entry) {
    return null;
  }

  const walletId = entry.walletId || entry.wallet_id || 'default';
  const metadata = entry.metadata || {};
  const correlationId = options.correlation_id || entry.stripeEventId || uuidv4();
  const amount = Number(entry.cbT || 0);
  const amountCents = tokensToCents(amount);

  if (amountCents === 0) {
    return computeBalance(walletId, options);
  }

  if (amountCents > 0) {
    return debit(walletId, amountCents, metadata, {
      ...options,
      source: entry.eventType,
      correlation_id: correlationId,
      stripe_event_id: entry.stripeEventId || correlationId,
      skipLedger: true
    });
  }

  return credit(walletId, Math.abs(amountCents), metadata, {
    ...options,
    source: entry.eventType,
    correlation_id: correlationId,
    stripe_event_id: entry.stripeEventId || correlationId,
    skipLedger: true
  });
}

export async function computeBalance(walletId = 'default', options = {}) {
  const client = options.client || pool;
  const { rows } = await client.query(
    `SELECT wallet_id, balance_cents, status, type FROM wallets WHERE wallet_id = $1`,
    [walletId]
  );

  if (!rows[0]) {
    await client.query(
      `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata)
       VALUES ($1, 0, 'active', 'user', '{}'::jsonb)
       ON CONFLICT (wallet_id) DO NOTHING`,
      [walletId]
    );
    return { walletId, balance: 0, status: 'active', type: 'user' };
  }

  return {
    walletId: rows[0].wallet_id,
    balance: fromStoredCents(rows[0].balance_cents),
    status: rows[0].status,
    type: rows[0].type
  };
}

export async function suspendWallet(walletId, reason = null, options = {}) {
  const client = options.client || pool;
  await ensureWalletRow(client, walletId);
  await client.query(
    `UPDATE wallets
       SET status = 'suspended',
           metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('suspension_reason', COALESCE($1, 'unspecified')),
           updated_at = NOW()
     WHERE wallet_id = $2`,
    [reason, walletId]
  );
}

export async function activateWallet(walletId, options = {}) {
  const client = options.client || pool;
  await ensureWalletRow(client, walletId);
  await client.query(
    `UPDATE wallets SET status = 'active', updated_at = NOW() WHERE wallet_id = $1`,
    [walletId]
  );
}

export function syncWithCbLM(entry, requestId) {
  if (!entry || !CBLM_ENABLED) {
    return Promise.resolve(null);
  }

  const walletId = entry.walletId || 'default';
  const payload = {
    walletId,
    delta: entry.cbT,
    amount: entry.amount,
    currency: entry.currency,
    sourceEvent: {
      eventType: entry.eventType,
      eventId: entry.id
    }
  };

  const hasNegative = typeof entry.cbT === 'number' && entry.cbT < 0;
  const hasPositive = typeof entry.cbT === 'number' && entry.cbT > 0;

  let operation;
  if (hasNegative) {
    operation = () => cblmClient.postUsage(payload, { requestId });
  } else if (hasPositive) {
    operation = () => cblmClient.postTopUp(payload, { requestId });
  } else {
    return Promise.resolve(null);
  }

  return operation()
    .then((result) => {
      incrementCounter('cbLM_success');
      logInfo('cblm.sync.success', {
        requestId,
        eventType: entry.eventType,
        metadata: { walletId }
      });
      return result;
    })
    .catch((err) => {
      incrementCounter('cbLM_failure');
      logError('cblm.sync.error', {
        requestId,
        eventType: entry.eventType,
        metadata: { walletId, error: err?.message }
      });
    });
}
