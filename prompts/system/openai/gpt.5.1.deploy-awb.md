0. Context & presupuneri pentru Codex

Scrie-i asta sus, ca să nu-și ia zborul:

GCP project: coolbits-ai

Region: europe-west3

Cloud Run services existente:

camarad-ui (Next.js UI)

camarad-api (vechi backend, nu-l mai vrem pentru M18–M24)

stripe-billing (vechi experiment)

Cloud SQL:

camarad-sql (Postgres 15, va fi “prod”)

DNS (Cloudflare):

camarad.ai CNAME → ghs.googlehosted.com

api.camarad.ai CNAME → ghs.googlehosted.com

stripe.camarad.ai CNAME → ghs.googlehosted.com

Backend AWB repo: ex. /opt/camarad-backend (Node + Express).

Goal:
Containerize AWB, urcă-l în Cloud Run ca serviciu nou (camarad-awb), leagă-l de Cloud SQL, apoi mută domain mapping-urile:

api.camarad.ai → camarad-awb

camarad.ai → camarad-ui

stripe.camarad.ai → camarad-awb (ruta webhook)

1. Faza 1 – Pregătire backend pentru Cloud Run
1.1. Verificare entrypoint & scripts

Codex trebuie să:

Deschidă package.json în repo-ul AWB.

Identifice:

scriptul de productie: ceva gen "start": "node src/server.js" sau "start": "node index.js" etc.

scriptul de build (dacă există): "build": ...

Confirme că serverul ascultă pe process.env.PORT și nu pe un port hardcodat.

Dacă serverul folosește port fix (8080 etc), Codex:

modifică fișierul principal (server.js, app.js, whatever) să facă:

const port = process.env.PORT || 8080;
app.listen(port, () => {
  console.log(`AWB listening on port ${port}`);
});

1.2. Healthcheck simplu

Codex adaugă în routerul principal:

app.get('/healthz', (req, res) => {
  res.json({ ok: true, service: 'awb', ts: new Date().toISOString() });
});


Asta e important pentru Cloud Run & debugging.

1.3. .env.example pentru GCP

Codex extinde .env.example cu:

NODE_ENV=production

DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DBNAME
AUTH_JWT_SECRET=change-me
APP_BASE_URL=https://camarad.ai
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_BILLING_WEBHOOK_SECRET=whsec_xxx
BILLING_SUCCESS_URL_BASE=https://camarad.ai/app/billing/success
BILLING_CANCEL_URL_BASE=https://camarad.ai/app/billing/cancel


Comentariu pentru tine:
Tu vei pune valorile reale în .env.gcp pe local sau direct în gcloud run deploy --set-env-vars.

Codex nu inventează secrete.

2. Faza 2 – Dockerfile pentru AWB

Fișier nou: Dockerfile în rădăcina backend-ului.

Codex trebuie să genereze ceva de tipul:

FROM node:20-alpine AS base
WORKDIR /usr/src/app

# Copy package files and install deps
COPY package*.json ./
RUN npm install --production

# Copy source
COPY . .

# Use PORT provided by Cloud Run
ENV NODE_ENV=production

# Healthcheck (optional, doar info)
EXPOSE 8080

CMD ["npm", "start"]


Dacă ai mono-repo și AWB e într-un subfolder (/awb, /backend etc.), ajustează WORKDIR + COPY.

Important:

NU setează ENV PORT=8080 (Cloud Run setează singur).

CMD trebuie să folosească scriptul tău start.

3. Faza 3 – Cloud Build config

Fișier nou în AWB repo: cloudbuild.yaml

Codex creează:

steps:
  - name: 'gcr.io/cloud-builders/docker'
    args:
      [
        'build',
        '-t',
        'europe-west3-docker.pkg.dev/coolbits-ai/camarad/camarad-awb:latest',
        '.'
      ]

images:
  - 'europe-west3-docker.pkg.dev/coolbits-ai/camarad/camarad-awb:latest'


Dacă nu există Artifact Registry camarad, îl creezi tu o singură dată cu:

gcloud artifacts repositories create camarad \
  --repository-format=docker \
  --location=europe-west3 \
  --description="Camarad containers"

4. Faza 4 – Script de deploy (pentru tine)

Fișier nou: scripts/deploy-awb.sh

Codex:

#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID=coolbits-ai
REGION=europe-west3
SERVICE=camarad-awb
IMAGE="europe-west3-docker.pkg.dev/${PROJECT_ID}/camarad/camarad-awb:latest"

gcloud config set project "${PROJECT_ID}"

gcloud builds submit --config cloudbuild.yaml .

gcloud run deploy "${SERVICE}" \
  --image="${IMAGE}" \
  --region="${REGION}" \
  --allow-unauthenticated \
  --platform=managed \
  --memory=512Mi \
  --cpu=1 \
  --set-env-vars="NODE_ENV=production" \
  --set-env-vars="AUTH_JWT_SECRET=${AUTH_JWT_SECRET}" \
  --set-env-vars="APP_BASE_URL=${APP_BASE_URL}" \
  --set-env-vars="STRIPE_SECRET_KEY=${STRIPE_SECRET_KEY}" \
  --set-env-vars="STRIPE_BILLING_WEBHOOK_SECRET=${STRIPE_BILLING_WEBHOOK_SECRET}" \
  --set-env-vars="DATABASE_URL=${DATABASE_URL}" \
  --set-env-vars="BILLING_SUCCESS_URL_BASE=${BILLING_SUCCESS_URL_BASE}" \
  --set-env-vars="BILLING_CANCEL_URL_BASE=${BILLING_CANCEL_URL_BASE}"


