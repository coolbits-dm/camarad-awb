# M23 - Plans & Limits
Status: Completed (2025-11-15)
Summary: Added static plan templates, workspace plan bindings, and a UI panel so operators can view/change plans while keeping enforcement in the existing policy engine.

Key Changes:
- Added `config/plans.json`, migration `016_workspace_plan.sql`, plan service/routers, and workspace updates so every workspace carries a `plan_id` (default `free`) with GET/POST `/v1/workspaces/:id/plan`.
- Plans remain templates only: enforcement stays in the M20–M22 policy + limit layer, while each plan now exposes metadata + `stripe_price_id` for future billing.
- ui-camarad gained `PlanLimitsPanel` under Workspace settings showing current plan, limit numbers, and owner/admin-only buttons for switching between Free/Pro/Enterprise; API calls use the new plan endpoints via `plansClient`.
- Added tests verifying plan defaults/updates and kept onboarding/invite flows untouched.
- Documentation updated (index, summaries, prompt).

Tests:
- npm test
- ui-camarad: npm run build
