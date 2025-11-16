# M22 - Onboarding & Invites
Status: Completed (2025-11-15)
Summary: Delivered tenant onboarding and invite flows so new operators can create their first workspace or join via invite links.

Key Changes:
- Added `015_workspace_invites.sql` plus Drizzle schema definitions and services (`workspaceInviteService`, `workspaceMemberService`) for invite creation/acceptance.
- Extended `/auth/login` and `/auth/me` responses with `needsWorkspaceSetup`, and introduced `/v1/onboarding/first-workspace` + `/v1/onboarding/accept-invite` endpoints guarded by the existing JWT middleware.
- Added `/v1/invites/:token` (public metadata) and `/v1/workspaces/:id/invites` (owner/admin protected) so operators can issue invite links with role + expiry.
- ui-camarad now has a real onboarding flow: login reports whether the user needs a workspace, `CreateFirstWorkspace` guides initial provisioning, `InviteAcceptView` handles invite URLs, and pending invite tokens auto-complete once the user signs in. New API client helpers (`apiClient`, `onboardingClient`, `workspaceInviteClient`) reuse Authorization headers.

Tests:
- npm test (backend, including new invites suite)
- ui-camarad: npm run build
