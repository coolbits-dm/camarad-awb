AWB – GPT-5.1 – M22 handover brief (updated 2025-11-15)
=======================================================

Context Snapshot
----------------
- Repo lives at `C:\awb` (Node.js backend, Postgres via Drizzle, ui-camarad React/Vite frontend).
- Latest milestone shipped: **M22 – Onboarding & Invites** (M21 auth layer already in place).
  - Backend: `workspace_invites` table, `workspaceInviteService`, `/v1/invites/:token`, `/v1/onboarding/{first-workspace,accept-invite}`, `/v1/workspaces/:id/invites`.
  - Middleware still enforces Bearer tokens on every route; `authRouter` now returns `needsWorkspaceSetup`.
  - UI: `LoginForm` + `UserContext` track `needsWorkspaceSetup`; `CreateFirstWorkspace` handles first-tenant provisioning, `InviteAcceptView` processes invite URLs, and pending invite tokens auto-accept post-login.
- Workspaces retain isolation, quotas, policies, billing cycles, and RBAC from M18–M21.
- Tests (`npm test`) and ui build (`ui-camarad: npm run build`) currently pass.

Operational Constraints
-----------------------
1. **ESM-only backend** – no CommonJS imports.
2. **ASCII text only** – avoid emoji or fancy separators.
3. **DEV_MODE** may supply a fixed `DEV_DEFAULT_USER_ID`, but production paths rely on JWTs only.
4. **Do not loosen RBAC** – all workspace/token routes must remain fail-closed.
5. **Testing** – run `npm test` after backend changes, `npm run build` inside `ui-camarad` for frontend changes.

Where to Look
-------------
- Auth config/services: `config/authConfig.js` (AUTH_JWT_SECRET/TOKEN_TTL/APP_BASE_URL), `services/jwtService.js`, `middleware/authMiddleware.js`.
- Onboarding & invites: `services/workspaceInviteService.js`, `router/onboardingRouter.js`, `router/inviteRouter.js`, `router/workspaceInviteRouter.js`.
- Membership: `services/workspaceMemberService.js` (list/add/get).
- UI onboarding: `ui-camarad/src/context/UserContext.tsx`, `ui-camarad/src/components/onboarding/*.tsx`, `ui-camarad/src/lib/onboardingClient.ts`, `ui-camarad/src/lib/inviteStorage.ts`.
- Latest docs: `docs/progress/milestones/M22-onboarding-invites.md`, `docs/progress/index.md`.

Next Up (M23 placeholder)
-------------------------
- Expected focus: Plans & Offers (pricing surfaces, plan switching). Not started yet.
- Preserve auth/workspace invariants: every API call must send `Authorization: Bearer <token>` and, where applicable, `X-Workspace-Id`.
