import assert from 'node:assert/strict';
import { send as sendDiscord, resetDiscordMetrics, metrics as discordMetrics } from '../clients/discordClient.js';
import { send as sendTelegram, resetTelegramMetrics, metrics as telegramMetrics } from '../clients/telegramClient.js';

const originalFetch = global.fetch;

async function testDiscordRetrySuccess() {
  resetDiscordMetrics();
  let attempts = 0;

  global.fetch = async () => {
    attempts += 1;
    if (attempts < 3) {
      throw new Error('discord temporary failure');
    }
    return { ok: true, status: 204 };
  };

  await sendDiscord('https://discord.test/webhook', 'hello');
  assert.equal(attempts, 3, 'discord client should retry 3 times');
  assert.equal(discordMetrics.failure, 0);
  assert.equal(discordMetrics.success, 1);
}

async function testTelegramFailureBubbles() {
  resetTelegramMetrics();
  let attempts = 0;

  global.fetch = async () => {
    attempts += 1;
    throw new Error('telegram network down');
  };

  await assert.rejects(() => sendTelegram('token', 'chat', 'hey'), (err) => {
    assert.equal(err.target, 'telegram.send');
    assert.equal(attempts, 3, 'telegram client should attempt three times');
    return true;
  });

  assert.equal(telegramMetrics.failure, 1);
  assert.equal(telegramMetrics.success, 0);
}

await testDiscordRetrySuccess();
await testTelegramFailureBubbles();

global.fetch = originalFetch;
