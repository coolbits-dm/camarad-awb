import { WorkspaceQuotaError } from './workspaceQuotaErrors.js';

function ensureClient(client) {
  if (!client) {
    throw new Error('workspacePlanService requires an explicit client');
  }
  return client;
}

export async function upsertWorkspaceLimit(client, workspaceId, monthlyTokenLimit, hardCap = true, metadata = {}) {
  const runner = ensureClient(client);
  await runner.query(
    `INSERT INTO workspace_limits (workspace_id, monthly_token_limit, hard_cap, metadata)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (workspace_id)
     DO UPDATE SET
       monthly_token_limit = EXCLUDED.monthly_token_limit,
       hard_cap = EXCLUDED.hard_cap,
       metadata = EXCLUDED.metadata,
       updated_at = NOW()`,
    [workspaceId, monthlyTokenLimit, hardCap, metadata]
  );
  return getWorkspaceLimit(runner, workspaceId);
}

export async function getWorkspaceLimit(client, workspaceId) {
  const runner = ensureClient(client);
  const { rows } = await runner.query(
    `SELECT * FROM workspace_limits WHERE workspace_id = $1`,
    [workspaceId]
  );
  return rows[0] || null;
}

export async function assertWithinWorkspaceLimit(client, workspaceId, tokensUsed) {
  const runner = ensureClient(client);
  const limit = await getWorkspaceLimit(runner, workspaceId);
  if (!limit) {
    throw new WorkspaceQuotaError('Workspace limit not configured', 'WORKSPACE_LIMIT_NOT_SET');
  }
  const projected = Number(limit.tokens_used || 0) + tokensUsed;
  if (limit.hard_cap && projected > limit.monthly_token_limit) {
    throw new WorkspaceQuotaError('Workspace monthly token limit exceeded', 'WORKSPACE_LIMIT_EXCEEDED');
  }
  return limit;
}

export async function incrementWorkspaceUsage(client, workspaceId, tokensUsed) {
  const runner = ensureClient(client);
  await runner.query(
    `UPDATE workspace_limits
       SET tokens_used = tokens_used + $2,
           updated_at = NOW()
     WHERE workspace_id = $1`,
    [workspaceId, tokensUsed]
  );
}
