import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync } from 'node:fs';

const result = spawnSync('npm', ['--prefix', 'PacePune', 'run', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_PACEPUNE_HOSTED_DEMO: '1' }
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const prototype = 'PacePune/dist/prototype';
mkdirSync(prototype, { recursive: true });
for (const path of ['admin.css', 'admin.js', 'assets', 'flows.html', 'gallery.html', 'icons.js', 'index.html', 'kit.html', 'maps.js', 'pace-pune-admin-overview.png', 'research.html', 'screens']) {
  cpSync(path, `${prototype}/${path}`, { recursive: true });
}
