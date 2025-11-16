export function getStripeConfig() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const billingWebhookSecret = process.env.STRIPE_BILLING_WEBHOOK_SECRET;
  const successUrlBase =
    process.env.BILLING_SUCCESS_URL_BASE || 'http://localhost:4173';
  const cancelUrlBase =
    process.env.BILLING_CANCEL_URL_BASE || 'http://localhost:4173';

  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is required');
  }

  return {
    secretKey,
    billingWebhookSecret,
    successUrlBase,
    cancelUrlBase
  };
}
