import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  WAMessageStatus,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import QRCode from 'qrcode';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSION_DIR = path.resolve(__dirname, '../data/whatsapp-session');

let socket = null;
let status = 'DISCONNECTED';
let qr = '';
let connectedUser = '';
let sessionPaired = false;
let lastError = '';
let reconnectTimer = null;
let manualDisconnect = false;
let messageStatuses = new Map();
let messageStatusWaiters = new Map();

function trackMessageStatusUpdates(updates) {
  for (const { key, update } of updates) {
    const messageId = key?.id;
    const messageStatus = update?.status;
    if (!messageId || typeof messageStatus !== 'number') continue;

    messageStatuses.set(messageId, messageStatus);
    const resolve = messageStatusWaiters.get(messageId);
    if (resolve && messageStatus >= WAMessageStatus.DELIVERY_ACK) {
      messageStatusWaiters.delete(messageId);
      resolve('Delivered (WhatsApp delivery receipt)');
    }
  }
}

function waitForMessageDelivery(messageId, timeoutMs = 10000) {
  const knownStatus = messageStatuses.get(messageId);
  if (knownStatus >= WAMessageStatus.DELIVERY_ACK) {
    return Promise.resolve('Delivered (WhatsApp delivery receipt)');
  }

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      messageStatusWaiters.delete(messageId);
      const currentStatus = messageStatuses.get(messageId);
      resolve(
        currentStatus >= WAMessageStatus.SERVER_ACK
          ? 'Accepted by WhatsApp server; delivery receipt not received yet'
          : 'Sent by client; WhatsApp server acknowledgement not received'
      );
    }, timeoutMs);

    messageStatusWaiters.set(messageId, (status) => {
      clearTimeout(timeout);
      resolve(status);
    });
  });
}

