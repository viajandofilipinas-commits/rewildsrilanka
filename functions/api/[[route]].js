import { Hono } from 'hono';
import { handle } from 'hono/cloudflare-pages';
import crypto from 'node:crypto';
import {
  cleanText,
  createAuthToken,
  csvSafeCell,
  hashPassword,
  isValidEmail,
  isValidPhone,
  mapApplication,
  mapDonation,
  mapGalleryItem,
  mapProject,
  mapProspect,
  mapSettings,
  mapVolunteer,
  md5Upper,
  normalizePhoneDigits,
  verifyAuthToken,
  verifyPassword,
} from '../../cloudflare/helpers.js';

const app = new Hono().basePath('/api');

app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

function toNullableId(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function makeSlug(name) {
  return String(name || 'section')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function logChannel(db, channel, recipient, subject, text, status) {
  try {
    await db
      .prepare(
        'INSERT INTO email_logs (channel, recipient, subject, body_preview, status) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(channel, recipient, subject, String(text || '').slice(0, 400), status)
      .run();
  } catch (err) {
    console.error('[logChannel]', err.message);
  }
}

async function sendWhatsApp(env, adminPhonesInput, subject, message, callmebotOverride = '') {
  const rawList = String(adminPhonesInput || '');
  const phones = rawList
    .split(',')
    .map((p) => normalizePhoneDigits(p))
    .filter(Boolean);
  if (phones.length === 0) {
    await logChannel(
      env.DB,
      'whatsapp',
      'not configured',
      subject,
      message,
      'Skipped (WhatsApp Alert Recipient Number(s) is empty)'
    );
    return { waUrl: '' };
  }

  const primaryPhone = phones[0];
  const waUrl = `https://wa.me/${primaryPhone}?text=${encodeURIComponent(message)}`;
  const qrApiBase = (env.WHATSAPP_QR_API_URL || '').trim().replace(/\/$/, '');
  const callmebotKey = (callmebotOverride || env.CALLMEBOT_APIKEY || '').trim();

  // 1. Forward to Railway WhatsApp QR service if configured
  if (qrApiBase && env.AUTH_SECRET) {
    try {
      const token = createAuthToken(
        { id: 1, email: env.ADMIN_EMAIL || 'admin@rewildsrilanka.org', role: 'admin' },
        env.AUTH_SECRET
      );
      const res = await fetch(`${qrApiBase}/api/admin/whatsapp/send`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipients: phones.map((p) => `+${p}`),
          subject,
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      const deliveryStatus = res.ok
        ? data.status || 'Sent via Railway WhatsApp QR'
        : `Failed (Railway QR ${res.status}: ${data.error || 'error'})`;
      await logChannel(env.DB, 'whatsapp', phones.map((p) => `+${p}`).join(', '), subject, message, deliveryStatus);
      if (res.ok) return { waUrl };
    } catch (err) {
      await logChannel(env.DB, 'whatsapp', phones.map((p) => `+${p}`).join(', '), subject, message, `Failed (Railway QR: ${err.message})`);
    }
  }

  for (const targetPhone of phones) {
    if (env.WHATSAPP_CLOUD_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID) {
      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${env.WHATSAPP_CLOUD_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: targetPhone,
              type: 'text',
              text: { body: message },
            }),
          }
        );
        await logChannel(
          env.DB,
          'whatsapp',
          `+${targetPhone}`,
          subject,
          message,
          res.ok ? 'Sent (WhatsApp Cloud API)' : `Failed (${res.status})`
        );
        continue;
      } catch (err) {
        await logChannel(env.DB, 'whatsapp', `+${targetPhone}`, subject, message, `Failed (${err.message})`);
        continue;
      }
    }

    if (callmebotKey) {
      try {
        const url =
          `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(`+${targetPhone}`)}` +
          `&text=${encodeURIComponent(message)}&apikey=${encodeURIComponent(callmebotKey)}`;
        const res = await fetch(url);
        await logChannel(
          env.DB,
          'whatsapp',
          `+${targetPhone}`,
          subject,
          message,
          res.ok ? 'Sent (CallMeBot)' : `Failed (${res.status})`
        );
        continue;
      } catch (err) {
        await logChannel(env.DB, 'whatsapp', `+${targetPhone}`, subject, message, `Failed (${err.message})`);
        continue;
      }
    }

    await logChannel(
      env.DB,
      'whatsapp',
      `+${targetPhone}`,
      subject,
      message,
      'Logged locally (WhatsApp API not configured — wa.me link ready)'
    );
  }
  return { waUrl };
}

async function sendEmail(env, to, subject, text) {
  if (!to) return;
  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.SMTP_FROM || 'Rewild Sri Lanka <noreply@rewildsrilanka.org>',
          to: [to],
          subject,
          text,
        }),
      });
      await logChannel(
        env.DB,
        'email',
        to,
        subject,
        text,
        res.ok ? 'Sent (Resend)' : `Failed (${res.status})`
      );
      return;
    } catch (err) {
      await logChannel(env.DB, 'email', to, subject, text, `Failed (${err.message})`);
      return;
    }
  }
  await logChannel(env.DB, 'email', to, subject, text, 'Logged locally (Email API not configured)');
}

