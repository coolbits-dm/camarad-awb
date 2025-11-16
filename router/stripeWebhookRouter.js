import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { constructWebhookEvent } from '../clients/stripeClient.js';
import { handleStripeEvent } from '../services/stripeEventService.js';
import { mapStripeEvent } from '../mappers/stripeEventMapper.js';
import { notify } from '../services/notificationService.js';
import { LedgerService } from '../ledger/ledgerService.js';
import LedgerRepository from '../ledger/ledgerRepository.js';
import * as tariffs from '../ledger/tariffs.js';
import { applyLedgerEntry, syncWithCbLM } from '../wallet/walletService.js';
import * as idempotencyService from '../services/idempotencyService.js';
import { info as logInfo, warn as logWarn, error as logError } from '../services/logService.js';
import { incrementCounter } from '../services/metricsService.js';

const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

let ledgerServiceInstance = null;

function getServices() {
  if (!ledgerServiceInstance) {
    const ledgerRepository = new LedgerRepository();
    ledgerServiceInstance = new LedgerService(ledgerRepository, tariffs);
  }

  return {
    ledgerService: ledgerServiceInstance
  };
}

const stripeWebhookRouter = Router();

stripeWebhookRouter.post('/', async (req, res) => {
  const requestId = randomUUID();
  const sig = req.headers['stripe-signature'];
  incrementCounter('webhook_received');
  logInfo('webhook.request.start', {
    requestId,
    metadata: { path: req.path }
  });

  let event;

  try {
    event = constructWebhookEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    incrementCounter('webhook_failure');
    logError('webhook.signature.invalid', {
      requestId,
      metadata: { error: err.message }
    });
    return res.status(400).send('Webhook Error: ' + err.message);
  }

  const mappedEvent = mapStripeEvent(event);
  logInfo('webhook.event.mapped', {
    requestId,
    eventType: mappedEvent?.type,
    metadata: { eventId: mappedEvent?.id }
  });

  if (mappedEvent?.id && idempotencyService.has(mappedEvent.id)) {
    logWarn('webhook.idempotent.hit', {
      requestId,
      eventType: mappedEvent?.type,
      metadata: { eventId: mappedEvent.id }
    });
    incrementCounter('webhook_success');
    logInfo('webhook.response.sent', {
      requestId,
      eventType: mappedEvent?.type,
      metadata: { duplicate: true }
    });
    return res.json({ received: true });
  }

  if (mappedEvent?.id) {
    idempotencyService.mark(mappedEvent.id);
  }

  const { ledgerService } = getServices();

  try {
    const normalizedEvent = handleStripeEvent(event, { requestId });
    if (!normalizedEvent) {
      logWarn('webhook.event.unsupported', {
        requestId,
        eventType: mappedEvent?.type
      });
    } else {
      const ledgerEntry = await ledgerService.recordEvent(normalizedEvent);
      if (ledgerEntry) {
        try {
          await applyLedgerEntry(ledgerEntry);
          syncWithCbLM(ledgerEntry, requestId);
          logInfo('wallet.apply.success', {
            requestId,
            eventType: mappedEvent?.type,
            metadata: { eventId: mappedEvent?.id }
          });
        } catch (walletErr) {
          logError('wallet.apply.error', {
            requestId,
            eventType: mappedEvent?.type,
            metadata: { error: walletErr?.message }
          });
        }
      }
    }
  } catch (ledgerErr) {
    logError('ledger.record.error', {
      requestId,
      eventType: mappedEvent?.type,
      metadata: { error: ledgerErr?.message }
    });
  }

  if (mappedEvent?.type === 'invoice.paid') {
    const invoice = event.data.object;
    const amount = (invoice.amount_paid / 100).toFixed(2);
    const customer = invoice.customer_email || invoice.customer_name || 'unknown';
    const plan = invoice.lines.data[0]?.price?.nickname || 'unknown';
    notify('INVOICE PAID EUR ' + amount + ' - ' + customer + ' - ' + plan, { requestId, eventType: mappedEvent?.type });
  }

  if (mappedEvent?.type === 'invoice.payment_failed') {
    const invoice = event.data.object;
    notify('PAYMENT FAILED - ' + (invoice.customer_email || 'unknown'), { requestId, eventType: mappedEvent?.type });
  }

  if (mappedEvent?.type === 'customer.subscription.created') {
    const subscription = event.data.object;
    notify('NEW SUBSCRIPTION - ' + subscription.customer + ' - ' + (subscription.plan?.nickname || 'unknown'), { requestId, eventType: mappedEvent?.type });
  }

  if (mappedEvent?.type === 'customer.subscription.deleted') {
    const subscription = event.data.object;
    notify('SUBSCRIPTION CANCELED - ' + subscription.customer, { requestId, eventType: mappedEvent?.type });
  }

  incrementCounter('webhook_success');
  logInfo('webhook.response.sent', {
    requestId,
    eventType: mappedEvent?.type,
    metadata: { duplicate: false }
  });

  res.json({ received: true });
});

export default stripeWebhookRouter;
