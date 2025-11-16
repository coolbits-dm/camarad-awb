import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import {
  getSummary,
  getRateCardMetrics,
  getDailyUsageMetrics
} from '../services/metricsDashboardService.js';
import { info as logInfo, error as logError } from '../services/logService.js';

const metricsRouter = Router();

function getCorrelationId(req) {
  return (
    req.headers['x-correlation-id'] ||
    req.headers['x-request-id'] ||
    randomUUID()
  );
}

function ensureAuthenticated(req, res) {
  if (!req.userId) {
    res.status(401).json({
      correlation_id: getCorrelationId(req),
      error: 'NOT_AUTHENTICATED',
      message: 'Authentication required'
    });
    return false;
  }
  return true;
}

metricsRouter.get('/v1/metrics/summary', async (req, res) => {
  const correlationId = getCorrelationId(req);
  if (!ensureAuthenticated(req, res)) {
    return;
  }
  try {
    const summary = await getSummary();
    logInfo('metrics.summary', { requestId: correlationId });
    return res.json({
      correlation_id: correlationId,
      summary
    });
  } catch (err) {
    logError('metrics.summary.error', {
      requestId: correlationId,
      metadata: { error: err?.message }
    });
    return res.status(500).json({
      correlation_id: correlationId,
      error: 'METRICS_SUMMARY_FAILED'
    });
  }
});

metricsRouter.get('/v1/metrics/rate-cards', async (req, res) => {
  const correlationId = getCorrelationId(req);
  if (!ensureAuthenticated(req, res)) {
    return;
  }
  try {
    const metrics = await getRateCardMetrics();
    logInfo('metrics.rate_cards', { requestId: correlationId });
    return res.json({
      correlation_id: correlationId,
      rate_cards: metrics
    });
  } catch (err) {
    logError('metrics.rate_cards.error', {
      requestId: correlationId,
      metadata: { error: err?.message }
    });
    return res.status(500).json({
      correlation_id: correlationId,
      error: 'METRICS_RATE_CARDS_FAILED'
    });
  }
});

metricsRouter.get('/v1/metrics/usage/daily', async (req, res) => {
  const correlationId = getCorrelationId(req);
  if (!ensureAuthenticated(req, res)) {
    return;
  }
  const daysParam = req.query.days ? Number(req.query.days) : undefined;
  try {
    const usage = await getDailyUsageMetrics(daysParam);
    logInfo('metrics.usage.daily', {
      requestId: correlationId,
      metadata: { days: usage.days }
    });
    return res.json({
      correlation_id: correlationId,
      usage
    });
  } catch (err) {
    logError('metrics.usage.daily.error', {
      requestId: correlationId,
      metadata: { error: err?.message }
    });
    return res.status(500).json({
      correlation_id: correlationId,
      error: 'METRICS_USAGE_DAILY_FAILED'
    });
  }
});

export default metricsRouter;
