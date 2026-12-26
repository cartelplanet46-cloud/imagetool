// Opens every page at 12 widths and checks layout, links, SEO tags and page weight.
// Run: npm run serve, then node test/pages.mjs [baseURL]
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node22/lib/node_modules/playwright'); }
const PUB = join(dirname(fileURLToPath(import.meta.url)), '..', 'public'), BASE = process.argv[2] || 'http://localhost:8080';
const WIDTHS = [320, 360, 375, 390, 412, 480, 600, 768, 1024, 1280, 1440, 1920];
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name === 'index.html' ? [d] : []));
const PATHS = walk(PUB).map((d) => (d.slice(PUB.length) + '/').replace(/\\/g, '/')).sort();
let pass = 0, fail = 0;
const check = (name, bad) => { bad.length ? fail++ : pass++; console.log((bad.length ? 'FAIL ' : 'PASS ') + name + (bad.length ? ' — ' + bad.slice(0, 12).join(' | ') : '')); };

/* ---- files on disk ---- */
const site = PATHS.map((p) => { const h = readFileSync(join(PUB, p, 'index.html'), 'utf8'), m = (r) => (h.match(r) || [])[1] || ''; return { p, h, title: m(/<title>([^<]*)/), desc: m(/name="description" content="([^"]*)/), canon: m(/rel="canonical" href="([^"]*)/), h1: (h.match(/<h1[\s>]/g) || []).length, noindex: /name="robots" content="[^"]*noindex/.test(h) }; });
const indexed = site.filter((x) => !x.noindex), dup = (k) => indexed.filter((x) => indexed.some((y) => y !== x && y[k] === x[k])).map((x) => x.p + ' ' + k);
check('one H1, title, description and canonical on every page', site.flatMap((x) => (x.h1 !== 1 ? [x.p + ' h1=' + x.h1] : []).concat(x.title && x.desc ? [] : [x.p + ' empty'], x.canon.endsWith('.in' + x.p) ? [] : [x.p + ' canonical ' + x.canon])));
check('titles and descriptions are unique', dup('title').concat(dup('desc')));
const exists = (u) => { const f = join(PUB, decodeURI(u.split(/[?#]/)[0])); return existsSync(f.endsWith('/') ? join(f, 'index.html') : f); };
check('every internal link and file exists', site.flatMap((x) => [...x.h.matchAll(/(?:href|src)="(\/[^"/][^"]*|\/)"/g)].map((m) => m[1]).filter((u) => !exists(u)).map((u) => x.p + ' → ' + u)));
const sm = [...readFileSync(join(PUB, 'sitemap.xml'), 'utf8').matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
check('sitemap lists every indexable page once', indexed.filter((x) => sm.filter((s) => s === x.p).length !== 1).map((x) => x.p).concat(sm.filter((s) => !indexed.some((x) => x.p === s)).map((s) => 'extra ' + s)));
check('structured data is valid JSON and has no FAQPage', site.flatMap((x) => [...x.h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => { try { JSON.parse(m[1]); return /FAQPage/.test(m[1]) ? [x.p + ' FAQPage'] : []; } catch (e) { return [x.p + ' ' + e.message]; } })));
const text = (h) => h.replace(/<(script|style|svg|nav|header|footer)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').split(/\s+/).length;
check('no thin pages (250 words or more)', indexed.map((x) => [x.p, text(x.h)]).filter((x) => x[1] < 250).map((x) => x.join(' ')));

/* ---- layout in the browser ---- */
const browser = await playwright.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const over = [], errs = [], small = [], hidden = [], queue = [...PATHS];
await Promise.all([1, 2, 3, 4].map(async () => {
  const ctx = await browser.newContext({ serviceWorkers: 'block' }), page = await ctx.newPage(); let at = '';
  page.on('pageerror', (e) => errs.push(at + ' ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(at + ' ' + m.text()); });
  for (let p; (p = queue.shift());) {
    at = p; await page.setViewportSize({ width: 1280, height: 800 }); await page.goto(BASE + p);
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w < 700 ? 780 : 900 });
      const r = await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => {
        const W = document.documentElement.clientWidth, h1 = document.querySelector('h1').getBoundingClientRect();
        ok({ over: document.documentElement.scrollWidth - W, h1: h1.width > 0 && h1.left >= 0 && h1.right <= W + 1,
          small: [...document.querySelectorAll('header a, header button, .tool-tabs a, .tool-tabs button, main .btn')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && getComputedStyle(e).visibility !== 'hidden' && (b.height < 24 || b.width < 24); }).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20)) });
      })));
      if (r.over > 0) over.push(p + '@' + w + ' +' + r.over); if (!r.h1) hidden.push(p + '@' + w); if (r.small.length) small.push(p + '@' + w + ' ' + r.small[0]);
    }
  }
  await ctx.close();
}));
await browser.close();
const n = PATHS.length + ' pages × ' + WIDTHS.length + ' widths';
check('no sideways scrolling: ' + n, over); check('heading visible: ' + n, hidden); check('buttons large enough to tap: ' + n, small); check('no JavaScript errors on any page', errs);
console.log('\n' + pass + '/' + (pass + fail) + ' page checks passed');
process.exit(fail ? 1 : 0);
