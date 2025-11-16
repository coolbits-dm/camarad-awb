import express from 'express';
import { pool } from '../db/client.js';
import { getOrCreateUserByEmail, findUserById } from '../services/userService.js';
import { signToken } from '../services/jwtService.js';
import { listByUserId as listMembershipsByUserId } from '../services/workspaceMemberService.js';

const router = express.Router();

function normalizeEmail(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }
  const trimmed = email.trim().toLowerCase();
  if (!trimmed.includes('@')) {
    return null;
  }
  return trimmed;
}

router.post('/auth/login', async (req, res) => {
  const { email, displayName } = req.body || {};
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    return res.status(400).json({
      error: 'INVALID_EMAIL',
      message: 'A valid email is required'
    });
  }

  try {
    const user = await getOrCreateUserByEmail(pool, normalizedEmail, displayName);
    const memberships = await listMembershipsByUserId(pool, user.id);
    const token = await signToken({
      sub: user.id,
      email: user.email,
      extra: { displayName: user.display_name || null }
    });
    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name || null
      },
      needsWorkspaceSetup: memberships.length === 0
    });
  } catch (err) {
    return res.status(500).json({
      error: 'LOGIN_FAILED',
      message: err.message
    });
  }
});

router.get('/auth/me', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
  }
  try {
    const user = await findUserById(pool, req.userId);
    if (!user) {
      return res.status(404).json({
        error: 'USER_NOT_FOUND',
        message: 'User not found'
      });
    }
    const memberships = await listMembershipsByUserId(pool, user.id);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name || null
      },
      needsWorkspaceSetup: memberships.length === 0
    });
  } catch (err) {
    res.status(500).json({
      error: 'ME_LOOKUP_FAILED',
      message: err.message
    });
  }
});

export default router;
