import { getDb } from '../config/db.js';
import {
  getWhatsAppQrStatus,
  hasWhatsAppQrSession,
  sendWhatsAppQrMessage,
} from './whatsappQr.js';

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '');
}

function logWhatsApp(recipient, subject, text, status) {
  try {
    const db = getDb();
    db.prepare(
      'INSERT INTO email_logs (channel, recipient, subject, body_preview, status) VALUES (?, ?, ?, ?, ?)'
    ).run('whatsapp', recipient, subject, String(text || '').slice(0, 400), status);
  } catch (err) {
    console.error('[whatsapp] Failed to persist log:', err.message);
  }
}

export function buildAdminWhatsAppUrl(adminPhone, message) {
  const digits = normalizePhoneDigits(adminPhone);
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export async function sendAdminWhatsAppNotification({ adminPhone, callmebotKey: configuredCallmebotKey, subject, message }) {
  const targetPhones = String(adminPhone || process.env.ADMIN_WHATSAPP_TO || '')
    .split(',')
    .map(normalizePhoneDigits)
    .filter(Boolean);
  if (targetPhones.length === 0) {
    return { sent: false, status: 'Skipped (No admin WhatsApp number)', waUrl: '' };
  }

  const waUrl = buildAdminWhatsAppUrl(targetPhones[0], message);
  const metaToken = (process.env.WHATSAPP_CLOUD_TOKEN || '').trim();
  const metaPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const callmebotKey = (configuredCallmebotKey || process.env.CALLMEBOT_APIKEY || '').trim();
  const webhookUrl = (process.env.WHATSAPP_WEBHOOK_URL || '').trim();
  const deliveryStatuses = [];

  const qrStatus = getWhatsAppQrStatus();
  if (qrStatus.status === 'CONNECTED') {
    const qrResult = await sendWhatsAppQrMessage({
      recipients: targetPhones,
      subject,
      message,
    });
    return { ...qrResult, waUrl };
  }

  if (hasWhatsAppQrSession()) {
    const qrResult = await sendWhatsAppQrMessage({
      recipients: targetPhones,
      subject,
      message,
    });
    return { ...qrResult, waUrl };
  }

  for (const targetPhone of targetPhones) {
    if (metaToken && metaPhoneId) {
      try {
        const res = await fetch(`https://graph.facebook.com/v21.0/${metaPhoneId}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${metaToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: targetPhone,
            type: 'text',
            text: { body: message },
          }),
        });
        if (!res.ok) {
          const errBody = await res.text();
          throw new Error(`Meta API ${res.status}: ${errBody.slice(0, 120)}`);
        }
        logWhatsApp(`+${targetPhone}`, subject, message, 'Sent (WhatsApp Cloud API)');
        deliveryStatuses.push('Sent (WhatsApp Cloud API)');
      } catch (err) {
        const status = `Failed (${err.message})`;
        logWhatsApp(`+${targetPhone}`, subject, message, status);
        deliveryStatuses.push(status);
      }
      continue;
    }

    if (callmebotKey) {
      try {
        const url =
          `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(`+${targetPhone}`)}` +
          `&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(callmebotKey)}`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`CallMeBot ${res.status}`);
        }
        logWhatsApp(`+${targetPhone}`, subject, message, 'Sent (CallMeBot)');
        deliveryStatuses.push('Sent (CallMeBot)');
      } catch (err) {
        const status = `Failed (${err.message})`;
        logWhatsApp(`+${targetPhone}`, subject, message, status);
        deliveryStatuses.push(status);
      }
      continue;
    }

    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: `+${targetPhone}`, subject, message }),
        });
        if (!res.ok) throw new Error(`Webhook ${res.status}`);
        logWhatsApp(`+${targetPhone}`, subject, message, 'Sent (Webhook)');
        deliveryStatuses.push('Sent (Webhook)');
      } catch (err) {
        const status = `Failed (${err.message})`;
        logWhatsApp(`+${targetPhone}`, subject, message, status);
        deliveryStatuses.push(status);
      }
      continue;
    }

    const status = 'Logged locally (WhatsApp API not configured — wa.me link ready)';
    logWhatsApp(`+${targetPhone}`, subject, message, status);
    deliveryStatuses.push(status);
  }

  return {
    sent: deliveryStatuses.every((status) => status.startsWith('Sent')),
    status: deliveryStatuses.join('; '),
    waUrl,
  };
}

