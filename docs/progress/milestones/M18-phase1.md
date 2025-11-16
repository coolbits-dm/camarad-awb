# M18 Phase 1 - Workspaces Core
Status: Completed (2025-11-15)
Summary: Introduced first-class workspaces so wallets, panels, and services can reason about organizational context before any isolation/policy layers.

Key Changes:
- Added `migrations/008_workspaces.sql` defining `workspaces` plus `workspace_members` for owner/member relationships, with JSON metadata and timestamps.
- Extended the application schema to include the new tables and wired simple helpers in `services/workspaceService.js` along with an Express router under `/v1/workspaces`.
- Added node:test coverage (`tests/workspaces.pg.test.js`) to create workspaces, manage members, and verify read APIs against the new tables.

Tests:
- npm test
