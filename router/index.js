import express from 'express';
import healthRouter from './healthRouter.js';
import stripeWebhookRouter from './stripeWebhookRouter.js';
import devRouter from './devRouter.js';
import tokenRouter from './tokenRouter.js';
import controlRouter from './controlRouter.js';
import metricsRouter from './metricsRouter.js';
import workspaceRouter from './workspaceRouter.js';
import workspacePlanRouter from './workspacePlanRouter.js';
import billingRouter from './billingRouter.js';
import stripeBillingWebhookRouter from './stripeBillingWebhookRouter.js';
import authRouter from './authRouter.js';
import onboardingRouter from './onboardingRouter.js';
import inviteRouter from './inviteRouter.js';
import workspaceInviteRouter from './workspaceInviteRouter.js';
import { notifyServiceOnline } from '../services/notificationService.js';
import {
  authContextMiddleware,
  workspaceHeaderMiddleware
} from '../middleware/authMiddleware.js';

export function createApp() {
  const app = express();

  app.use(
    '/webhook',
    express.raw({ type: 'application/json' }),
    stripeWebhookRouter
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(authContextMiddleware);
  app.use(workspaceHeaderMiddleware);

  app.use(authRouter);
  app.use(healthRouter);
  app.use(devRouter);
  app.use(tokenRouter);
  app.use(controlRouter);
  app.use(metricsRouter);
  app.use(inviteRouter);
  app.use(onboardingRouter);
  app.use(workspacePlanRouter);
  app.use(billingRouter);
  app.use(stripeBillingWebhookRouter);
  app.use(workspaceInviteRouter);
  app.use(workspaceRouter);

  app.locals.notifyServiceOnline = () => {
    notifyServiceOnline();
  };

  return app;
}

export default createApp;
