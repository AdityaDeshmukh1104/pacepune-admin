import { STAFF_ACCOUNTS, normalizeStateWithClock, seedNotices } from './noticeModel.js';
import { createNoticeRouter } from './noticeRouter.js';

const STORE_KEY = 'pacepune-hosted-demo-notices-v1';
const TOKEN_PREFIX = 'local-demo:';
export const IS_HOSTED_DEMO = import.meta.env.VITE_PACEPUNE_HOSTED_DEMO === '1';

function readStore() {
  let store;
  try {
    store = JSON.parse(localStorage.getItem(STORE_KEY));
  } catch {
    // If storage is denied, writes will report an error rather than pretending to persist.
  }
  if (!Array.isArray(store?.notices) || !Number.isInteger(store.nextSeq)) {
    store = seedNotices();
    try {
      writeStore(store);
    } catch {
      // Preview sample data even if persistence is unavailable.
    }
  }
  return { ...store, notices: store.notices.map((notice) => normalizeStateWithClock(notice)) };
}

function writeStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function getDemoStaff(request) {
  const token = request.headers.authorization?.replace(/^Bearer /, '');
  if (!token?.startsWith(TOKEN_PREFIX)) return null;
  const { staffId, exp } = JSON.parse(decodeURIComponent(token.slice(TOKEN_PREFIX.length)));
  return exp > Date.now() ? STAFF_ACCOUNTS.find((account) => account.id === staffId) : null;
}

const route = createNoticeRouter({
  readStore,
  writeStore,
  withStoreLock: (update) => navigator.locks?.request(STORE_KEY, update) ?? update(),
  sendJson: (response, status, body) => Object.assign(response, { status, body }),
  readBody: async (request) => JSON.parse(request.body || '{}'),
  getAuthStaff: (request) => {
    try {
      return getDemoStaff(request);
    } catch {
      return null;
    }
  },
  signToken: ({ staffId, exp }) => TOKEN_PREFIX + encodeURIComponent(JSON.stringify({ staffId, exp }))
});

export async function hostedDemoFetch(url, options = {}) {
  if (url === '/api/admin/traffic-config') {
    return Response.json({ ok: true, configured: false, maskedKey: '' });
  }
  const response = {};
  let body = options.body;
  if (url === '/api/admin/login') {
    // Hosted profiles are role simulations. No password or production session is involved.
    const { staffId } = JSON.parse(body || '{}');
    body = JSON.stringify({ staffId, pin: STAFF_ACCOUNTS.find((account) => account.id === staffId)?.pin });
  }
  const headers = Object.fromEntries(new Headers(options.headers));
  await route({ url, method: options.method, headers, body }, response);
  return Response.json(response.body ?? { ok: false, error: 'Unknown demo endpoint.' }, { status: response.status ?? 404 });
}
