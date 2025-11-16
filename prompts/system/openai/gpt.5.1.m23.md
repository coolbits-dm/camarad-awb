# M23 – Plans, Limits & Public Offering (pre-stripe-hardening)

## Context de plecare (post-M22)

- Auth JWT stabil, cu /auth/login + /auth/me și `needsWorkspaceSetup`.
- Onboarding complet:
  - User nou → first workspace via /v1/onboarding/first-workspace.
  - Invites:
    - /v1/workspaces/:id/invites (owner/admin)
    - /v1/invites/:token (validate)
    - /v1/onboarding/accept-invite (attach user to workspace).
- Frontend:
  - UserContext cu token + user + needsWorkspaceSetup.
  - Flow: login → first workspace → console.
  - /invite/:token → InviteAcceptView → auto-accept post-login.
- Tests:
  - npm test (backend) OK, incl. workspaces.invites.pg.test.js.
  - ui-camarad npm run build OK.

Platforma are acum:
- org/workspace
- auth + RBAC
- usage/billing infra în AWB
- onboarding + invites
- plan templates + workspace plan bindings (M23 delivered).

## Obiectiv M23

Transformă control plane-ul într-un produs „vânzabil”:

1. Introdu concept explicit de **Plan** la nivel de workspace (Free / Pro / Enterprise sau echivalent).
2. Leagă Planurile de:
   - limits/quota (requests, cbT, panel count etc.)
   - billing cycles deja existente în AWB.
3. Adaugă în UI o secțiune clară „Plans & Limits” pe workspace:
   - afișează planul curent, principalele limite și consumul (high-level).
4. Pregătește integrarea Stripe:
   - mapping minim între Plan și price IDs (fără să cerem implementare completă de checkout în M23, doar wiring-ul conceptual + config).

## Constrângeri

- Nu rupem contractele M20–M22 (auth, onboarding, invites).
- Fără redesign masiv de UI: doar adăugăm zona de Plans/Limits într-un mod coerent.
- Stripe există deja în AWB ca skeleton; M23 îl leagă logic de planuri, nu trebuie să implementeze tot marketing site-ul.
- Plans MUST NOT override or bypass existing M20–M22 enforcement (policies, quotas, billing cycles). Plans provide templates/defaults; enforcement stays in AWB policy engine.
- Plans are STATIC JSON definitions under `config/plans.json`. No admin UI or dynamic plan editing. The only write path is POST `/v1/workspaces/:id/plan` which sets a workspace’s `plan_id`.
- Stripe integration is LIMITED to adding `stripe_price_id` to each plan template. No checkout flows, no Stripe API calls, no customer objects.
- UI MUST NOT introduce new navigation sections. “Plan & Limits” lives inside the existing Workspace settings area and reuses existing styles.
- DO NOT modify onboarding or invites logic from M22 in this milestone.

## Ce trebuie să livreze Codex în M23

- Model + service pentru Plans (in AWB) + binding cu workspace.
- Endpoint-uri noi pentru:
  - GET /v1/workspaces/:id/plan
  - POST /v1/workspaces/:id/plan (admin/owner only) — internal admin or Stripe webhook integration hook.
- UI:
  - „Workspace → Plan & Limits” view, care consumă endpoint-ul.
  - Afișare simplă: nume plan, principalele limite, status de consum (high-level, nu grafice de datacenter).
- Plans are static JSON definitions; include the `stripe_price_id` per plan and expose a simple setter via POST `/v1/workspaces/:id/plan` (owner/admin only). No admin UI needed.
- Docs:
  - M23-plans-limits.md
  - actualizare index/weekly/monthly/timeline.

Focus: să existe un „plan current & limits view” real, bazat pe date, nu doar text static.
