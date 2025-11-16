import test from 'node:test';
import assert from 'node:assert/strict';

process.env.AUTH_JWT_SECRET = 'test-secret';

const { signToken, verifyToken } = await import('../services/jwtService.js');

test('signToken and verifyToken round trip', async () => {
  const token = await signToken({
    sub: 'user-123',
    email: 'user@example.com',
    extra: { displayName: 'Test User' }
  });
  const payload = await verifyToken(token);
  assert.equal(payload.sub, 'user-123');
  assert.equal(payload.email, 'user@example.com');
  assert.equal(payload.displayName, 'Test User');
});

test('verifyToken rejects invalid token', async () => {
  await assert.rejects(() => verifyToken('invalid.token.structure'));
});
