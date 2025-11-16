# Python Blueprints (Reference Only)

These notes capture the useful business logic from the unused Python modules so we can rebuild them in JS/TS without carrying the legacy files past M11. The original files (`billing.py`, `ledger.py`, `db.py`, `stripe_webhook.py`, `models.py`) remain in the repo for now but should be deleted once their logic is ported.

## `billing.py`
- `BillingManager` exposes ledger-aware helpers: `get_org_balance`, quota thresholds (`DEFAULT_QUOTAS`), debit/credit flows with soft/hard enforcement, usage stats by reason, Stripe customer/payment-intent helpers, and a placeholder BigQuery export.
- Depends on SQLAlchemy models `LedgerEntry`, `Organization`, `Invocation`. Rebuild these interactions inside `/ledger` using Prisma/Knex, keeping the quota semantics identical.
- Stripe helpers toggle on `CB_BILLING_MODE === 'prod'`. Dev mode short-circuits to fake `PaymentIntent` data.
- BigQuery export intentionally stubbed until M20.4; keep this as a backlog item for the `/mappers` + background jobs layer.

## `ledger.py`
- Thin service that calls `get_db_session()` (missing) to persist `LedgerEntry` rows with debit/credit semantics and ledger history lookups.
- Defines `CB_TARIFF` map and `apply_tariff` helper, plus `get_session_delta`. Move these constants into `/ledger/tariffs.ts` later.

## `db.py`
- Massive SQLAlchemy schema: social posts/comments, invocations, ledger, token conversions, RAG storage, orchestrator flow/run tables, multi-tenant org tables.
- Camarad billing only needs `LedgerEntry`, `TokenConversion`, `Organization`, `OrgUser`, `OrgInvite` for quota enforcement + wallet reporting. Capture these tables in the new ORM schema; the rest can be archived separately if not needed by billing.

## `stripe_webhook.py`
- FastAPI endpoint hitting `WalletService` + `SessionLocal` (from `core_ref`). Records Stripe `payment_intent.succeeded` by crediting `wallet.record_event` with metadata. When wallet services land in `/wallet`, ensure Stripe events can target the same flow.

## `models.py`
- Pydantic models covering chat, RAG, orchestrator, ledger responses. Not directly used in billing, but they show the DTO shapes the rest of the platform expects. Preserve as reference while building `/mappers` + `/services` APIs.

### Deletion Marker
Mark the Python source files for removal in M11 once equivalent TypeScript modules exist. Until then, keep this document synced if any findings change.
