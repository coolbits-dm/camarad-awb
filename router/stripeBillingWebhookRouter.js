import express from 'express';
import Stripe from 'stripe';
import { getStripeConfig } from '../config/stripeConfig.js';
import {
  getBillingByCustomerId,
  getBillingBySubscriptionId,
  upsertWorkspaceBillingRecord
} from '../services/workspaceBillingService.js';
import { getPlanByPriceId } from '../services/planService.js';
import { updateWorkspacePlan } from '../services/workspaceService.js';

const router = express.Router();
const stripeConfig = getStripeConfig();
const stripe = new Stripe(stripeConfig.secretKey);

router.post(
  '/webhook/stripe/billing',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    let event;

    try {
      const signature = req.headers['stripe-signature'];
      if (!stripeConfig.billingWebhookSecret) {
        throw new Error('Billing webhook secret not configured');
      }
      event = stripe.webhooks.constructEvent(
        req.body,
        signature,
        stripeConfig.billingWebhookSecret
      );
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      switch (event.type) {
        case 'customer.subscription.created':
        case 'customer.subscription.updated': {
          const subscription = event.data.object;
          const customerId = subscription.customer;
          const billing = await getBillingByCustomerId(null, customerId);
          if (!billing) {
            break;
          }

          const status = subscription.status;
          const currentPeriodEnd = subscription.current_period_end
            ? new Date(subscription.current_period_end * 1000)
            : null;
          const trialEndsAt = subscription.trial_end
            ? new Date(subscription.trial_end * 1000)
            : null;
          const priceId =
            subscription.items?.data?.[0]?.price?.id || null;

          await upsertWorkspaceBillingRecord(null, billing.workspace_id, {
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            billing_status: status || 'none',
            current_period_end: currentPeriodEnd,
            trial_ends_at: trialEndsAt
          });

          const plan = getPlanByPriceId(priceId);
          if (plan?.id) {
            await updateWorkspacePlan(null, billing.workspace_id, plan.id);
          }

          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object;
          const billing = await getBillingBySubscriptionId(
            null,
            subscription.id
          );
          if (!billing) {
            break;
          }

          await upsertWorkspaceBillingRecord(null, billing.workspace_id, {
            stripe_subscription_id: null,
            billing_status: 'canceled'
          });

          await updateWorkspacePlan(null, billing.workspace_id, 'free');
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object;
          const customerId = invoice.customer;
          const billing = await getBillingByCustomerId(null, customerId);
          if (!billing) {
            break;
          }
          await upsertWorkspaceBillingRecord(null, billing.workspace_id, {
            billing_status: 'past_due'
          });
          break;
        }

        case 'invoice.payment_succeeded': {
          const invoice = event.data.object;
          const customerId = invoice.customer;
          const billing = await getBillingByCustomerId(null, customerId);
          if (!billing) {
            break;
          }
          await upsertWorkspaceBillingRecord(null, billing.workspace_id, {
            billing_status: 'active'
          });
          break;
        }

        default:
          break;
      }

      res.json({ received: true });
    } catch (err) {
      res.status(500).send('Webhook processing failed');
    }
  }
);

export default router;
