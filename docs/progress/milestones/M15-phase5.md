# M15 Phase 5 - UI Wallet Dashboard
Status: Completed (2025-11-15)
Summary: Surfaced the billing engine inside the Camarad UI with live wallet/tokens data, usage history, and a configurable dashboard that talks to the `/v1/wallets/*` APIs.

Key Changes:
- Added `ui-camarad/src/lib/billingClient.ts` plus the `WalletSummary`, `UsageTimeline`, and `BillingPanel` components to display balances, token counts, and recent usage.
- Updated the root UI (`src/App.tsx`) to embed the new dashboard beneath the existing Agent interface, letting admins inspect any wallet ID directly.
- Added a Vite-compatible client that reads `VITE_BILLING_BASE_URL` (defaulting to the local billing port) so the SPA can call the backend without manual fetch wiring.
- Verified the UI build via `npm run build` inside `ui-camarad/`, ensuring TypeScript and Vite bundling still pass.

Files touched:
- ui-camarad/src/lib/billingClient.ts
- ui-camarad/src/components/billing/WalletSummary.tsx
- ui-camarad/src/components/billing/UsageTimeline.tsx
- ui-camarad/src/components/billing/BillingPanel.tsx
- ui-camarad/src/App.tsx
- docs/progress/index.md
- docs/progress/summaries/weekly.md
- docs/progress/summaries/monthly.md
- docs/progress/summaries/timeline.md

Tests:
- npm run build (ui-camarad)

Notes:
- Future milestones can extend this panel with freeze/unfreeze/grants history or aggregate stats (e.g., M16 live metrics).
