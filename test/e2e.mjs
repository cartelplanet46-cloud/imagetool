// End-to-end test: drives every tool in a real Chrome and checks the output files.
// Run: npm run serve (in another terminal), then: node test/e2e.mjs [baseURL]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node22/lib/node_modules/playwright'); }
const { chromium } = playwright;

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = (n) => join(HERE, 'fixtures', n);
const OUT = join(HERE, 'output');
mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || 'http://localhost:8080';

const results = [];
const errors = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '')); }

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

async function open(path) {
  await page.goto(BASE + path);
  await page.waitForFunction(() => window.CPApp);
}
async function add(files) {
  await page.setInputFiles('[data-file]', files.map(FX));
  await page.waitForFunction(() => CPApp.state.items.length && CPApp.state.items.every((i) => i.status !== 'loading'), null, { timeout: 60000 });
}
async function setOpt(name, value) {
  await page.evaluate(([n, v]) => {
    const f = document.querySelectorAll('[data-opts] [name="' + n + '"]');
    if (f[0].type === 'radio') f.forEach((r) => { r.checked = r.value === v; });
    else if (f[0].type === 'checkbox') f[0].checked = !!v;
    else f[0].value = v;
    f[0].dispatchEvent(new Event('input', { bubbles: true }));
    f[0].dispatchEvent(new Event('change', { bubbles: true }));
  }, [name, value]);
}
async function tab(id) { // open the tool's category first when it is folded
  const cat = await page.evaluate((id) => { const l = document.querySelector('.tool-tabs a[data-tool="' + id + '"]').closest('[data-list]'); return l.hidden ? l.dataset.list : ''; }, id);
  if (cat) await page.click('.tool-tabs [data-cat="' + cat + '"]');
  await page.click('.tool-tabs a[data-tool="' + id + '"]');
}
async function runTool() {
  await page.click('[data-run]');
  await page.waitForFunction(() => !CPApp.state.busy, null, { timeout: 120000 });
  await page.waitForTimeout(100);
}
// Reads every result (or the combined result) back as {name,type,size,w,h,head}
async function outputs() {
  return page.evaluate(async () => {
    const links = [...document.querySelectorAll('.queue a.dl, [data-results] a[download]')];
    const seen = new Set(), out = [];
    for (const a of links) {
      if (seen.has(a.href)) continue; seen.add(a.href);
      const b = await (await fetch(a.href)).blob();
      const head = Array.from(new Uint8Array(await b.slice(0, 8).arrayBuffer())).map((x) => x.toString(16).padStart(2, '0')).join('');
      let w = 0, h = 0;
      if (b.type.startsWith('image/') && b.type !== 'image/x-icon') {
        try { const bm = await createImageBitmap(b); w = bm.width; h = bm.height; } catch (e) { /* not decodable */ }
      }
      out.push({ name: a.getAttribute('download'), type: b.type, size: b.size, w, h, head });
    }
    return out;
  });
}
async function save(path) {
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click(path)]);
  const p = join(OUT, dl.suggestedFilename());
  await dl.saveAs(p);
  return p;
}
async function shot(name) { await page.screenshot({ path: join(OUT, name + '.png'), fullPage: false }); }

