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
