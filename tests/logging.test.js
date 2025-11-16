import assert from 'node:assert/strict';
import { info, warn, error } from '../services/logService.js';

const originalLog = console.log;
const originalWarn = console.warn;
const originalError = console.error;

console.log = () => {};
console.warn = () => {};
console.error = () => {};

const infoEntry = info('log.test.info', { requestId: 'abc', eventType: 'test', metadata: { foo: 'bar' } });
assert.equal(infoEntry.level, 'info');
assert.equal(infoEntry.requestId, 'abc');
assert.equal(infoEntry.eventType, 'test');
assert.ok(infoEntry.timestamp);

const warnEntry = warn('log.test.warn', {});
assert.equal(warnEntry.level, 'warn');

const errorEntry = error('log.test.error', { metadata: { issue: 'boom' } });
assert.equal(errorEntry.level, 'error');
assert.deepEqual(errorEntry.metadata, { issue: 'boom' });

console.log = originalLog;
console.warn = originalWarn;
console.error = originalError;
