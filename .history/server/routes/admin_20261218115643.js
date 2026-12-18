import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  getDb,
  mapApplication,
  mapDonation,
  mapGalleryItem,
  mapProject,
  mapProspect,
  mapSettings,
  mapVolunteer,
} from '../config/db.js';
import { requireAdmin } from '../middleware/auth.js';
import { getUploadsDir, uploadImage } from '../middleware/upload.js';
import { csvSafeCell } from '../middleware/security.js';
import { notifyApplicationStatusChanged } from '../services/mailer.js';
import { storeUploadedImage } from '../services/imageStorage.js';
import {
  connectWhatsAppQr,
  disconnectWhatsAppQr,
  getWhatsAppQrStatus,
  sendWhatsAppQrMessage,
} from '../services/whatsappQr.js';
import { sendAdminWhatsAppNotification } from '../services/whatsapp.js';

const router = express.Router();
router.use(requireAdmin);

function makeSlug(name) {
  return String(name || 'section')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function toNullableId(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : null;
}

// 1. Dashboard summary
router.get('/dashboard', (_req, res, next) => {
  try {
    const db = getDb();
    const totalApplications = db.prepare('SELECT COUNT(*) AS c FROM volunteer_applications').get().c;
    const pendingApplications = db
      .prepare("SELECT COUNT(*) AS c FROM volunteer_applications WHERE status IN ('New', 'Under Review')")
      .get().c;
    const approvedVolunteers = db
      .prepare("SELECT COUNT(*) AS c FROM volunteers WHERE status IN ('Active', 'Scheduled', 'Completed')")
      .get().c;
    const activeProjects = db
      .prepare("SELECT COUNT(*) AS c FROM projects WHERE status IN ('Active', 'In Progress')")
      .get().c;
    const donationAgg = db
      .prepare("SELECT COUNT(*) AS cnt, COALESCE(SUM(amount), 0) AS total FROM donations WHERE status != 'Cancelled'")
      .get();
    const newProspects = db
      .prepare("SELECT COUNT(*) AS c FROM prospects WHERE status = 'New'")
      .get().c;

    const recentApps = db
      .prepare('SELECT id, full_name, application_type, status, created_at FROM volunteer_applications ORDER BY id DESC LIMIT 4')
      .all();
    const recentPros = db
      .prepare('SELECT id, name, interest_area, status, created_at FROM prospects ORDER BY id DESC LIMIT 3')
      .all();
    const recentProjs = db
      .prepare('SELECT id, name, status, progress, updated_at FROM projects ORDER BY updated_at DESC, id DESC LIMIT 3')
      .all();

    const recentActivities = [
      ...recentApps.map((app) => ({
        id: `app-${app.id}`,
        kind: 'Application',
        title: `${app.full_name} (${app.application_type})`,
        detail: `Status: ${app.status}`,
        date: app.created_at,
      })),
      ...recentPros.map((p) => ({
        id: `pro-${p.id}`,
        kind: 'Prospect',
        title: p.name,
        detail: `${p.interest_area} · ${p.status}`,
        date: p.created_at,
      })),
      ...recentProjs.map((proj) => ({
        id: `prj-${proj.id}`,
        kind: 'Project',
        title: proj.name,
        detail: `${proj.status} · ${proj.progress}%`,
        date: proj.updated_at,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 8);

    return res.json({
      stats: {
        totalApplications,
        pendingApplications,
        approvedVolunteers,
        activeProjects,
        totalDonationsAmount: donationAgg.total || 0,
        donationsCount: donationAgg.cnt || 0,
        newProspects,
      },
      recentActivities,
    });
  } catch (error) {
    return next(error);
  }
});

// 2. Volunteer Applications
router.get('/applications', (req, res, next) => {
  try {
    const db = getDb();
    const clauses = [];
    const params = [];
    if (req.query.status && req.query.status !== 'All') {
      clauses.push('va.status = ?');
      params.push(req.query.status);
    }
    if (req.query.type && req.query.type !== 'All') {
      clauses.push('va.application_type = ?');
      params.push(req.query.type);
    }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT va.*, p.name AS project_name, p.slug AS project_slug
         FROM volunteer_applications va
         LEFT JOIN projects p ON va.preferred_project_id = p.id
         ${where}
         ORDER BY va.id DESC`
      )
      .all(...params);
    return res.json({ applications: rows.map(mapApplication) });
  } catch (error) {
    return next(error);
  }
});

router.patch('/applications/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM volunteer_applications WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Application not found.' });

    const nextStatus = req.body.status !== undefined ? req.body.status : existing.status;
    const nextNotes = req.body.adminNotes !== undefined ? req.body.adminNotes : existing.admin_notes;

    db.prepare(
      "UPDATE volunteer_applications SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(nextStatus, nextNotes, id);

    const updated = mapApplication(
      db.prepare('SELECT * FROM volunteer_applications WHERE id = ?').get(id)
    );
    if (nextStatus !== existing.status) {
      await notifyApplicationStatusChanged(updated);
    }
    return res.json({ application: updated });
  } catch (error) {
    return next(error);
  }
});

router.post('/applications/:id/register-volunteer', async (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const app = db.prepare('SELECT * FROM volunteer_applications WHERE id = ?').get(id);
    if (!app) return res.status(404).json({ error: 'Application not found.' });

    if (app.volunteer_ref_id) {
      const existingVol = db
        .prepare('SELECT * FROM volunteers WHERE id = ?')
        .get(app.volunteer_ref_id);
      if (existingVol) {
        db.prepare(
          "UPDATE volunteer_applications SET status = 'Approved', updated_at = datetime('now') WHERE id = ?"
        ).run(id);
        const updatedApp = mapApplication(
          db.prepare('SELECT * FROM volunteer_applications WHERE id = ?').get(id)
        );
        if (app.status !== 'Approved') await notifyApplicationStatusChanged(updatedApp);
        return res.json({ application: updatedApp, volunteer: mapVolunteer(existingVol) });
      }
    }

    const volInfo = db
      .prepare(
        `INSERT INTO volunteers (
          full_name, email, phone, country, volunteer_type, group_name,
          participants_count, assigned_project_id, application_ref_id,
          arrival_date, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Scheduled', ?)`
      )
      .run(
        app.full_name,
        app.email,
        app.phone,
        app.country,
        app.application_type,
        app.group_name,
        app.participants_count,
        app.preferred_project_id,
        app.id,
        app.arrival_date,
        app.admin_notes || app.motivation
      );

    const newVolId = Number(volInfo.lastInsertRowid);
    db.prepare(
      "UPDATE volunteer_applications SET status = 'Approved', volunteer_ref_id = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(newVolId, id);

    const updatedApp = mapApplication(
      db.prepare('SELECT * FROM volunteer_applications WHERE id = ?').get(id)
    );
    const createdVol = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(newVolId);
    await notifyApplicationStatusChanged(updatedApp);
    return res.status(201).json({
      application: updatedApp,
      volunteer: mapVolunteer(createdVol),
    });
  } catch (error) {
    return next(error);
  }
});

router.delete('/applications/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db
      .prepare('DELETE FROM volunteer_applications WHERE id = ?')
      .run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Application not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

// 3. Volunteers
router.get('/volunteers', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT v.*, p.name AS project_name, p.slug AS project_slug
         FROM volunteers v
         LEFT JOIN projects p ON v.assigned_project_id = p.id
         ORDER BY v.id DESC`
      )
      .all();
    return res.json({ volunteers: rows.map(mapVolunteer) });
  } catch (error) {
    return next(error);
  }
});

router.post('/volunteers', (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.fullName || !b.email) {
      return res.status(400).json({ error: 'Full name and email are required.' });
    }
    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO volunteers (
          full_name, email, phone, country, volunteer_type, group_name,
          participants_count, assigned_project_id, arrival_date, departure_date,
          hours_logged, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.fullName).trim(),
        String(b.email).trim().toLowerCase(),
        String(b.phone || '').trim(),
        String(b.country || '').trim(),
        b.volunteerType || 'Individual',
        String(b.groupName || '').trim(),
        Math.max(1, Number(b.participantsCount) || 1),
        toNullableId(b.assignedProject),
        String(b.arrivalDate || '').trim(),
        String(b.departureDate || '').trim(),
        Math.max(0, Number(b.hoursLogged) || 0),
        b.status || 'Scheduled',
        String(b.notes || '').trim()
      );
    const created = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ volunteer: mapVolunteer(created) });
  } catch (error) {
    return next(error);
  }
});

router.put('/volunteers/:id', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Volunteer not found.' });

    const b = req.body || {};
    db.prepare(
      `UPDATE volunteers SET
        full_name = ?, email = ?, phone = ?, country = ?, volunteer_type = ?,
        group_name = ?, participants_count = ?, assigned_project_id = ?,
        arrival_date = ?, departure_date = ?, hours_logged = ?, status = ?,
        notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.fullName !== undefined ? String(b.fullName).trim() : existing.full_name,
      b.email !== undefined ? String(b.email).trim().toLowerCase() : existing.email,
      b.phone !== undefined ? String(b.phone).trim() : existing.phone,
      b.country !== undefined ? String(b.country).trim() : existing.country,
      b.volunteerType !== undefined ? b.volunteerType : existing.volunteer_type,
      b.groupName !== undefined ? String(b.groupName).trim() : existing.group_name,
      b.participantsCount !== undefined ? Math.max(1, Number(b.participantsCount) || 1) : existing.participants_count,
      b.assignedProject !== undefined ? toNullableId(b.assignedProject) : existing.assigned_project_id,
      b.arrivalDate !== undefined ? String(b.arrivalDate) : existing.arrival_date,
      b.departureDate !== undefined ? String(b.departureDate) : existing.departure_date,
      b.hoursLogged !== undefined ? Math.max(0, Number(b.hoursLogged) || 0) : existing.hours_logged,
      b.status !== undefined ? b.status : existing.status,
      b.notes !== undefined ? String(b.notes) : existing.notes,
      id
    );
    const updated = db.prepare('SELECT * FROM volunteers WHERE id = ?').get(id);
    return res.json({ volunteer: mapVolunteer(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/volunteers/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM volunteers WHERE id = ?').run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Volunteer not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

// 4. Reforestation Projects
router.get('/projects', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM projects ORDER BY id ASC').all();
    return res.json({ projects: rows.map(mapProject) });
  } catch (error) {
    return next(error);
  }
});

router.post('/projects', (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.name || !b.location || !b.shortDescription) {
      return res.status(400).json({ error: 'Name, location, and short description are required.' });
    }
    const db = getDb();
    const baseSlug = makeSlug(b.slug || b.name);
    const existingSlug = db.prepare('SELECT id FROM projects WHERE slug = ?').get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const info = db
      .prepare(
        `INSERT INTO projects (
          slug, name, location, short_description, full_description, cover_image,
          additional_images_json, start_date, status, area, trees_planted, target_trees,
          species_json, volunteers_count, objectives_json, progress, updates_json, is_published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        String(b.name).trim(),
        String(b.location).trim(),
        String(b.shortDescription).trim(),
        String(b.fullDescription || '').trim(),
        String(b.coverImage || '').trim(),
        JSON.stringify(Array.isArray(b.additionalImages) ? b.additionalImages : []),
        String(b.startDate || '').trim(),
        b.status || 'Planning',
        String(b.area || '0 ha').trim(),
        Math.max(0, Number(b.treesPlanted) || 0),
        Math.max(1, Number(b.targetTrees) || 1000),
        JSON.stringify(Array.isArray(b.species) ? b.species : []),
        Math.max(0, Number(b.volunteersCount) || 0),
        JSON.stringify(Array.isArray(b.objectives) ? b.objectives : []),
        Math.min(100, Math.max(0, Number(b.progress) || 0)),
        JSON.stringify(Array.isArray(b.updates) ? b.updates : []),
        b.isPublished === false ? 0 : 1
      );

    const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ project: mapProject(created) });
  } catch (error) {
    return next(error);
  }
});

router.put('/projects/:id', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Project not found.' });

    const b = req.body || {};
    db.prepare(
      `UPDATE projects SET
        name = ?, location = ?, short_description = ?, full_description = ?,
        cover_image = ?, additional_images_json = ?, start_date = ?, status = ?,
        area = ?, trees_planted = ?, target_trees = ?, species_json = ?,
        volunteers_count = ?, objectives_json = ?, progress = ?, is_published = ?,
        updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.name !== undefined ? String(b.name).trim() : existing.name,
      b.location !== undefined ? String(b.location).trim() : existing.location,
      b.shortDescription !== undefined ? String(b.shortDescription).trim() : existing.short_description,
      b.fullDescription !== undefined ? String(b.fullDescription).trim() : existing.full_description,
      b.coverImage !== undefined ? String(b.coverImage).trim() : existing.cover_image,
      b.additionalImages !== undefined ? JSON.stringify(b.additionalImages) : existing.additional_images_json,
      b.startDate !== undefined ? String(b.startDate).trim() : existing.start_date,
      b.status !== undefined ? b.status : existing.status,
      b.area !== undefined ? String(b.area).trim() : existing.area,
      b.treesPlanted !== undefined ? Math.max(0, Number(b.treesPlanted) || 0) : existing.trees_planted,
      b.targetTrees !== undefined ? Math.max(1, Number(b.targetTrees) || 1000) : existing.target_trees,
      b.species !== undefined ? JSON.stringify(b.species) : existing.species_json,
      b.volunteersCount !== undefined ? Math.max(0, Number(b.volunteersCount) || 0) : existing.volunteers_count,
      b.objectives !== undefined ? JSON.stringify(b.objectives) : existing.objectives_json,
      b.progress !== undefined ? Math.min(100, Math.max(0, Number(b.progress) || 0)) : existing.progress,
      b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : existing.is_published,
      id
    );

    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    return res.json({ project: mapProject(updated) });
  } catch (error) {
    return next(error);
  }
});

router.post('/projects/:id/updates', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Project not found.' });

    const { date, title, note, treesPlanted, progress } = req.body || {};
    if (!title || !note) {
      return res.status(400).json({ error: 'Update title and note are required.' });
    }

    const mapped = mapProject(existing);
    const nextUpdates = [
      { date: date || new Date().toISOString().slice(0, 10), title, note },
      ...(mapped.updates || []),
    ];
    const nextTrees =
      treesPlanted !== undefined ? Math.max(0, Number(treesPlanted) || 0) : existing.trees_planted;
    const nextProgress =
      progress !== undefined ? Math.min(100, Math.max(0, Number(progress))) : existing.progress;

    db.prepare(
      "UPDATE projects SET updates_json = ?, trees_planted = ?, progress = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(JSON.stringify(nextUpdates), nextTrees, nextProgress, id);

    const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    return res.json({ project: mapProject(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/projects/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM projects WHERE id = ?').run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Project not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

// 5. Donations
router.get('/donations', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT d.*, p.name AS project_name, p.slug AS project_slug
         FROM donations d
         LEFT JOIN projects p ON d.project_ref_id = p.id
         ORDER BY d.id DESC`
      )
      .all();
    return res.json({ donations: rows.map(mapDonation) });
  } catch (error) {
    return next(error);
  }
});

router.post('/donations', (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.donorName || !(Number(b.amount) > 0)) {
      return res.status(400).json({ error: 'Donor name and positive amount are required.' });
    }
    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO donations (
          donor_name, donor_email, amount, currency, frequency, purpose,
          project_ref_id, status, payment_reference, notes, donated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.donorName).trim(),
        String(b.donorEmail || '').trim().toLowerCase(),
        Number(b.amount),
        String(b.currency || 'USD').trim(),
        b.frequency || 'One-Time',
        String(b.purpose || 'General Reforestation Fund').trim(),
        toNullableId(b.projectRef),
        b.status || 'Recorded',
        String(b.paymentReference || '').trim(),
        String(b.notes || '').trim(),
        String(b.donatedAt || new Date().toISOString().slice(0, 10))
      );
    const created = db.prepare('SELECT * FROM donations WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ donation: mapDonation(created) });
  } catch (error) {
    return next(error);
  }
});

router.put('/donations/:id', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Donation record not found.' });

    const b = req.body || {};
    db.prepare(
      `UPDATE donations SET
        donor_name = ?, donor_email = ?, amount = ?, currency = ?, frequency = ?,
        purpose = ?, project_ref_id = ?, status = ?, payment_reference = ?,
        notes = ?, donated_at = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.donorName !== undefined ? String(b.donorName).trim() : existing.donor_name,
      b.donorEmail !== undefined ? String(b.donorEmail).trim().toLowerCase() : existing.donor_email,
      b.amount !== undefined ? Number(b.amount) : existing.amount,
      b.currency !== undefined ? String(b.currency).trim() : existing.currency,
      b.frequency !== undefined ? b.frequency : existing.frequency,
      b.purpose !== undefined ? String(b.purpose).trim() : existing.purpose,
      b.projectRef !== undefined ? toNullableId(b.projectRef) : existing.project_ref_id,
      b.status !== undefined ? b.status : existing.status,
      b.paymentReference !== undefined ? String(b.paymentReference).trim() : existing.payment_reference,
      b.notes !== undefined ? String(b.notes).trim() : existing.notes,
      b.donatedAt !== undefined ? String(b.donatedAt) : existing.donated_at,
      id
    );
    const updated = db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
    return res.json({ donation: mapDonation(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/donations/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM donations WHERE id = ?').run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Donation record not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

router.get('/donations/report', (_req, res, next) => {
  try {
    const db = getDb();
    const byStatus = db
      .prepare(
        'SELECT status, currency, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM donations GROUP BY status, currency'
      )
      .all();
    const byPurpose = db
      .prepare(
        "SELECT purpose, currency, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM donations WHERE status != 'Cancelled' GROUP BY purpose, currency ORDER BY total DESC"
      )
      .all();
    return res.json({ byStatus, byPurpose });
  } catch (error) {
    return next(error);
  }
});

router.get('/donations/export.csv', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM donations ORDER BY id DESC').all();
    const header = [
      'ID',
      'Donor Name',
      'Donor Email',
      'Amount',
      'Currency',
      'Frequency',
      'Purpose',
      'Status',
      'Reference',
      'Date',
    ].join(',');
    const lines = rows.map((r) =>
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
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="rewild-donations-report.csv"');
    return res.send([header, ...lines].join('\n'));
  } catch (error) {
    return next(error);
  }
});

router.get('/email-logs', (_req, res, next) => {
  try {
    const db = getDb();
    const logs = db
      .prepare('SELECT * FROM email_logs ORDER BY id DESC LIMIT 30')
      .all();
    return res.json({ logs });
  } catch (error) {
    return next(error);
  }
});

// 6. Prospects / Contacts
router.get('/prospects', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM prospects ORDER BY id DESC').all();
    return res.json({ prospects: rows.map(mapProspect) });
  } catch (error) {
    return next(error);
  }
});

router.post('/prospects', (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.name || !b.email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }
    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.name).trim(),
        String(b.email).trim().toLowerCase(),
        String(b.phone || '').trim(),
        String(b.organization || '').trim(),
        b.interestArea || 'General Inquiry',
        String(b.message || '').trim(),
        String(b.source || 'Admin Entry').trim(),
        b.status || 'New',
        String(b.notes || '').trim()
      );
    const created = db.prepare('SELECT * FROM prospects WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ prospect: mapProspect(created) });
  } catch (error) {
    return next(error);
  }
});

router.put('/prospects/:id', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM prospects WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Prospect not found.' });

    const b = req.body || {};
    db.prepare(
      `UPDATE prospects SET
        name = ?, email = ?, phone = ?, organization = ?, interest_area = ?,
        message = ?, status = ?, notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.name !== undefined ? String(b.name).trim() : existing.name,
      b.email !== undefined ? String(b.email).trim().toLowerCase() : existing.email,
      b.phone !== undefined ? String(b.phone).trim() : existing.phone,
      b.organization !== undefined ? String(b.organization).trim() : existing.organization,
      b.interestArea !== undefined ? b.interestArea : existing.interest_area,
      b.message !== undefined ? String(b.message).trim() : existing.message,
      b.status !== undefined ? b.status : existing.status,
      b.notes !== undefined ? String(b.notes).trim() : existing.notes,
      id
    );
    const updated = db.prepare('SELECT * FROM prospects WHERE id = ?').get(id);
    return res.json({ prospect: mapProspect(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/prospects/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM prospects WHERE id = ?').run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Prospect not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

// 7. Content & Gallery
router.get('/gallery', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM gallery_items ORDER BY id DESC').all();
    return res.json({ items: rows.map(mapGalleryItem) });
  } catch (error) {
    return next(error);
  }
});

router.post('/gallery', (req, res, next) => {
  try {
    const b = req.body || {};
    if (!b.title || !b.imageUrl) {
      return res.status(400).json({ error: 'Title and imageUrl are required.' });
    }
    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO gallery_items (title, category, section, caption, image_url, project_ref_id, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.title).trim(),
        b.category || 'Reforestation',
        String(b.section || 'Central Highlands').trim(),
        String(b.caption || '').trim(),
        String(b.imageUrl).trim(),
        toNullableId(b.projectRef),
        b.isPublished === false ? 0 : 1
      );
    const created = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(Number(info.lastInsertRowid));
    return res.status(201).json({ item: mapGalleryItem(created) });
  } catch (error) {
    return next(error);
  }
});

router.put('/gallery/:id', (req, res, next) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Gallery item not found.' });

    const b = req.body || {};
    db.prepare(
      `UPDATE gallery_items SET
        title = ?, category = ?, section = ?, caption = ?, image_url = ?,
        is_published = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      b.title !== undefined ? String(b.title).trim() : existing.title,
      b.category !== undefined ? b.category : existing.category,
      b.section !== undefined ? String(b.section).trim() : existing.section,
      b.caption !== undefined ? String(b.caption).trim() : existing.caption,
      b.imageUrl !== undefined ? String(b.imageUrl).trim() : existing.image_url,
      b.isPublished !== undefined ? (b.isPublished ? 1 : 0) : existing.is_published,
      id
    );
    const updated = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id);
    return res.json({ item: mapGalleryItem(updated) });
  } catch (error) {
    return next(error);
  }
});

router.delete('/gallery/:id', (req, res, next) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM gallery_items WHERE id = ?').run(Number(req.params.id));
    if (resDel.changes === 0) return res.status(404).json({ error: 'Gallery item not found.' });
    return res.json({ deleted: true });
  } catch (error) {
    return next(error);
  }
});

// 8. Site Settings
router.get('/settings', (_req, res, next) => {
  try {
    const db = getDb();
    const row = db.prepare('SELECT * FROM site_settings WHERE key = ?').get('default');
    return res.json({ settings: mapSettings(row) });
  } catch (error) {
    return next(error);
  }
});

router.put('/settings', (req, res, next) => {
  try {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM site_settings WHERE key = ?').get('default');
    const b = req.body || {};

    if (!existing) {
      db.prepare(
        `INSERT INTO site_settings (
          key, camp_name, tagline, hero_headline, contact_email, contact_phone,
          address, instagram_url, facebook_url, linkedin_url, restored_areas_note, updates_json
        ) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        b.campName || 'Rewild Sri Lanka',
        b.tagline || 'Mountain Reforestation Camp',
        b.heroHeadline || 'Together, We Can Rewild Sri Lanka.',
        b.contactEmail || 'hello@rewildsrilanka.org',
        b.contactPhone || '+94 77 000 0000',
        b.address || 'Central Highlands Camp, Sri Lanka',
        b.instagramUrl || '',
        b.facebookUrl || '',
        b.linkedinUrl || '',
        b.restoredAreasNote || '27.2 ha',
        JSON.stringify(Array.isArray(b.updates) ? b.updates : [])
      );
    } else {
      db.prepare(
        `UPDATE site_settings SET
          camp_name = ?, tagline = ?, hero_headline = ?, contact_email = ?,
          contact_phone = ?, address = ?, instagram_url = ?, facebook_url = ?,
          linkedin_url = ?, restored_areas_note = ?, updates_json = ?, donation_config_json = ?,
          updated_at = datetime('now')
         WHERE key = 'default'`
      ).run(
        b.campName !== undefined ? b.campName : existing.camp_name,
        b.tagline !== undefined ? b.tagline : existing.tagline,
        b.heroHeadline !== undefined ? b.heroHeadline : existing.hero_headline,
        b.contactEmail !== undefined ? b.contactEmail : existing.contact_email,
        b.contactPhone !== undefined ? b.contactPhone : existing.contact_phone,
        b.address !== undefined ? b.address : existing.address,
        b.instagramUrl !== undefined ? b.instagramUrl : existing.instagram_url,
        b.facebookUrl !== undefined ? b.facebookUrl : existing.facebook_url,
        b.linkedinUrl !== undefined ? b.linkedinUrl : existing.linkedin_url,
        b.restoredAreasNote !== undefined ? b.restoredAreasNote : existing.restored_areas_note,
        b.updates !== undefined ? JSON.stringify(b.updates) : existing.updates_json,
        b.donationConfig !== undefined ? JSON.stringify(b.donationConfig) : existing.donation_config_json
      );
    }

    const updated = db.prepare('SELECT * FROM site_settings WHERE key = ?').get('default');
    return res.json({ settings: mapSettings(updated) });
  } catch (error) {
    return next(error);
  }
});

router.get('/whatsapp/status', (_req, res) => {
  res.json(getWhatsAppQrStatus());
});

router.post('/whatsapp/connect', async (_req, res, next) => {
  try {
    res.json(await connectWhatsAppQr());
  } catch (error) {
    next(error);
  }
});

router.post('/whatsapp/disconnect', async (_req, res, next) => {
  try {
    res.json(await disconnectWhatsAppQr());
  } catch (error) {
    next(error);
  }
});

router.post('/whatsapp/send', async (req, res, next) => {
  try {
    const body = req.body || {};
    const recipients = (Array.isArray(body.recipients) ? body.recipients : [])
      .map((phone) => String(phone || '').replace(/\D/g, ''))
      .filter(Boolean);
    const message = typeof body.message === 'string' ? body.message : '';
    if (recipients.length === 0 || !message.trim()) {
      return res.status(400).json({ error: 'At least one recipient and a message are required.' });
    }

    const result = await sendWhatsAppQrMessage({
      recipients,
      subject: typeof body.subject === 'string' ? body.subject : 'WhatsApp notification',
      message,
    });
    return res.status(result.sent ? 200 : 409).json({
      ...result,
      recipients: recipients.map((phone) => `+${phone}`),
      ...(!result.sent ? { error: result.status } : {}),
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/whatsapp/test', async (req, res, next) => {
  try {
    const qrStatus = getWhatsAppQrStatus();
    if (qrStatus.status !== 'CONNECTED') {
      return res.status(409).json({ error: 'Connect the admin WhatsApp account before sending a test.' });
    }

    const db = getDb();
    const settingsRow = db
      .prepare('SELECT contact_phone, donation_config_json FROM site_settings WHERE key = ?')
      .get('default');
    const donationConfig = mapSettings(settingsRow).donationConfig || {};
    const requestedRecipient =
      typeof req.body?.recipient === 'string' ? req.body.recipient.trim() : '';
    const adminPhone = requestedRecipient;
    const recipients = String(adminPhone || '')
      .split(',')
      .map((phone) => phone.replace(/\D/g, ''))
      .filter(Boolean)
      .map((phone) => `+${phone}`);
    const result = await sendAdminWhatsAppNotification({
      adminPhone,
      callmebotKey: donationConfig.callmebotApiKey,
      subject: 'WhatsApp Admin Test',
      message: `WhatsApp test from Rewild Sri Lanka admin. Sender: ${qrStatus.sender || qrStatus.user}. This confirms the configured admin recipient can receive alerts.`,
    });

    return res.status(result.sent ? 200 : 409).json({
      ...result,
      recipient: recipients.join(', '),
      ...(!result.sent ? { error: result.status } : {}),
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/media/usage', (_req, res) => {
  const limitMb = Math.max(10, Number(process.env.MEDIA_STORAGE_LIMIT_MB || 100));
  const limitBytes = limitMb * 1024 * 1024;
  let usedBytes = 0;
  let count = 0;

  const uploadsDir = getUploadsDir();
  if (fs.existsSync(uploadsDir)) {
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile()) {
          usedBytes += fs.statSync(full).size;
          count += 1;
        }
      }
    };
    walk(uploadsDir);
  }

  const percent = Math.min(100, Math.round((usedBytes / limitBytes) * 100));
  const warningLevel = percent >= 90 ? 'critical' : percent >= 75 ? 'warning' : 'ok';
  return res.json({ usedBytes, limitBytes, count, percent, warningLevel, storageMode: 'disk' });
});

// Image upload
router.post('/upload', uploadImage.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided.' });
    }
    const url = await storeUploadedImage(req.file);
    return res.status(201).json({ url });
  } catch (error) {
    return next(error);
  }
});

export default router;
