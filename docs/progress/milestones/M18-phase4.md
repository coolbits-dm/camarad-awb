# M18 Phase 4 - Workspace Plans & Quotas
Status: Completed (2025-11-15)
Summary: Introduced workspace-level token plans and caps so every usage/debit runs under a quota contract.

Key Changes:
- Added `migrations/010_workspace_limits.sql` plus schema definitions (`workspace_limits`) to persist monthly caps, hard-cap flags, and metadata.
- Created `services/workspacePlanService.js` with helpers to upsert/query/enforce workspace limits, plus `workspaceQuotaErrors.js` for structured failures.
- Token workflow now calls `chargeTokensForUsageWithWorkspace` with limit checks and increments via the new service; token/router endpoints expose limit management.
- Added node:test coverage (`tests/workspaces.plan.pg.test.js`) showing allowed vs blocked usage when limits are hit.

Tests:
- npm test
