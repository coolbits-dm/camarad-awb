import { Router } from 'express';
import { pool } from '../db/client.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getWorkspace, updateWorkspacePlan } from '../services/workspaceService.js';
import { getPlanById } from '../services/planService.js';
import { getMember as getWorkspaceMember } from '../services/workspaceMemberService.js';
import { getWorkspaceBillingRecord } from '../services/workspaceBillingService.js';

const router = Router();

router.get(
  '/v1/workspaces/:workspaceId/plan',
  requireAuth,
  async (req, res, next) => {
    try {
      const workspaceId = req.params.workspaceId;
      const workspace = await getWorkspace(pool, workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'workspace_not_found' });
      }

      const membership = await getWorkspaceMember(pool, workspaceId, req.userId);
      if (!membership) {
        return res.status(403).json({ error: 'forbidden' });
      }

      const plan = getPlanById(workspace.plan_id);
      const billing = await getWorkspaceBillingRecord(pool, workspaceId);
      return res.json({ plan, billing });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/v1/workspaces/:workspaceId/plan',
  requireAuth,
  async (req, res, next) => {
    try {
      const workspaceId = req.params.workspaceId;
      const { plan_id: planId } = req.body || {};

      if (!planId) {
        return res.status(400).json({ error: 'plan_id_required' });
      }

      const workspace = await getWorkspace(pool, workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'workspace_not_found' });
      }

      const membership = await getWorkspaceMember(pool, workspaceId, req.userId);
      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        return res.status(403).json({ error: 'forbidden' });
      }

      const plan = getPlanById(planId);
      if (!plan) {
        return res.status(400).json({ error: 'invalid_plan' });
      }

      await updateWorkspacePlan(pool, workspaceId, planId);
      const billing = await getWorkspaceBillingRecord(pool, workspaceId);
      return res.json({ plan, billing });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
