# M15 Phase 4 - Control Plane Sync
Status: Completed (2025-11-15)
Summary: Closed the loop with cbLM by delivering durable wallet-change push notifications and a control endpoint for inbound policy actions (freeze, unfreeze, token grants/revokes).

Key Changes:
- Introduced `services/controlPlaneService.js` and `router/controlRouter.js` so cbLM can freeze/unfreeze wallets and adjust token balances through `/control/cblm` with correlation-aware acknowledgements.
- Refined `scripts/syncOutboxWorker.js` to load env config, reuse `clients/cblmClient.postWalletSync`, and emit structured log events instead of ad-hoc fetch calls.
- Extended `clients/cblmClient.js` with `postWalletSync`/`postControlAck`, added runtime DEV metrics fallback in `router/devRouter.js`, and ensured wallet suspend/activate paths create rows deterministically.
- Added real tests (`tests/controlPlane.test.js`) covering token grants/revokes and wallet freeze/unfreeze flows using the PGlite migration harness.

Files touched:
- services/controlPlaneService.js
- router/controlRouter.js
- router/index.js
- router/devRouter.js
- router/stripeWebhookRouter.js
- scripts/syncOutboxWorker.js
- clients/cblmClient.js
- wallet/walletService.js
- tests/controlPlane.test.js
- docs/progress/index.md
- docs/progress/summaries/weekly.md
- docs/progress/summaries/monthly.md
- docs/progress/summaries/timeline.md

Tests:
- npm test (includes controlPlane.test.js)

Notes:
- Phase 5 will surface token balances/usage into the UI widgets and expand monitoring on top of the new APIs.
