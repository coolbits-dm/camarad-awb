import { SignJWT, jwtVerify } from 'jose';
import { getAuthConfig } from '../config/authConfig.js';

function getKey() {
  const { secret } = getAuthConfig();
  return new TextEncoder().encode(secret);
}

export async function signToken({ sub, email, extra = {} }) {
  if (!sub) {
    throw new Error('signToken requires a subject');
  }
  const payload = {
    email: email || null,
    ...extra
  };
  const { ttlSeconds } = getAuthConfig();
  const key = getKey();

  const jwt = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(key);

  return jwt;
}

export async function verifyToken(token) {
  if (!token) {
    throw new Error('Missing token');
  }
  const key = getKey();
  const { payload } = await jwtVerify(token, key);
  return payload;
}
