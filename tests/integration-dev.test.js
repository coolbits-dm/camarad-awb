import assert from 'node:assert/strict';
import { resetCounters, incrementCounter } from '../services/metricsService.js';

process.env.DEV_MODE = 'true';

const { createApp } = await import('../router/index.js');

resetCounters();
incrementCounter('webhook_received', 3);

const app = createApp();

const server = app.listen(0);
const { port } = server.address();

const response = await fetch(`http://127.0.0.1:${port}/dev/metrics`);
const payload = await response.json();

assert.equal(response.status, 200);
assert.equal(payload.webhook_received, 3);
assert.ok(Object.prototype.hasOwnProperty.call(payload, 'webhook_success'));

server.close();
