const MAX_ATTEMPTS = Number(process.env.TELEGRAM_MAX_ATTEMPTS || 3);
const BACKOFF_BASE_MS = Number(process.env.TELEGRAM_BACKOFF_MS || 100);
const TIMEOUT_MS = Number(process.env.TELEGRAM_TIMEOUT_MS || 4000);

export const metrics = { success: 0, failure: 0 };

function buildError(attempt, error) {
  const err = new Error(`telegram.send failed on attempt ${attempt}: ${error?.message || error}`);
  err.target = 'telegram.send';
  err.attempt = attempt;
  err.cause = error;
  return err;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function post(url, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    metrics.success += 1;
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

export async function send(token, chatId, message) {
  if (!token || !chatId) {
    return Promise.resolve();
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const payload = { chat_id: chatId, text: message };
  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await post(url, payload);
    } catch (error) {
      lastError = buildError(attempt, error);
      if (attempt === MAX_ATTEMPTS) {
        metrics.failure += 1;
        throw lastError;
      }
      const delay = BACKOFF_BASE_MS * 2 ** (attempt - 1);
      await wait(delay);
    }
  }

  throw lastError;
}

export function resetTelegramMetrics() {
  metrics.success = 0;
  metrics.failure = 0;
}
