import test from 'node:test';
import assert from 'node:assert/strict';

process.env.AUTH_JWT_SECRET = 'test-secret';
process.env.DEV_DEFAULT_USER_ID = 'dev-user';

const { signToken } = await import('../services/jwtService.js');
const { authContextMiddleware } = await import('../middleware/authMiddleware.js');

function createRes() {
  return {
    statusCode: null,
    body: null,
    json(payload) {
      this.body = payload;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    }
  };
}

test('auth middleware attaches user from bearer token', async () => {
  process.env.DEV_MODE = 'false';
  const token = await signToken({
    sub: 'user-123',
    email: 'user@example.com'
  });

  const req = {
    headers: {
      authorization: `Bearer ${token}`
    }
  };
  const res = createRes();

  await authContextMiddleware(req, res, () => {
    req.nextCalled = true;
  });

  assert.equal(req.userId, 'user-123');
  assert.equal(req.userEmail, 'user@example.com');
  assert.ok(req.nextCalled);
  assert.equal(res.statusCode, null);
});

test('auth middleware falls back to dev user when no token in dev mode', async () => {
  process.env.DEV_MODE = 'true';
  const req = { headers: {} };
  const res = createRes();
  await authContextMiddleware(req, res, () => {
    req.nextCalled = true;
  });
  assert.equal(req.userId, 'dev-user');
  assert.ok(req.nextCalled);
});