async function ensureAdminSeed(env) {
  const email = (env.ADMIN_EMAIL || 'admin@rewildsrilanka.org').toLowerCase();
  const existing = await env.DB.prepare('SELECT id FROM admin_users WHERE email = ?').bind(email).first();
  if (!existing) {
    const pass = env.ADMIN_PASSWORD || 'RewildAdmin2026!';
    const name = env.ADMIN_NAME || 'Camp Administrator';
    await env.DB.prepare(
      'INSERT INTO admin_users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    )
      .bind(name, email, hashPassword(pass), 'admin')
      .run();
  }
}

async function requireAdmin(c, next) {
  const authHeader = c.req.header('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const payload = verifyAuthToken(token, c.env.AUTH_SECRET);
  if (!payload) return c.json({ error: 'Authentication required.' }, 401);

  const admin = await c.env.DB.prepare('SELECT id, name, email, role FROM admin_users WHERE id = ?')
    .bind(Number(payload.sub))
    .first();
  if (!admin) return c.json({ error: 'Invalid administrator session.' }, 401);

  c.set('admin', {
    id: String(admin.id),
    name: admin.name,
    email: admin.email,
    role: admin.role,
  });
  return next();
}

// Health
app.get('/health', (c) =>
  c.json({ ok: true, service: 'rewildsrilanka-api', database: 'cloudflare-d1' })
);

// Media reader (supports D1-stored compressed images and optional R2 bucket)
app.get('/media/:key', async (c) => {
  const key = c.req.param('key');
  if (key.startsWith('d1-')) {
    const id = Number(key.slice(3));
    if (!Number.isFinite(id) || id <= 0) return c.json({ error: 'Invalid media ID.' }, 400);
    const row = await c.env.DB.prepare(
      'SELECT mime_type, data_base64 FROM media_assets WHERE id = ?'
    )
      .bind(id)
      .first();
    if (!row) return c.json({ error: 'File not found.' }, 404);
    const bytes = Buffer.from(row.data_base64, 'base64');
    return new Response(bytes, {
      headers: {
        'Content-Type': row.mime_type || 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  if (!c.env.MEDIA_BUCKET) return c.json({ error: 'R2 not configured.' }, 404);
  const obj = await c.env.MEDIA_BUCKET.get(key);
  if (!obj) return c.json({ error: 'File not found.' }, 404);
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  return new Response(obj.body, { headers });
});

// Auth
app.post('/auth/login', async (c) => {
  await ensureAdminSeed(c.env);
  const body = await c.req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!email || !password) return c.json({ error: 'Email and password are required.' }, 400);

  const admin = await c.env.DB.prepare('SELECT * FROM admin_users WHERE email = ?').bind(email).first();
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return c.json({ error: 'Invalid email or password.' }, 401);
  }
  const token = createAuthToken(admin, c.env.AUTH_SECRET);
  return c.json({
    token,
    admin: { id: String(admin.id), name: admin.name, email: admin.email, role: admin.role },
  });
});

app.get('/auth/me', requireAdmin, (c) => c.json({ admin: c.get('admin') }));

// Public routes
app.get('/public/overview', async (c) => {
  const [projRes, galRes, settingsRow, volTotals] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY id ASC').all(),
    c.env.DB.prepare('SELECT * FROM gallery_items WHERE is_published = 1 ORDER BY id DESC').all(),
    c.env.DB.prepare("SELECT * FROM site_settings WHERE key = 'default'").first(),
    c.env.DB.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(hours_logged), 0) AS hours FROM volunteers').first(),
  ]);

  const projects = (projRes.results || []).map(mapProject);
  const gallery = (galRes.results || []).map(mapGalleryItem);
  const settings = mapSettings(settingsRow);
  const treesPlanted = projects.reduce((sum, p) => sum + (p.treesPlanted || 0), 0);
  const activeProjects = projects.filter((p) => ['Active', 'In Progress'].includes(p.status)).length;
  const projectVolunteers = projects.reduce((sum, p) => sum + (p.volunteersCount || 0), 0);

  return c.json({
    projects,
    gallery,
    settings,
    impact: {
      treesPlanted,
      activeProjects,
      volunteersInvolved: Math.max(projectVolunteers, volTotals?.cnt || 0),
      volunteerHours: volTotals?.hours || 0,
      restoredArea: settings.restoredAreasNote || '27.2 ha',
    },
  });
});

app.get('/public/projects', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY id ASC').all();
  return c.json({ projects: (res.results || []).map(mapProject) });
});

app.get('/public/projects/:slug', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM projects WHERE slug = ? AND is_published = 1')
    .bind(c.req.param('slug').toLowerCase())
    .first();
  if (!row) return c.json({ error: 'Project not found.' }, 404);
  return c.json({ project: mapProject(row) });
});

app.post('/public/applications', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const fullName = cleanText(body.fullName, 140);
  const email = cleanText(body.email, 160).toLowerCase();
  const phone = cleanText(body.phone, 40);
  const country = cleanText(body.country, 100);
  const applicationType = cleanText(body.applicationType || 'Individual', 60);
  const isGroup = applicationType !== 'Individual';
  const groupName = cleanText(body.groupName, 160);
  const participantsCount = Math.max(1, Math.min(500, Number(body.participantsCount) || 1));

  if (!fullName || !email || !phone || !country) {
    return c.json({ error: 'Full name, email, phone / WhatsApp, and country are required.' }, 400);
  }
  if (!isValidEmail(email)) return c.json({ error: 'Please provide a valid email address.' }, 400);
  if (!isValidPhone(phone)) return c.json({ error: 'Please provide a valid phone or WhatsApp number.' }, 400);
  if (isGroup && !groupName) {
    return c.json({ error: 'Group, school, or organization name is required for group applications.' }, 400);
  }

  const info = await c.env.DB.prepare(
    `INSERT INTO volunteer_applications (
      full_name, email, phone, country, application_type, group_name,
      participants_count, contact_person, additional_info, arrival_date,
      duration, experience, motivation, comments, preferred_project_id, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`
  )
    .bind(
      fullName,
      email,
      phone,
      country,
      applicationType,
      groupName,
      participantsCount,
      cleanText(body.contactPerson, 140),
      cleanText(body.additionalInfo, 1200),
      cleanText(body.arrivalDate, 40),
      cleanText(body.duration || '2 weeks', 60),
      cleanText(body.experience, 1200),
      cleanText(body.motivation, 1500),
      cleanText(body.comments, 1200),
      toNullableId(body.preferredProject)
    )
    .run();

  const row = await c.env.DB.prepare(
    `SELECT va.*, p.name AS project_name, p.slug AS project_slug
     FROM volunteer_applications va
     LEFT JOIN projects p ON va.preferred_project_id = p.id
     WHERE va.id = ?`
  )
    .bind(info.meta.last_row_id)
    .first();
  const application = mapApplication(row);

  await sendEmail(
    c.env,
    application.email,
    `Rewild Sri Lanka — Application Received (#${application._id})`,
    `Hello ${application.fullName}, your ${application.applicationType} application (#${application._id}) has been received with status "${application.status}".`
  );

  const settingsRow = await c.env.DB.prepare("SELECT contact_phone, donation_config_json FROM site_settings WHERE key = 'default'").first();
  const dc = mapSettings(settingsRow).donationConfig || {};
  const wa = await sendWhatsApp(
    c.env,
    dc.adminWhatsappNumbers,
    `Volunteer Application #${application._id}`,
    `New Volunteer Application (#${application._id}) — Rewild Sri Lanka\nName: ${application.fullName}\nType: ${application.applicationType} (${application.participantsCount})\nCountry: ${application.country}\nPhone: ${application.phone} | Email: ${application.email}`,
    dc.callmebotApiKey || ''
  );

  return c.json(
    {
      application,
      message: 'Your volunteer application has been recorded for review by our camp team.',
    },
    201
  );
});