try {
  /* ---- Home + compress to target ---- */
  await open('/');
  await shot('01-home');
  await add(['photo-gps.jpg', 'logo-transparent.png', 'small.webp']);
  await setOpt('target', 50);
  await runTool();
  let o = await outputs();
  check('compress: 3 outputs', o.length === 3, o.map((x) => x.name + ' ' + Math.round(x.size / 1024) + 'KB').join(', '));
  check('compress: all ≤ 50KB', o.every((x) => x.size <= 50 * 1024));
  check('compress: png stays png', o.some((x) => x.name === 'logo-transparent.png' && x.type === 'image/png'));
  check('compress: never bigger than original', o.find((x) => x.name === 'logo-transparent.png').size <= 4573);
  await shot('02-compress-done');
  const zipPath = await save('[data-zip]');
  check('compress: ZIP download', zipPath.endsWith('.zip'), zipPath);

  /* ---- 20KB landing page preset ---- */
  await open('/compress/image-to-20kb/');
  check('20kb page preset', (await page.inputValue('[name=target]')) === '20');
  await add(['photo-gps.jpg']);
  await runTool();
  o = await outputs();
  check('compress to 20KB', o[0] && o[0].size <= 20 * 1024, o[0] && Math.round(o[0].size / 1024) + 'KB ' + o[0].w + 'x' + o[0].h);

  /* ---- quality mode + max width ---- */
  await setOpt('mode', 'quality'); await setOpt('quality', 60); await setOpt('maxw', '1280'); await setOpt('format', 'webp');
  await runTool();
  o = await outputs();
  check('compress quality+webp+maxw', o[0] && o[0].type === 'image/webp' && o[0].w === 1280, JSON.stringify(o[0]));

  /* ---- Convert: every input format to JPG ---- */
  await open('/convert/heic-to-jpg/');
  check('heic page preset jpg', (await page.inputValue('[name=format]')) === 'jpg');
  await add(['iphone.heic', 'pic.tiff', 'pic.bmp', 'anim.gif', 'vector.svg', 'camera.nef', 'photo-rot6.jpg']);
  const items = await page.evaluate(() => CPApp.state.items.map((i) => ({ n: i.name, s: i.status, w: i.w, h: i.h, e: i.error })));
  check('decode heic', items.find((i) => i.n === 'iphone.heic').s === 'ready', JSON.stringify(items.find((i) => i.n === 'iphone.heic')));
  check('decode tiff', items.find((i) => i.n === 'pic.tiff').w === 640);
  check('decode bmp/gif/svg', ['pic.bmp', 'anim.gif', 'vector.svg'].every((n) => items.find((i) => i.n === n).s === 'ready'));
  check('decode raw preview', items.find((i) => i.n === 'camera.nef').w === 1600, JSON.stringify(items.find((i) => i.n === 'camera.nef')));
  check('exif orientation applied', items.find((i) => i.n === 'photo-rot6.jpg').w === 800, JSON.stringify(items.find((i) => i.n === 'photo-rot6.jpg')));
  await shot('03-convert-queue');
  await runTool();
  o = await outputs();
  check('convert: 7 jpgs', o.length === 7 && o.every((x) => x.type === 'image/jpeg' && x.head.startsWith('ffd8')), o.map((x) => x.name).join(', '));

  for (const fmt of ['png', 'webp', 'bmp', 'ico', 'avif']) {
    const disabled = await page.evaluate((f) => document.querySelector('[name=format] option[value=' + f + ']').disabled, fmt);
    if (disabled) { check('convert to ' + fmt, true, 'not supported by this browser (option disabled)'); continue; }
    await page.click('[data-clear]');
    await add(['logo-transparent.png']);
    await setOpt('format', fmt);
    await runTool();
    o = await outputs();
    const want = { png: '89504e47', webp: '52494646', bmp: '424d', ico: '00000100', avif: '' }[fmt];
    check('convert to ' + fmt, o[0] && o[0].head.startsWith(want) && o[0].name.endsWith('.' + fmt), o[0] && o[0].name + ' ' + o[0].head);
  }

  /* ---- Tool switching keeps files ---- */
  await page.click('[data-clear]');
  await add(['photo-gps.jpg', 'small.webp']);
  await tab('resize');
  const kept = await page.evaluate(() => ({ n: CPApp.state.items.length, path: location.pathname, h1: document.querySelector('h1').textContent }));
  check('switch tool keeps files + updates URL', kept.n === 2 && kept.path === '/resize/', JSON.stringify(kept));

  /* ---- Resize ---- */
  await setOpt('percent', 25);
  await runTool();
  o = await outputs();
  check('resize 25%', o.find((x) => x.name.startsWith('photo-gps')).w === 600, o.map((x) => x.w + 'x' + x.h).join(','));
  await setOpt('mode', 'pixels'); await setOpt('width', 1000);
  await runTool(); o = await outputs();
  check('resize width 1000 keep ratio', o[0].w === 1000 && o[0].h === 667, o[0].w + 'x' + o[0].h);
  await setOpt('mode', 'preset'); await setOpt('preset', 'passport');
  await runTool(); o = await outputs();
  check('resize passport preset', o.every((x) => x.w === 413 && x.h === 531), o.map((x) => x.w + 'x' + x.h).join(','));

  /* ---- Keep editing chain ---- */
  await page.click('[data-chain]');
  await page.waitForFunction(() => CPApp.state.items.length === 2 && CPApp.state.items.every((i) => i.status === 'ready'));
  const chained = await page.evaluate(() => CPApp.state.items.map((i) => i.w + 'x' + i.h));
  check('chain results into next tool', chained.every((s) => s === '413x531'), chained.join(','));

  /* ---- Crop ---- */
  await tab('crop');
  await page.click('[data-clear]');
  await add(['photo-gps.jpg']);
  await page.waitForSelector('.crop-box');
  await setOpt('aspect', '1');
  await page.evaluate(() => { const s = document.querySelector('[name=aspect]'); s.onchange(); });
  await shot('04-crop');
  await runTool(); o = await outputs();
  check('crop 1:1', o[0] && Math.abs(o[0].w - o[0].h) <= 1, o[0] && o[0].w + 'x' + o[0].h);
  // drag a corner
  await page.locator('.crop-box').scrollIntoViewIfNeeded();
  const box = await page.locator('.crop-box .h.se').boundingBox();
  await page.mouse.move(box.x + 9, box.y + 9); await page.mouse.down(); await page.mouse.move(box.x - 100, box.y - 100, { steps: 5 }); await page.mouse.up();
  await runTool(); o = await outputs();
  check('crop after drag still square & smaller', o[0] && Math.abs(o[0].w - o[0].h) <= 2 && o[0].w < 1300, o[0] && o[0].w + 'x' + o[0].h);

  /* ---- Rotate ---- */
  await tab('rotate');
  await page.click('[data-rot="90"]');
  await runTool(); o = await outputs();
  check('rotate 90', o[0].w === 1600 && o[0].h === 2400, o[0].w + 'x' + o[0].h);
  await page.click('[data-rot="-90"]'); await setOpt('angle', 10);
  await runTool(); o = await outputs();
  check('straighten 10° expands canvas', o[0].w > 2400, o[0].w + 'x' + o[0].h);
  await shot('05-rotate');

  /* ---- Filters ---- */
  await tab('edit');
  await page.click('[data-filter] button[data-v=vintage]');
  await page.waitForTimeout(400);
  await shot('06-filters');
  await runTool(); o = await outputs();
  check('filters output', o[0] && o[0].type === 'image/jpeg' && o[0].w === 2400);

  /* ---- Watermark (text + logo) ---- */
  await tab('watermark');
  await setOpt('text', '© Cartel Planet');
  await page.waitForTimeout(300);
  await shot('07-watermark');
  await runTool(); o = await outputs();
  check('watermark text', o[0] && o[0].w === 2400);
  await setOpt('mode', 'logo');
  await page.setInputFiles('[name=logofile]', FX('logo-transparent.png'));
  await page.waitForTimeout(300);
  await setOpt('position', 'tile');
  await runTool(); o = await outputs();
  check('watermark logo tiled', o[0] && o[0].w === 2400);

  /* ---- EXIF ---- */
  await tab('exif');
  await page.click('[data-clear]');
  await add(['photo-gps.jpg', 'logo-transparent.png', 'photo-rot6.jpg']);
  await page.waitForSelector('[data-meta] .warn');
  check('location is covered until asked for', !/28\.61/.test(await page.textContent('[data-meta]')));
  await page.click('[data-gps]');
  const metaText = await page.textContent('[data-meta]');
  check('exif shows GPS + camera', /28\.6138/.test(metaText) && /TestCam/.test(metaText), metaText.slice(0, 160));
  await shot('08-exif');
  await runTool();
  const cleaned = await page.evaluate(async () => {
    const out = [];
    for (const it of CPApp.state.items) {
      const buf = await it.result.blob.arrayBuffer();
      const info = IMG.readExif(buf);
      const bm = await createImageBitmap(it.result.blob);
      out.push({ n: it.result.name, gps: info.gps, meta: info.hasMeta, fields: Object.keys(info.fields).length, w: bm.width, h: bm.height, note: it.result.note });
    }
    return out;
  });
  check('exif stripped from all', cleaned.every((c) => !c.gps && !c.meta && c.fields === 0), JSON.stringify(cleaned));
  check('exif jpg lossless', /no quality loss/.test(cleaned[0].note));
  check('exif rotated photo keeps visual orientation', cleaned[2].w === 800 && cleaned[2].h === 1200, cleaned[2].w + 'x' + cleaned[2].h);

  /* ---- PDF ---- */
  await tab('pdf');
  await page.click('.item[data-idx="1"] [data-up]');
  const order = await page.evaluate(() => CPApp.state.items.map((i) => i.name));
  check('pdf reorder', order[0] === 'logo-transparent.png', order.join(','));
  await runTool();
  const pdfPath = await save('[data-results] a[download]');
  const pdfInfo = await page.evaluate(async () => {
    const a = document.querySelector('[data-results] a[download]');
    const t = await (await fetch(a.href)).text();
    return { head: t.slice(0, 8), pages: (t.match(/\/Type \/Page\b/g) || []).length, eof: t.trim().endsWith('%%EOF') };
  });
  check('pdf has 3 pages', pdfInfo.head.startsWith('%PDF-1.4') && pdfInfo.pages === 3 && pdfInfo.eof, JSON.stringify(pdfInfo) + ' ' + pdfPath);

  /* ---- Combine ---- */
  await tab('combine');
  await page.waitForSelector('[data-stage] canvas');
  await shot('09-combine');
  await runTool(); o = await outputs();
  check('combine side by side (matches shortest image)', o[0] && o[0].h === 600 + 20 && o[0].w > 2000, o[0] && o[0].w + 'x' + o[0].h);
  await setOpt('layout', 'grid');
  await runTool(); o = await outputs();
  check('combine grid', o[0] && o[0].w > 0, o[0] && o[0].w + 'x' + o[0].h);

  /* ---- Favicon ---- */
  await tab('favicon');
  await page.waitForSelector('.fav-row canvas');
  await shot('10-favicon');
  await runTool();
  const favZip = await save('[data-results] a[download]');
  check('favicon zip', favZip.endsWith('favicon-package.zip'), favZip);

  /* ---- Palette ---- */
  await tab('palette');
  await page.waitForSelector('.swatches .sw');
  const sw = await page.$$eval('.swatches .hex', (n) => n.map((x) => x.textContent));
  check('palette swatches (deduped)', sw.length >= 1 && new Set(sw).size === sw.length && sw.every((h) => /^#[0-9A-F]{6}$/.test(h)), sw.join(' '));
  await page.click('.pick canvas', { position: { x: 30, y: 30 } });
  check('colour picker', await page.isVisible('[data-picked] .sw'));
  await shot('11-palette');

  /* ---- Base64 ---- */
  await tab('base64');
  await page.waitForSelector('textarea.b64');
  const b64 = await page.inputValue('textarea.b64');
  check('base64 data uri', b64.startsWith('data:image/'), b64.slice(0, 30));

  /* ---- Errors & UX ---- */
  await page.setInputFiles('[data-file]', FX('notes.txt'));
  await page.waitForTimeout(200);
  check('rejects non-image', /not images/.test(await page.textContent('[data-toast]')));

  /* ---- Mobile layout ---- */
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await m.goto(BASE + '/compress/image-to-20kb/');
  await m.waitForFunction(() => window.CPApp);
  await m.screenshot({ path: join(OUT, '12-mobile.png') });
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('mobile: no horizontal overflow', !overflow);
  await m.close();

  /* ---- Dark mode ---- */
  await page.goto(BASE + '/');
  await page.click('[data-theme-toggle]');
  await page.waitForTimeout(200);
  await shot('13-dark');
} catch (e) {
  check('test run', false, e.stack);
} finally {
  check('no JS errors in console', errors.length === 0, errors.slice(0, 5).join(' | '));
  writeFileSync(join(OUT, 'results.json'), JSON.stringify(results, null, 2));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log('\n' + (results.length - failed) + '/' + results.length + ' checks passed');
  process.exit(failed ? 1 : 0);
}
