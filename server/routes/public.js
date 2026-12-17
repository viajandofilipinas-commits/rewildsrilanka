import express from 'express';
import {
  getDb,
  mapApplication,
  mapDonation,
  mapGalleryItem,
  mapProject,
  mapProspect,
  mapSettings,
} from '../config/db.js';
import {
  cleanText,
  createRateLimiter,
  isValidEmail,
  isValidPhone,
} from '../middleware/security.js';
import {
  notifyApplicationReceived,
  notifyDonationVerified,
} from '../services/mailer.js';
import { sendAdminWhatsAppNotification } from '../services/whatsapp.js';
import {
  generatePayHereCheckoutHash,
  getPayHereConfig,
  verifyPayHereNotifySignature,
} from '../services/payhere.js';

const router = express.Router();
const publicFormLimiter = createRateLimiter({ max: 30, windowMs: 15 * 60 * 1000 });

router.get('/overview', (_req, res, next) => {
  try {
    const db = getDb();
    const projectRows = db
      .prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY id ASC')
      .all();
    const galleryRows = db
      .prepare('SELECT * FROM gallery_items WHERE is_published = 1 ORDER BY id DESC')
      .all();
    const settingsRow = db
      .prepare('SELECT * FROM site_settings WHERE key = ?')
      .get('default');
    const volunteerTotals = db
      .prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(hours_logged), 0) AS hours FROM volunteers')
      .get();

    const projects = projectRows.map(mapProject);
    const gallery = galleryRows.map(mapGalleryItem);
    const settings = mapSettings(settingsRow);

    const treesPlanted = projects.reduce((sum, p) => sum + (p.treesPlanted || 0), 0);
    const activeProjects = projects.filter((p) =>
      ['Active', 'In Progress'].includes(p.status)
    ).length;
    const projectVolunteers = projects.reduce((sum, p) => sum + (p.volunteersCount || 0), 0);

    return res.json({
      projects,
      gallery,
      settings,
      impact: {
        treesPlanted,
        activeProjects,
        volunteersInvolved: Math.max(projectVolunteers, volunteerTotals.cnt || 0),
        volunteerHours: volunteerTotals.hours || 0,
        restoredArea: settings.restoredAreasNote || '27.2 ha',
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/projects', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY id ASC')
      .all();
    return res.json({ projects: rows.map(mapProject) });
  } catch (error) {
    return next(error);
  }
});

router.get('/projects/:slug', (req, res, next) => {
  try {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM projects WHERE slug = ? AND is_published = 1')
      .get(String(req.params.slug).toLowerCase());
    if (!row) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    return res.json({ project: mapProject(row) });
  } catch (error) {
    return next(error);
  }
});

router.post('/applications', publicFormLimiter, async (req, res, next) => {
  try {
    const body = req.body || {};
    const fullName = cleanText(body.fullName, 140);
    const email = cleanText(body.email, 160).toLowerCase();
    const phone = cleanText(body.phone, 40);
    const country = cleanText(body.country, 100);
    const applicationType = cleanText(body.applicationType || 'Individual', 60);
    const isGroup = applicationType !== 'Individual';
    const groupName = cleanText(body.groupName, 160);
    const participantsCount = Math.max(1, Math.min(500, Number(body.participantsCount) || 1));

    if (!fullName || !email || !phone || !country) {
      return res.status(400).json({
        error: 'Full name, email, phone / WhatsApp, and country are required.',
      });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
    }
    if (isGroup && !groupName) {
      return res.status(400).json({
        error: 'Group, school, or organization name is required for group applications.',
      });
    }

    const db = getDb();
    const preferredProjectId = body.preferredProject ? Number(body.preferredProject) : null;

    const info = db
      .prepare(
        `INSERT INTO volunteer_applications (
          full_name, email, phone, country, application_type, group_name,
          participants_count, contact_person, additional_info, arrival_date,
          duration, experience, motivation, comments, preferred_project_id, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New')`
      )
      .run(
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
        Number.isFinite(preferredProjectId) ? preferredProjectId : null
      );

    const createdRow = db
      .prepare(
        `SELECT va.*, p.name AS project_name, p.slug AS project_slug
         FROM volunteer_applications va
         LEFT JOIN projects p ON va.preferred_project_id = p.id
         WHERE va.id = ?`
      )
      .get(Number(info.lastInsertRowid));
    const application = mapApplication(createdRow);

    const settingsRow = db
      .prepare('SELECT contact_email, contact_phone, donation_config_json FROM site_settings WHERE key = ?')
      .get('default');
    const donationConfig = mapSettings(settingsRow).donationConfig || {};
    const adminNotifyTo = process.env.ADMIN_EMAIL || settingsRow?.contact_email || '';
    await notifyApplicationReceived(application, adminNotifyTo);

    const waResult = await sendAdminWhatsAppNotification({
      adminPhone: donationConfig.adminWhatsappNumbers,
      callmebotKey: donationConfig.callmebotApiKey,
      subject: `Volunteer Application #${application._id}`,
      message:
        `New Volunteer Application (#${application._id}) — Rewild Sri Lanka\n` +
        `Name: ${application.fullName}\n` +
        `Type: ${application.applicationType} (${application.participantsCount} participant/s)\n` +
        `Country: ${application.country}\n` +
        `Phone: ${application.phone} | Email: ${application.email}\n` +
        `Arrival: ${application.arrivalDate || 'Flexible'} (${application.duration})`,
    });

    return res.status(201).json({
      application,
      message: 'Your volunteer application has been recorded for review by our camp team.',
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/applications/status', (req, res, next) => {
  try {
    const rawId = String(req.query.id || '').replace('#', '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();
    const numericId = Number(rawId);

    if (!Number.isFinite(numericId) || numericId <= 0 || !isValidEmail(email)) {
      return res.status(400).json({
        error: 'Please enter a valid numeric reference ID and matching email address.',
      });
    }

    const db = getDb();
    const row = db
      .prepare(
        `SELECT va.*, p.name AS project_name, p.slug AS project_slug
         FROM volunteer_applications va
         LEFT JOIN projects p ON va.preferred_project_id = p.id
         WHERE va.id = ? AND lower(va.email) = ?`
      )
      .get(numericId, email);

    if (!row) {
      return res.status(404).json({
        error: 'No volunteer application found matching that reference ID and email.',
      });
    }

    return res.json({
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
  } catch (error) {
    return next(error);
  }
});

router.post('/prospects', publicFormLimiter, async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = cleanText(body.name, 140);
    const email = cleanText(body.email, 160).toLowerCase();

    if (!name || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Name and a valid email address are required.' });
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status)
         VALUES (?, ?, ?, ?, ?, ?, 'Website Form', 'New')`
      )
      .run(
        name,
        email,
        cleanText(body.phone, 40),
        cleanText(body.organization, 160),
        cleanText(body.interestArea || 'General Inquiry', 60),
        cleanText(body.message, 1500)
      );

    const created = db
      .prepare('SELECT * FROM prospects WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    const prospect = mapProspect(created);

    const settingsRow = db
      .prepare('SELECT contact_phone, donation_config_json FROM site_settings WHERE key = ?')
      .get('default');
    const donationConfig = mapSettings(settingsRow).donationConfig || {};
    const waResult = await sendAdminWhatsAppNotification({
      adminPhone: donationConfig.adminWhatsappNumbers,
      callmebotKey: donationConfig.callmebotApiKey,
      subject: `Visit / Inquiry (${prospect.interestArea})`,
      message:
        `New Camp Inquiry / Visit Request — Rewild Sri Lanka\n` +
        `Name: ${prospect.name}\n` +
        `Interest: ${prospect.interestArea}\n` +
        `Email: ${prospect.email}${prospect.phone ? ` | Phone: ${prospect.phone}` : ''}\n` +
        `Message: ${prospect.message || '—'}`,
    });

    return res.status(201).json({
      prospect,
      whatsappNotifyUrl: waResult.waUrl,
      message: 'Thank you for reaching out. Our team has received your inquiry.',
    });
  } catch (error) {
    return next(error);
  }
});

// Donation configuration & PayHere Checkout (Sri Lanka)
router.get('/donations/config', (_req, res) => {
  const db = getDb();
  const row = db.prepare("SELECT donation_config_json FROM site_settings WHERE key = 'default'").get();
  const dc = mapSettings(row).donationConfig || {};
  const cfg = getPayHereConfig();
  return res.json({
    provider: 'PayHere (Sri Lanka)',
    configured: Boolean((dc.payhereMerchantId || cfg.merchantId) && (dc.payhereMerchantSecret || cfg.merchantSecret)),
    mode: cfg.sandbox ? 'sandbox' : 'live',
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

router.post('/donations/checkout', publicFormLimiter, async (req, res, next) => {
  try {
    const cfg = getPayHereConfig();
    if (!cfg.configured) {
      return res.status(503).json({
        error:
          'Online payments are not active yet because PayHere merchant credentials are not configured on the server.',
      });
    }

    const b = req.body || {};
    const donorName = cleanText(b.donorName, 140);
    const donorEmail = cleanText(b.donorEmail, 160).toLowerCase();
    const phone = cleanText(b.phone || '0770000000', 40);
    const currency = b.currency === 'LKR' ? 'LKR' : 'USD';
    const amount = Number(b.amount);
    const frequency = b.frequency === 'Monthly' ? 'Monthly' : 'One-Time';
    const purpose = cleanText(b.purpose || 'Mountain Reforestation Support', 160);

    if (!donorName || !isValidEmail(donorEmail)) {
      return res.status(400).json({ error: 'Donor name and valid email are required.' });
    }
    const minAmount = currency === 'LKR' ? 500 : 5;
    if (!Number.isFinite(amount) || amount < minAmount) {
      return res.status(400).json({
        error: `Minimum contribution is ${currency} ${minAmount}.`,
      });
    }

    const db = getDb();
    const orderId = `RSL-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
    const projectRefId = b.projectRef ? Number(b.projectRef) : null;

    db.prepare(
      `INSERT INTO donations (
        donor_name, donor_email, amount, currency, frequency, purpose,
        project_ref_id, status, payment_reference, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending Verification', ?, 'Awaiting PayHere confirmation')`
    ).run(
      donorName,
      donorEmail,
      Number(amount.toFixed(2)),
      currency,
      frequency,
      purpose,
      Number.isFinite(projectRefId) ? projectRefId : null,
      orderId
    );

    const settingsRow = db
      .prepare('SELECT contact_phone, donation_config_json FROM site_settings WHERE key = ?')
      .get('default');
    const donationConfig = mapSettings(settingsRow).donationConfig || {};
    await sendAdminWhatsAppNotification({
      adminPhone: donationConfig.adminWhatsappNumbers,
      callmebotKey: donationConfig.callmebotApiKey,
      subject: `New Donation (${orderId})`,
      message:
        `New Donation Started — Rewild Sri Lanka\n` +
        `Donor: ${donorName}\n` +
        `Amount: ${currency} ${Number(amount).toFixed(2)}\n` +
        `Purpose: ${purpose}\n` +
        `Status: Pending PayHere verification\n` +
        `Reference: ${orderId}`,
    });

    const origin = (b.returnOrigin || process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .replace(/\/$/, '');
    const apiOrigin = (process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`).replace(
      /\/$/,
      ''
    );

    const [firstName, ...restName] = donorName.split(/\s+/);
    const lastName = restName.join(' ') || 'Supporter';
    const hash = generatePayHereCheckoutHash({
      merchantId: cfg.merchantId,
      orderId,
      amount,
      currency,
      merchantSecret: cfg.merchantSecret,
    });

    return res.status(201).json({
      orderId,
      checkoutUrl: cfg.checkoutUrl,
      fields: {
        merchant_id: cfg.merchantId,
        return_url: `${origin}/#/donate/return?order_id=${encodeURIComponent(orderId)}`,
        cancel_url: `${origin}/#/donate/return?order_id=${encodeURIComponent(orderId)}&cancelled=1`,
        notify_url: `${apiOrigin}/api/public/donations/payhere/notify`,
        order_id: orderId,
        items: purpose,
        currency,
        amount: Number(amount).toFixed(2),
        first_name: firstName,
        last_name: lastName,
        email: donorEmail,
        phone,
        address: cleanText(b.address || 'Sri Lanka', 160),
        city: cleanText(b.city || 'Kandy', 80),
        country: cleanText(b.country || 'Sri Lanka', 80),
        hash,
      },
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/donations/payhere/notify', async (req, res, next) => {
  try {
    const cfg = getPayHereConfig();
    if (!cfg.configured) {
      return res.status(503).send('Gateway not configured');
    }

    const {
      merchant_id,
      order_id,
      payment_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
    } = req.body || {};

    const valid = verifyPayHereNotifySignature({
      merchant_id,
      order_id,
      payhere_amount,
      payhere_currency,
      status_code,
      md5sig,
      merchantSecret: cfg.merchantSecret,
    });

    if (!valid) {
      return res.status(400).send('Invalid signature');
    }

    const db = getDb();
    const row = db
      .prepare('SELECT * FROM donations WHERE payment_reference = ?')
      .get(String(order_id));

    if (!row) {
      return res.status(404).send('Order not found');
    }

    const code = String(status_code);
    const nextStatus =
      code === '2' ? 'Verified' : code === '0' ? 'Pending Verification' : 'Cancelled';
    const note = `PayHere payment_id=${payment_id || 'n/a'} status_code=${code}`;

    db.prepare(
      "UPDATE donations SET status = ?, notes = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextStatus, note, row.id);

    if (nextStatus === 'Verified') {
      const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(row.id);
      const mappedDonation = mapDonation(updated);
      await notifyDonationVerified(mappedDonation);
      const settingsRow = db
        .prepare('SELECT contact_phone, donation_config_json FROM site_settings WHERE key = ?')
        .get('default');
      const donationConfig = mapSettings(settingsRow).donationConfig || {};
      await sendAdminWhatsAppNotification({
        adminPhone: donationConfig.adminWhatsappNumbers,
        callmebotKey: donationConfig.callmebotApiKey,
        subject: `Verified Donation (${mappedDonation.paymentReference})`,
        message:
          `Verified Donation Received — Rewild Sri Lanka\n` +
          `Donor: ${mappedDonation.donorName}\n` +
          `Amount: ${mappedDonation.currency} ${Number(mappedDonation.amount).toFixed(2)}\n` +
          `Purpose: ${mappedDonation.purpose}\n` +
          `Reference: ${mappedDonation.paymentReference}`,
      });
    }

    return res.status(200).send('OK');
  } catch (error) {
    return next(error);
  }
});

router.get('/donations/status', (req, res, next) => {
  try {
    const orderId = cleanText(req.query.orderId, 80);
    if (!orderId) {
      return res.status(400).json({ error: 'Order reference is required.' });
    }
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM donations WHERE payment_reference = ?')
      .get(orderId);
    if (!row) {
      return res.status(404).json({ error: 'Contribution record not found.' });
    }
    return res.json({
      donation: {
        orderId: row.payment_reference,
        amount: row.amount,
        currency: row.currency,
        purpose: row.purpose,
        status: row.status,
        donatedAt: row.donated_at,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
