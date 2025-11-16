export function mapCharge(charge, event) {
  if (!charge) {
    return null;
  }

  return {
    stripeEventId: event?.id ?? null,
    eventType: event?.type ?? null,
    walletId: charge.customer || event?.data?.object?.customer || 'default',
    amount: charge.amount ?? null,
    currency: charge.currency ?? null,
    source: 'charge',
    stripeObjectId: charge.id || null,
    rawEvent: event || null,
    rawObject: charge
  };
}

export default mapCharge;
