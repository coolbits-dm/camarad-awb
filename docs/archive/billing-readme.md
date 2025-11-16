# Camarad Billing – Stripe Webhook Service

Minimal production-ready Stripe webhook handler with Discord/Telegram notifications.

## Setup

```bash
cd billing
npm install
```

## Environment Variables

Create `.env` file:

```env
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
DISCORD_WEBHOOK=https://discord.com/api/webhooks/...
TELEGRAM_TOKEN=...
TELEGRAM_CHAT=...
PORT=3001
```

## Run

```bash
npm start
```

## Health Check

```bash
curl http://localhost:3001/health
```

## Webhook Events Handled

- `invoice.paid` → 💰 INVOICE PAID notification
- `invoice.payment_failed` → ❌ PAYMENT FAILED notification
- `customer.subscription.created` → ✅ NEW SUBSCRIPTION notification
- `customer.subscription.deleted` → 🚨 SUBSCRIPTION CANCELED notification

## Systemd Service (Linux/Production)

Create `/etc/systemd/system/camarad-billing.service`:

```ini
[Unit]
Description=Camarad Billing – Stripe webhook + notifications
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/camarad-billing
ExecStart=/usr/bin/node /opt/camarad-billing/server.js
Restart=always
RestartSec=5
Environment=ENV_PATH=/etc/camarad/billing.env

[Install]
WantedBy=multi-user.target
```

Then:

```bash
systemctl daemon-reload
systemctl enable camarad-billing
systemctl start camarad-billing
systemctl status camarad-billing
```

## Test Webhook

```bash
curl -X POST http://localhost:3001/webhook \
  -H "stripe-signature: t=12345,v1=dummy" \
  -d '{"type":"invoice.paid","data":{"object":{"amount_paid":129900,"customer_email":"test@camarad.ai","lines":{"data":[{"price":{"nickname":"Agency"}}]}}}}'
```

€ tick. € tick. € tick.
