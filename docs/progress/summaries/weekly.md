# Weekly Summary

## Week of 2025-11-10
- Packaged AWB for Cloud Run with a new Dockerfile, `/healthz`, `cloudbuild.yaml`, `scripts/deploy-awb.sh`, and deployment/domain-mapping docs so `camarad-awb` can be deployed behind `api.camarad.ai`.
- Finalized M14 by delivering transactional wallet credit/debit handlers plus the sync outbox worker.
- Hardened the automated test runner (`tests/run-all.js`) so wallet, ledger, and integration suites execute in one pass on Windows and UNIX.
- Launched M15 Phase 1 by adding the token economy schema (migrations/006_token_economy.sql) and replaying migrations on Dockerized Postgres.
- Completed M15 Phase 2 by shipping the token accounting engine (credit/debit helpers, rate card charging, and token usage tests).
- Completed M15 Phase 3 by exposing `/v1/usage` and `/v1/wallets/:walletId/{balance,usage}` endpoints with correlation IDs and strict token enforcement.
- Completed M15 Phase 4 by adding `/control/cblm`, synchronizing the outbox worker with cbLM clients, and testing control actions end-to-end.
- Completed M15 Phase 5 by adding the billing client + dashboard widgets into `ui-camarad`, surfacing balances and usage directly in the UI.
- Completed M16 by adding backend-only live metrics endpoints under `/v1/metrics/*` with snapshot-safe aggregation.
- Completed M17 by introducing the `workspace_wallets` mapping plus `/v1/workspaces` APIs so every Camarad workspace can own its wallet.
- Completed M18 Phase 2 by binding wallets to workspace IDs, enforcing scope checks in the wallet/token services, and requiring workspace context on `/v1/wallets/*` and `/v1/usage`.
- Completed M18 Phase 4 by introducing workspace token plans/limits and enforcing them inside the token debit paths and workspace router.
- Completed M18 Phase 5 by layering workspace policies, billing cycles, and transactional provisioning so every workspace ships with enforced limits from day zero.
- Completed M19 by wiring the Camarad UI into the workspace system (global switcher, overview dashboard, provisioning form, and workspace-aware billing panels).
- Completed M20 by adding a users table, strict workspace RBAC enforcement on every router, and identity-aware UI controls that forward `X-User-Id`.
- Completed M21 by shipping JWT-based login, `/auth/login` and `/auth/me`, middleware-enforced Bearer tokens, and a Camarad login form that replaces the dev identity banner.
- Completed M22 by adding workspace invites, onboarding endpoints, first-workspace creation, and UI flows for accepting invite links or provisioning the initial tenant.
- Completed M23 by introducing static plan templates, workspace plan bindings, GET/POST plan endpoints, and a Workspace Settings “Plan & Limits” panel tied to the policy engine.

## Week of 2025-11-03
- Container build improvements and lint fixes kept Docker and GitHub Actions aligned with the local workflow.
- Documentation refresh across `docs/runbook.md`, `docs/deployment.md`, and `docs/api.md` prepared the repo for the Phase 2 roadmap.