app.get('/public/applications/status', async (c) => {
  const numericId = Number(String(c.req.query('id') || '').replace('#', '').trim());
  const email = String(c.req.query('email') || '').trim().toLowerCase();
  if (!Number.isFinite(numericId) || numericId <= 0 || !isValidEmail(email)) {
    return c.json({ error: 'Please enter a valid numeric reference ID and matching email address.' }, 400);
  }
  const row = await c.env.DB.prepare(
    `SELECT va.*, p.name AS project_name
     FROM volunteer_applications va
     LEFT JOIN projects p ON va.preferred_project_id = p.id
     WHERE va.id = ? AND lower(va.email) = ?`
  )
    .bind(numericId, email)
    .first();
  if (!row) return c.json({ error: 'No volunteer application found matching that reference ID and email.' }, 404);

  return c.json({
    application: {
      id: String(row.id),
      fullName: row.full_name,
      applicationType: row.application_type,
      groupName: row.group_name,
      participantsCount: row.participants_count,
      arrivalDate: row.arrival_date,
      duration: row.duration,
      preferredProject: row.project_name || 'Camp Coordinator Choice',
      status: row.status,
      adminNotes: row.admin_notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
  });
});

app.post('/public/prospects', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const name = cleanText(body.name, 140);
  const email = cleanText(body.email, 160).toLowerCase();
  if (!name || !isValidEmail(email)) {
    return c.json({ error: 'Name and a valid email address are required.' }, 400);
  }

  const info = await c.env.DB.prepare(
    `INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status)
     VALUES (?, ?, ?, ?, ?, ?, 'Website Form', 'New')`
  )
    .bind(
      name,
      email,
      cleanText(body.phone, 40),
      cleanText(body.organization, 160),
      cleanText(body.interestArea || 'General Inquiry', 60),
      cleanText(body.message, 1500)
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM prospects WHERE id = ?')
    .bind(info.meta.last_row_id)
    .first();
  const prospect = mapProspect(row);
  const settingsRow = await c.env.DB.prepare("SELECT contact_phone, donation_config_json FROM site_settings WHERE key = 'default'").first();
  const dc = mapSettings(settingsRow).donationConfig || {};
  const wa = await sendWhatsApp(
    c.env,
    dc.adminWhatsappNumbers,
    `Visit / Inquiry (${prospect.interestArea})`,
    `New Camp Inquiry — Rewild Sri Lanka\nName: ${prospect.name}\nInterest: ${prospect.interestArea}\nEmail: ${prospect.email}\nMessage: ${prospect.message || '—'}`,
    dc.callmebotApiKey || ''
  );
  return c.json(
    {
      prospect,
      whatsappNotifyUrl: wa.waUrl,
      message: 'Thank you for reaching out. Our team has received your inquiry.',
    },
    201
  );
});

// PayHere & public donation methods config
app.get('/public/donations/config', async (c) => {
  const settingsRow = await c.env.DB.prepare("SELECT donation_config_json FROM site_settings WHERE key = 'default'").first();
  const dc = mapSettings(settingsRow).donationConfig || {};
  const merchantId = (dc.payhereMerchantId || c.env.PAYHERE_MERCHANT_ID || '').trim();
  const merchantSecret = (dc.payhereMerchantSecret || c.env.PAYHERE_MERCHANT_SECRET || '').trim();
  const configured = Boolean(merchantId && merchantSecret);
  const sandbox = dc.payhereSandbox !== undefined
    ? Boolean(dc.payhereSandbox)
    : String(c.env.PAYHERE_SANDBOX || 'true').toLowerCase() !== 'false';

  return c.json({
    provider: 'PayHere (Sri Lanka)',
    configured,
    mode: sandbox ? 'sandbox' : 'live',
    supportedCurrencies: ['USD', 'LKR'],
    methods: {
      onlineEnabled: dc.onlineEnabled !== false,
      paypalEnabled: Boolean(dc.paypalEnabled && (dc.paypalMeUrl || dc.paypalEmail)),
      paypalMeUrl: dc.paypalMeUrl || '',
      paypalEmail: dc.paypalEmail || '',
      bankEnabled: Boolean(dc.bankEnabled && (dc.bankAccountNumber || dc.bankName)),
      bankName: dc.bankName || '',
      bankAccountName: dc.bankAccountName || '',
      bankAccountNumber: dc.bankAccountNumber || '',
      bankBranch: dc.bankBranch || '',
      bankSwiftCode: dc.bankSwiftCode || '',
      bankInstructions: dc.bankInstructions || '',
      bmacEnabled: dc.bmacEnabled !== false,
      bmacUrl: dc.bmacUrl || 'https://buymeacoffee.com/rainforestprotectors',
    },
  });
});

app.post('/public/donations/checkout', async (c) => {
  const settingsRow = await c.env.DB.prepare("SELECT contact_phone, donation_config_json FROM site_settings WHERE key = 'default'").first();
  const dc = mapSettings(settingsRow).donationConfig || {};
  const merchantId = (dc.payhereMerchantId || c.env.PAYHERE_MERCHANT_ID || '').trim();
  const merchantSecret = (dc.payhereMerchantSecret || c.env.PAYHERE_MERCHANT_SECRET || '').trim();
  if (!merchantId || !merchantSecret) {
    return c.json(
      { error: 'Online card checkout is not active yet.' },
      503
    );
  }
  const b = await c.req.json().catch(() => ({}));
  const donorName = cleanText(b.donorName, 140);
  const donorEmail = cleanText(b.donorEmail, 160).toLowerCase();
  const currency = b.currency === 'LKR' ? 'LKR' : 'USD';
  const amount = Number(b.amount);
  const purpose = cleanText(b.purpose || 'Mountain Reforestation Support', 160);
  const minAmount = currency === 'LKR' ? 500 : 5;

  if (!donorName || !isValidEmail(donorEmail)) return c.json({ error: 'Donor name and valid email are required.' }, 400);
  if (!Number.isFinite(amount) || amount < minAmount) {
    return c.json({ error: `Minimum contribution is ${currency} ${minAmount}.` }, 400);
  }

  const orderId = `RSL-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
  await c.env.DB.prepare(
    `INSERT INTO donations (
      donor_name, donor_email, amount, currency, frequency, purpose,
      project_ref_id, status, payment_reference, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending Verification', ?, 'Awaiting PayHere confirmation')`
  )
    .bind(
      donorName,
      donorEmail,
      Number(amount.toFixed(2)),
      currency,
      b.frequency === 'Monthly' ? 'Monthly' : 'One-Time',
      purpose,
      toNullableId(b.projectRef),
      orderId
    )
    .run();

  await sendWhatsApp(
    c.env,
    dc.adminWhatsappNumbers,
    `New Donation (${orderId})`,
    `New Donation Started — Rewild Sri Lanka\nDonor: ${donorName}\nAmount: ${currency} ${Number(amount).toFixed(2)}\nPurpose: ${purpose}\nStatus: Pending PayHere verification\nReference: ${orderId}`,
    dc.callmebotApiKey || ''
  );

  const origin = String(b.returnOrigin || new URL(c.req.url).origin).replace(/\/$/, '');
  const sandbox = String(c.env.PAYHERE_SANDBOX || 'true').toLowerCase() !== 'false';
  const [firstName, ...rest] = donorName.split(/\s+/);
  const hash = md5Upper(
    `${merchantId}${orderId}${amount.toFixed(2)}${currency}${md5Upper(merchantSecret)}`
  );

  return c.json(
    {
      orderId,
      checkoutUrl: sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout',
      fields: {
        merchant_id: merchantId,
        return_url: `${origin}/#/donate/return?order_id=${encodeURIComponent(orderId)}`,
        cancel_url: `${origin}/#/donate/return?order_id=${encodeURIComponent(orderId)}&cancelled=1`,
        notify_url: `${origin}/api/public/donations/payhere/notify`,
        order_id: orderId,
        items: purpose,
        currency,
        amount: amount.toFixed(2),
        first_name: firstName,
        last_name: rest.join(' ') || 'Supporter',
        email: donorEmail,
        phone: cleanText(b.phone || '0770000000', 40),
        address: 'Sri Lanka',
        city: 'Kandy',
        country: 'Sri Lanka',
        hash,
      },
    },
    201
  );
});

app.post('/public/donations/payhere/notify', async (c) => {
  const settingsRow = await c.env.DB.prepare("SELECT donation_config_json FROM site_settings WHERE key = 'default'").first();
  const dc = mapSettings(settingsRow).donationConfig || {};
  const merchantSecret = (dc.payhereMerchantSecret || c.env.PAYHERE_MERCHANT_SECRET || '').trim();
  if (!merchantSecret) return c.text('Gateway not configured', 503);
  const form = await c.req.parseBody();
  const { merchant_id, order_id, payment_id, payhere_amount, payhere_currency, status_code, md5sig } = form;
  const localSig = md5Upper(
    `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${md5Upper(merchantSecret)}`
  );
  const a = Buffer.from(localSig);
  const b = Buffer.from(String(md5sig || '').toUpperCase());
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return c.text('Invalid signature', 400);
  }
  const row = await c.env.DB.prepare('SELECT * FROM donations WHERE payment_reference = ?')
    .bind(String(order_id))
    .first();
  if (!row) return c.text('Order not found', 404);

  const code = String(status_code);
  const nextStatus = code === '2' ? 'Verified' : code === '0' ? 'Pending Verification' : 'Cancelled';
  await c.env.DB.prepare(
    "UPDATE donations SET status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(nextStatus, `PayHere payment_id=${payment_id || 'n/a'} status_code=${code}`, row.id)
    .run();

  if (nextStatus === 'Verified') {
    const settingsRow = await c.env.DB.prepare("SELECT contact_phone, donation_config_json FROM site_settings WHERE key = 'default'").first();
    const dc = mapSettings(settingsRow).donationConfig || {};
    await sendWhatsApp(
      c.env,
      dc.adminWhatsappNumbers,
      `Verified Donation (${order_id})`,
      `Verified Donation — ${row.donor_name}: ${row.currency} ${row.amount} (${order_id})`,
      dc.callmebotApiKey || ''
    );
  }
  return c.text('OK', 200);
});

app.get('/public/donations/status', async (c) => {
  const orderId = cleanText(c.req.query('orderId'), 80);
  if (!orderId) return c.json({ error: 'Order reference is required.' }, 400);
  const row = await c.env.DB.prepare('SELECT * FROM donations WHERE payment_reference = ?')
    .bind(orderId)
    .first();
  if (!row) return c.json({ error: 'Contribution record not found.' }, 404);
  return c.json({
    donation: {
      orderId: row.payment_reference,
      amount: row.amount,
      currency: row.currency,
      purpose: row.purpose,
      status: row.status,
      donatedAt: row.donated_at,
    },
  });
});

// Admin protected routes
app.use('/admin/*', requireAdmin);

app.get('/admin/dashboard', async (c) => {
  const [totApp, pendApp, appVol, actProj, donAgg, newPros, rApps, rPros, rProj] = await Promise.all([
    c.env.DB.prepare('SELECT COUNT(*) AS c FROM volunteer_applications').first(),
    c.env.DB.prepare("SELECT COUNT(*) AS c FROM volunteer_applications WHERE status IN ('New', 'Under Review')").first(),
    c.env.DB.prepare("SELECT COUNT(*) AS c FROM volunteers WHERE status IN ('Active', 'Scheduled', 'Completed')").first(),
    c.env.DB.prepare("SELECT COUNT(*) AS c FROM projects WHERE status IN ('Active', 'In Progress')").first(),
    c.env.DB.prepare("SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total FROM donations WHERE status != 'Cancelled'").first(),
    c.env.DB.prepare("SELECT COUNT(*) AS c FROM prospects WHERE status = 'New'").first(),
    c.env.DB.prepare('SELECT id, full_name, application_type, status, created_at FROM volunteer_applications ORDER BY id DESC LIMIT 4').all(),
    c.env.DB.prepare('SELECT id, name, interest_area, status, created_at FROM prospects ORDER BY id DESC LIMIT 3').all(),
    c.env.DB.prepare('SELECT id, name, status, progress, updated_at FROM projects ORDER BY updated_at DESC, id DESC LIMIT 3').all(),
  ]);

  const recentActivities = [
    ...(rApps.results || []).map((a) => ({
      id: `app-${a.id}`,
      kind: 'Application',
      title: `${a.full_name} (${a.application_type})`,
      detail: `Status: ${a.status}`,
      date: a.created_at,
    })),
    ...(rPros.results || []).map((p) => ({
      id: `pro-${p.id}`,
      kind: 'Prospect',
      title: p.name,
      detail: `${p.interest_area} · ${p.status}`,
      date: p.created_at,
    })),
    ...(rProj.results || []).map((pr) => ({
      id: `prj-${pr.id}`,
      kind: 'Project',
      title: pr.name,
      detail: `${pr.status} · ${pr.progress}%`,
      date: pr.updated_at,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  return c.json({
    stats: {
      totalApplications: totApp?.c || 0,
      pendingApplications: pendApp?.c || 0,
      approvedVolunteers: appVol?.c || 0,
      activeProjects: actProj?.c || 0,
      totalDonationsAmount: donAgg?.total || 0,
      donationsCount: donAgg?.cnt || 0,
      newProspects: newPros?.c || 0,
    },
    recentActivities,
  });
});

// Admin Applications
app.get('/admin/applications', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT va.*, p.name AS project_name, p.slug AS project_slug
     FROM volunteer_applications va
     LEFT JOIN projects p ON va.preferred_project_id = p.id
     ORDER BY va.id DESC`
  ).all();
  return c.json({ applications: (res.results || []).map(mapApplication) });
});

app.patch('/admin/applications/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM volunteer_applications WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Application not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  const nextStatus = b.status !== undefined ? b.status : existing.status;
  const nextNotes = b.adminNotes !== undefined ? b.adminNotes : existing.admin_notes;

  await c.env.DB.prepare(
    "UPDATE volunteer_applications SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(nextStatus, nextNotes, id)
    .run();
  const updated = mapApplication(
    await c.env.DB.prepare('SELECT * FROM volunteer_applications WHERE id = ?').bind(id).first()
  );
  if (nextStatus !== existing.status) {
    await sendEmail(
      c.env,
      updated.email,
      `Rewild Sri Lanka — Application #${updated._id} Status: ${updated.status}`,
      `Hello ${updated.fullName}, your application status is now ${updated.status}.`
    );
  }
  return c.json({ application: updated });
});

app.post('/admin/applications/:id/register-volunteer', async (c) => {
  const id = Number(c.req.param('id'));
  const appRow = await c.env.DB.prepare('SELECT * FROM volunteer_applications WHERE id = ?').bind(id).first();
  if (!appRow) return c.json({ error: 'Application not found.' }, 404);

  if (appRow.volunteer_ref_id) {
    const existingVol = await c.env.DB.prepare('SELECT * FROM volunteers WHERE id = ?')
      .bind(appRow.volunteer_ref_id)
      .first();
    if (existingVol) {
      await c.env.DB.prepare(
        "UPDATE volunteer_applications SET status = 'Approved', updated_at = datetime('now') WHERE id = ?"
      )
        .bind(id)
        .run();
      const updatedApp = mapApplication(
        await c.env.DB.prepare('SELECT * FROM volunteer_applications WHERE id = ?').bind(id).first()
      );
      return c.json({ application: updatedApp, volunteer: mapVolunteer(existingVol) });
    }
  }

  const volInfo = await c.env.DB.prepare(
    `INSERT INTO volunteers (
      full_name, email, phone, country, volunteer_type, group_name,
      participants_count, assigned_project_id, application_ref_id,
      arrival_date, status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?)`
  )
    .bind(
      appRow.full_name,
      appRow.email,
      appRow.phone,
      appRow.country,
      appRow.application_type,
      appRow.group_name,
      appRow.participants_count,
      appRow.preferred_project_id,
      appRow.id,
      appRow.arrival_date,
      appRow.admin_notes || appRow.motivation
    )
    .run();

  const newVolId = volInfo.meta.last_row_id;
  await c.env.DB.prepare(
    "UPDATE volunteer_applications SET status = 'Approved', volunteer_ref_id = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(newVolId, id)
    .run();
  const updatedApp = mapApplication(
    await c.env.DB.prepare('SELECT * FROM volunteer_applications WHERE id = ?').bind(id).first()
  );
  const createdVol = mapVolunteer(
    await c.env.DB.prepare('SELECT * FROM volunteers WHERE id = ?').bind(newVolId).first()
  );
  return c.json({ application: updatedApp, volunteer: createdVol }, 201);
});

app.delete('/admin/applications/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM volunteer_applications WHERE id = ?')
    .bind(Number(c.req.param('id')))
    .run();
  if (!res.meta.changes) return c.json({ error: 'Application not found.' }, 404);
  return c.json({ deleted: true });
});

// Admin Volunteers
app.get('/admin/volunteers', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT v.*, p.name AS project_name, p.slug AS project_slug
     FROM volunteers v LEFT JOIN projects p ON v.assigned_project_id = p.id ORDER BY v.id DESC`
  ).all();
  return c.json({ volunteers: (res.results || []).map(mapVolunteer) });
});

app.post('/admin/volunteers', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (!b.fullName || !b.email) return c.json({ error: 'Full name and email are required.' }, 400);
  const info = await c.env.DB.prepare(
    `INSERT INTO volunteers (full_name, email, phone, country, volunteer_type, assigned_project_id, arrival_date, hours_logged, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      String(b.fullName).trim(),
      String(b.email).trim().toLowerCase(),
      String(b.phone || '').trim(),
      String(b.country || '').trim(),
      b.volunteerType || 'Individual',
      toNullableId(b.assignedProject),
      String(b.arrivalDate || '').trim(),
      Math.max(0, Number(b.hoursLogged) || 0),
      b.status || 'Scheduled',
      String(b.notes || '').trim()
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM volunteers WHERE id = ?').bind(info.meta.last_row_id).first();
  return c.json({ volunteer: mapVolunteer(row) }, 201);
});

app.put('/admin/volunteers/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM volunteers WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Volunteer not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(
    "UPDATE volunteers SET hours_logged = ?, status = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(
      b.hoursLogged !== undefined ? Math.max(0, Number(b.hoursLogged) || 0) : existing.hours_logged,
      b.status !== undefined ? b.status : existing.status,
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM volunteers WHERE id = ?').bind(id).first();
  return c.json({ volunteer: mapVolunteer(updated) });
});

