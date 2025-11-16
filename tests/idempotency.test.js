import assert from 'node:assert/strict';
import { has, mark, clear } from '../services/idempotencyService.js';

function testMarkAndHas() {
  clear();
  const eventId = 'evt_test_1';
  assert.equal(has(eventId), false);
  mark(eventId);
  assert.equal(has(eventId), true);
}

function testClear() {
  const eventId = 'evt_test_2';
  mark(eventId);
  clear();
  assert.equal(has(eventId), false);
}

testMarkAndHas();
testClear();
