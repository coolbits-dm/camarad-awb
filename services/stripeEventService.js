import { mapPaymentIntent } from '../mappers/stripePaymentIntentMapper.js';
import { mapCharge } from '../mappers/stripeChargeMapper.js';
import { info as logInfo } from './logService.js';

export function handleStripeEvent(event, context = {}) {
  if (!event) {
    return null;
  }

  const logContext = {
    eventType: event.type,
    requestId: context.requestId ?? null,
    metadata: { eventId: event.id }
  };

  logInfo('stripeEventService.handle', logContext);

  switch (event.type) {
    case 'payment_intent.succeeded':
      return mapPaymentIntent(event.data?.object ?? event.object, event);
    case 'charge.succeeded':
      return mapCharge(event.data?.object ?? event.object, event);
    default:
      return {
        stripeEventId: event.id,
        eventType: event.type,
        walletId: event.data?.object?.customer || 'default',
        amount: event.data?.object?.amount ?? null,
        currency: event.data?.object?.currency ?? null,
        source: 'stripe_event',
        stripeObjectId: event.data?.object?.id || null,
        rawEvent: event,
        rawObject: event.data?.object || null
      };
  }
}
