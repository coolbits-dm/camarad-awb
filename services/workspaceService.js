import { v4 as uuid } from 'uuid';
import { pool } from '../db/client.js';
import { upsertWorkspaceLimit } from './workspacePlanService.js';
import { setPolicies } from './workspacePolicyService.js';
import { getOrCreateBillingCycle } from './workspaceBillingService.js';
import { ensureUserExists } from './workspaceAuthService.js';
import { addMember as addMemberRecord } from './workspaceMemberService.js';

const DEFAULT_PLAN_KEY = 'free';
const WORKSPACE_PLAN_PRESETS = {
  free: {
    monthlyTokenLimit: 5000,
    hardCap: true,
    policies: {
      allow_agent_types: ['system'],
      blocked_actions: [],
      max_daily_usage: 500,
      model_restrictions: []
    }
  },
  pro: {
    monthlyTokenLimit: 50000,
    hardCap: false,
    policies: {
      allow_agent_types: ['system', 'user', 'agent'],
      blocked_actions: [],
      max_daily_usage: 5000,
      model_restrictions: []
    }
  },
  enterprise: {
    monthlyTokenLimit: 200000,
    hardCap: false,
    policies: {
      allow_agent_types: ['system', 'user', 'agent'],
      blocked_actions: [],
      max_daily_usage: 25000,
      model_restrictions: []
    }
  }
};

function ensureClient(client) {
  const runner = client || pool;
  if (!runner || typeof runner.query !== 'function') {
    throw new Error('workspaceService requires a database client or pool');
  }
  return runner;
}

function normalizeMetadata(metadata) {
  return metadata && typeof metadata === 'object' ? metadata : {};
}

function resolvePlan(planKey) {
  return WORKSPACE_PLAN_PRESETS[planKey] || WORKSPACE_PLAN_PRESETS[DEFAULT_PLAN_KEY];
}

async function withTransaction(runner, handler) {
  if (runner && typeof runner.connect === 'function') {
    const client = await runner.connect();
    try {
      await client.query('BEGIN');
      const result = await handler(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  let started = false;
  const client = ensureClient(runner);
  try {
    await client.query('BEGIN');
    started = true;
    const result = await handler(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    if (started) {
      await client.query('ROLLBACK');
    }
    throw err;
  }
}

export async function createWorkspace(
  client,
  name,
  owner_user_id,
  metadata = {},
  planId = DEFAULT_PLAN_KEY
) {
  const runner = ensureClient(client);
  await ensureUserExists(runner, owner_user_id, { displayName: owner_user_id });
  const id = uuid();
  await runner.query(
    `INSERT INTO workspaces (id, name, owner_user_id, metadata, plan_id)
     VALUES ($1, $2, $3, $4, $5)`,
    [id, name, owner_user_id, normalizeMetadata(metadata), planId || DEFAULT_PLAN_KEY]
  );
  return { id, name, owner_user_id, plan_id: planId || DEFAULT_PLAN_KEY };
}

export async function listWorkspaces(client) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT * FROM workspaces ORDER BY created_at DESC`
  );
  return rows;
}

export async function getWorkspace(client, id) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT * FROM workspaces WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function addMember(client, workspace_id, user_id, role = 'member') {
  const runner = ensureClient(client);
  await ensureUserExists(runner, user_id, { displayName: user_id });
  const member = await addMemberRecord(runner, workspace_id, user_id, role);
  return {
    id: member.id,
    workspace_id: member.workspace_id,
    user_id: member.user_id,
    role: member.role
  };
}

export async function listMembers(client, workspace_id) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT * FROM workspace_members WHERE workspace_id = $1`,
    [workspace_id]
  );
  return rows;
}

export async function listWorkspacesForUser(client, userId) {
  const runner = ensureClient(client);
  if (!userId) {
    return [];
  }
  const { rows } = await runner.query(
    `SELECT w.*, wm.role AS current_role
       FROM workspace_members wm
       INNER JOIN workspaces w ON w.id = wm.workspace_id
      WHERE wm.user_id = $1
      ORDER BY w.created_at DESC`,
    [userId]
  );
  return rows;
}

export async function provisionWorkspace(poolOrClient, options = {}) {
  const { name, ownerUserId, metadata = {}, planKey = DEFAULT_PLAN_KEY } = options;
  if (!name || !ownerUserId) {
    throw new Error('name and ownerUserId are required');
  }

  const runner = poolOrClient || pool;
  const planDefinition = resolvePlan(planKey);

  return withTransaction(runner, async (client) => {
    const workspace = await createWorkspace(
      client,
      name,
      ownerUserId,
      metadata,
      planKey
    );
    await addMember(client, workspace.id, ownerUserId, 'owner');

    const walletId = uuid();
    await client.query(
      `INSERT INTO wallets (wallet_id, balance_cents, status, type, metadata, workspace_id)
       VALUES ($1, 0, 'active', 'workspace', '{}'::jsonb, $2)`,
      [walletId, workspace.id]
    );
    await client.query(
      `INSERT INTO cb_tokens (wallet_id, balance_tokens, reserved_tokens)
       VALUES ($1, 0, 0)
       ON CONFLICT (wallet_id) DO NOTHING`,
      [walletId]
    );
    await client.query(
      `INSERT INTO workspace_wallets
         (id, workspace, workspace_id, wallet_id, owner_ref, display_name, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (workspace_id)
       DO UPDATE SET
         wallet_id = EXCLUDED.wallet_id,
         owner_ref = EXCLUDED.owner_ref,
         display_name = EXCLUDED.display_name,
         metadata = EXCLUDED.metadata,
         updated_at = NOW()`,
      [
        uuid(),
        name,
        workspace.id,
        walletId,
        ownerUserId,
        name,
        normalizeMetadata(metadata)
      ]
    );

    await upsertWorkspaceLimit(
      client,
      workspace.id,
      planDefinition.monthlyTokenLimit,
      planDefinition.hardCap,
      { plan: planKey }
    );

    await setPolicies(client, workspace.id, planDefinition.policies);
    await getOrCreateBillingCycle(client, workspace.id, new Date());

    return {
      id: workspace.id,
      name: workspace.name,
      owner_user_id: ownerUserId,
      wallet_id: walletId,
      plan: {
        key: planKey,
        monthly_token_limit: planDefinition.monthlyTokenLimit,
        hard_cap: planDefinition.hardCap
      }
    };
  });
}

export async function updateWorkspacePlan(client, workspaceId, planId) {
  const runner = ensureClient(client);
  await runner.query(
    `UPDATE workspaces
        SET plan_id = $2,
            updated_at = NOW()
      WHERE id = $1`,
    [workspaceId, planId]
  );
  return getWorkspace(runner, workspaceId);
}
