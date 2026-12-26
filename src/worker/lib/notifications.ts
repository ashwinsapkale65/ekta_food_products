import type { WorkerBindings } from '../types';
import { logJson } from './security';

export interface NotificationConfig {
  callmebotPhone: string;
  callmebotApiKey: string;
  telegramBotToken: string;
  telegramChatId: string;
  metaToken: string;
  metaPhoneNumberId: string;
}

function normalizePhoneDigits(raw: string): string {
  const d = raw.replace(/\D/g, '');
  if (!d) return '';
  if (d.length === 10) return `91${d}`;
  return d;
}

export async function loadNotificationConfig(env: WorkerBindings): Promise<NotificationConfig> {
  const rows = await env.DB.prepare(
    `SELECT key, value FROM private_settings
     WHERE key IN ('callmebot_phone', 'callmebot_api_key', 'telegram_bot_token', 'telegram_chat_id')`
  )
    .all<{ key: string; value: string }>()
    .catch(() => ({ results: [] as Array<{ key: string; value: string }> }));

  const map = new Map(rows.results.map((r) => [r.key, r.value.trim()]));
  const storeWa = await env.DB.prepare(
    "SELECT setting_value_json FROM website_settings WHERE setting_key = 'whatsapp'"
  )
    .first<{ setting_value_json: string }>()
    .catch(() => null);

  let fallbackWa = '';
  if (storeWa?.setting_value_json) {
    try {
      fallbackWa = String(JSON.parse(storeWa.setting_value_json) || '');
    } catch {
      fallbackWa = '';
    }
  }

  return {
    callmebotPhone: normalizePhoneDigits(map.get('callmebot_phone') || fallbackWa),
    callmebotApiKey: map.get('callmebot_api_key') || env.CALLMEBOT_API_KEY || '',
    telegramBotToken: map.get('telegram_bot_token') || env.TELEGRAM_BOT_TOKEN || '',
    telegramChatId: map.get('telegram_chat_id') || env.TELEGRAM_CHAT_ID || '',
    metaToken: env.WHATSAPP_API_TOKEN || '',
    metaPhoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID || '',
  };
}

export function formatOrderAlertMessage(params: {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: string;
  totalPaise: number;
  items: Array<{ name: string; variant: string; qty: number }>;
  siteUrl: string;
}): string {
  const lines = [
    `NEW ORDER — ${params.orderNumber}`,
    `Customer: ${params.customerName}`,
    `Phone: ${params.customerPhone}`,
    `Items:`,
    ...params.items.map((it) => `• ${it.name} (${it.variant}) × ${it.qty}`),
    `Total: ₹${(params.totalPaise / 100).toFixed(2)} (${params.paymentMethod.toUpperCase()})`,
    `Address: ${params.address}, ${params.city}, ${params.state} - ${params.pincode}`,
    `Note: Min. 1.5 hrs delivery window shown to customer.`,
    `Admin: ${params.siteUrl.replace(/\/$/, '')}/admin`,
  ];
  return lines.join('\n');
}

export interface DispatchResult {
  channel: 'callmebot_whatsapp' | 'telegram' | 'meta_whatsapp';
  ok: boolean;
  detail?: string;
}

export async function dispatchOwnerAlert(
  env: WorkerBindings,
  message: string
): Promise<DispatchResult[]> {
  const cfg = await loadNotificationConfig(env);
  const results: DispatchResult[] = [];

  // 1. Free Automatic WhatsApp via CallMeBot (personal alert to owner's WhatsApp)
  if (cfg.callmebotPhone && cfg.callmebotApiKey) {
    try {
      const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(
        cfg.callmebotPhone
      )}&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(cfg.callmebotApiKey)}`;
      const res = await fetch(url, { method: 'GET' });
      const text = await res.text().catch(() => '');
      const ok = res.ok && !/error|invalid|not allowed/i.test(text);
      results.push({ channel: 'callmebot_whatsapp', ok, detail: ok ? 'Sent to WhatsApp' : text.slice(0, 140) || `HTTP ${res.status}` });
    } catch (err) {
      results.push({ channel: 'callmebot_whatsapp', ok: false, detail: err instanceof Error ? err.message : 'Network error' });
    }
  }

  // 2. Official Free Forever Telegram Bot Alert (unlimited instant phone notification)
  if (cfg.telegramBotToken && cfg.telegramChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: cfg.telegramChatId, text: message }),
      });
      const ok = res.ok;
      results.push({ channel: 'telegram', ok, detail: ok ? 'Sent to Telegram' : `HTTP ${res.status}` });
    } catch (err) {
      results.push({ channel: 'telegram', ok: false, detail: err instanceof Error ? err.message : 'Network error' });
    }
  }

  // 3. Optional Meta WhatsApp Business Cloud API (if configured later)
  if (cfg.metaToken && cfg.metaPhoneNumberId && cfg.callmebotPhone) {
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${cfg.metaPhoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.metaToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: cfg.callmebotPhone,
          type: 'text',
          text: { body: message },
        }),
      });
      results.push({ channel: 'meta_whatsapp', ok: res.ok, detail: res.ok ? 'Sent via Meta API' : `HTTP ${res.status}` });
    } catch (err) {
      results.push({ channel: 'meta_whatsapp', ok: false, detail: err instanceof Error ? err.message : 'Network error' });
    }
  }

  if (results.length > 0) {
    logJson('info', 'owner_order_alert_dispatched', { results });
  }
  return results;
}