Tu rulezi scriptul așa:

export AUTH_JWT_SECRET=...
export APP_BASE_URL=https://camarad.ai
export STRIPE_SECRET_KEY=...
export STRIPE_BILLING_WEBHOOK_SECRET=...
export DATABASE_URL=postgres://...
export BILLING_SUCCESS_URL_BASE=https://camarad.ai/app/billing/success
export BILLING_CANCEL_URL_BASE=https://camarad.ai/app/billing/cancel

bash scripts/deploy-awb.sh


Da, e manual, dar controlat.

5. Faza 5 – Conectarea la Cloud SQL

Codex nu umblă în GCP console, dar trebuie să pregătească codul pentru:

Varianta simplă (deja activă la tine): te conectezi prin DATABASE_URL direct la IP-ul public al camarad-sql.

Exemplu de URL:

DATABASE_URL=postgres://camarad_user:SUPERSECRET@34.159.93.194:5432/camarad_db


Codex trebuie doar să se asigure că:

db/index.js sau ce ai tu folosește process.env.DATABASE_URL

Nu există host/port hardcodate în cod.

Tu vei:

crea user + DB în Cloud SQL

pune URL-ul în env.

6. Faza 6 – Domain mappings în GCP

Aici e job pentru tine, dar Codex trebuie să documenteze clar în docs/deploy/awb-domain-mapping.md.

Pașii reali pentru tine:

După gcloud run deploy camarad-awb, notezi URL-ul:

ex: https://camarad-awb-xxxxx-ew.a.run.app

Creezi domain mapping:

gcloud run domain-mappings create --service camarad-ui --domain camarad.ai --region europe-west3
gcloud run domain-mappings create --service camarad-awb --domain api.camarad.ai --region europe-west3
gcloud run domain-mappings create --service camarad-awb --domain stripe.camarad.ai --region europe-west3


DNS-ul tău deja are CNAME către ghs.googlehosted.com, deci custom domain mapping-ul se pupă cu setup-ul existent.

Dacă ceva nu e sincron, Cloud Run îți afișează CNAME target corect; îl pui în Cloudflare.

7. Faza 7 – Stripe webhook endpoint final

Codex trebuie să se asigure că:

router-ul stripeBillingWebhookRouter.js este montat în router/index.js sub ruta:

router.use('/', stripeBillingWebhookRouter);


și că endpointul este:

POST /webhook/stripe/billing


În docs trebuie să scrie clar:

Webhook URL final:
https://stripe.camarad.ai/webhook/stripe/billing
(sau https://api.camarad.ai/webhook/stripe/billing dacă preferi așa și muți DNS-ul).

Tu:

intri în dashboard Stripe

setezi endpointul webhook la URL-ul ăsta

setezi STRIPE_BILLING_WEBHOOK_SECRET din secretul generat de Stripe.

8. Faza 8 – UI config

Codex actualizează .env.production / config pentru camarad-ui:

NEXT_PUBLIC_API_URL=https://api.camarad.ai


și confirmă că apiClient.ts folosește NEXT_PUBLIC_API_URL ca bază pentru toate rutele (/v1/...).

Apoi rebuild/deploy pentru camarad-ui (ai deja pipeline, doar rulezi analog deploy-ui.sh sau comanda curentă).

9. Faza 9 – Docs & prompt pentru Codex

Fișier nou: docs/progress/milestones/M-deploy-awb-cloudrun.md
Codex trebuie să logheze:

ce fișiere noi a creat:

Dockerfile

cloudbuild.yaml

scripts/deploy-awb.sh

healthz route

.env.example update

docs domain mapping

comanda de build & deploy

care este serviciul Cloud Run rezultat (camarad-awb)

care sunt domain mappings așteptate.

Prompt update:

prompts/system/openai/gpt.5.1.deploy-awb.md conține:

context: M18–M24 AWB ready, not deployed

target: deploy to Cloud Run as camarad-awb

constraints: no refactor of business logic, only infra wiring

tasks: exactly fazele 1–8 de mai sus.

10. Execuția ta minimă (human steps)

După ce Codex a făcut tot:

git pull (dacă a lucrat pe alt branch / remote).

Completezi variabilele de env (JWT, DB, Stripe) în shell.

Rulezi:

bash scripts/deploy-awb.sh


Faci domain-mappings cu gcloud run domain-mappings.

Pui webhook URL în Stripe.

Verifici:

curl https://api.camarad.ai/healthz
curl https://api.camarad.ai/v1/auth/login   (cu payload corect)


Dacă astea răspund, e gata. Endpointurile tale sunt oficial reale, nu poveste.