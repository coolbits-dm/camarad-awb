# M20 - Identity & Membership Hardening
Status: Completed (2025-11-15)
Summary: Established first-class users, enforced workspace RBAC on every route, and wired the Camarad UI to honor user identity and roles.

Key Changes:
- Added `migrations/013_users.sql` and `014_workspace_members_roles.sql` plus Drizzle schema updates so users have dedicated rows and workspace membership enforces owner/admin/member/viewer roles with unique constraints.
- Introduced `workspaceAuthService` + `workspaceAuthErrors` to upsert users, resolve membership, and assert roles; injected identity middleware that honors `X-User-Id` (with an optional DEV fallback) and ensures users exist.
- Guarded every workspace-aware router (`/v1/workspaces/*`, `/v1/wallets/*`, `/v1/usage`) so unauthenticated callers receive 401s and role violations return 403s; workspace listing now filters by membership and exposes `current_role`.
- Added backend tests (`tests/users.pg.test.js`, `tests/workspaces.auth.pg.test.js`) covering user upserts and role enforcement.
- Updated ui-camarad with `UserContext`, dev identity banner, workspace role badges, and conditional provisioning; all billing/workspace calls now send `X-User-Id` and hide actions for unauthorized roles.

Tests:
- npm test
- ui-camarad: npm run build
