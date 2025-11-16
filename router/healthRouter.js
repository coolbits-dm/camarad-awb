import { Router } from 'express';

const healthRouter = Router();

healthRouter.get('/health', (req, res) => {
  res.json({ status: 'ok', ts: Date.now() });
});

healthRouter.get('/healthz', (req, res) => {
  res.json({
    ok: true,
    service: 'awb',
    ts: new Date().toISOString()
  });
});

export default healthRouter;
