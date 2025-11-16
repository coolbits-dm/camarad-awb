import assert from 'node:assert/strict';
import { mapPaymentIntent } from '../mappers/stripePaymentIntentMapper.js';
import { mapCharge } from '../mappers/stripeChargeMapper.js';

const fakePaymentIntent = {
  id: 'pi_123',
  amount: 2000,
  amount_received: 2000,
  currency: 'usd',
  customer: 'cus_1'
};

const fakeCharge = {
  id: 'ch_456',
  amount: 2000,
  currency: 'usd',
  customer: 'cus_2',
  payment_method_details: {
    type: 'card'
  }
};

const fakeEvent = {
  id: 'evt_test',
  type: 'payment_intent.succeeded',
  data: { object: fakePaymentIntent }
};

const fakeChargeEvent = {
  id: 'evt_charge',
  type: 'charge.succeeded',
  data: { object: fakeCharge }
};

function runTests() {
  const mappedIntent = mapPaymentIntent(fakePaymentIntent, fakeEvent);
  assert.equal(mappedIntent.stripeEventId, fakeEvent.id);
  assert.equal(mappedIntent.walletId, 'cus_1');
  assert.equal(mappedIntent.amount, fakePaymentIntent.amount);
  assert.equal(mappedIntent.currency, fakePaymentIntent.currency);
  assert.equal(mappedIntent.source, 'payment_intent');

  const mappedCharge = mapCharge(fakeCharge, fakeChargeEvent);
  assert.equal(mappedCharge.stripeEventId, fakeChargeEvent.id);
  assert.equal(mappedCharge.walletId, 'cus_2');
  assert.equal(mappedCharge.amount, fakeCharge.amount);
  assert.equal(mappedCharge.currency, fakeCharge.currency);
  assert.equal(mappedCharge.source, 'charge');
}

runTests();
