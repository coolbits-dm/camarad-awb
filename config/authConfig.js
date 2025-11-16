import { DEV_MODE } from './featureFlags.js';

const DEFAULT_DEV_SECRET = 'camarad-dev-secret';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24;
const DEFAULT_APP_BASE_URL = 'http://localhost:4173';

export function getAuthConfig() {
  const rawSecret = process.env.AUTH_JWT_SECRET;
  const secret = rawSecret || (DEV_MODE ? DEFAULT_DEV_SECRET : null);
  if (!secret) {
    throw new Error('AUTH_JWT_SECRET must be set when DEV_MODE is false');
  }

  const ttl = process.env.AUTH_TOKEN_TTL_SECONDS
    ? Number(process.env.AUTH_TOKEN_TTL_SECONDS)
    : DEFAULT_TTL_SECONDS;

  if (!Number.isFinite(ttl) || ttl <= 0) {
    throw new Error('AUTH_TOKEN_TTL_SECONDS must be a positive number');
  }

  return {
    secret,
    ttlSeconds: ttl,
    appBaseUrl: process.env.APP_BASE_URL || DEFAULT_APP_BASE_URL
  };
}
