# M18 Phase 3 - Workspace Auth & Membership
Status: Completed (2025-11-15)
Summary: Tightened access control so every workspace API call carries both a workspace identifier and a verified member identity/role before touching wallets, tokens, or metrics.

Key Changes:
- Promoted `workspace_members` roles (owner/admin/member/read_only) into the service layer, ensuring mutations require elevated roles and reads at least membership.
- Introduced lightweight authentication helpers so routers pull `X-Workspace-Id`/`X-User-Id` headers, assert membership, and surface 403 errors when callers are outside of the workspace.
- Added regression tests to demonstrate that non-members cannot read balances or submit usage while owners/admins retain full control.

Tests:
- npm test
