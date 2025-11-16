import { verifyToken } from '../services/jwtService.js';

function isDevMode() {
  const value = process.env.DEV_MODE || 'false';
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function getDevDefaultUser() {
  return process.env.DEV_DEFAULT_USER_ID || null;
}

function normalizeHeader(value) {
  if (!value) {
    return null;
  }
  if (Array.isArray(value)) {
    return normalizeHeader(value[0]);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  }
  return null;
}

export async function authContextMiddleware(req, res, next) {
  const authHeader = normalizeHeader(req.headers.authorization);
  if (!authHeader) {
    if (isDevMode() && getDevDefaultUser()) {
      req.userId = getDevDefaultUser();
      req.userEmail = null;
    } else {
      req.userId = null;
      req.userEmail = null;
    }
    return next();
  }

  const [scheme, token] = authHeader.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return res.status(401).json({
      error: 'INVALID_AUTH_HEADER',
      message: 'Authorization header must be Bearer token'
    });
  }

  try {
    const payload = await verifyToken(token);
    req.userId = payload.sub || null;
    req.userEmail = payload.email || null;
    req.authToken = payload;
    if (!req.userId) {
      return res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Token payload missing subject'
      });
    }
    next();
  } catch (err) {
    return res.status(401).json({
      error: 'INVALID_TOKEN',
      message: err?.message || 'Token verification failed'
    });
  }
}

export function workspaceHeaderMiddleware(req, _res, next) {
  const headerWorkspaceId = normalizeHeader(req.headers['x-workspace-id']);
  req.workspaceId = headerWorkspaceId || null;
  next();
}

export function requireAuth(req, res, next) {
  if (!req.userId) {
    return res.status(401).json({
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
  }
  next();
}
