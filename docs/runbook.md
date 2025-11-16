# Runbook

## Prerequisites
- Node.js 20+
- Stripe CLI (for local webhook testing)
- `.env` populated with at least `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- Optional: `DEV_MODE=true` and `CBLM_*` variables for wallet + cbLM experiments

## Install & Validate
```bash
npm ci
npm run lint
npm test
```

## Local Service
```bash
# ensure STRIPE_* secrets are set in .env
node server.js
```

Health check:
```bash
curl http://localhost:3001/health
```

Metrics (DEV only):
```bash
DEV_MODE=true node server.js
curl http://localhost:3001/dev/metrics
```

## Stripe CLI Loop
```bash
stripe listen --forward-to http://localhost:3001/webhook
stripe trigger payment_intent.succeeded
```

Watch the Node logs for `requestId`, mapper output, ledger/wallet activity, and notification dispatch.

## Idempotency Verification
1. Re-send the same Stripe event payload (Stripe CLI replays when `--events` is used).
2. Observe `webhook.idempotent.hit` in logs and confirm `/dev/metrics` counters increment without duplicate side effects.

## Wallet & cbLM Debugging
- Enable `DEV_MODE=true` to mutate the in-memory wallet and inspect via `/dev/metrics`.
- Toggle `CBLM_ENABLED=true` + `CBLM_BASE_URL`/`CBLM_API_KEY` to hit the real cbLM API; failures only log + increment counters.

## Do Not
- Touch Cloud Run / FastAPI deployments from this repo.
- Commit environment secrets or local `.env` files.
- Modify `CBLM_BASE_URL` to legacy endpoints (all traffic must target the new stripe-billing Cloud Run URL).
