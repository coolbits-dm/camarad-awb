import { send as sendDiscordMessage } from '../clients/discordClient.js';
import { send as sendTelegramMessage } from '../clients/telegramClient.js';
import { info as logInfo, warn as logWarn } from './logService.js';
import { incrementCounter } from './metricsService.js';

const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK || null;
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN || null;
const TELEGRAM_CHAT = process.env.TELEGRAM_CHAT || null;

function dispatch(channel, action, context) {
  action()
    .then(() => {
      incrementCounter('notifications_sent');
      logInfo('notification.success', {
        eventType: context.eventType || null,
        requestId: context.requestId || null,
        metadata: { channel }
      });
    })
    .catch((error) => {
      incrementCounter('notification_failures');
      logWarn('notification.failure', {
        eventType: context.eventType || null,
        requestId: context.requestId || null,
        metadata: { channel, error: error?.message }
      });
    });
}

export function notify(message, context = {}) {
  logInfo('notification.dispatch', {
    eventType: context.eventType || null,
    requestId: context.requestId || null,
    metadata: { message }
  });

  if (DISCORD_WEBHOOK) {
    dispatch('discord', () => sendDiscordMessage(DISCORD_WEBHOOK, message), context);
  }

  if (TELEGRAM_TOKEN && TELEGRAM_CHAT) {
    dispatch('telegram', () => sendTelegramMessage(TELEGRAM_TOKEN, TELEGRAM_CHAT, message), context);
  }
}

export function notifyServiceOnline() {
  notify('🟢 Camarad Billing service ONLINE – webhook ready', { eventType: 'service.online' });
}
