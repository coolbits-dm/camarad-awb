# Deployment Notes

## Docker (local / CI)
```bash
docker build -t stripe-billing:local .
docker run --rm -p 3001:3001 \
  -e STRIPE_SECRET_KEY=... \
  -e STRIPE_WEBHOOK_SECRET=... \
  stripe-billing:local
```
The Dockerfile installs dependencies via `npm ci --omit=dev` and runs `node server.js`.

## GitHub Actions CI
- `.github/workflows/ci.yml` installs dependencies, runs lint/tests, and builds the Docker image for smoke validation on every push/PR.
- No deployment steps are included (Cloud Run is managed separately).

## Systemd (VPS debugging)
Generate a service file:
```bash
node scripts/generate-systemd.js \
  --working-dir /opt/stripe-billing \
  --output /etc/systemd/system/stripe-billing.service \
  --user stripe
systemctl daemon-reload
systemctl enable --now stripe-billing
```
The generator sets `ENV_PATH` automatically; override with `--env-path` if needed.

## Manual Hosts
- Always run via `node server.js` (no pm2/forever wrappers needed).
- Keep `DEV_MODE=false` outside local dev; enable cbLM integration only when the upstream API is reachable.

## What Not To Do
- Do not alter the GCP Cloud Run FastAPI deployment from this repository.
- Do not hardcode secrets inside Docker or systemd manifests—use environment variables.
