# Stripe Billing – Camarad Node Webhook

This repository hosts the on-prem Camarad billing webhook that relays Stripe events into Discord/Telegram notifications today and will evolve into the wallet/ledger stack outlined in M1.

## Quick Start

```bash
npm install
npm run dev       # nodemon
npm start         # production
```

Environment variables live in `config/.env.example` and are validated via `config/env.schema.json` (stub for now). The Cloud Run FastAPI billing service is separate—do **not** modify it from this repo.

## Folder Layout (M2)

```
router/     Express wiring (current webhook lives here)
services/   Reserved for business logic layers (M3+)
clients/    External integrations (Stripe, Discord, Telegram)
wallet/     cbT wallet orchestration (to be ported from Python)
ledger/     Persistence + tariff logic (future Prisma/Knex)
mappers/    Payload conversions between Stripe and domain models
tests/      Unit/integration tests (coming M9)
config/     Env schema, examples, deployment configs
scripts/    Ops automation + systemd templates
docs/       Architecture, archives, cleanup plans
```

## Roadmap Snapshot

- **M2 (current):** scaffolding + archival of legacy context.
- **M3–M5:** extract routers/services/ledger, port python blueprints.
- **M6–M9:** wallet coupling, clients, tests.
- **M10–M12:** packaging, cleanup, hand-off.

See `docs/cleanup-plan.md` for the backlog of files scheduled for removal at M11 and `docs/archive/python-blueprints.md` for the extracted business rules.
