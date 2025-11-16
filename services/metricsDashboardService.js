import { pool } from '../db/client.js';

function toNumber(value) {
  if (value === null || value === undefined) {
    return 0;
  }
  return Number(value);
}

async function withSnapshot(executor, options = {}) {
  const externalClient = options.client || null;
  let client = externalClient;
  let managed = false;

  if (!client) {
    client = await pool.connect();
    managed = true;
  }

  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
    const result = await executor(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    if (managed && client.release) {
      client.release();
    }
  }
}

export async function getSummary(options = {}) {
  return withSnapshot(async (client) => {
    const [{ rows: [walletAgg] }, { rows: [tokenAgg] }, { rows: [usageAgg] }, { rows: [ledgerAgg] }] =
      await Promise.all([
        client.query(
          `SELECT COUNT(*) AS total_wallets,
                  COALESCE(SUM(balance_cents), 0) AS balance_cents
             FROM wallets`
        ),
        client.query(
          `SELECT COUNT(*) AS token_accounts,
                  COALESCE(SUM(balance_tokens), 0) AS balance_tokens,
                  COALESCE(SUM(reserved_tokens), 0) AS reserved_tokens
             FROM cb_tokens`
        ),
        client.query(
          `SELECT COUNT(*) AS usage_events,
                  COALESCE(SUM(tokens_used), 0) AS tokens_used,
                  COALESCE(SUM(cost_cents), 0) AS cost_cents,
                  MAX(created_at) AS last_usage_at
             FROM usage_events`
        ),
        client.query(
          `SELECT COUNT(*) AS ledger_entries,
                  MAX(created_at) AS last_entry_at
             FROM ledger_entries`
        )
      ]);

    return {
      totals: {
        wallets: {
          count: Number(walletAgg?.total_wallets || 0),
          balance_cents: toNumber(walletAgg?.balance_cents)
        },
        tokens: {
          accounts: Number(tokenAgg?.token_accounts || 0),
          balance_tokens: toNumber(tokenAgg?.balance_tokens),
          reserved_tokens: toNumber(tokenAgg?.reserved_tokens)
        },
        usage: {
          events: Number(usageAgg?.usage_events || 0),
          tokens_spent: toNumber(usageAgg?.tokens_used),
          amount_cents: toNumber(usageAgg?.cost_cents),
          last_usage_at: usageAgg?.last_usage_at
        },
        ledger: {
          entries: Number(ledgerAgg?.ledger_entries || 0),
          last_entry_at: ledgerAgg?.last_entry_at
        }
      }
    };
  }, options);
}

export async function getRateCardMetrics(options = {}) {
  return withSnapshot(async (client) => {
    const { rows } = await client.query(
      `SELECT rc.id,
              rc.service,
              rc.model,
              rc.tokens_per_request,
              rc.tokens_per_unit,
              rc.active,
              rc.currency,
              rc.amount_cents,
              usage.usage_count,
              usage.tokens_used,
              usage.last_used
         FROM rate_cards rc
         LEFT JOIN (
           SELECT rate_card_id,
                  COUNT(*) AS usage_count,
                  SUM(tokens_used) AS tokens_used,
                  MAX(created_at) AS last_used
             FROM usage_events
            WHERE rate_card_id IS NOT NULL
            GROUP BY rate_card_id
         ) usage ON usage.rate_card_id = rc.id
         ORDER BY rc.service, rc.model`
    );

    return rows.map((row) => ({
      id: row.id,
      service: row.service,
      model: row.model,
      tokens_per_request: Number(row.tokens_per_request || 0),
      tokens_per_unit: row.tokens_per_unit === null ? null : Number(row.tokens_per_unit),
      active: row.active,
      currency: row.currency,
      amount_cents: row.amount_cents === null ? null : Number(row.amount_cents),
      usage_count: Number(row.usage_count || 0),
      tokens_used: toNumber(row.tokens_used),
      last_used: row.last_used
    }));
  }, options);
}

export async function getDailyUsageMetrics(days = 30, options = {}) {
  const clampedDays = Math.min(Math.max(Number(days) || 1, 1), 365);

  return withSnapshot(async (client) => {
    const { rows } = await client.query(
      `SELECT date_trunc('day', created_at) AS day,
              COUNT(*) AS usage_count,
              COALESCE(SUM(tokens_used), 0) AS tokens_used,
              COALESCE(SUM(cost_cents), 0) AS cost_cents
         FROM usage_events
        WHERE created_at >= NOW() - INTERVAL '${clampedDays} days'
        GROUP BY date_trunc('day', created_at)
        ORDER BY day DESC`
    );

    return {
      days: clampedDays,
      datapoints: rows.map((row) => ({
        day: row.day,
        usage_count: Number(row.usage_count || 0),
        tokens_used: toNumber(row.tokens_used),
        cost_cents: toNumber(row.cost_cents)
      }))
    };
  }, options);
}
