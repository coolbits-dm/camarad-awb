import assert from 'node:assert/strict';
import { incrementCounter, getCounters, resetCounters } from '../services/metricsService.js';

resetCounters();

incrementCounter('webhook_received');
incrementCounter('webhook_success', 2);
incrementCounter('notification_failures');

const snapshot = getCounters();

assert.equal(snapshot.webhook_received, 1);
assert.equal(snapshot.webhook_success, 2);
assert.equal(snapshot.notification_failures, 1);
