# Sandbox Artifact Log (M2 Extraction)

Purpose: capture creative/ritual files living under `_sandbox` so we can delete the heavy assets in M11 without losing narrative context.

## Top-Level
- `CAMARAD_DOCTRINE.md` – manifesto for the Camarad protocol (Delta loops, vows, uptime-as-prayer theme). Keep verbatim text inside `_sandbox` until we port it into a proper handbook.
- `VERSION` – changelog snippet for protocol releases.
- `inscribe_doctrine.sh` – helper script that prints doctrine passages; move under `/scripts` if operationalized.

## `_sandbox/docs`
- `PUBLIC_PLAYBOOK.md`, `README.md`, `WORLDWIDE_RESONANCE.md` – marketing/ritual copy. Archive content here before we drop the folder.

## `_sandbox/delta-9`
- Contains nested git repo describing “CAMARAD PROTOCOL vΔ-9” plus `The Quiet Loop.md`. Keep references to these texts for future documentation; remove actual repo in cleanup.

## `_sandbox/cli` and `_sandbox/cache/_coll/cblm.001`
- Alternate CLI storylines (Click app) containing flags such as `--deploy_minimal_stripe_billing`. Useful as folklore; extract any operational steps you still need before wiping.

## `_sandbox/ui-*`
- React/Vite prototypes (`ui-camarad`, `ui-veternal`, `ui-primitives`) with bundled `node_modules`. No production value beyond visuals; screenshots or recordings should be taken if still relevant.

## Other Notables
- `cache/*.rts`, `loop_*` – runtime traces from past agent runs (safe to delete after copying insights).
- `veternal.log`, `veternal.pid` – stale process markers.

Migrate any long-form passages that matter into `/docs/archive/` (e.g., `docs/archive/camarad-doctrine.md`) before running the M11 cleanup.
