import { v4 as uuidv4 } from 'uuid';
import { pool } from '../db/client.js';
import { TokenError, InsufficientTokensError, RateCardNotFoundError } from './errors.js';
import { assertWalletBelongsToWorkspace } from '../services/workspaceScopeService.js';
import {
  assertWithinWorkspaceLimit,
  incrementWorkspaceUsage
} from '../services/workspacePlanService.js';
import { WorkspaceQuotaError } from '../services/workspaceQuotaErrors.js';
import { enforceUsagePolicies } from '../services/workspacePolicyService.js';
import { getOrCreateBillingCycle } from '../services/workspaceBillingService.js';

async function ensureWallet(client, walletId) {
  await client.query(
    `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata)
     VALUES ($1, 0, 'active', 'user', '{}'::jsonb)
     ON CONFLICT (wallet_id) DO NOTHING`,
    [walletId]
  );
}

async function ensureTokenAccount(client, walletId) {
  await ensureWallet(client, walletId);
  await client.query(
    `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
     VALUES ($1, 0, 0)
     ON CONFLICT (wallet_id) DO NOTHING`,
    [walletId]
  );
}

async function getTokenAccountForUpdate(client, walletId) {
  await ensureTokenAccount(client, walletId);
  const { rows } = await client.query(
    `SELECT wallet_id, balance_tokens, reserved_tokens
     FROM cb_tokens
     WHERE wallet_id = $1
     FOR UPDATE`,
    [walletId]
  );
  return rows[0];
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

function normalizeMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }
  return metadata;
}

