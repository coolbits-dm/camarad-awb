# M18 Phase 5 - Workspace Policies, Billing Cycle & Provisioning
Status: Completed (2025-11-15)
Summary: Added fine-grained workspace policies, billing-cycle tracking, and automated provisioning so every workspace starts with sane defaults and usage is governed end-to-end.

Key Changes:
- Added `migrations/011_workspace_policies.sql` and `migrations/012_workspace_billing_cycle.sql` plus matching Drizzle definitions for persistent policies and billing periods.
- Introduced `workspacePolicyService` + `workspacePolicyErrors` to set/get/enforce `allow_agent_types`, `blocked_actions`, `max_daily_usage`, and model restrictions before tokens are debited.
- Built `workspaceBillingService` to create/reset billing cycles, rollover remaining tokens, and expose per-period usage data.
- Updated `workspaceService.provisionWorkspace` + router POST `/v1/workspaces` to run a full transactional setup (workspace, owner membership, wallet, limits, policies, cycle).
- Extended the token usage flow to invoke billing+policy enforcement and report structured errors through `tokenRouter`.
- Added node:test coverage (`tests/workspaces.policy.pg.test.js`, `tests/billingCycle.pg.test.js`) exercising policy blocks, daily caps, billing resets, and info reporting.

Tests:
- npm test