app.delete('/admin/volunteers/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM volunteers WHERE id = ?').bind(Number(c.req.param('id'))).run();
  if (!res.meta.changes) return c.json({ error: 'Volunteer not found.' }, 404);
  return c.json({ deleted: true });
});

// Admin Projects
app.get('/admin/projects', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM projects ORDER BY id ASC').all();
  return c.json({ projects: (res.results || []).map(mapProject) });
});

app.post('/admin/projects', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (!b.name || !b.location || !b.shortDescription) {
    return c.json({ error: 'Name, location, and short description are required.' }, 400);
  }
  const baseSlug = makeSlug(b.slug || b.name);
  const existing = await c.env.DB.prepare('SELECT id FROM projects WHERE slug = ?').bind(baseSlug).first();
  const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const info = await c.env.DB.prepare(
    `INSERT INTO projects (
      slug, name, location, short_description, full_description, cover_image,
      start_date, status, area, trees_planted, target_trees, species_json,
      objectives_json, progress, is_published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      slug,
      String(b.name).trim(),
      String(b.location).trim(),
      String(b.shortDescription).trim(),
      String(b.fullDescription || '').trim(),
      String(b.coverImage || '').trim(),
      String(b.startDate || '').trim(),
      b.status || 'Planning',
      String(b.area || '0 ha').trim(),
      Math.max(0, Number(b.treesPlanted) || 0),
      Math.max(1, Number(b.targetTrees) || 1000),
      JSON.stringify(Array.isArray(b.species) ? b.species : []),
      JSON.stringify(Array.isArray(b.objectives) ? b.objectives : []),
      Math.min(100, Math.max(0, Number(b.progress) || 0)),
      b.isPublished === false ? 0 : 1
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(info.meta.last_row_id).first();
  return c.json({ project: mapProject(row) }, 201);
});

app.put('/admin/projects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Project not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(
    `UPDATE projects SET
      name = ?, location = ?, short_description = ?, full_description = ?,
      cover_image = ?, status = ?, area = ?, trees_planted = ?,
      target_trees = ?, species_json = ?, objectives_json = ?,
      progress = ?, is_published = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      b.name !== undefined ? String(b.name).trim() : existing.name,
      b.location !== undefined ? String(b.location).trim() : existing.location,
      b.shortDescription !== undefined ? String(b.shortDescription).trim() : existing.short_description,
      b.fullDescription !== undefined ? String(b.fullDescription).trim() : existing.full_description,
      b.coverImage !== undefined ? String(b.coverImage).trim() : existing.cover_image,
      b.status !== undefined ? b.status : existing.status,
      b.area !== undefined ? String(b.area).trim() : existing.area,
      b.treesPlanted !== undefined ? Math.max(0, Number(b.treesPlanted) || 0) : existing.trees_planted,
      b.targetTrees !== undefined ? Math.max(1, Number(b.targetTrees) || 1000) : existing.target_trees,
      b.species !== undefined ? JSON.stringify(b.species) : existing.species_json,
      b.objectives !== undefined ? JSON.stringify(b.objectives) : existing.objectives_json,
      b.progress !== undefined ? Math.min(100, Math.max(0, Number(b.progress) || 0)) : existing.progress,
      b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : existing.is_published,
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
  return c.json({ project: mapProject(updated) });
});