function saveLog(recipient, subject, message, deliveryStatus) {
  try {
    getDb()
      .prepare(
        'INSERT INTO email_logs (channel, recipient, subject, body_preview, status) VALUES (?, ?, ?, ?, ?)'
      )
      .run('whatsapp', recipient, subject, String(message || '').slice(0, 400), deliveryStatus);
  } catch (error) {
    console.error('[whatsapp-qr] Failed to save notification log:', error.message);
  }
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function getConfiguredAdminNumbers() {
  try {
    const row = getDb()
      .prepare('SELECT contact_phone, donation_config_json FROM site_settings WHERE key = ?')
      .get('default');
    const config = row?.donation_config_json ? JSON.parse(row.donation_config_json) : {};
    return String(config.adminWhatsappNumbers || row?.contact_phone || '')
      .split(',')
      .map(normalizePhoneDigits)
      .filter(Boolean);
  } catch (error) {
    console.error('[whatsapp-qr] Could not read configured admin number:', error.message);
    return [];
  }
}

function getCredentialsPhone(credentials) {
  return normalizePhoneDigits(
    String(credentials?.me?.id || '')
      .split('@')[0]
      .split(':')[0]
  );
}

function clearMismatchedSession(credentials) {
  const linkedPhone = getCredentialsPhone(credentials);
  const configuredNumbers = getConfiguredAdminNumbers();
  if (!linkedPhone || configuredNumbers.length === 0 || configuredNumbers.includes(linkedPhone)) {
    return false;
  }

  if (socket) {
    socket.end(undefined);
    socket = null;
  }
  clearTimeout(reconnectTimer);
  fs.rmSync(SESSION_DIR, { recursive: true, force: true });
  status = 'DISCONNECTED';
  qr = '';
  connectedUser = '';
  sessionPaired = false;
  lastError = `Discarded saved WhatsApp session +${linkedPhone}; pairing QR will be generated for configured admin +${configuredNumbers[0]}.`;
  return true;
}

function formatDisplayPhone(rawJidOrDigits) {
  const digits = String(rawJidOrDigits || '')
    .split('@')[0]
    .split(':')[0]
    .replace(/\D/g, '')
    .replace(/^521(\d{10})$/, '52$1');
  return digits ? `+${digits}` : '';
}

export function getWhatsAppQrStatus() {
  const sender = formatDisplayPhone(socket?.user?.id);
  return {
    status,
    qr: status === 'QR_READY' ? qr : '',
    user: connectedUser,
    sender,
    lastError,
  };
}

export function hasWhatsAppQrSession() {
  return sessionPaired;
}

export async function restoreWhatsAppQrSession() {
  try {
    const credsPath = path.join(SESSION_DIR, 'creds.json');
    if (!fs.existsSync(credsPath)) return false;
    const credentials = JSON.parse(fs.readFileSync(credsPath, 'utf8'));
    if (!credentials?.me) return false;

    if (clearMismatchedSession(credentials)) return false;

    sessionPaired = true;
    await connectWhatsAppQr();
    return true;
  } catch (error) {
    lastError = error.message || 'Could not restore WhatsApp QR session.';
    console.error('[whatsapp-qr] Session restore failed:', lastError);
    return false;
  }
}

export async function connectWhatsAppQr() {
  manualDisconnect = false;
  if (status === 'CONNECTED' || status === 'CONNECTING' || status === 'QR_READY') {
    return getWhatsAppQrStatus();
  }

  status = 'CONNECTING';
  qr = '';
  lastError = '';

  try {
    const credentialsPath = path.join(SESSION_DIR, 'creds.json');
    if (fs.existsSync(credentialsPath)) {
      const savedCredentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
      if (savedCredentials?.me) {
        sessionPaired = true;
      }
    }

    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    sessionPaired = Boolean(state.creds?.me);
    let version;
    let versionTimeout;
    try {
      const versionInfo = await Promise.race([
        fetchLatestBaileysVersion(),
        new Promise((_, reject) => {
          versionTimeout = setTimeout(() => reject(new Error('Version lookup timed out')), 4000);
        }),
      ]);
      version = versionInfo?.version;
    } catch (error) {
      console.warn('[whatsapp-qr] Could not fetch the latest WhatsApp Web version:', error.message);
    } finally {
      clearTimeout(versionTimeout);
    }

    socket = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger: pino({ level: 'silent' }),
      printQRInTerminal: false,
      browser: Browsers.macOS('Desktop'),
      syncFullHistory: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
      qrTimeout: 60000,
    });

    messageStatuses = new Map();
    messageStatusWaiters = new Map();
    socket.ev.on('messages.update', trackMessageStatusUpdates);
    socket.ev.on('creds.update', saveCreds);
    socket.ev.on('connection.update', async ({ connection, lastDisconnect, qr: nextQr }) => {
      if (nextQr) {
        try {
          qr = await QRCode.toDataURL(nextQr);
          status = 'QR_READY';
        } catch (error) {
          status = 'DISCONNECTED';
          console.error('[whatsapp-qr] Failed to generate QR image:', error);
        }
      }

      if (connection === 'open') {
        console.info('[whatsapp-qr] WhatsApp connection opened.');
        status = 'CONNECTED';
        sessionPaired = true;
        lastError = '';
        qr = '';
        const formattedSender = formatDisplayPhone(socket?.user?.id);
        connectedUser = socket?.user?.name || formattedSender || 'WhatsApp linked';
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        const isRestartRequired = code === DisconnectReason.restartRequired || code === 515;
        const requiresQrPairing =
          code === DisconnectReason.loggedOut ||
          code === 401 ||
          /conflict/i.test(lastDisconnect?.error?.message || '');
        if (isRestartRequired) {
          sessionPaired = true;
        }
        lastError = isRestartRequired
          ? 'Pairing accepted; restarting WhatsApp connection...'
          : `WhatsApp disconnected${code ? ` (${code})` : ''}${lastDisconnect?.error?.message ? `: ${lastDisconnect.error.message}` : ''}`;
        console.info(
          `[whatsapp-qr] Connection closed (code=${code ?? 'unknown'}, paired=${sessionPaired}, manual=${manualDisconnect}): ${lastDisconnect?.error?.message || 'no reason supplied'}`
        );
        status = 'DISCONNECTED';
        qr = '';
        socket = null;
        if (requiresQrPairing) {
          connectedUser = '';
          sessionPaired = false;
          try {
            fs.rmSync(SESSION_DIR, { recursive: true, force: true });
            lastError = 'Previous WhatsApp link was revoked or conflicted. Select Connect WhatsApp to generate a fresh QR code.';
          } catch (error) {
            lastError += ` (Could not clear previous link: ${error.message})`;
          }
        }

        if (!manualDisconnect && !requiresQrPairing && (sessionPaired || isRestartRequired)) {
          clearTimeout(reconnectTimer);
          const delayMs = isRestartRequired ? 500 : 3000;
          console.info(`[whatsapp-qr] Scheduling reconnect in ${delayMs}ms after close code=${code ?? 'unknown'}.`);
          reconnectTimer = setTimeout(() => {
            console.info(`[whatsapp-qr] Restarting WhatsApp socket after close code=${code ?? 'unknown'}.`);
            connectWhatsAppQr().catch((error) => {
              console.error('[whatsapp-qr] Reconnect failed:', error);
            });
          }, delayMs);
        } else if (!sessionPaired && code === 408) {
          lastError = 'QR code expired before scanning. Click Connect WhatsApp to generate a fresh QR code.';
        }
      }
    });
  } catch (error) {
    status = 'DISCONNECTED';
    socket = null;
    throw error;
  }

  return getWhatsAppQrStatus();
}

