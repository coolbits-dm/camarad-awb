import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getMember as getWorkspaceMember
} from '../services/workspaceMemberService.js';
import {
  createInvite as createWorkspaceInvite
} from '../services/workspaceInviteService.js';
import { getAuthConfig } from '../config/authConfig.js';

const router = Router();
const authConfig = getAuthConfig();
const appBaseUrl = authConfig.appBaseUrl?.replace(/\/$/, '') || '';

function buildInviteUrl(token) {
  if (!token) {
    return null;
  }
  return `${appBaseUrl}/invite/${token}`;
}

router.post(
  '/v1/workspaces/:workspaceId/invites',
  requireAuth,
  async (req, res, next) => {
    try {
      const { workspaceId } = req.params;
      const { email, role } = req.body || {};
      const userId = req.userId;

      if (!email) {
        return res.status(400).json({ error: 'email_required' });
      }

      const membership = await getWorkspaceMember(null, workspaceId, userId);
      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        return res.status(403).json({ error: 'forbidden' });
      }

      const invite = await createWorkspaceInvite({
        workspaceId,
        email,
        role: role || 'member',
        invitedBy: userId
      });

      res.status(201).json({
        invite,
        inviteUrl: buildInviteUrl(invite.token)
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
