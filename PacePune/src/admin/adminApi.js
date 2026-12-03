import { IS_HOSTED_DEMO, hostedDemoFetch } from '../data/hostedDemo.js';
const TOKEN_KEY = 'pacepune-admin-token-v1';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage quota errors
  }
}

async function apiJson(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  const request = IS_HOSTED_DEMO ? hostedDemoFetch : fetch;
  const res = await request(path, { ...options, headers, cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function fetchAdminSession() {
  return apiJson('/api/admin/session');
}

export async function loginStaff(staffId, pin) {
  const res = await apiJson('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ staffId, pin })
  });
  setStoredToken(res.token);
  return res;
}

export function logoutStaff() {
  setStoredToken('');
}

export function fetchAdminNotices() {
  return apiJson('/api/admin/notices');
}

export function createAdminNotice(payload) {
  return apiJson('/api/admin/notices', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateAdminNotice(id, payload) {
  return apiJson(`/api/admin/notices/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function transitionAdminNotice(id, action, note = '') {
  return apiJson(`/api/admin/notices/${encodeURIComponent(id)}/transition`, {
    method: 'POST',
    body: JSON.stringify({ action, note })
  });
}

export function fetchTrafficConfig() {
  return apiJson('/api/admin/traffic-config');
}

export function saveTrafficConfig(apiKey) {
  return apiJson('/api/admin/traffic-config', {
    method: 'POST',
    body: JSON.stringify({ apiKey })
  });
}
