import { Router } from 'express';
import { getInviteByToken } from '../services/workspaceInviteService.js';

const router = Router();

router.get('/v1/invites/:token', async (req, res, next) => {
  try {
    const token = req.params.token;
    if (!token) {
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

    res.json({
      email: invite.email,
      role: invite.role,
      workspaceId: invite.workspace_id
    });
  } catch (err) {
    next(err);
  }
});

export default router;
