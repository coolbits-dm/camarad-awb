# Timeline

1. M01-M04 established the Node service, router surface, ledger modeling, and wallet scaffolding (historical work documented 2025-11-15).
2. M05-M08 focused on reliability, observability, client integrations, and local automation to stabilize day-to-day operations.
3. M09-M12 delivered containerization, CI, sandbox cleanup, and documentation to close the pre-database era.
4. M13 migrated the ledger and audit stack to PostgreSQL with reproducible migrations and tests.
5. M14 implemented the production-ready wallet engine with ACID guarantees, audit logging, and sync outbox.
6. M15 Phase 1 introduced the token economy schema to prepare for cbLM usage-based accounting.
7. M15 Phase 2 delivered the accounting engine, enabling token credits/debits and rate-card-based usage tracking.
8. M15 Phase 3 connected the engine to the gateway through REST balance/usage APIs with correlation-aware enforcement.
9. M15 Phase 4 synchronized wallet-change push/pull flows with cbLM and added inbound control actions for freezing or adjusting wallets.
10. M15 Phase 5 embedded the wallet dashboard into the UI so admins can inspect balances and usage without leaving Camarad.
11. M16 delivered live metrics APIs under `/v1/metrics/*`, aggregating wallet/token/usage data for upcoming dashboards.
12. M17 bound Camarad workspaces to wallet IDs and introduced `/v1/workspaces` APIs for workspace-to-wallet orchestration.
13. M18 Phase 2 enforced workspace isolation across wallets/tokens/usage with new scope services and workspace-aware APIs.
14. M18 Phase 4 layered workspace token plans/quotas on top of that isolation, blocking overage usage at the service layer.
15. M18 Phase 5 introduced workspace policies, billing cycles, and provisioning defaults so every workspace launch starts with enforced limits and audit-ready usage.
16. M19 tied the Camarad UI into the workspace engine via a global switcher, overview panel, provisioning form, and workspace-aware billing dashboards.
17. M20 added the users table, strict workspace RBAC, and identity-aware UI, making `X-User-Id` mandatory across billing and workspace routes.
18. M21 introduced real authentication with `/auth/login`, JWT middleware, and Camarad login UX so every request carries a verified Bearer token.
19. M22 delivered onboarding + invite flows so new users can create their first workspace or accept invite links end-to-end.
20. M23 layered static plan templates, workspace plan bindings, and a Plan & Limits panel without touching the existing policy/limit enforcement.
21. Deploy AWB to Cloud Run packaged the service with health checks, Docker/Cloud Build assets, and deployment docs so `camarad-awb` runs behind `api.camarad.ai` and `stripe.camarad.ai`.

