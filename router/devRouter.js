import express from 'express';
import { DEV_MODE } from '../config/featureFlags.js';
import { getCounters } from '../services/metricsService.js';

const router = express.Router();

function envDevMode() {
  const value = process.env.DEV_MODE;
  if (typeof value === 'string') {
    return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
  }
  return Boolean(value);
}

router.get('/dev/metrics', (req, res) => {
  if (!(DEV_MODE || envDevMode())) {
    return res.status(404).json({ error: 'dev mode disabled' });
  }
  return res.json(getCounters());
});

export default router;
