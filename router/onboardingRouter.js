import { Router } from 'express';
import { pool } from '../db/client.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { provisionWorkspace } from '../services/workspaceService.js';
import {
  listByUserId as listMembershipsByUserId,
  addMember as addWorkspaceMember
} from '../services/workspaceMemberService.js';
import {
  getInviteByToken,
  markAccepted
} from '../services/workspaceInviteService.js';

const router = Router();

router.post('/v1/onboarding/first-workspace', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { name } = req.body || {};

    const memberships = await listMembershipsByUserId(pool, userId);
    if (memberships.length > 0) {
      return res.status(400).json({ error: 'workspace_already_exists' });
    }

    const workspace = await provisionWorkspace(pool, {
      name: name?.trim() || 'My Workspace',
      ownerUserId: userId
    });

    res.status(201).json({ workspace });
  } catch (err) {
    next(err);
  }
});

router.post('/v1/onboarding/accept-invite', requireAuth, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { token } = req.body || {};
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'invite_token_required' });
    }

    const invite = await getInviteByToken(token);
    if (!invite) {
      return res.status(404).json({ error: 'invite_not_found' });
    }

    const now = new Date();
    const expiresAt = invite.expires_at ? new Date(invite.expires_at) : null;
    if (
      invite.status !== 'pending' ||
      (expiresAt && expiresAt <= now)
    ) {
      return res.status(400).json({ error: 'invite_invalid' });
    }

    await addWorkspaceMember(pool, invite.workspace_id, userId, invite.role);
    await markAccepted(invite.id);

    res.json({
      workspaceId: invite.workspace_id,
      role: invite.role
    });
  } catch (err) {
    next(err);
  }
});

export default router;
