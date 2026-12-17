import crypto from 'node:crypto';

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

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createAuthToken(user, secret) {
  const payload = {
    sub: String(user.id),
    email: user.email,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret || 'rewild-dev-secret')
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAuthToken(token, secret) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret || 'rewild-dev-secret')
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function md5Upper(value) {
  return crypto.createHash('md5').update(String(value)).digest('hex').toUpperCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 18;
}

export function cleanText(value, maxLen = 2000) {
  return String(value || '')
    .trim()
    .slice(0, maxLen);
}

export function csvSafeCell(value) {
  const str = String(value ?? '');
  const guarded = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '');
}

