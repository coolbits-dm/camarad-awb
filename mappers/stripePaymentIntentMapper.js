export function mapPaymentIntent(paymentIntent, event) {
  if (!paymentIntent) {
    return null;
  }

  return {
    stripeEventId: event?.id ?? null,
    eventType: event?.type ?? null,
    walletId: paymentIntent.customer || event?.data?.object?.customer || 'default',
    amount: paymentIntent.amount ?? null,
    currency: paymentIntent.currency ?? null,
    source: 'payment_intent',
    stripeObjectId: paymentIntent.id || null,
    rawEvent: event || null,
    rawObject: paymentIntent
  };
}

export default mapPaymentIntent;
