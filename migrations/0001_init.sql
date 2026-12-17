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

