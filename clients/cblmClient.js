const MAX_ATTEMPTS = Number(process.env.CBLM_MAX_ATTEMPTS || 3);
const BACKOFF_BASE_MS = Number(process.env.CBLM_BACKOFF_MS || 200);
const TIMEOUT_MS = Number(process.env.CBLM_TIMEOUT_MS || 3000);
const BASE_URL = process.env.CBLM_BASE_URL || '';
const API_KEY = process.env.CBLM_API_KEY || '';
const SYNC_PATH = process.env.CBLM_SYNC_PATH || '/api/v1/wallets/sync';
const CONTROL_ACK_PATH = process.env.CBLM_CONTROL_ACK_PATH || '';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildError(name, attempt, error) {
  const err = new Error(`${name} failed on attempt ${attempt}: ${error?.message || error}`);
  err.target = name;
  err.attempt = attempt;
  err.cause = error;
  return err;
}

async function request(path, body, { requestId }) {
  if (!BASE_URL) {
    throw new Error('CBLM_BASE_URL missing');
  }

  const url = `${BASE_URL}${path}`;
  const payload = JSON.stringify(body);
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': API_KEY ? `Bearer ${API_KEY}` : undefined,
          'X-Request-Id': requestId || ''
        },
        body: payload,
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return response.json().catch(() => null);
    } catch (error) {
      lastError = buildError(`cblm.request${path}`, attempt, error);
      if (attempt === MAX_ATTEMPTS) {
        throw lastError;
      }
      const delay = BACKOFF_BASE_MS * 2 ** (attempt - 1);
      await wait(delay);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError;
}

export function postUsage(payload, { requestId }) {
  return request('/api/v1/ledger/usage', payload, { requestId });
}

export function postTopUp(payload, { requestId }) {
  return request('/api/v1/ledger/topup', payload, { requestId });
}

export function postWalletSync(payload, { requestId }) {
  if (!SYNC_PATH) {
    return Promise.resolve(null);
  }
  return request(SYNC_PATH, payload, { requestId });
}

export function postControlAck(payload, { requestId }) {
  if (!CONTROL_ACK_PATH) {
    return Promise.resolve(null);
  }
  return request(CONTROL_ACK_PATH, payload, { requestId });
}

export function health({ requestId } = {}) {
  return request('/health', {}, { requestId });
}

export default {
  postUsage,
  postTopUp,
  postWalletSync,
  postControlAck,
  health
};
