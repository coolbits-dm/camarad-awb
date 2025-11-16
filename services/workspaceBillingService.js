import { pool } from '../db/client.js';
import { getWorkspaceLimit } from './workspacePlanService.js';

const BILLING_WINDOW_DAYS = 30;

function ensureClient(client) {
  return client || pool;
}

function normalizeDate(value) {
  if (!value) {
    return new Date();
  }
  return value instanceof Date ? value : new Date(value);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

async function fetchCycle(client, workspaceId) {
  const { rows } = await client.query(
    `SELECT workspace_id, period_start, period_end, rollover_tokens, created_at, updated_at
       FROM workspace_billing_cycle
      WHERE workspace_id = $1`,
    [workspaceId]
  );
  return rows[0] || null;
}

function remainingTokens(limit) {
  if (!limit) {
    return 0;
  }
  const used = Number(limit.tokens_used || 0);
  const monthly = Number(limit.monthly_token_limit || 0);
  return Math.max(monthly - used, 0);
}

export async function getOrCreateBillingCycle(client, workspaceId, now = new Date()) {
  const runner = ensureClient(client);
  const existing = await fetchCycle(runner, workspaceId);
  if (existing) {
    return existing;
  }

  const periodStart = normalizeDate(now);
  const periodEnd = addDays(periodStart, BILLING_WINDOW_DAYS);
  await runner.query(
    `INSERT INTO workspace_billing_cycle
       (workspace_id, period_start, period_end, rollover_tokens)
     VALUES ($1, $2, $3, 0)
     ON CONFLICT (workspace_id) DO NOTHING`,
    [workspaceId, periodStart.toISOString(), periodEnd.toISOString()]
  );
  return fetchCycle(runner, workspaceId);
}

export async function resetBillingCycle(client, workspaceId, now = new Date(), options = {}) {
  const runner = ensureClient(client);
  const cycle = await fetchCycle(runner, workspaceId);
  const periodStart = normalizeDate(now);
  const periodEnd = addDays(periodStart, BILLING_WINDOW_DAYS);
  const limit = await getWorkspaceLimit(runner, workspaceId);

  let rollover = Number(cycle?.rollover_tokens || 0);
  if (options.allowRollover) {
    rollover += remainingTokens(limit);
  } else {
    rollover = 0;
  }

  if (limit) {
    await runner.query(
      `UPDATE workspace_limits
         SET tokens_used = 0,
             updated_at = NOW()
       WHERE workspace_id = $1`,
      [workspaceId]
    );
  }

  await runner.query(
    `INSERT INTO workspace_billing_cycle
       (workspace_id, period_start, period_end, rollover_tokens)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (workspace_id)
     DO UPDATE SET
       period_start = EXCLUDED.period_start,
       period_end = EXCLUDED.period_end,
       rollover_tokens = EXCLUDED.rollover_tokens,
       updated_at = NOW()`,
    [workspaceId, periodStart.toISOString(), periodEnd.toISOString(), rollover]
  );

  return fetchCycle(runner, workspaceId);
}

async function getUsageForPeriod(client, workspaceId, start, end) {
  const { rows } = await client.query(
    `SELECT COALESCE(SUM(ue.tokens_used), 0) AS tokens
       FROM usage_events ue
       INNER JOIN wallets w ON w.wallet_id = ue.wallet_id
      WHERE w.workspace_id = $1
        AND ue.created_at >= $2
        AND ue.created_at < $3`,
    [workspaceId, start, end]
  );
  return Number(rows[0]?.tokens || 0);
}

export async function getBillingInfo(client, workspaceId) {
  const runner = ensureClient(client);
  const cycle = await getOrCreateBillingCycle(runner, workspaceId);
  const limit = await getWorkspaceLimit(runner, workspaceId);
  const usage = await getUsageForPeriod(
    runner,
    workspaceId,
    new Date(cycle.period_start),
    new Date(cycle.period_end)
  );

  return {
    cycle,
    usage,
    limit
  };
}

export async function getWorkspaceBillingRecord(client, workspaceId) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT workspace_id,
            stripe_customer_id,
            stripe_subscription_id,
            billing_email,
            billing_status,
            trial_ends_at,
            current_period_end,
            updated_at
       FROM workspace_billing
      WHERE workspace_id = $1`,
    [workspaceId]
  );
  return rows[0] || null;
}

export async function upsertWorkspaceBillingRecord(client, workspaceId, data = {}) {
  const runner = ensureClient(client);
  const existing = await getWorkspaceBillingRecord(runner, workspaceId);
  const payload = {
    stripe_customer_id: data.stripe_customer_id ?? existing?.stripe_customer_id ?? null,
    stripe_subscription_id: data.stripe_subscription_id ?? existing?.stripe_subscription_id ?? null,
    billing_email: data.billing_email ?? existing?.billing_email ?? null,
    billing_status: data.billing_status ?? existing?.billing_status ?? 'none',
    trial_ends_at: data.trial_ends_at ?? existing?.trial_ends_at ?? null,
    current_period_end: data.current_period_end ?? existing?.current_period_end ?? null
  };

  if (existing) {
    await runner.query(
      `UPDATE workspace_billing
          SET stripe_customer_id = $2,
              stripe_subscription_id = $3,
              billing_email = $4,
              billing_status = $5,
              trial_ends_at = $6,
              current_period_end = $7,
              updated_at = NOW()
        WHERE workspace_id = $1`,
      [
        workspaceId,
        payload.stripe_customer_id,
        payload.stripe_subscription_id,
        payload.billing_email,
        payload.billing_status,
        payload.trial_ends_at,
        payload.current_period_end
      ]
    );
  } else {
    await runner.query(
      `INSERT INTO workspace_billing
         (workspace_id, stripe_customer_id, stripe_subscription_id,
          billing_email, billing_status, trial_ends_at, current_period_end, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [
        workspaceId,
        payload.stripe_customer_id,
        payload.stripe_subscription_id,
        payload.billing_email,
        payload.billing_status,
        payload.trial_ends_at,
        payload.current_period_end
      ]
    );
  }

  return getWorkspaceBillingRecord(runner, workspaceId);
}

export async function getBillingByCustomerId(client, customerId) {
  if (!customerId) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT workspace_id,
            stripe_customer_id,
            stripe_subscription_id,
            billing_email,
            billing_status,
            trial_ends_at,
            current_period_end,
            updated_at
       FROM workspace_billing
      WHERE stripe_customer_id = $1`,
    [customerId]
  );
  return rows[0] || null;
}

export async function getBillingBySubscriptionId(client, subscriptionId) {
  if (!subscriptionId) {
    return null;
  }
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT workspace_id,
            stripe_customer_id,
            stripe_subscription_id,
            billing_email,
            billing_status,
            trial_ends_at,
            current_period_end,
            updated_at
       FROM workspace_billing
      WHERE stripe_subscription_id = $1`,
    [subscriptionId]
  );
  return rows[0] || null;
}
