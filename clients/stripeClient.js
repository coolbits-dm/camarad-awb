import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
const MAX_ATTEMPTS = Number(process.env.STRIPE_VERIFY_ATTEMPTS || 3);
const BACKOFF_BASE_MS = Number(process.env.STRIPE_VERIFY_BACKOFF_MS || 50);
const TIMEOUT_MS = Number(process.env.STRIPE_VERIFY_TIMEOUT_MS || 2000);

export const metrics = { success: 0, failure: 0 };

function sleepSync(ms) {
  if (!ms || ms <= 0) {
    return;
  }
  const arr = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(arr, 0, 0, ms);
}

function buildError(attempt, error) {
  const err = new Error(`stripe.verifyWebhook failed on attempt ${attempt}: ${error?.message || error}`);
  err.target = 'stripe.verifyWebhook';
  err.attempt = attempt;
  err.cause = error;
  return err;
}

export function constructWebhookEvent(payload, signature, secret) {
  const started = Date.now();
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const event = stripe.webhooks.constructEvent(payload, signature, secret);
      metrics.success += 1;
      return event;
    } catch (error) {
      lastError = buildError(attempt, error);
      const elapsed = Date.now() - started;
      const shouldStop = elapsed >= TIMEOUT_MS || attempt === MAX_ATTEMPTS;
      if (shouldStop) {
        metrics.failure += 1;
        throw lastError;
      }
      const delay = BACKOFF_BASE_MS * 2 ** (attempt - 1);
      sleepSync(delay);
    }
  }

  throw lastError;
}

export function resetStripeMetrics() {
  metrics.success = 0;
  metrics.failure = 0;
}

export default stripe;
