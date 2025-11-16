# API Reference

## `GET /health`
- **Purpose:** Liveness probe.
- **Response:** `{ "status": "ok", "ts": <epoch_ms> }`
- **Auth:** none.

## `POST /webhook`
- **Path:** `/webhook`
- **Headers:**
  - `stripe-signature` – verified against `STRIPE_WEBHOOK_SECRET`.
- **Body:** raw Stripe payload (Express configured with `express.raw`).
- **Behavior:**
  1. Signature verification via `clients/stripeClient`.
  2. Idempotency check; duplicates exit early with `{received:true}`.
  3. Event mapping → ledger entry → wallet update.
  4. Notifications (Discord/Telegram) and optional cbLM sync fire asynchronously.
- **Response:** Always `200 { "received": true }` on success; `400` for signature failures.

## `GET /dev/metrics`
- **Availability:** Only when `DEV_MODE=true`.
- **Response:** JSON map of counters from `services/metricsService`, e.g.
  ```json
  {
    "webhook_received": 5,
    "webhook_success": 5,
    "notification_failures": 0,
    "cbLM_success": 2
  }
  ```
- **Auth:** none (DEV usage only); do not expose publicly.