async function mutateTokens(walletId, deltaTokens, context = {}) {
  if (!walletId) {
    throw new TokenError('walletId is required');
  }
  if (!Number.isInteger(deltaTokens) || deltaTokens === 0) {
    throw new TokenError('deltaTokens must be a non-zero integer');
  }

  const {
    reason = 'manual_adjustment',
    source = null,
    correlationId = uuidv4(),
    metadata = {},
    client: externalClient,
    afterHook
  } = context;

  return withTransaction({ client: externalClient }, async (client) => {
    const account = await getTokenAccountForUpdate(client, walletId);
    if (!account) {
      throw new TokenError(`Token account missing for wallet ${walletId}`);
    }

    const before = Number(account.balance_tokens || 0);
    const after = before + deltaTokens;

    if (after < 0) {
      throw new InsufficientTokensError(walletId, before, Math.abs(deltaTokens));
    }

    await client.query(
      `UPDATE cb_tokens
         SET balance_tokens = $1,
             updated_at = NOW()
       WHERE wallet_id = $2`,
      [after, walletId]
    );

    const ledgerId = uuidv4();
    await client.query(
      `INSERT INTO token_ledger
         (id, wallet_id, delta_tokens, reason, source, correlation_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        ledgerId,
        walletId,
        deltaTokens,
        reason,
        source || null,
        correlationId,
        JSON.stringify(normalizeMetadata(metadata))
      ]
    );

    if (afterHook) {
      await afterHook(client, {
        ledgerId,
        walletId,
        before,
        after,
        delta: deltaTokens,
        correlationId,
        reason,
        source,
        metadata
      });
    }

    return {
      walletId,
      before,
      after,
      delta: deltaTokens,
      ledgerId,
      correlationId
    };
  });
}

export async function getTokenAccount(walletId, options = {}) {
  if (!walletId) {
    throw new TokenError('walletId is required');
  }
  const client = options.client || pool;
  await ensureTokenAccount(client, walletId);
  const { rows } = await client.query(
    `SELECT wallet_id, balance_tokens, reserved_tokens, updated_at
     FROM cb_tokens
     WHERE wallet_id = $1`,
    [walletId]
  );
  const account = rows[0];
  return {
    walletId: account.wallet_id,
    balanceTokens: Number(account.balance_tokens || 0),
    reservedTokens: Number(account.reserved_tokens || 0),
    updatedAt: account.updated_at
  };
}

export async function creditTokens(walletId, amountTokens, context = {}) {
  if (!Number.isInteger(amountTokens) || amountTokens <= 0) {
    throw new TokenError('credit amount must be a positive integer');
  }
  return mutateTokens(walletId, amountTokens, {
    ...context,
    reason: context.reason || 'credit'
  });
}

export async function debitTokens(walletId, amountTokens, context = {}) {
  if (!Number.isInteger(amountTokens) || amountTokens <= 0) {
    throw new TokenError('debit amount must be a positive integer');
  }
  return mutateTokens(walletId, -amountTokens, {
    ...context,
    reason: context.reason || 'debit'
  });
}

function mapRateCard(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    service: row.service,
    model: row.model,
    tokensPerRequest: Number(row.tokens_per_request || 0),
    tokensPerUnit: Number(row.tokens_per_unit || 0),
    currency: row.currency,
    amountCents: row.amount_cents,
    metadata: row.metadata || null,
    active: row.active,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function getActiveRateCard(service, model, options = {}) {
  if (!service || !model) {
    throw new TokenError('service and model are required for rate card lookup');
  }
  const client = options.client || pool;
  const { rows } = await client.query(
    `SELECT *
     FROM rate_cards
     WHERE service = $1
       AND model = $2
       AND active = TRUE
     ORDER BY updated_at DESC
     LIMIT 1`,
    [service, model]
  );

  const rateCard = mapRateCard(rows[0]);
  if (!rateCard) {
    throw new RateCardNotFoundError(service, model);
  }
  return rateCard;
}

function calculateUsageTokens(rateCard, units = 0) {
  const base = Number(rateCard.tokensPerRequest || 0);
  const perUnit = Number(rateCard.tokensPerUnit || 0);
  const normalizedUnits = Number.isFinite(units) ? Number(units) : 0;
  const computed = base + perUnit * normalizedUnits;
  const rounded = Math.round(computed);
  if (rounded <= 0) {
    throw new TokenError('Rate card produced a non-positive token usage');
  }
  return rounded;
}

async function recordUsageEvent(client, payload) {
  const usageId = uuidv4();
  await client.query(
    `INSERT INTO usage_events
       (id, wallet_id, rate_card_id, service, model, tokens_used, cost_cents, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      usageId,
      payload.walletId,
      payload.rateCardId,
      payload.service,
      payload.model,
      payload.tokensUsed,
      payload.costCents ?? null,
      JSON.stringify(normalizeMetadata(payload.metadata))
    ]
  );
  return usageId;
}

export async function chargeTokensForUsage({ walletId, service, model, units = 0, metadata = {}, source = 'usage', reason = 'usage', correlationId, client }) {
  const rateCard = await getActiveRateCard(service, model, { client });
  const tokensUsed = calculateUsageTokens(rateCard, units);
  let usageEventId = null;
  const result = await mutateTokens(walletId, -tokensUsed, {
    client,
    reason,
    source,
    correlationId,
    metadata: {
      ...metadata,
      service,
      model,
      rateCardId: rateCard.id,
      units
    },
    afterHook: async (txClient) => {
      usageEventId = await recordUsageEvent(txClient, {
        walletId,
        rateCardId: rateCard.id,
        service,
        model,
        tokensUsed,
        costCents: rateCard.amountCents ?? null,
        metadata
      });
    }
  });

  return {
    ...result,
    tokensUsed,
    rateCardId: rateCard.id,
    usageEventId
  };
}

export async function listUsageEvents(walletId, options = {}) {
  if (!walletId) {
    throw new TokenError('walletId is required');
  }
  const client = options.client || pool;
  const { rows } = await client.query(
    `SELECT id, wallet_id, rate_card_id, service, model, tokens_used, cost_cents, metadata, created_at
     FROM usage_events
     WHERE wallet_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [walletId, options.limit || 50]
  );
  return rows.map((row) => ({
    id: row.id,
    walletId: row.wallet_id,
    rateCardId: row.rate_card_id,
    service: row.service,
    model: row.model,
    tokensUsed: Number(row.tokens_used),
    costCents: row.cost_cents ?? null,
    metadata: row.metadata || null,
    createdAt: row.created_at
  }));
}

export async function listUsageEventsForWorkspace(workspaceId, walletId, options = {}) {
  await assertWalletBelongsToWorkspace(workspaceId, walletId, { client: options.client });
  return listUsageEvents(walletId, options);
}

export async function chargeTokensForUsageWithWorkspace(params) {
  const {
    workspaceId,
    walletId,
    service,
    model,
    units = 0,
    client = null
  } = params;
  const runner = client || pool;
  const metadata =
    params.metadata && typeof params.metadata === 'object' ? params.metadata : {};

  await assertWalletBelongsToWorkspace(workspaceId, walletId, { client });

  const rateCard = await getActiveRateCard(service, model, { client });
  const tokensRequired = calculateUsageTokens(rateCard, units);

  await getOrCreateBillingCycle(runner, workspaceId, new Date());
  await enforceUsagePolicies(runner, workspaceId, {
    action: 'token.usage',
    agentType: metadata.agentType || params.agentType || null,
    model,
    tokens: tokensRequired,
    date: metadata.timestamp || new Date()
  });

  await assertWithinWorkspaceLimit(runner, workspaceId, tokensRequired);

  const result = await chargeTokensForUsage({
    ...params,
    metadata,
    client
  });

  await incrementWorkspaceUsage(runner, workspaceId, result.tokensUsed);
  return result;
}
