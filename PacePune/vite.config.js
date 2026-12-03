import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAuthStaff, handleNoticesApi } from './server/noticesApi.js';
import { handleTrafficApi } from './server/trafficApi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mapsOrigin = process.env.VITE_GTFS_ORIGIN || 'https://maps.reclaim.city';
const apiOrigin = process.env.VITE_RECLAIM_API_ORIGIN || 'https://api.reclaim.city';

function paceNoticesPlugin() {
  const attach = (middlewares) => {
    middlewares.use(async (req, res, next) => {
      const reqPath = (req.url || '').split('?')[0];
      if (reqPath === '/admin' || reqPath === '/admin/') {
        req.url = '/admin.html' + (req.url.includes('?') ? '?' + req.url.split('?')[1] : '');
        return next();
      }
      if (reqPath === '/api/notices' || reqPath.startsWith('/api/admin/notices') || reqPath.startsWith('/api/admin/session') || reqPath.startsWith('/api/admin/login')) {
        try {
          const handled = await handleNoticesApi(req, res);
          if (handled !== false) return;
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: error.message || 'Server error' }));
          return;
        }
      }
      if (reqPath.startsWith('/api/traffic/') || reqPath.startsWith('/api/admin/traffic-config')) {
        try {
          const handled = await handleTrafficApi(req, res, getAuthStaff);
          if (handled !== false) return;
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: error.message || 'Server error' }));
          return;
        }
      }
      next();
    });
  };
  return {
    name: 'pacepune-notices-api',
    configureServer(server) { attach(server.middlewares); },
    configurePreviewServer(server) { attach(server.middlewares); }
  };
}

export default defineConfig({
  plugins: [react(), paceNoticesPlugin()],
  build: {
    chunkSizeWarningLimit: 850,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        admin: path.resolve(__dirname, 'admin.html')
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/maplibre-gl')) return 'maplibre-gl';
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) return 'react-vendor';
          if (id.includes('node_modules/qrcode')) return 'qrcode';
        }
      }
    }
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api/gtfs': {
        target: mapsOrigin,
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/api\/gtfs/, '')
      },
      '/api/reclaim-api': {
        target: apiOrigin,
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/api\/reclaim-api/, '')
      }
    }
  },
  preview: {
    host: true,
    port: 4173
  }
});
