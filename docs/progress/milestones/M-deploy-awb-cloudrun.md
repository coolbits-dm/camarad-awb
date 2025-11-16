# Deploy AWB to Cloud Run (camarad-awb)

## Scope
- Package AWB with a Cloud-Run-ready Dockerfile that honors `process.env.PORT`.
- Provide `/healthz` for service monitoring.
- Capture production env expectations inside `config/.env.example`.
- Add Cloud Build + deploy automation (`cloudbuild.yaml`, `scripts/deploy-awb.sh`).
- Document domain mappings plus milestone outcomes.
- Prep the Camarad UI for the hosted API base (`VITE_BILLING_BASE_URL=https://api.camarad.ai`).

## Implementation
1. **Health & Config**
   - Added `/healthz` in `router/healthRouter.js`.
   - Extended `config/.env.example` with production-centric variables (Cloud SQL URL, JWT secret, Stripe secrets, app URLs).
2. **Containerization**
   - Replaced the Dockerfile with a Cloud Run friendly version (Node 20 alpine, installs deps via `npm ci --omit=dev`, exposes 8080, runs `npm start`).
3. **Build & Deploy Automation**
   - Added `cloudbuild.yaml` targeting Artifact Registry `europe-west3-docker.pkg.dev/coolbits-ai/camarad/camarad-awb:latest`.
   - Added `scripts/deploy-awb.sh` to run Cloud Build and deploy Cloud Run with the correct env vars.
4. **Docs**
   - Authored `docs/deploy/awb-domain-mapping.md` describing domain mapping + webhook URL.
   - Logged the milestone in this document plus referenced summary/index/timeline updates.
5. **UI Config**
   - Created `ui-camarad/.env.production` to pin `VITE_BILLING_BASE_URL=https://api.camarad.ai`.

## Deliverables
- `Dockerfile`
- `cloudbuild.yaml`
- `scripts/deploy-awb.sh`
- `router/healthRouter.js` (new `/healthz`)
- `config/.env.example`
- `docs/deploy/awb-domain-mapping.md`
- `ui-camarad/.env.production`

## Verification
1. `npm test` (root) – all suites pass.
2. `npm run build` (root) – ensures server compiles if a build script is added later (currently no-op beyond lint/test).
3. `npm run build` inside `ui-camarad` – Vite build referencing the production API base.
4. `curl http://localhost:3001/healthz` when running locally with `npm start`.

## Next Steps
1. Populate Cloud SQL credentials + Stripe secrets, then run `bash scripts/deploy-awb.sh`.
2. Execute the domain mapping commands from the doc.
3. Configure the Stripe webhook endpoint to `https://stripe.camarad.ai/webhook/stripe/billing`.
