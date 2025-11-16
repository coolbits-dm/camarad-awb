# Monthly Summary

## November 2025
- Completed the migration from in-memory ledger storage to PostgreSQL with Drizzle migrations (M13).
- Delivered the full ACID wallet engine, sync outbox, and concurrency test coverage (M14).
- Opened the token economy initiative with a dedicated schema and migration plan (M15 Phase 1).
- Built the token accounting engine with debit/credit services, rate card usage charging, and coverage tests (M15 Phase 2).
- Wired token enforcement into the public API with `/v1/usage` and balance endpoints for gateway callers (M15 Phase 3).
- Added control-plane sync so cbLM can freeze/unfreeze wallets, adjust tokens, and receive reliable wallet-change pushes (M15 Phase 4).
- Surfaced wallet balances and usage within the Camarad UI using live API clients and dashboard widgets (M15 Phase 5).
- Delivered live metrics APIs under `/v1/metrics/*` to power future dashboards with snapshot-safe aggregates (M16).
- Mapped Camarad workspaces to wallet IDs and exposed `/v1/workspaces` assignment/listing APIs for future UI integration (M17).
- Enforced workspace-level isolation for wallets/tokens/usage by adding workspace scope services, router checks, and tests (M18 Phase 2).
- Added workspace token plans & quotas so each workspace has hardened monthly caps before usage is applied (M18 Phase 4).
- Delivered workspace policies, billing cycles, and provisioning defaults so each workspace carries enforceable limits and daily action filters (M18 Phase 5).
- Connected Camarad UI to the multi-tenant backend with a workspace switcher, overview, provisioning form, and workspace-scoped billing panels (M19).
- Hardened identity by introducing the users table, workspace RBAC enforcement, and UI role awareness so every workspace call carries `X-User-Id` (M20).
- Replaced the dev identity shim with a real JWT auth flow: `/auth/login`, auth middleware, and a Camarad login screen that stores Bearer tokens for AWB (M21).
- Delivered first-workspace onboarding and invite acceptance so operators can bootstrap tenants or join via invite URLs, including UI gating for setup (M22).
- Added static plans + plan_id bindings, GET/POST plan endpoints, and a Workspace Settings “Plan & Limits” panel while keeping enforcement in the existing policy engine (M23).
- Finished the Cloud Run deployment milestone by shipping a production Dockerfile, `/healthz`, Cloud Build config, deploy script, domain-mapping docs, and UI production env defaults so `camarad-awb` can run on `api.camarad.ai`.

