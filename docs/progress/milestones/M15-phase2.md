# M15 Phase 2 - Accounting Engine
Status: Completed (2025-11-15)
Summary: Implemented the token accounting engine with transactional debit/credit logic, rate-card driven usage charging, and dedicated tests to guarantee cbT integrity.

Key Changes:
- Added `token/errors.js` and `token/tokenService.js` providing ACID-safe credit/debit helpers, rate card lookups, and usage event recording tied to the PostgreSQL schema from Phase 1.
- Hooked the usage flow into the database via `chargeTokensForUsage`, which inserts token ledger rows and usage events in the same transaction to prevent drift.
- Introduced `tests/token.pg.test.js` to cover credit, debit, rate-card billing, and insufficient token scenarios using the PGlite-backed migration stack.

Files touched:
- token/errors.js
- token/tokenService.js
- tests/token.pg.test.js
- docs/progress/index.md
- docs/progress/summaries/weekly.md
- docs/progress/summaries/monthly.md
- docs/progress/summaries/timeline.md

Tests:
- npm test (full suite, including token.pg.test.js)

Notes:
- Phase 3 will extend this engine into gateway enforcement and cbLM sync policies.