app.post('/admin/projects/:id/updates', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Project not found.' }, 404);
  const { date, title, note, treesPlanted, progress } = await c.req.json().catch(() => ({}));
  if (!title || !note) return c.json({ error: 'Update title and note are required.' }, 400);

  const mapped = mapProject(existing);
  const nextUpdates = [
    { date: date || new Date().toISOString().slice(0, 10), title, note },
    ...(mapped.updates || []),
  ];
  await c.env.DB.prepare(
    "UPDATE projects SET updates_json = ?, trees_planted = ?, progress = ?, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(
      JSON.stringify(nextUpdates),
      treesPlanted !== undefined ? Math.max(0, Number(treesPlanted) || 0) : existing.trees_planted,
      progress !== undefined ? Math.min(100, Math.max(0, Number(progress))) : existing.progress,
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
  return c.json({ project: mapProject(updated) });
});

app.delete('/admin/projects/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(Number(c.req.param('id'))).run();
  if (!res.meta.changes) return c.json({ error: 'Project not found.' }, 404);
  return c.json({ deleted: true });
});

// Admin Donations & Reports
app.get('/admin/donations', async (c) => {
  const res = await c.env.DB.prepare(
    `SELECT d.*, p.name AS project_name, p.slug AS project_slug
     FROM donations d LEFT JOIN projects p ON d.project_ref_id = p.id ORDER BY d.id DESC`
  ).all();
  return c.json({ donations: (res.results || []).map(mapDonation) });
});

