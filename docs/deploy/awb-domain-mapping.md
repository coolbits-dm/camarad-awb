# AWB Domain Mapping (Cloud Run)

Cloud Run service: `camarad-awb` (region `europe-west3`). Once the service is deployed, map the public routes so UI/API/webhooks align with the production DNS entries maintained in Cloudflare.

## Steps
1. Deploy `camarad-awb` and note the service URL, for example: `https://camarad-awb-xxxxx-ew.a.run.app`.
2. Map the UI and API domains to their respective services:
   ```bash
   gcloud run domain-mappings create \
     --service camarad-ui \
     --domain camarad.ai \
     --region europe-west3

   gcloud run domain-mappings create \
     --service camarad-awb \
     --domain api.camarad.ai \
     --region europe-west3

   gcloud run domain-mappings create \
     --service camarad-awb \
     --domain stripe.camarad.ai \
     --region europe-west3
   ```
3. Cloud Run returns the expected CNAME targets. Confirm Cloudflare still points each domain to `ghs.googlehosted.com` or update the DNS entries to the values provided by Cloud Run if they differ.
4. After DNS propagates, verify:
   - `https://api.camarad.ai/healthz`
   - `https://stripe.camarad.ai/webhook/stripe/billing` (Stripe dashboard webhook tester)
   - `https://camarad.ai/` (UI service `camarad-ui`)

## Stripe Webhook Reminder
- Webhook endpoint: `https://stripe.camarad.ai/webhook/stripe/billing`
- Configure the signing secret in `STRIPE_BILLING_WEBHOOK_SECRET` (Cloud Run env var or secret).
