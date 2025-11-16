import { v4 as uuid } from 'uuid';
import { pool } from '../db/client.js';
import {
  WorkspaceBlockedActionError,
  WorkspaceAgentNotAllowedError,
  WorkspaceModelNotAllowedError,
  WorkspaceDailyLimitExceededError
} from './workspacePolicyErrors.js';

const VALID_POLICY_KEYS = new Set([
  'allow_agent_types',
  'blocked_actions',
  'max_daily_usage',
  'model_restrictions'
]);

function ensureClient(client) {
  return client || pool;
}

function normalizePolicies(policies = {}) {
  return Object.entries(policies).filter(
    ([key, value]) => VALID_POLICY_KEYS.has(key) && value !== undefined
  );
}

export async function setPolicies(client, workspaceId, policies = {}) {
  const runner = ensureClient(client);
  const entries = normalizePolicies(policies);

  for (const [key, value] of entries) {
    await runner.query(
      `INSERT INTO workspace_policies (id, workspace_id, key, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (workspace_id, key)
       DO UPDATE SET value = EXCLUDED.value,
                     updated_at = NOW()`,
      [uuid(), workspaceId, key, JSON.stringify(value)]
    );
  }

  return getPolicies(runner, workspaceId);
}

function parseJsonValue(value) {
  if (value === null || value === undefined) {
    return value;
  }
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

export async function getPolicies(client, workspaceId) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT key, value FROM workspace_policies WHERE workspace_id = $1`,
    [workspaceId]
  );
  return rows.reduce((acc, row) => {
    acc[row.key] = parseJsonValue(row.value);
    return acc;
  }, {});
}

function asArray(value) {
  if (!value) {
    return [];
  }
  if (Array.isArray(value)) {
    return value;
  }
  return [value];
}

function startOfDay(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function getDailyUsage(client, workspaceId, dayStart, dayEnd) {
  const { rows } = await client.query(
    `SELECT COALESCE(SUM(ue.tokens_used), 0) AS tokens
       FROM usage_events ue
       INNER JOIN wallets w ON w.wallet_id = ue.wallet_id
      WHERE w.workspace_id = $1
        AND ue.created_at >= $2
        AND ue.created_at < $3`,
    [workspaceId, dayStart.toISOString(), dayEnd.toISOString()]
  );
  return Number(rows[0]?.tokens || 0);
}

export async function enforceUsagePolicies(client, workspaceId, context = {}) {
  const runner = ensureClient(client);
  const policies = await getPolicies(runner, workspaceId);
  const action = context.action || 'token.usage';
  const agentType = context.agentType || null;
  const model = context.model || null;
  const tokens = Number(context.tokens || 0);
  const now = context.date ? new Date(context.date) : new Date();

  const blockedActions = asArray(policies.blocked_actions);
  if (blockedActions.includes(action)) {
    throw new WorkspaceBlockedActionError(action);
  }

  const allowedAgents = asArray(policies.allow_agent_types);
  if (allowedAgents.length > 0 && (!agentType || !allowedAgents.includes(agentType))) {
    throw new WorkspaceAgentNotAllowedError(agentType);
  }

  const modelRestrictions = policies.model_restrictions;
  if (Array.isArray(modelRestrictions) && modelRestrictions.length > 0) {
    if (modelRestrictions.includes(model)) {
      throw new WorkspaceModelNotAllowedError(model);
    }
  }

  const maxDailyUsage = policies.max_daily_usage;
  if (typeof maxDailyUsage === 'number' && maxDailyUsage > 0) {
    const dayStart = startOfDay(now);
    const dayEnd = addDays(dayStart, 1);
    const todayUsage = await getDailyUsage(runner, workspaceId, dayStart, dayEnd);
    if (todayUsage + tokens > maxDailyUsage) {
      throw new WorkspaceDailyLimitExceededError(maxDailyUsage);
    }
  }
}
