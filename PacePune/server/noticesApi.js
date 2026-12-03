import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STAFF_ACCOUNTS, seedNotices, normalizeStateWithClock } from '../src/data/noticeModel.js';
import { createNoticeRouter } from '../src/data/noticeRouter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const NOTICES_FILE = path.join(DATA_DIR, 'notices.json');

const TOKEN_SECRET = process.env.PACEPUNE_ADMIN_SECRET || 'pacepune-local-staff-session-key-v1';

function signToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload?.staffId || !payload?.exp || Date.now() > payload.exp) return null;
    const staff = STAFF_ACCOUNTS.find((a) => a.id === payload.staffId);
    return staff || null;
  } catch {
    return null;
  }
}

let writeLock = Promise.resolve();

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(NOTICES_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.notices)) return parsed;
  } catch {
    // Initialize seed file
  }
  const initial = seedNotices();
  await fs.writeFile(NOTICES_FILE, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

async function readStore() {
  const store = await ensureStore();
  const now = Date.now();
  let mutated = false;
  const notices = store.notices.map((n) => {
    const updated = normalizeStateWithClock(n, now);
    if (updated !== n) mutated = true;
    return updated;
  });
  if (mutated) {
    await fs.writeFile(NOTICES_FILE, JSON.stringify({ ...store, notices }, null, 2), 'utf8');
  }
  return { ...store, notices };
}

function withStoreLock(fn) {
  const next = writeLock.then(fn, fn);
  writeLock = next.catch(() => {});
  return next;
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
  if (!raw) return {};
  return JSON.parse(raw);
}

export function getAuthStaff(req) {
  const auth = req.headers.authorization || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const headerToken = req.headers['x-admin-token'] || '';
  return verifyToken(bearer || String(headerToken));
}

function writeStore(store) {
  return fs.writeFile(NOTICES_FILE, JSON.stringify(store, null, 2), 'utf8');
}

export const handleNoticesApi = createNoticeRouter({
  readStore, writeStore, withStoreLock, sendJson, readBody, getAuthStaff, signToken
});
