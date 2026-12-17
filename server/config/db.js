import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/rewild.db');

let db = null;

export function getDb() {
  if (!db) {
    throw new Error('SQLite database is not initialized. Call connectDatabase() first.');
  }
  return db;
}

export function connectDatabase(customPath) {
  if (db) return { mode: 'sqlite', path: customPath || DEFAULT_DB_PATH };

  const dbPath = (customPath || process.env.SQLITE_PATH || DEFAULT_DB_PATH).trim();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      location TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '',
      additional_images_json TEXT NOT NULL DEFAULT '[]',
      start_date TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning', 'Active', 'In Progress', 'Completed', 'On Hold')),
      area TEXT NOT NULL DEFAULT '0 ha',
      trees_planted INTEGER NOT NULL DEFAULT 0,
      target_trees INTEGER NOT NULL DEFAULT 1000,
      species_json TEXT NOT NULL DEFAULT '[]',
      volunteers_count INTEGER NOT NULL DEFAULT 0,
      objectives_json TEXT NOT NULL DEFAULT '[]',
      progress INTEGER NOT NULL DEFAULT 0,
      updates_json TEXT NOT NULL DEFAULT '[]',
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS volunteers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      volunteer_type TEXT NOT NULL DEFAULT 'Individual' CHECK (volunteer_type IN ('Individual', 'Group', 'School / Educational Institution', 'Organization')),
      group_name TEXT NOT NULL DEFAULT '',
      participants_count INTEGER NOT NULL DEFAULT 1,
      assigned_project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      application_ref_id INTEGER,
      arrival_date TEXT NOT NULL DEFAULT '',
      departure_date TEXT NOT NULL DEFAULT '',
      hours_logged INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Active', 'Scheduled', 'Completed', 'Inactive')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS volunteer_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      country TEXT NOT NULL,
      application_type TEXT NOT NULL DEFAULT 'Individual' CHECK (application_type IN ('Individual', 'Group', 'School / Educational Institution', 'Organization')),
      group_name TEXT NOT NULL DEFAULT '',
      participants_count INTEGER NOT NULL DEFAULT 1,
      contact_person TEXT NOT NULL DEFAULT '',
      additional_info TEXT NOT NULL DEFAULT '',
      arrival_date TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '2 weeks',
      experience TEXT NOT NULL DEFAULT '',
      motivation TEXT NOT NULL DEFAULT '',
      comments TEXT NOT NULL DEFAULT '',
      preferred_project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Under Review', 'Approved', 'Rejected', 'Completed', 'Cancelled')),
      admin_notes TEXT NOT NULL DEFAULT '',
      volunteer_ref_id INTEGER REFERENCES volunteers(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      donor_name TEXT NOT NULL,
      donor_email TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      frequency TEXT NOT NULL DEFAULT 'One-Time' CHECK (frequency IN ('One-Time', 'Monthly')),
      purpose TEXT NOT NULL DEFAULT 'General Reforestation Fund',
      project_ref_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'Recorded' CHECK (status IN ('Recorded', 'Pending Verification', 'Verified', 'Cancelled')),
      payment_reference TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      donated_at TEXT NOT NULL DEFAULT (date('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prospects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      interest_area TEXT NOT NULL DEFAULT 'General Inquiry' CHECK (interest_area IN ('Volunteering', 'School Visit', 'Group / Corporate', 'Donation / Sponsorship', 'General Inquiry')),
      message TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'Website Form',
      status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Qualified', 'Archived')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gallery_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Reforestation' CHECK (category IN ('Landscapes', 'Volunteers', 'Nursery', 'Reforestation', 'Camp')),
      section TEXT NOT NULL DEFAULT 'Central Highlands',
      caption TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      project_ref_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      camp_name TEXT NOT NULL DEFAULT 'Rewild Sri Lanka',
      tagline TEXT NOT NULL DEFAULT 'Mountain Reforestation Camp',
      hero_headline TEXT NOT NULL DEFAULT 'Together, We Can Rewild Sri Lanka.',
      contact_email TEXT NOT NULL DEFAULT 'hello@rewildsrilanka.org',
      contact_phone TEXT NOT NULL DEFAULT '+94 77 777 1348',
      address TEXT NOT NULL DEFAULT 'Central Highlands Camp, Sri Lanka',
      instagram_url TEXT NOT NULL DEFAULT '',
      facebook_url TEXT NOT NULL DEFAULT '',
      linkedin_url TEXT NOT NULL DEFAULT '',
      restored_areas_note TEXT NOT NULL DEFAULT '27.2 ha',
      updates_json TEXT NOT NULL DEFAULT '[]',
      donation_config_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL DEFAULT 'email',
      recipient TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_preview TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Queued',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const logCols = db.prepare('PRAGMA table_info(email_logs)').all();
  if (!logCols.some((c) => c.name === 'channel')) {
    db.exec("ALTER TABLE email_logs ADD COLUMN channel TEXT NOT NULL DEFAULT 'email';");
  }
  const setCols = db.prepare('PRAGMA table_info(site_settings)').all();
  if (!setCols.some((c) => c.name === 'donation_config_json')) {
    db.exec("ALTER TABLE site_settings ADD COLUMN donation_config_json TEXT NOT NULL DEFAULT '{}';");
  }

  console.log(`[db] SQLite ready at ${dbPath}`);
  return { mode: 'sqlite', path: dbPath };
}

export function disconnectDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

function parseJson(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function mapProject(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    slug: row.slug,
    name: row.name,
    location: row.location,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    coverImage: row.cover_image,
    additionalImages: parseJson(row.additional_images_json, []),
    startDate: row.start_date,
    status: row.status,
    area: row.area,
    treesPlanted: row.trees_planted,
    targetTrees: row.target_trees,
    species: parseJson(row.species_json, []),
    volunteersCount: row.volunteers_count,
    objectives: parseJson(row.objectives_json, []),
    progress: row.progress,
    updates: parseJson(row.updates_json, []),
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapApplication(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    applicationType: row.application_type,
    groupName: row.group_name,
    participantsCount: row.participants_count,
    contactPerson: row.contact_person,
    additionalInfo: row.additional_info,
    arrivalDate: row.arrival_date,
    duration: row.duration,
    experience: row.experience,
    motivation: row.motivation,
    comments: row.comments,
    preferredProject: row.project_name
      ? { _id: String(row.preferred_project_id), name: row.project_name, slug: row.project_slug }
      : row.preferred_project_id
        ? String(row.preferred_project_id)
        : null,
    status: row.status,
    adminNotes: row.admin_notes,
    volunteerRef: row.volunteer_ref_id ? String(row.volunteer_ref_id) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapVolunteer(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    country: row.country,
    volunteerType: row.volunteer_type,
    groupName: row.group_name,
    participantsCount: row.participants_count,
    assignedProject: row.project_name
      ? { _id: String(row.assigned_project_id), name: row.project_name, slug: row.project_slug }
      : row.assigned_project_id
        ? String(row.assigned_project_id)
        : null,
    applicationRef: row.application_ref_id ? String(row.application_ref_id) : null,
    arrivalDate: row.arrival_date,
    departureDate: row.departure_date,
    hoursLogged: row.hours_logged,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapDonation(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    amount: row.amount,
    currency: row.currency,
    frequency: row.frequency,
    purpose: row.purpose,
    projectRef: row.project_name
      ? { _id: String(row.project_ref_id), name: row.project_name, slug: row.project_slug }
      : row.project_ref_id
        ? String(row.project_ref_id)
        : null,
    status: row.status,
    paymentReference: row.payment_reference,
    notes: row.notes,
    donatedAt: row.donated_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapProspect(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    organization: row.organization,
    interestArea: row.interest_area,
    message: row.message,
    source: row.source,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapGalleryItem(row) {
  if (!row) return null;
  return {
    _id: String(row.id),
    id: row.id,
    title: row.title,
    category: row.category,
    section: row.section,
    caption: row.caption,
    imageUrl: row.image_url,
    projectRef: row.project_ref_id ? String(row.project_ref_id) : null,
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapSettings(row) {
  if (!row) return {};
  return {
    key: row.key,
    campName: row.camp_name,
    tagline: row.tagline,
    heroHeadline: row.hero_headline,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    address: row.address,
    instagramUrl: row.instagram_url,
    facebookUrl: row.facebook_url,
    linkedinUrl: row.linkedin_url,
    restoredAreasNote: row.restored_areas_note,
    updates: parseJson(row.updates_json, []),
    donationConfig: parseJson(row.donation_config_json, {}),
    updatedAt: row.updated_at,
  };
}
