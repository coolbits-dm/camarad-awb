import express from 'express';
import Stripe from 'stripe';
import { requireAuth } from '../middleware/authMiddleware.js';
import { getStripeConfig } from '../config/stripeConfig.js';
import { getPlanById } from '../services/planService.js';
import { getWorkspace } from '../services/workspaceService.js';
import { getMember as getWorkspaceMember } from '../services/workspaceMemberService.js';
import {
  getWorkspaceBillingRecord,
  upsertWorkspaceBillingRecord
} from '../services/workspaceBillingService.js';

const router = express.Router();
const stripeConfig = getStripeConfig();
const stripe = new Stripe(stripeConfig.secretKey);

router.post(
  '/v1/workspaces/:workspaceId/billing/checkout-session',
  requireAuth,
  async (req, res, next) => {
    try {
      const { workspaceId } = req.params;
      const { plan_id: planId } = req.body || {};

      if (!planId) {
        return res.status(400).json({ error: 'plan_id_required' });
      }

      const workspace = await getWorkspace(null, workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'workspace_not_found' });
      }

      const membership = await getWorkspaceMember(null, workspaceId, req.userId);
      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        return res.status(403).json({ error: 'forbidden' });
      }

      const plan = getPlanById(planId);
      if (!plan || !plan.stripe_price_id) {
        return res
          .status(400)
          .json({ error: 'invalid_plan_or_missing_price' });
      }

      let billing = await getWorkspaceBillingRecord(null, workspaceId);
      let customerId = billing?.stripe_customer_id;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: workspace.billing_email || req.userEmail || undefined,
          metadata: {
            workspace_id: workspaceId
          }
        });
        customerId = customer.id;
        await upsertWorkspaceBillingRecord(null, workspaceId, {
          stripe_customer_id: customerId,
          billing_status: 'none',
          billing_email: workspace.billing_email || req.userEmail || null
        });
      }

      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        customer: customerId,
        line_items: [
          {
            price: plan.stripe_price_id,
            quantity: 1
          }
        ],
        success_url: `${stripeConfig.successUrlBase}?workspace_id=${workspaceId}`,
        cancel_url: `${stripeConfig.cancelUrlBase}?workspace_id=${workspaceId}`,
        metadata: {
          workspace_id: workspaceId,
          plan_id: planId
        }
      });

      res.json({ url: session.url });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/v1/workspaces/:workspaceId/billing/portal-session',
  requireAuth,
  async (req, res, next) => {
    try {
      const { workspaceId } = req.params;
      const workspace = await getWorkspace(null, workspaceId);
      if (!workspace) {
        return res.status(404).json({ error: 'workspace_not_found' });
      }

      const membership = await getWorkspaceMember(null, workspaceId, req.userId);
      if (!membership || !['owner', 'admin'].includes(membership.role)) {
        return res.status(403).json({ error: 'forbidden' });
      }

      const billing = await getWorkspaceBillingRecord(null, workspaceId);
      if (!billing?.stripe_customer_id) {
        return res.status(400).json({ error: 'no_stripe_customer' });
      }

      const portal = await stripe.billingPortal.sessions.create({
        customer: billing.stripe_customer_id,
        return_url: `${stripeConfig.successUrlBase}?workspace_id=${workspaceId}`
      });

      res.json({ url: portal.url });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
