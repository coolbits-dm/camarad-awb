# M15 Phase 3 - Gateway Integration
Status: Completed (2025-11-15)
Summary: Exposed the token accounting engine via REST APIs, enforced token limits for gateway callers, and wired correlation IDs through every usage request.

Key Changes:
- Added `router/tokenRouter.js` with `/v1/wallets/:walletId/balance`, `/v1/wallets/:walletId/usage`, and `POST /v1/usage` endpoints backed by the token service and wallet balance data.
- Updated `router/index.js` to isolate Stripe’s raw-body webhook parsing and enable JSON parsing for the new API surface; the webhook router now mounts at `/webhook`.
- Injected correlation IDs from headers or generated UUIDs for every balance/usage request, returning structured errors (409 on insufficient tokens, 404 for missing rate cards, etc.).

Files touched:
- router/index.js
- router/stripeWebhookRouter.js
- router/tokenRouter.js
- token/errors.js
- token/tokenService.js
- tests/token.pg.test.js
- docs/progress/index.md
- docs/progress/summaries/weekly.md
- docs/progress/summaries/monthly.md
- docs/progress/summaries/timeline.md

Tests:
- npm test (full suite)

Notes:
- Phase 4 will focus on the cbLM control-plane sync: pushing usage deltas downstream and accepting policy updates.
