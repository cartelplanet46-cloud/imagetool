// Renders public/og-image.png (1200x630) from build/og.html. Needs Playwright + Chrome.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const logo = 'data:image/png;base64,' + readFileSync(join(ROOT, 'public/assets/img/logo.png')).toString('base64');
const html = readFileSync(join(ROOT, 'build/og.html'), 'utf8').replace('LOGO', logo);
const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.screenshot({ path: join(ROOT, 'public/og-image.png') });
await b.close();
console.log('og-image.png written');