export async function disconnectWhatsAppQr() {
  manualDisconnect = true;
  clearTimeout(reconnectTimer);
  const activeSocket = socket;
  socket = null;
  status = 'DISCONNECTED';
  qr = '';
  connectedUser = '';
  sessionPaired = false;
  lastError = '';

  if (activeSocket) {
    try {
      await activeSocket.logout();
    } catch (error) {
      console.warn('[whatsapp-qr] Logout did not complete cleanly:', error.message);
      activeSocket.end(undefined);
    }
  }

  return getWhatsAppQrStatus();
}

export async function sendWhatsAppQrMessage({ recipients, subject, message }) {
  if (status !== 'CONNECTED' || !socket) {
    const deliveryStatus = 'Failed (WhatsApp QR session is not connected)';
    for (const recipient of recipients) {
      const digits = String(recipient || '').replace(/\D/g, '');
      if (digits) saveLog(`+${digits}`, subject, message, deliveryStatus);
    }
    return { sent: false, status: deliveryStatus };
  }

  const deliveryStatuses = [];
  for (const recipient of recipients) {
    const digits = String(recipient || '').replace(/\D/g, '');
    if (!digits) continue;

    try {
      const matches = await socket.onWhatsApp(digits);
      const match = matches?.find((item) => item.exists);
      if (!match?.jid) {
        throw new Error('Configured recipient is not registered on WhatsApp');
      }
      const jid = match.jid;
      const sentMessage = await socket.sendMessage(jid, { text: message });
      const deliveryStatus = await waitForMessageDelivery(sentMessage.key.id);
      saveLog(`+${digits}`, subject, message, deliveryStatus);
      deliveryStatuses.push(deliveryStatus);
    } catch (error) {
      const deliveryStatus = `Failed (WhatsApp QR: ${error.message})`;
      saveLog(`+${digits}`, subject, message, deliveryStatus);
      deliveryStatuses.push(deliveryStatus);
    }
  }

  return {
    sent: deliveryStatuses.length > 0 && deliveryStatuses.every((item) => item.startsWith('Delivered')),
    status: deliveryStatuses.join('; ') || 'Skipped (No valid WhatsApp recipients)',
  };
}