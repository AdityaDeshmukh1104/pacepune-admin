import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAuthStaff, handleNoticesApi } from './noticesApi.js';
import { handleTrafficApi } from './trafficApi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const MAPS_ORIGIN = process.env.VITE_GTFS_ORIGIN || 'https://maps.reclaim.city';
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp'
};

async function proxyGtfs(req, res, pathname) {
  const upstreamPath = pathname.replace(/^\/api\/gtfs/, '') || '/';
  try {
    const response = await fetch(`${MAPS_ORIGIN}${upstreamPath}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(9000)
    });
    res.statusCode = response.status;
    res.setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    const buf = Buffer.from(await response.arrayBuffer());
    res.end(buf);
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: error.message || 'Upstream GTFS unavailable' }));
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname.startsWith('/api/traffic/') || pathname.startsWith('/api/admin/traffic-config')) {
    const handled = await handleTrafficApi(req, res, getAuthStaff);
    if (handled !== false) return;
  }

  if (pathname === '/api/notices' || pathname.startsWith('/api/admin/')) {
    const handled = await handleNoticesApi(req, res);
    if (handled !== false) return;
  }

  if (pathname.startsWith('/api/gtfs/')) {
    return proxyGtfs(req, res, pathname);
  }

  let rel = pathname === '/' ? '/index.html' : pathname === '/admin' ? '/admin.html' : pathname;
  const safePath = path.normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(DIST_DIR, safePath);

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.end(data);
  } catch {
    res.statusCode = 404;
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`PacePune server listening on http://localhost:${PORT}`);
});
