import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const CONFIG_FILE = path.join(DATA_DIR, 'traffic-config.json');

// Pune metropolitan bounding box: [minLon, minLat, maxLon, maxLat]
const PUNE_BBOX = '73.71,18.43,74.03,18.66';
const CACHE_TTL_MS = 60_000;

let cachedResponse = null;
let cachedAt = 0;

async function readStoredConfig() {
  try {
    const raw = await fs.readFile(CONFIG_FILE, 'utf8');
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export async function getTomTomApiKey() {
  const envKey = process.env.TOMTOM_API_KEY || process.env.VITE_TOMTOM_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  const cfg = await readStoredConfig();
  return typeof cfg.apiKey === 'string' ? cfg.apiKey.trim() : '';
}

export async function saveTomTomApiKey(apiKey) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE, JSON.stringify({ apiKey: String(apiKey || '').trim(), updatedAt: Date.now() }, null, 2), 'utf8');
  cachedResponse = null;
  cachedAt = 0;
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function normalizeTomTomIncident(item, idx) {
  const props = item?.properties || {};
  const geom = item?.geometry || {};
  const rawCoords = geom.type === 'LineString'
    ? geom.coordinates
    : geom.type === 'MultiLineString'
      ? geom.coordinates?.[0] || []
      : geom.type === 'Point' && Array.isArray(geom.coordinates)
        ? [geom.coordinates]
        : [];

  const coords = rawCoords.filter((c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]));
  const center = coords.length ? coords[Math.floor(coords.length / 2)] : null;
  const events = Array.isArray(props.events) ? props.events : [];
  const description = events.map((e) => e.description).filter(Boolean).join(' · ') || 'Traffic incident';
  const delaySeconds = Number.isFinite(props.delay) ? props.delay : 0;
  const magnitude = Number.isFinite(props.magnitudeOfDelay) ? props.magnitudeOfDelay : 0;

  return {
    id: props.id || `tt-${idx}`,
    iconCategory: props.iconCategory ?? 0,
    magnitudeOfDelay: magnitude,
    severity: magnitude >= 3 || delaySeconds >= 600 ? 'high' : magnitude >= 2 || delaySeconds >= 240 ? 'moderate' : 'info',
    delaySeconds,
    delayMinutes: Math.round(delaySeconds / 60),
    lengthMeters: Number.isFinite(props.length) ? Math.round(props.length) : null,
    from: props.from || '',
    to: props.to || '',
    roadNumbers: Array.isArray(props.roadNumbers) ? props.roadNumbers : [],
    description,
    startTime: props.startTime || null,
    endTime: props.endTime || null,
    coords,
    center
  };
}

export async function handleTrafficApi(req, res, getAuthStaff) {
  const url = new URL(req.url || '/', 'http://localhost');
  const pathname = url.pathname;
  const method = (req.method || 'GET').toUpperCase();

  if (pathname === '/api/traffic/incidents' && method === 'GET') {
    const apiKey = await getTomTomApiKey();
    if (!apiKey) {
      return sendJson(res, 200, {
        ok: false,
        status: 'unconfigured',
        source: 'tomtom-v5',
        fetchedAt: Date.now(),
        bbox: PUNE_BBOX,
        incidents: [],
        error: 'TomTom API key is not configured. Set TOMTOM_API_KEY or configure it in Data health.'
      });
    }

    const force = url.searchParams.get('refresh') === '1';
    if (!force && cachedResponse && Date.now() - cachedAt < CACHE_TTL_MS) {
      return sendJson(res, 200, cachedResponse);
    }

    const fields = encodeURIComponent(
      '{incidents{type,geometry{type,coordinates},properties{id,iconCategory,magnitudeOfDelay,events{description,code},startTime,endTime,from,to,length,delay,roadNumbers}}}'
    );
    const endpoint = `https://api.tomtom.com/traffic/services/5/incidentDetails?key=${encodeURIComponent(apiKey)}&bbox=${PUNE_BBOX}&fields=${fields}&language=en-GB&timeValidityFilter=present`;

    try {
      const response = await fetch(endpoint, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8500)
      });
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`TomTom HTTP ${response.status}${text ? `: ${text.slice(0, 120)}` : ''}`);
      }
      const data = await response.json();
      const incidents = (data?.incidents || []).map(normalizeTomTomIncident).filter((i) => i.center);
      const payload = {
        ok: true,
        status: 'healthy',
        source: 'tomtom-v5',
        fetchedAt: Date.now(),
        bbox: PUNE_BBOX,
        count: incidents.length,
        incidents,
        error: ''
      };
      cachedResponse = payload;
      cachedAt = Date.now();
      return sendJson(res, 200, payload);
    } catch (error) {
      return sendJson(res, 200, {
        ok: false,
        status: 'unavailable',
        source: 'tomtom-v5',
        fetchedAt: Date.now(),
        bbox: PUNE_BBOX,
        incidents: [],
        error: error.message || 'TomTom Traffic Incidents API request failed.'
      });
    }
  }

  if (pathname === '/api/admin/traffic-config' && method === 'GET') {
    const staff = getAuthStaff?.(req);
    if (!staff) return sendJson(res, 401, { ok: false, error: 'Staff authentication required.' });
    const apiKey = await getTomTomApiKey();
    return sendJson(res, 200, {
      ok: true,
      configured: Boolean(apiKey),
      maskedKey: apiKey ? `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}` : ''
    });
  }

  if (pathname === '/api/admin/traffic-config' && method === 'POST') {
    const staff = getAuthStaff?.(req);
    if (!staff) return sendJson(res, 401, { ok: false, error: 'Staff authentication required.' });
    if (!staff.permissions?.draftNotices) {
      return sendJson(res, 403, { ok: false, error: `${staff.roleLabel} role cannot update API integrations.` });
    }
    try {
      const body = await readBody(req);
      await saveTomTomApiKey(body.apiKey || '');
      const apiKey = await getTomTomApiKey();
      return sendJson(res, 200, {
        ok: true,
        configured: Boolean(apiKey),
        maskedKey: apiKey ? `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}` : ''
      });
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Malformed traffic config payload.' });
    }
  }

  return false;
}
