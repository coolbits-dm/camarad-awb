import express from 'express';
import { pool } from '../db/client.js';
import {
  listWorkspacesForUser,
  getWorkspace,
  addMember,
  listMembers,
  provisionWorkspace
} from '../services/workspaceService.js';
import {
  getWorkspaceLimit,
  upsertWorkspaceLimit
} from '../services/workspacePlanService.js';
import { getBillingInfo } from '../services/workspaceBillingService.js';
import { getPolicies } from '../services/workspacePolicyService.js';
import { assertRole } from '../services/workspaceAuthService.js';
import {
  NotAuthenticatedError,
  WorkspaceAccessDeniedError
} from '../services/workspaceAuthErrors.js';

const router = express.Router();

function getUserId(req, res) {
  if (!req.userId) {
    res.status(401).json({
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
    return null;
  }
  return req.userId;
}

function handleAuthError(res, err) {
  if (err instanceof NotAuthenticatedError) {
    res.status(401).json({ error: err.code, message: err.message });
    return true;
  }
  if (err instanceof WorkspaceAccessDeniedError) {
    res.status(403).json({ error: err.code, message: err.message });
    return true;
  }
  return false;
}

async function requireWorkspaceRole(req, res, workspaceId, roles) {
  const userId = getUserId(req, res);
  if (!userId) {
    return null;
  }
  try {
    const role = await assertRole(null, workspaceId, userId, roles);
    return { role, userId };
  } catch (err) {
    if (handleAuthError(res, err)) {
      return null;
    }
    throw err;
  }
}

router.get('/v1/workspaces', async (req, res) => {
  const userId = getUserId(req, res);
  if (!userId) {
    return;
  }
  const rows = await listWorkspacesForUser(pool, userId);
  res.json({
    workspaces: rows.map((workspace) => ({
      ...workspace,
      current_role: workspace.current_role || workspace.role || null
    }))
  });
});

router.post('/v1/workspaces', async (req, res) => {
  const userId = getUserId(req, res);
  if (!userId) {
    return;
  }

  const { name, metadata, plan } = req.body || {};
  if (!name) {
    return res.status(400).json({ error: 'invalid_workspace_payload' });
  }

  try {
    const workspace = await provisionWorkspace(pool, {
      name,
      ownerUserId: userId,
      metadata,
      planKey: plan || undefined
    });
    res.json({
      workspace: {
        ...workspace,
        current_role: 'owner'
      }
    });
  } catch (err) {
    res.status(500).json({
      error: 'workspace_provision_failed',
      message: err.message
    });
  }
});

router.get('/v1/workspaces/:id', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin',
    'member',
    'viewer'
  ]);
  if (!membership) {
    return;
  }
  const ws = await getWorkspace(pool, workspaceId);
  if (!ws) return res.status(404).json({ error: 'not_found' });
  res.json({ workspace: { ...ws, current_role: membership.role } });
});

router.put('/v1/workspaces/:id/members', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin'
  ]);
  if (!membership) {
    return;
  }
  const { user_id, role } = req.body;
  if (!user_id || !role) {
    return res.status(400).json({ error: 'invalid_member_payload' });
  }
  const rec = await addMember(pool, workspaceId, user_id, role);
  res.json({ member: rec });
});

router.get('/v1/workspaces/:id/members', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin'
  ]);
  if (!membership) {
    return;
  }
  const rows = await listMembers(pool, workspaceId);
  res.json({ members: rows });
});

router.get('/v1/workspaces/:id/limits', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin',
    'member',
    'viewer'
  ]);
  if (!membership) {
    return;
  }
  const limit = await getWorkspaceLimit(pool, workspaceId);
  if (!limit) {
    return res.status(404).json({ error: 'workspace_limit_not_found' });
  }
  res.json({ limit });
});

router.put('/v1/workspaces/:id/limits', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin'
  ]);
  if (!membership) {
    return;
  }
  const { monthly_token_limit, hard_cap = true, metadata = {} } = req.body || {};
  if (!Number.isFinite(monthly_token_limit) || monthly_token_limit <= 0) {
    return res.status(400).json({ error: 'invalid_monthly_token_limit' });
  }
  const limit = await upsertWorkspaceLimit(
    pool,
    workspaceId,
    Number(monthly_token_limit),
    Boolean(hard_cap),
    metadata
  );
  res.json({ limit });
});

router.get('/v1/workspaces/:id/billing', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin',
    'member',
    'viewer'
  ]);
  if (!membership) {
    return;
  }
  try {
    const billing = await getBillingInfo(pool, workspaceId);
    res.json({ billing });
  } catch (err) {
    res.status(500).json({
      error: 'workspace_billing_fetch_failed',
      message: err.message
    });
  }
});

router.get('/v1/workspaces/:id/policies', async (req, res) => {
  const workspaceId = req.params.id;
  const membership = await requireWorkspaceRole(req, res, workspaceId, [
    'owner',
    'admin',
    'member',
    'viewer'
  ]);
  if (!membership) {
    return;
  }
  try {
    const policies = await getPolicies(pool, workspaceId);
    res.json({ policies });
  } catch (err) {
    res.status(500).json({
      error: 'workspace_policies_fetch_failed',
      message: err.message
    });
  }
});

export default router;
