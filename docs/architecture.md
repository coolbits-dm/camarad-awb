# Architecture

## Overview
The Stripe billing service is a Node 20 application composed of discrete layers:

- `router/` mounts Express routers for `/health`, `/webhook`, and optional `dev` helpers.
- `services/` contains Stripe event orchestration, logging, metrics, notifications, idempotency, and other cross-cutting utilities.
- `mappers/` normalize raw Stripe payloads into DTOs consumed by downstream layers.
- `ledger/` encapsulates in-memory ledger models, tariffs, and repositories.
- `wallet/` wraps ledger entries, balance adjustments, and cbLM synchronization.
- `clients/` hosts external integrations (Stripe verification, Discord, Telegram, cbLM) with retry+timeout controls.

## Request Flow
1. `router/stripeWebhookRouter` receives the webhook using `express.raw`.
2. `clients/stripeClient` verifies the signature; failures return `400` without touching downstream layers.
3. `services/idempotencyService` short-circuits duplicates before any side effects.
4. `mappers/stripeEventMapper` + `services/stripeEventService` build the normalized DTO (walletId, amount, currency, payload).
5. `ledger/ledgerService` records the event and produces a `LedgerEntry` with tariff-derived `cbT` delta.
6. `wallet/walletService.applyLedgerEntry` updates the in-memory wallet (when `DEV_MODE=true`).
7. `wallet/walletService.syncWithCbLM` forwards eligible entries to the cbLM API when `CBLM_ENABLED=true` (fire-and-forget, metrics + logs on completion).
8. `services/notificationService` fan-outs Discord/Telegram alerts; all failures are logged but never block the webhook response.

## Observability
- `services/logService` emits structured JSON logs with `requestId`, `eventType`, and metadata.
- `services/metricsService` tracks counters for webhook lifecycle, notifications, and cbLM sync.
- `/dev/metrics` (guarded by `DEV_MODE`) surfaces internal counters to aid manual QA.

## Feature Flags
`config/featureFlags.js` exposes:
- `DEV_MODE` – enables wallet balance mutation and `/dev/metrics`.
- `CBLM_ENABLED` – toggles cbLM client calls; defaults to `false` until real endpoints are available.

## Tests
- `tests/*.test.js` cover mappers, ledger, wallet, idempotency, logging, metrics, client retry logic, and integration glue.
- Unit tests avoid network IO by mocking `fetch`; integration smoke tests spin up the Express app when needed.