app.post('/admin/donations', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (!b.donorName || !(Number(b.amount) > 0)) {
    return c.json({ error: 'Donor name and positive amount are required.' }, 400);
  }
  const info = await c.env.DB.prepare(
    `INSERT INTO donations (donor_name, donor_email, amount, currency, frequency, purpose, project_ref_id, status, payment_reference, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      String(b.donorName).trim(),
      String(b.donorEmail || '').trim().toLowerCase(),
      Number(b.amount),
      String(b.currency || 'USD').trim(),
      b.frequency || 'One-Time',
      String(b.purpose || 'General Reforestation Fund').trim(),
      toNullableId(b.projectRef),
      b.status || 'Recorded',
      String(b.paymentReference || '').trim(),
      String(b.notes || '').trim()
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM donations WHERE id = ?').bind(info.meta.last_row_id).first();
  return c.json({ donation: mapDonation(row) }, 201);
});

app.put('/admin/donations/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM donations WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Donation record not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare("UPDATE donations SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(b.status !== undefined ? b.status : existing.status, id)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM donations WHERE id = ?').bind(id).first();
  return c.json({ donation: mapDonation(updated) });
});

app.delete('/admin/donations/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM donations WHERE id = ?').bind(Number(c.req.param('id'))).run();
  if (!res.meta.changes) return c.json({ error: 'Donation record not found.' }, 404);
  return c.json({ deleted: true });
});

app.get('/admin/donations/report', async (c) => {
  const [byStatus, byPurpose] = await Promise.all([
    c.env.DB.prepare(
      'SELECT status, currency, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM donations GROUP BY status, currency'
    ).all(),
    c.env.DB.prepare(
      "SELECT purpose, currency, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM donations WHERE status != 'Cancelled' GROUP BY purpose, currency ORDER BY total DESC"
    ).all(),
  ]);
  return c.json({ byStatus: byStatus.results || [], byPurpose: byPurpose.results || [] });
});

app.get('/admin/donations/export.csv', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM donations ORDER BY id DESC').all();
  const header = ['ID', 'Donor Name', 'Donor Email', 'Amount', 'Currency', 'Frequency', 'Purpose', 'Status', 'Reference', 'Date'].join(',');
  const lines = (res.results || []).map((r) =>
    [
      csvSafeCell(r.id),
      csvSafeCell(r.donor_name),
      csvSafeCell(r.donor_email),
      csvSafeCell(r.amount),
      csvSafeCell(r.currency),
      csvSafeCell(r.frequency),
      csvSafeCell(r.purpose),
      csvSafeCell(r.status),
      csvSafeCell(r.payment_reference),
      csvSafeCell(r.donated_at),
    ].join(',')
  );
  return new Response([header, ...lines].join('\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="rewild-donations-report.csv"',
    },
  });
});

// Admin Prospects
app.get('/admin/prospects', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM prospects ORDER BY id DESC').all();
  return c.json({ prospects: (res.results || []).map(mapProspect) });
});

app.post('/admin/prospects', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (!b.name || !b.email) return c.json({ error: 'Name and email are required.' }, 400);
  const info = await c.env.DB.prepare(
    "INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status) VALUES (?, ?, ?, ?, ?, ?, 'Admin Entry', 'New')"
  )
    .bind(
      String(b.name).trim(),
      String(b.email).trim().toLowerCase(),
      String(b.phone || '').trim(),
      String(b.organization || '').trim(),
      b.interestArea || 'General Inquiry',
      String(b.message || '').trim()
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM prospects WHERE id = ?').bind(info.meta.last_row_id).first();
  return c.json({ prospect: mapProspect(row) }, 201);
});

app.put('/admin/prospects/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM prospects WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Prospect not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare("UPDATE prospects SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(b.status !== undefined ? b.status : existing.status, id)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM prospects WHERE id = ?').bind(id).first();
  return c.json({ prospect: mapProspect(updated) });
});

app.delete('/admin/prospects/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM prospects WHERE id = ?').bind(Number(c.req.param('id'))).run();
  if (!res.meta.changes) return c.json({ error: 'Prospect not found.' }, 404);
  return c.json({ deleted: true });
});

// Admin Gallery
app.get('/admin/gallery', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
  return c.json({ items: (res.results || []).map(mapGalleryItem) });
});

app.post('/admin/gallery', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  if (!b.title || !b.imageUrl) return c.json({ error: 'Title and imageUrl are required.' }, 400);
  const info = await c.env.DB.prepare(
    'INSERT INTO gallery_items (title, category, section, caption, image_url, is_published) VALUES (?, ?, ?, ?, ?, ?)'
  )
    .bind(
      String(b.title).trim(),
      b.category || 'Reforestation',
      String(b.section || 'Central Highlands').trim(),
      String(b.caption || '').trim(),
      String(b.imageUrl).trim(),
      b.isPublished === false ? 0 : 1
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM gallery_items WHERE id = ?').bind(info.meta.last_row_id).first();
  return c.json({ item: mapGalleryItem(row) }, 201);
});

app.put('/admin/gallery/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const existing = await c.env.DB.prepare('SELECT * FROM gallery_items WHERE id = ?').bind(id).first();
  if (!existing) return c.json({ error: 'Gallery item not found.' }, 404);
  const b = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(
    `UPDATE gallery_items SET
      title = ?, category = ?, section = ?, caption = ?, image_url = ?,
      is_published = ?, updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(
      b.title !== undefined ? String(b.title).trim() : existing.title,
      b.category !== undefined ? b.category : existing.category,
      b.section !== undefined ? String(b.section).trim() : existing.section,
      b.caption !== undefined ? String(b.caption).trim() : existing.caption,
      b.imageUrl !== undefined ? String(b.imageUrl).trim() : existing.image_url,
      b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : existing.is_published,
      id
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM gallery_items WHERE id = ?').bind(id).first();
  return c.json({ item: mapGalleryItem(updated) });
});

app.delete('/admin/gallery/:id', async (c) => {
  const res = await c.env.DB.prepare('DELETE FROM gallery_items WHERE id = ?').bind(Number(c.req.param('id'))).run();
  if (!res.meta.changes) return c.json({ error: 'Gallery item not found.' }, 404);
  return c.json({ deleted: true });
});

// Admin Settings & Logs
app.get('/admin/settings', async (c) => {
  const row = await c.env.DB.prepare("SELECT * FROM site_settings WHERE key = 'default'").first();
  return c.json({ settings: mapSettings(row) });
});

app.put('/admin/settings', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  const existing = await c.env.DB.prepare("SELECT * FROM site_settings WHERE key = 'default'").first();
  if (!existing) {
    await c.env.DB.prepare(
      `INSERT INTO site_settings (key, camp_name, tagline, hero_headline, contact_email, contact_phone, address, restored_areas_note)
       VALUES ('default', ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        b.campName || 'Rewild Sri Lanka',
        b.tagline || 'Mountain Reforestation Camp',
        b.heroHeadline || 'Together, We Can Rewild Sri Lanka.',
        b.contactEmail || 'hello@rewildsrilanka.org',
        b.contactPhone || '+94 77 777 1348',
        b.address || 'Central Highlands Camp, Sri Lanka',
        b.restoredAreasNote || '27.2 ha'
      )
      .run();
  } else {
    await c.env.DB.prepare(
      `UPDATE site_settings SET
        camp_name = ?, tagline = ?, hero_headline = ?, contact_email = ?,
        contact_phone = ?, address = ?, restored_areas_note = ?, donation_config_json = ?, updated_at = datetime('now')
       WHERE key = 'default'`
    )
      .bind(
        b.campName ?? existing.camp_name,
        b.tagline ?? existing.tagline,
        b.heroHeadline ?? existing.hero_headline,
        b.contactEmail ?? existing.contact_email,
        b.contactPhone ?? existing.contact_phone,
        b.address ?? existing.address,
        b.restoredAreasNote ?? existing.restored_areas_note,
        b.donationConfig !== undefined ? JSON.stringify(b.donationConfig) : existing.donation_config_json
      )
      .run();
  }
  const updated = await c.env.DB.prepare("SELECT * FROM site_settings WHERE key = 'default'").first();
  return c.json({ settings: mapSettings(updated) });
});

app.get('/admin/email-logs', async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM email_logs ORDER BY id DESC LIMIT 30').all();
  return c.json({ logs: res.results || [] });
});

app.get('/admin/media/usage', async (c) => {
  const limitMb = Math.max(10, Number(c.env.MEDIA_STORAGE_LIMIT_MB || 100));
  const limitBytes = limitMb * 1024 * 1024;
  let usedBytes = 0;
  let count = 0;

  try {
    const row = await c.env.DB.prepare(
      'SELECT COUNT(*) AS cnt, COALESCE(SUM(size_bytes), 0) AS total FROM media_assets'
    ).first();
    usedBytes = Number(row?.total || 0);
    count = Number(row?.cnt || 0);
  } catch {
    usedBytes = 0;
    count = 0;
  }

  const percent = Math.min(100, Math.round((usedBytes / limitBytes) * 100));
  const warningLevel = percent >= 90 ? 'critical' : percent >= 75 ? 'warning' : 'ok';
  return c.json({
    usedBytes,
    limitBytes,
    count,
    percent,
    warningLevel,
    storageMode: c.env.MEDIA_BUCKET ? 'r2' : 'd1',
  });
});

// Upload to R2 when bound; otherwise store compressed image in D1 media_assets
app.post('/admin/upload', async (c) => {
  const form = await c.req.formData();
  const file = form.get('image');
  if (!file || typeof file === 'string') return c.json({ error: 'No image file provided.' }, 400);
  if (file.size > 5 * 1024 * 1024) return c.json({ error: 'Image must be 5 MB or smaller.' }, 400);

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9.\-_]/g, '-').slice(-50);
  const buffer = await file.arrayBuffer();

  if (c.env.MEDIA_BUCKET) {
    const key = `${Date.now()}-${safeName}`;
    await c.env.MEDIA_BUCKET.put(key, buffer, {
      httpMetadata: { contentType: file.type || 'image/webp' },
    });
    return c.json({ url: `/api/media/${key}`, sizeBytes: file.size }, 201);
  }

  const limitMb = Math.max(10, Number(c.env.MEDIA_STORAGE_LIMIT_MB || 100));
  const limitBytes = limitMb * 1024 * 1024;
  const usageRow = await c.env.DB.prepare(
    'SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_assets'
  ).first();
  if (Number(usageRow?.total || 0) + file.size > limitBytes) {
    return c.json(
      { error: 'Photo storage limit reached. Delete unused images or enable Cloudflare R2.' },
      507
    );
  }

  const base64 = Buffer.from(buffer).toString('base64');
  const info = await c.env.DB.prepare(
    'INSERT INTO media_assets (filename, mime_type, size_bytes, data_base64) VALUES (?, ?, ?, ?)'
  )
    .bind(safeName, file.type || 'image/webp', file.size, base64)
    .run();

  return c.json({ url: `/api/media/d1-${info.meta.last_row_id}`, sizeBytes: file.size }, 201);
});

export const onRequest = handle(app);

