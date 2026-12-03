# PacePune Admin

Pune transit operations workspace, its companion rider app, and the desktop design prototype.

- `/admin` opens the operations dashboard.
- `/` opens the rider companion.
- `/prototype/gallery.html` opens the click-through desktop design.

The Vercel build is a public demo. Select a sample staff role to view the dashboard. Demo notices and their audit history stay in the current browser and appear in Rider Alerts on the same origin. PMPML data is read-only from the public Reclaim City feed. TomTom key configuration is disabled in the hosted demo.

For local development, install dependencies with `npm --prefix PacePune ci` and run `npm --prefix PacePune run dev`. The local Node backend creates sample notices on first use and handles the normal local staff login and notices endpoints.
