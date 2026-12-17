import express from 'express';
import {
  getDb,
  mapApplication,
  mapGalleryItem,
  mapProject,
  mapProspect,
  mapSettings,
} from '../config/db.js';

const router = express.Router();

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

router.post('/applications', (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.fullName || !body.email || !body.phone || !body.country) {
      return res.status(400).json({
        error: 'Full name, email, phone / WhatsApp, and country are required.',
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
        String(body.fullName).trim(),
        String(body.email).trim().toLowerCase(),
        String(body.phone).trim(),
        String(body.country).trim(),
        body.applicationType || 'Individual',
        String(body.groupName || '').trim(),
        Math.max(1, Number(body.participantsCount) || 1),
        String(body.contactPerson || '').trim(),
        String(body.additionalInfo || '').trim(),
        String(body.arrivalDate || '').trim(),
        String(body.duration || '2 weeks').trim(),
        String(body.experience || '').trim(),
        String(body.motivation || '').trim(),
        String(body.comments || '').trim(),
        Number.isFinite(preferredProjectId) ? preferredProjectId : null
      );

    const created = db
      .prepare('SELECT * FROM volunteer_applications WHERE id = ?')
      .get(Number(info.lastInsertRowid));

    return res.status(201).json({
      application: mapApplication(created),
      message: 'Your volunteer application has been recorded for review by our camp team.',
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/prospects', (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO prospects (name, email, phone, organization, interest_area, message, source, status)
         VALUES (?, ?, ?, ?, ?, ?, 'Website Form', 'New')`
      )
      .run(
        String(body.name).trim(),
        String(body.email).trim().toLowerCase(),
        String(body.phone || '').trim(),
        String(body.organization || '').trim(),
        body.interestArea || 'General Inquiry',
        String(body.message || '').trim()
      );

    const created = db
      .prepare('SELECT * FROM prospects WHERE id = ?')
      .get(Number(info.lastInsertRowid));

    return res.status(201).json({
      prospect: mapProspect(created),
      message: 'Thank you for reaching out. Our team has received your inquiry.',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
