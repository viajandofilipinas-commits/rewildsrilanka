const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const WHATSAPP_API_BASE = (
  import.meta.env.VITE_WHATSAPP_API_URL ||
  import.meta.env.VITE_WHATSAPP_QR_API_URL ||
  API_BASE
).replace(/\/$/, '');
const TOKEN_KEY = 'rewild_admin_token';

export function getStoredToken() {
  return sessionStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const { auth, apiBase = API_BASE, ...requestOptions } = options;
  const token = auth ? getStoredToken() : '';
  const headers = {
    ...(requestOptions.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(requestOptions.headers || {}),
  };

  const response = await fetch(`${apiBase}${path}`, {
    ...requestOptions,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
}

// Public endpoints
export const fetchPublicOverview = () => request('/api/public/overview');
export const submitVolunteerApplication = (payload) =>
  request('/api/public/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const lookupApplicationStatus = (id, email) =>
  request(
    `/api/public/applications/status?id=${encodeURIComponent(id)}&email=${encodeURIComponent(email)}`
  );
export const submitProspectInquiry = (payload) =>
  request('/api/public/prospects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const fetchDonationConfig = () => request('/api/public/donations/config');
export const createPayHereCheckout = (payload) =>
  request('/api/public/donations/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const fetchDonationStatus = (orderId) =>
  request(`/api/public/donations/status?orderId=${encodeURIComponent(orderId)}`);

// Auth endpoints
export const loginAdmin = (email, password) =>
  request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
export const fetchAdminMe = () => request('/api/auth/me', { auth: true });

// Protected admin endpoints
export const adminGet = (path) => request(`/api/admin${path}`, { auth: true });
export const adminPost = (path, payload) =>
  request(`/api/admin${path}`, {
    method: 'POST',
    auth: true,
    body: JSON.stringify(payload),
  });
export const adminPut = (path, payload) =>
  request(`/api/admin${path}`, {
    method: 'PUT',
    auth: true,
    body: JSON.stringify(payload),
  });
export const adminPatch = (path, payload) =>
  request(`/api/admin${path}`, {
    method: 'PATCH',
    auth: true,
    body: JSON.stringify(payload),
  });
export const adminDelete = (path) =>
  request(`/api/admin${path}`, {
    method: 'DELETE',
    auth: true,
  });
const whatsappAdminGet = (path) =>
  request(`/api/admin${path}`, {
    auth: true,
    apiBase: WHATSAPP_API_BASE,
    cache: 'no-store',
  });
const whatsappAdminPost = (path, payload) =>
  request(`/api/admin${path}`, {
    auth: true,
    apiBase: WHATSAPP_API_BASE,
    method: 'POST',
    body: JSON.stringify(payload),
  });
export const getWhatsAppQrStatus = () => whatsappAdminGet('/whatsapp/status');
export const connectWhatsAppQr = () => whatsappAdminPost('/whatsapp/connect', {});
export const disconnectWhatsAppQr = () => whatsappAdminPost('/whatsapp/disconnect', {});
export const sendWhatsAppTest = (recipient) =>
  whatsappAdminPost('/whatsapp/test', { recipient });

export const uploadAdminImage = (file) => {
  const formData = new FormData();
  formData.append('image', file);
  return request('/api/admin/upload', {
    method: 'POST',
    auth: true,
    body: formData,
  });
};

export async function downloadDonationsCsv() {
  const token = getStoredToken();
  const response = await fetch(`${API_BASE}/api/admin/donations/export.csv`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error('Could not export donations CSV.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rewild-donations-report.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
