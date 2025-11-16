# Progress Index

## Project Vision
Build and operate a local-first billing, wallet, and token economy engine for cbLM Console / cbLM CLI. The service must remain deterministic, auditable, and runnable entirely on developer machines while mirroring production contract rules.

## Status
- Latest completed milestone: [Deploy AWB to Cloud Run](milestones/M-deploy-awb-cloudrun.md)
- Next milestone in progress: M24 - Pricing Activation

## Milestone Directory
| Milestone | Status | Summary |
| --- | --- | --- |
| [M01 - Node Service Bootstrap](milestones/M01.md) | Completed | Repo + Express baseline |
| [M02 - Router and Webhook Surface](milestones/M02.md) | Completed | Health/dev routers and Stripe webhook stub |
| [M03 - Ledger Modeling](milestones/M03.md) | Completed | Ledger models and Stripe mappers |
| [M04 - Wallet Scaffolding](milestones/M04.md) | Completed | Wallet models plus placeholder service |
| [M05 - Reliability and Retry Hooks](milestones/M05.md) | Completed | Retry/backoff layer |
| [M06 - Metrics and Observability](milestones/M06.md) | Completed | Prometheus instrumentation |
| [M07 - External Clients and Notifications](milestones/M07.md) | Completed | Discord/Telegram/cbLM clients |
| [M08 - System Automation](milestones/M08.md) | Completed | Systemd generator for local installs |
| [M09 - Containerization](milestones/M09.md) | Completed | Docker packaging |
| [M10 - CI / GitHub Workflow](milestones/M10.md) | Completed | ci.yml pipeline |
| [M11 - Legacy Sandbox Cleanup](milestones/M11.md) | Completed | Archived sandbox and Python prototypes |
| [M12 - Documentation Baseline](milestones/M12.md) | Completed | Runbook/API/architecture docs |
| [M13 - Ledger Persistence](milestones/M13.md) | Completed | PostgreSQL migrations + Drizzle |
| [M14 - Real Wallet Engine](milestones/M14.md) | Completed | ACID wallet + sync outbox |
| [M15 Phase 1 - Token Economy Schema](milestones/M15-phase1.md) | Completed | cbT schema foundation |
| [M15 Phase 2 - Accounting Engine](milestones/M15-phase2.md) | Completed | Token debit/credit + usage charging |
| [M15 Phase 3 - Gateway Integration](milestones/M15-phase3.md) | Completed | REST balance/usage APIs + enforcement |
| [M15 Phase 4 - Control Plane Sync](milestones/M15-phase4.md) | Completed | cbLM push/pull policies + outbox worker |
| [M15 Phase 5 - UI Wallet Dashboard](milestones/M15-phase5.md) | Completed | Frontend widgets for balance + usage |
| [M16 - Live Stats Dashboard APIs](milestones/M16.md) | Completed | Backend metrics endpoints |
| [M17 - Workspace Wallet Mapping](milestones/M17.md) | Completed | Workspaces bound to wallet IDs |
| [M18 Phase 1 - Workspaces Core](milestones/M18-phase1.md) | Completed | Workspace schema + basic APIs |
| [M18 Phase 2 - Workspace Isolation](milestones/M18-phase2.md) | Completed | Workspace-scoped wallets/tokens |
| [M18 Phase 3 - Workspace Auth & Membership](milestones/M18-phase3.md) | Completed | Header-based RBAC on workspace APIs |
| [M18 Phase 4 - Workspace Plans & Quotas](milestones/M18-phase4.md) | Completed | Token caps per workspace |
| [M18 Phase 5 - Workspace Policies & Billing Cycle](milestones/M18-phase5.md) | Completed | Policies, billing cycles, provisioning |
| [M19 - Workspace UI Integration](milestones/M19-ui-workspaces.md) | Completed | Workspace switcher, overview, provisioning UI |
| [M20 - Identity & Membership Hardening](milestones/M20-identity-membership.md) | Completed | Users table, RBAC enforcement, identity-aware UI |
| [M21 - Real Authentication Layer](milestones/M21-auth-layer.md) | Completed | JWT login, auth middleware, token-aware UI |
| [M22 - Onboarding & Invites](milestones/M22-onboarding-invites.md) | Completed | First-workspace flow, invite links, acceptance APIs |
| [M23 - Plans & Limits](milestones/M23-plans-limits.md) | Completed | Static plan templates, workspace bindings, UI panel |
| [Deploy AWB to Cloud Run](milestones/M-deploy-awb-cloudrun.md) | Completed | Containerize + deploy AWB to Cloud Run |


## Reference Summaries
- [Weekly summary](summaries/weekly.md)
- [Monthly summary](summaries/monthly.md)
- [Timeline](summaries/timeline.md)

## Future Concepts
- IRC relay module for cbLM/Camarad ecosystem (low-latency transport, diagnostics, operator channels). See [future integrations](notes/future-integrations.md).

