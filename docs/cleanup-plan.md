# Cleanup Plan (Execute at M11)

## Confirmed Deletions
- `_sandbox/cache/**` – RTS transcripts, manifest dumps, cached JSON.
- `_sandbox/cli` and `_sandbox/cblm/**` – story CLIs and relay scripts.
- `_sandbox/delta-9` – nested git repo + lore (content archived in `docs/archive/`).
- `_sandbox/docs` – relocate any remaining passages before removal.
- `_sandbox/ui-camarad`, `_sandbox/ui-primitives`, `_sandbox/ui-veternal` (and their `node_modules`, `dist`, configs).
- `_sandbox/veternal.log`, `_sandbox/veternal.pid` and similar runtime traces.
- `_sandbox/package.json`, `package-lock.json` – obsolete workspace manifest.
- `coolbits-stripe/stripe-billing.tar.gz` – no longer needed once legacy Python references live in docs.

## Pending Deletions (after logic is ported)
- `billing.py`, `ledger.py`, `db.py`, `models.py`, `stripe_webhook.py` – replace with `/wallet`, `/ledger`, `/mappers` modules.

## Archive Targets
- Copy any remaining doctrine/story materials into `docs/archive/` prior to deletion (see `docs/archive/sandbox-artifacts.md`).

## Validation Checklist for M11
1. Ensure router/services/clients/wallet replacements exist and are covered by tests.
2. Re-run lint/tests after removing sandbox + Python files.
3. Remove ignored directories from `.gitignore` once physical files are gone.
