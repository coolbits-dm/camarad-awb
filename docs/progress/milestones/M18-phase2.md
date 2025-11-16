# M18 Phase 2 - Workspace Isolation Boundaries
Status: Completed (2025-11-15)
Summary: Extended the billing stack so every wallet/token operation is scoped to a workspace. Wallet rows and workspace_wallet mappings now carry `workspace_id`, and the token APIs reject cross-workspace access.

Key Changes:
- Added `migrations/009_workspace_isolation.sql` to append `workspace_id` columns plus FK constraints on `wallets` and `workspace_wallets`.
- Updated `db/schema.js` to expose the new workspace tables/columns.
- Introduced `services/workspaceScopeService.js` and new wrappers in `walletService` / `tokenService` (`credit/debit*ForWorkspace`, `chargeTokensForUsageWithWorkspace`, `listUsageEventsForWorkspace`).
- Token router now requires a workspace context (via `X-Workspace-Id` or request payload) and enforces scope checks before balance/usage operations.
- Extended `workspaceWalletService` so assignments also tag wallets with the workspace ID.
- Added node:test suites `tests/workspaces.pg.test.js` (Core) and `tests/workspaces.isolation.pg.test.js` validating isolation logic over PGlite.

Tests:
- npm test
