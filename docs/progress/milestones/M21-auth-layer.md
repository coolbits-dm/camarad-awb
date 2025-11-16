# M21 - Real Authentication Layer
Status: Completed (2025-11-15)
Summary: Replaced the dev-only identity banner with a real login flow, JWT tokens, and backend enforcement so every Camarad → AWB call carries a verified user identity.

Key Changes:
- Added `/auth/login` and `/auth/me` plus JWT signing/verification helpers (`services/jwtService.js`) and auth config to manage secrets/TTL.
- Introduced middleware (`middleware/authMiddleware.js`) that parses `Authorization: Bearer` tokens, populates `req.userId`, and enforces authentication on metrics, token, control, and workspace routers; `X-User-Id` hacks removed.
- Implemented `router/authRouter.js` and `services/userService.js` so login upserts users by email, and all workspace APIs now rely solely on token-derived identity.
- ui-camarad gained a proper `UserContext`, `LoginForm`, and Authorization header injection; the old user banner was removed and all workspace/billing requests now send Bearer tokens only.
- New tests (`tests/auth.jwt.test.js`, `tests/auth.middleware.test.js`) cover token signing/verification and middleware behavior; existing suites continue to pass.

Tests:
- npm test
- ui-camarad: npm run build
