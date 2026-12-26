// Browser tests for the workspace and the analysis, DPI, print, SVG, split, grid, profile, social and audit tools.
// Groups run side by side, each in its own page. Run: npm run serve, then node test/tools.mjs [baseURL]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node22/lib/node_modules/playwright'); }
const HERE = dirname(fileURLToPath(import.meta.url)), FX = (n) => join(HERE, 'fixtures', n), OUT = join(HERE, 'output');
mkdirSync(OUT, { recursive: true });
const BASE = process.argv[2] || 'http://localhost:8080';
const only = process.argv[3] && process.argv[3].split(','); // optional: run some groups, e.g. node test/tools.mjs http://localhost:8080 svg,split
const browser = await playwright.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
let pass = 0, fail = 0;
const check = (name, ok, detail) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (!ok && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 400) : '')); };

async function group(name, path, fn, opts = {}) {
  if (only && !only.includes(name)) return;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], serviceWorkers: opts.sw ? 'allow' : 'block' });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !(opts.allow && opts.allow.test(m.text()))) errors.push(m.text()); });
  if (opts.limited) await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, type, q) { return real.call(this, cb, /webp|avif/.test(type) ? 'image/png' : type, q); }; delete window.createImageBitmap; delete window.Worker; delete window.OffscreenCanvas; });
  const t = {
    page, ctx,
    settle: () => page.waitForFunction(() => !CPApp.state.busy && CPApp.state.items.every((i) => i.status !== 'loading')),
    async add(files) { const n = await page.evaluate(() => CPApp.state.items.length); await page.setInputFiles('[data-file]', files.map(FX)); await page.waitForFunction((k) => CPApp.state.items.length === k && CPApp.state.items.every((i) => i.status !== 'loading'), n + files.length); await page.waitForTimeout(250); },
    async set(k, v) { await page.evaluate(([k, v]) => { const f = [...document.querySelectorAll('[data-opts] [name="' + k + '"], .calc [name="' + k + '"]')]; if (f[0].type === 'radio') f.find((x) => x.value === v).checked = true; else if (f[0].type === 'checkbox') f[0].checked = v; else f[0].value = v; const el = f[0].type === 'radio' ? f.find((x) => x.value === v) : f[0]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [k, v]); await page.waitForTimeout(200); },
    async run() { await page.click('[data-run]'); await page.waitForFunction(() => !CPApp.state.busy && !document.querySelector('[data-results]').hidden, null, { timeout: 60000 }); await page.waitForTimeout(100); },
    async tool(id) { await page.evaluate((id) => { const l = document.querySelector('.tool-tabs a[data-tool="' + id + '"]').closest('[data-list]'); if (l.hidden) document.querySelector('[data-cat="' + l.dataset.list + '"]').click(); }, id); await page.click('.tool-tabs a[data-tool="' + id + '"]'); await t.settle(); await page.waitForTimeout(250); },
    async file(sel) { const [d] = await Promise.all([page.waitForEvent('download'), page.click(sel)]); const p = join(OUT, name + '-' + d.suggestedFilename()); await d.saveAs(p); return { name: d.suggestedFilename(), buf: readFileSync(p), path: p }; },
    text: (sel) => page.locator(sel).first().innerText(),
    // result facts for every image: name, type, size, dimensions and stored DPI
    results: () => page.evaluate(async () => Promise.all(CPApp.state.items.filter((i) => i.result).map(async ({ result: r }) => { const info = CPMeta.inspect(await r.blob.arrayBuffer(), r.name); return { name: r.name, type: r.blob.type, size: r.blob.size, w: info.width, h: info.height, dpi: info.dpi && Math.round(info.dpi.x), note: r.note, parts: r.parts && r.parts.map((p) => [p.name, p.w, p.h]) }; }))),
  };
  try { await page.goto(BASE + path); await page.waitForFunction(() => window.CPApp); await fn(t, page); }
  catch (e) { check(name + ': finished', false, e.message); await page.screenshot({ path: join(OUT, 'fail-' + name + '.png') }); }
  check(name + ': no JavaScript errors', !errors.length, errors);
  await ctx.close();
}
const zipNames = (buf) => { const out = []; for (let i = 0; i < buf.length - 46; i++) if (buf.readUInt32LE(i) === 0x02014b50) { const n = buf.readUInt16LE(i + 28); out.push(buf.subarray(i + 46, i + 46 + n).toString()); i += 45 + n; } return out; };

await Promise.all([
  group('workspace', '/resize/', async (t, page) => {
    await t.add(['sharp-300dpi.jpg', 'odd-size.png']);
    await t.set('percent', 50); await t.run();
    let r = await t.results();
    check('resize keeps the stored DPI', r[0].dpi === 300 && r[0].w === 600, r);
    await t.tool('compress');
    check('unused results are offered to the next tool', /Continue from your Resize results/.test(await t.text('[data-pending]')));
    await page.click('[data-usepending]'); await t.settle();
    const dims = () => page.evaluate(() => CPApp.state.items.map((i) => i.w + 'x' + i.h).join());
    check('offered results are applied', (await dims()) === '600x450,151x100', await dims());
    await t.tool('rotate'); await page.click('[data-rot="90"]'); await t.run(); await page.click('[data-chain]'); await t.settle();
    check('second step builds on the first', (await dims()) === '450x600,100x151', await dims());
    check('history is listed', /Resize → Rotate & flip/.test(await t.text('.steps-done')), await t.text('.steps-done'));
    await page.click('[data-undo]'); await t.settle(); check('undo', (await dims()) === '600x450,151x100', await dims());
    await page.click('[data-redo]'); await t.settle(); check('redo', (await dims()) === '450x600,100x151', await dims());
    const z = await t.file('[data-saveall]'); check('save all as ZIP', zipNames(z.buf).length === 2, zipNames(z.buf));
    await page.click('[data-original]'); await t.settle(); check('back to originals', (await dims()) === '1200x900,301x200', await dims());
    check('original file untouched', await page.evaluate(() => CPApp.state.items[0].file === CPApp.state.items[0].versions[0].file && CPApp.state.items[0].size === 281171));
    await t.tool('favicon'); check('single-image tools keep the whole workspace', (await dims()).split(',').length === 2);
    await page.evaluate(() => document.querySelector('footer a[href="/compress/image-to-20kb/"]').click()); await page.waitForFunction(() => location.pathname === '/compress/image-to-20kb/');
    check('preset pages open without losing images', (await page.evaluate(() => CPApp.state.items.length)) === 2 && (await page.inputValue('[name=target]')) === '20' && /20KB/.test(await t.text('h1')));
    await page.goBack(); await page.waitForFunction(() => location.pathname === '/favicon-generator/'); check('browser back returns to the tool', await page.evaluate(() => CPApp.state.tool === 'favicon'));
    await t.tool('dpiconvert'); await page.waitForFunction(() => /How to use the DPI converter/i.test(document.querySelector('[data-page-body]').textContent)); check('guide below changes with the tool', true);
    await page.click('[data-remove]'); check('remove one image', (await page.evaluate(() => CPApp.state.items.length)) === 1);
    await page.click('[data-clear]'); check('clear workspace', await page.isVisible('[data-drop]'));
  }),

  group('input', '/image-size-checker/', async (t, page) => {
    const b64 = readFileSync(FX('odd-size.png')).toString('base64');
    const give = (ev) => page.evaluate(([b, ev]) => { const u = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), d = new DataTransfer(); d.items.add(new File([u], ev + '.png', { type: 'image/png' })); (ev === 'paste' ? document.body : window).dispatchEvent(ev === 'paste' ? new ClipboardEvent('paste', { clipboardData: d, bubbles: true }) : new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); }, [b64, ev]);
    await give('drop'); await t.settle(); await give('paste'); await page.waitForFunction(() => CPApp.state.items.length === 2); await t.settle();
    check('drag and drop, then paste', (await page.evaluate(() => CPApp.state.items.map((i) => i.name + i.status).join())) === 'drop.pngready,paste.pngready');
    await page.click('[data-clear]');
    await t.add(['broken.jpg', 'empty.png', 'sharp-300dpi.jpg']);
    const st = await page.evaluate(() => CPApp.state.items.map((i) => [i.status, i.error]));
    check('damaged and empty files show an error, good ones still work', st[0][0] === 'error' && /empty/.test(st[1][1]) && st[2][0] === 'ready', st);
  }),

  group('size', '/image-size-checker/', async (t, page) => {
    await t.add(['sharp-300dpi.jpg', 'odd-size.png', 'gray16.png', 'editor.svg', 'iphone.heic', 'camera.nef']);
    let s = await t.text('[data-stage]');
    for (const w of ['1200 × 900 px', '2,81,171 bytes|281,171 bytes', '274.58 KB', '0.268 MB', 'JPEG', '1.08 MP', '4:3', '300 DPI', '8 bits']) check('size report: ' + w, new RegExp(w.replace(/[.]/g, '\\.')).test(s), s);
    await page.click('.rep-row [data-copy]'); check('copy one value', (await page.evaluate(() => navigator.clipboard.readText())) === '1200 × 900 px');
    await page.click('[data-rep=copy]'); await page.waitForTimeout(200); check('copy full report', /Width \(px\): 1200[\s\S]*Megapixels: 1.08/.test(await page.evaluate(() => navigator.clipboard.readText())));
    const csv = (await t.file('[data-rep=csv]')).buf.toString(), json = JSON.parse((await t.file('[data-rep=json]')).buf.toString());
    check('CSV has one row per image', csv.trim().split('\r\n').length === 7 && /odd-size\.png,PNG,301,200/.test(csv), csv);
    check('JSON values', json.length === 6 && json[1]['DPI horizontal'] === 150 && json[1]['DPI vertical'] === 75 && json[2]['Bit depth'] === 16 && json[4]['Width (px)'] === 1200, json);
    check('RAW shows the preview size', json[5]['Width (px)'] === 1600, json[5]);
    await page.click('.item[data-idx="3"] [data-select]'); await page.waitForTimeout(300); check('SVG explained', /vector image/.test(await t.text('[data-stage]')));
  }),

  group('analyse', '/image-resolution-checker/', async (t, page) => {
    await t.add(['photo-gps.jpg']);
    await t.set('cw', 1200); await t.set('ch', 800);
    let s = await t.text('[data-stage]'); check('resolution: total pixels and comparison', /3,840,000/.test(s) && /Your size\s+1200 × 800\s+Fills it/.test(s) && /4K UHD\s+3840 × 2160\s+Needs 1\.6× enlarging/.test(s), s);
    await t.tool('ratio'); s = await t.text('[data-stage]'); check('ratio finder', /3:2/.test(s) && /1\.5/.test(s) && /Landscape/.test(s) && /exact match/.test(s), s);
    await t.tool('dpicheck'); s = await t.text('[data-stage]'); check('dpi checker', /Horizontal DPI/.test(s) && /Print size at 300 DPI\s+8 × 5\.33 in/.test(s) && /A4/.test(s), s);
    await t.add(['logo-transparent.png']); await page.waitForTimeout(200); await page.click('.item[data-idx="1"] [data-select]'); await page.waitForTimeout(300); check('missing DPI is stated', /no DPI value/.test(await t.text('[data-stage]')));
    await page.click('.item[data-idx="0"] [data-select]');
    await t.tool('metadata'); s = await t.text('[data-stage]'); check('metadata: camera shown, GPS covered', /TestCam/.test(s) && !/28\.61/.test(s) && /place where it was taken/.test(s), s);
    check('metadata: missing fields labelled', /Not in this file/.test(s));
    let j = JSON.parse((await t.file('[data-rep=json]')).buf.toString()); check('GPS kept out of exports until shown', !/28\.61/.test(JSON.stringify(j)) && /hidden/.test(j[0].Location), j[0]);
    await page.click('[data-showgps]'); await page.waitForTimeout(300); check('GPS shown on request', /28\.613889/.test(await t.text('[data-stage]')));
    await page.click('[data-clear]'); await t.add(['exif.webp']); check('empty field told apart from missing', /Software\s+Present, but empty/.test(await t.text('[data-stage]')), await t.text('[data-stage]'));
    await t.tool('exif'); await t.run(); const clean = await page.evaluate(async () => { const i = CPMeta.inspect(await CPApp.state.items[0].result.blob.arrayBuffer()); return [i.hasMeta, i.width, CPApp.state.items[0].result.note]; }); check('WEBP metadata removed without re-encoding', !clean[0] && clean[1] === 200 && /no quality loss/.test(clean[2]), clean);
  }),

  group('quality', '/image-quality-analyzer/', async (t, page) => {
    await t.add(['sharp-300dpi.jpg', 'blurred.jpg', 'gray16.png']); await page.waitForSelector('.verdict');
    const read = async (n) => { await page.click('.item[data-idx="' + n + '"] [data-select]'); await page.waitForTimeout(500); await page.waitForSelector('.verdict'); return t.text('[data-stage]'); };
    const a = await read(0), b = await read(1), c = await read(2);
    check('sharp photo reads as sharp', /Sharpness on a screen\s+(Sharp|Fairly sharp)/.test(a), a); check('blurred photo reads as soft', /Sharpness on a screen\s+(Soft|Very soft)/.test(b), b); check('tiny image is not suitable for print', /Too few pixels/.test(c), c);
    const j = JSON.parse((await t.file('[data-rep=json]')).buf.toString()); check('quality export', j.length === 3 && j[0].Printing && j[0]['Social media'], j);
  }),

  group('dpi', '/dpi-converter/', async (t, page) => {
    await t.add(['photo-gps.jpg', 'odd-size.png', 'pic.bmp', 'dpi.tiff', 'exif.webp']); await t.run();
    let r = await t.results(); check('300 DPI set on every format', r.length === 5 && r.every((x) => x.dpi === 300), r);
    check('pixels unchanged', r[0].w === 2400 && r[1].w === 301 && /Pixels unchanged/.test(r[0].note), r); check('WEBP becomes JPG', r[4].type === 'image/jpeg', r[4]);
    check('JPG size barely changes, so it was not re-encoded', Math.abs(r[0].size - 521412) < 60, r[0].size);
    await page.click('[data-set=dpi] [data-v="1200"]'); await t.run(); check('1200 DPI preset', (await t.results()).every((x) => x.dpi === 1200));
    await t.set('mode', 'resample'); await t.set('dpi', 300); await t.set('pw', 4); await t.run(); r = await t.results(); check('resize for print makes 1200 px for 4 in', r.every((x) => x.w === 1200 && x.dpi === 300), r);
    await t.set('unit', 'cm'); await t.set('pw', 10.16); await t.run(); check('centimetres', (await t.results())[0].w === 1200);
    await t.set('dpi', 0); await t.run().catch(() => {}); 
  }),

  group('calculators', '/dpi-calculator/', async (t, page) => {
    const out = () => t.text('[data-out]');
    await t.set('w', 2400); await t.set('h', 3000); await t.set('paper', '8x10'); check('DPI from pixels and paper', /300 DPI/.test(await out()), await out());
    await t.set('mode', 'pixels'); await t.set('paper', 'a4'); check('pixels needed for A4', /2481 × 3508 px/.test(await out()), await out());
    await t.set('unit', 'mm'); check('paper boxes follow the unit', (await page.inputValue('[name=pw]')) === '210'); await t.set('pw', 100); check('typing a size switches to custom', (await page.inputValue('[name=paper]')) === 'custom');
    await t.set('mode', 'size'); await t.set('dpi', 150); check('largest print', /16 × 20 in/.test(await out()), await out());
    await t.tool('ppi'); await t.set('w', 1920); await t.set('h', 1080); await t.set('diag', 21.5); check('PPI and formula', /102\.5 PPI/.test(await out()) && /Vertical density/.test(await out()), await out());
    await t.tool('px2in'); await t.set('w', 1200); await t.set('h', 1800); await t.set('dpi', 300); check('pixels to inches', /4 × 6 in/.test(await out()) && /10\.16 × 15\.24 cm/.test(await out()), await out());
    await t.set('mode', 'in'); check('inches to pixels', /1200 × 1800 px/.test(await out()), await out());
    await t.tool('print'); await t.set('w', 3000); await t.set('h', 2000); await t.set('paper', '8x10'); check('print size with crop note', /10 × 6\.67 in/.test(await out()) && /about 250 pixels per inch/.test(await out()) && /17% is cropped from the sides/.test(await out()), await out());
    await t.set('mode', 'need'); await t.set('paper', 'a3'); check('pixels for A3', /3508 × 4961/.test(await out()), await out());
    await t.tool('ratiocalc'); await t.set('w', 1920); await t.set('h', 1200); check('ratio 16:10', /8:5/.test(await out()) && /16:10/.test(await out()), await out());
    await t.set('mode', 'side'); await page.click('[data-r="4:5"]'); await t.set('nw', 1080); check('missing height', (await page.inputValue('[name=nh]')) === '1350'); await t.set('nh', 1000); check('missing width', (await page.inputValue('[name=nw]')) === '800');
    await t.set('mode', 'find'); await t.set('w', ''); check('empty input asks for numbers', /Fill in/.test(await out()));
    await t.add(['odd-size.png']); check('size filled in from an image', (await page.inputValue('[name=w]')) === '301');
  }),

  group('svg', '/svg-compressor/', async (t, page) => {
    let hits = 0; await page.route(/tracker\.example/, (r) => { hits++; r.abort(); });
    await t.add(['editor.svg', 'vector.svg']); await page.click('.item[data-idx="0"] [data-select]'); await page.waitForSelector('.ba canvas'); await t.run();
    const o = await page.evaluate(async () => Promise.all(CPApp.state.items.map(async (i) => ({ before: i.size, after: i.result.blob.size, text: await i.result.blob.text(), diff: CPSvg.difference(await CPSvg.draw(CPSvg.sanitize(await i.file.text()).text, 600), await CPSvg.draw(await i.result.blob.text(), 600)) }))));
    check('SVG gets smaller', o[0].after < o[0].before * 0.7, o[0]); check('SVG looks the same', o.every((x) => x.diff < 0.001), o.map((x) => x.diff));
    check('scripts, handlers, trackers and editor data removed', !/script|onclick|javascript|tracker|inkscape|sodipodi|metadata|<!--/i.test(o[0].text), o[0].text);
    check('title, description, role and ids kept', /<title id="t">Company logo<\/title>/.test(o[0].text) && /<desc>/.test(o[0].text) && /role="img"/.test(o[0].text) && /aria-labelledby="t"/.test(o[0].text) && /id="g"/.test(o[0].text), o[0].text);
    check('spaces inside text kept', /Best  <tspan> logo <\/tspan> ever/.test(o[0].text), o[0].text); check('nothing requested from outside', hits === 0);
    const tough = await page.evaluate(async () => {
      const S = CPSvg, un = (s) => S.sanitize('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' + s + '</svg>').text, out = {};
      out.css = un('<style>@import "https://a.b/c.css"; rect{fill:\\75rl(https://a.b/x)}</style>'); out.href = un('<use xlink:href="https://a.b/s.svg#x"/><feImage href="//a.b/i.png"/>'); out.anim = un('<a><animate attributeName="href" values="javascript:alert(1)"/></a>'); out.foreign = un('<foreignObject><iframe xmlns="http://www.w3.org/1999/xhtml" src="https://a.b"/></foreignObject>'); out.style = un('<rect style="fill:url(https://a.b/x)"/>'); out.link = un('<a href="https://ok.example/"><rect/></a>');
      out.arc = S.shortPath('M10 190a5 5 0 01.5.5l 3.000000001 0', 3); out.bad = S.shortPath('M10 banana', 3); out.exp = S.shortPath('M1e2-3.5e-1L.5.5', 3);
      out.random = 0; for (let k = 0; k < 25; k++) { let d = 'M50 50'; for (let i = 0; i < 40; i++) { const r = () => (Math.random() * 40 - 20).toFixed(7); d += [`l${r()},${r()}`, `c${r()} ${r()} ${r()} ${r()} ${r()} ${r()}`, `a ${Math.abs(r())} 9 ${r()} ${i % 2} ${(i >> 1) % 2} ${r()} ${r()}`, `h${r()}v${r()}`, `Q${r()} ${r()},50.123456 ${r()}`, `T 40.1234 ${r()}z m1,1`][i % 6]; } const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 200 200"><path d="${d}" fill="none" stroke="#112233" stroke-width="2"/></svg>`, r = await S.optimize(s); const diff = S.difference(await S.draw(s, 512), await S.draw(r.text, 512)); if (diff > 0.001 || r.after > r.before) out.random++; }
      return out;
    });
    check('hidden links and scripts in SVG are caught', !/a\.b/.test(tough.css + tough.href + tough.foreign + tough.style) && !/javascript/.test(tough.anim) && /ok\.example/.test(tough.link), tough);
    check('path numbers shortened correctly', tough.arc === 'M10 190a5 5 0 0 1 .5.5l3 0' && tough.bad === null && tough.exp === 'M100-.35L.5.5', tough); check('25 random drawings look the same', tough.random === 0, tough.random);
    await page.click('[data-clear]'); await t.add(['sharp-300dpi.jpg']); check('photo in the SVG tool gets a clear message', /not an SVG/.test(await t.text('[data-stage]')));
  }),

  group('split', '/image-splitter/', async (t, page) => {
    await t.add(['odd-size.png']); await page.click('[data-g="2×2"]'); await t.run(); let r = (await t.results())[0].parts;
    check('2×2 pieces in order', r.length === 4 && /-1-r1-c1\.png/.test(r[0][0]) && /-2-r1-c2/.test(r[1][0]) && /-3-r2-c1/.test(r[2][0]), r); check('no pixel lost', r[0][1] + r[1][1] === 301 && r[0][2] + r[2][2] === 200, r);
    const same = await page.evaluate(async () => { const it = CPApp.state.items[0], src = await IMG.decode(it.file), out = IMG.makeCanvas(src.width, src.height), x = out.getContext('2d'), P = it.result.parts; const w = P[0].w, h = P[0].h; for (const [i, p] of P.entries()) x.drawImage(await createImageBitmap(p.blob), i % 2 ? w : 0, i > 1 ? h : 0); const a = src.getContext('2d').getImageData(0, 0, 301, 200).data, b = x.getImageData(0, 0, 301, 200).data; return a.every((v, i) => v === b[i]); }); check('pieces join back into the same picture', same);
    const z = await t.file('[data-results] a.btn[download]'); check('ZIP of pieces', zipNames(z.buf).length === 4, zipNames(z.buf)); const one = await t.file('.parts li:nth-child(2) a'); check('single piece download', /r1-c2\.png/.test(one.name));
    await page.click('[data-g="3×4"]'); await t.run(); check('3×4 has 12 pieces, numbers padded', (await t.results())[0].parts.length === 12 && /-01-r1-c1/.test((await t.results())[0].parts[0][0]));
    await t.set('mode', 'size'); await t.set('tw', 100); await t.set('th', 100); await t.run(); r = (await t.results())[0].parts; check('exact piece size with smaller edge', r.length === 8 && r[0][1] === 100 && r[3][1] === 1, r);
    await t.set('mode', 'grid'); await t.set('rows', 1); await t.set('cols', 2); await t.run(); await page.click('[data-chain]'); await page.waitForFunction(() => CPApp.state.items.length === 3); await t.settle(); check('pieces can join the workspace', true);
  }),

  group('grid', '/add-grid-to-photo/', async (t, page) => {
    await t.add(['cmyk.jpg']); await t.set('rows', 2); await t.set('cols', 2); await t.set('color', '#00ff00'); await t.set('opacity', 100); await t.set('thick', 6); await t.set('format', 'png'); await t.set('border', false); await t.run();
    const px = () => page.evaluate(async () => { const c = await IMG.decode(new File([CPApp.state.items[0].result.blob], 'a.png')), g = c.getContext('2d'), p = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join(); return [c.width, c.height, p(100, 30), p(40, 75), p(40, 30)]; });
    let p = await px(); check('grid lines drawn at the centre, picture elsewhere', p[0] === 200 && p[2] === '0,255,0' && p[3] === '0,255,0' && p[4] !== '0,255,0', p);
    await t.set('show', false); await t.run(); p = await px(); check('hide grid', p[2] !== '0,255,0', p); await t.set('show', true); await t.set('mode', 'cell'); await t.set('labels', true); await t.set('diag', true); await t.run(); check('square cells, labels and diagonals run', (await t.results())[0].w === 200);
  }),

  group('pfp', '/profile-picture-cropper/', async (t, page) => {
    await t.add(['sharp-300dpi.jpg', 'odd-size.png']); await page.waitForSelector('.pfp-main canvas'); await t.run();
    const corner = () => page.evaluate(async () => { const c = await createImageBitmap(CPApp.state.items[0].result.blob), k = IMG.makeCanvas(c.width, c.height), g = k.getContext('2d'); g.drawImage(c, 0, 0); return [c.width, c.height, g.getImageData(0, 0, 1, 1).data[3], g.getImageData(c.width / 2, c.height / 2, 1, 1).data[3], [...g.getImageData(c.width / 2, 40, 1, 1).data].join()]; });
    let c = await corner(); check('circle PNG has clear corners', c[0] === 500 && c[1] === 500 && c[2] === 0 && c[3] === 255, c);
    const sum = () => page.evaluate(() => { const k = document.querySelector('.pfp-main canvas'); return [...k.getContext('2d').getImageData(100, 100, 40, 40).data].reduce((a, b) => a + b, 0); });
    const b = await page.locator('.pfp-main canvas').boundingBox(), s0 = await sum(); await page.mouse.move(b.x + 100, b.y + 100); await page.mouse.down(); await page.mouse.move(b.x + 40, b.y + 100, { steps: 4 }); await page.mouse.up(); check('dragging moves the picture', (await sum()) !== s0);
    await t.set('zoom', 2.5); const s1 = await sum(); await page.focus('.pfp-main'); await page.keyboard.press('ArrowLeft'); check('keyboard moves the picture', (await sum()) !== s1);
    await t.set('shape', 'custom'); await t.set('format', 'jpg'); await t.run(); c = await corner(); check('4:5 ratio as JPG', c[0] === 500 && c[1] === 625 && c[2] === 255, c); check('small source is flagged', /may look soft/.test((await t.results())[1].note), (await t.results())[1]);
  }),

  group('social', '/social-media-image-sizes/', async (t, page) => {
    await t.add(['sharp-300dpi.jpg']); await page.waitForSelector('.soc-grid figure'); await page.click('.soc summary:has-text("YouTube")'); await page.check('[name=s_yt-thumb]'); await t.run();
    const r = (await t.results())[0].parts; check('every ticked size made exactly', JSON.stringify(r.map((x) => x[1] + 'x' + x[2])) === '["1080x1080","1080x1920","1200x630","1280x720"]' && /ig-post-1080x1080\.jpg/.test(r[0][0]), r);
    const col = () => page.evaluate(() => { const k = document.querySelectorAll('.soc-grid canvas')[1]; return [...k.getContext('2d').getImageData(0, 0, k.width, k.height).data].reduce((a, b) => a + b, 0); }), a = await col(); await page.locator('.soc-wrap canvas').click({ position: { x: 10, y: 40 } }); await page.waitForTimeout(400); check('clicking the subject moves the crop', (await col()) !== a);
    await t.set('fit', 'contain'); await t.run(); check('fit with borders', (await t.results())[0].parts[1][2] === 1920);
  }),

  group('audit', '/website-image-audit/', async (t, page) => {
    // A real second website, so the browser applies its real cross-site rules.
    const shop = createServer((q, r) => { if (/missing/.test(q.url)) { r.statusCode = 404; return r.end(); } r.writeHead(200, { 'content-type': 'image/jpeg', ...(/open/.test(q.url) ? { 'access-control-allow-origin': '*' } : {}) }); r.end(readFileSync(FX('sharp-300dpi.jpg'))); });
    await new Promise((ok) => shop.listen(0, ok)); shop.unref();
    const SHOP = 'http://localhost:' + shop.address().port;
    await page.click('.linkcheck summary'); await page.fill('[name=lc-base]', SHOP + '/page'); await page.fill('[name=lc-input]', '<img src="/open.jpg" width="300" height="200"><img src="closed.jpg" alt="x"><img src="/missing.jpg" alt=""><script>window.HACK=1</scr' + 'ipt><img src="x" onerror="window.HACK=1">'); await page.click('[data-lcrun]'); await page.waitForSelector('[data-lcout] table');
    const s = await t.text('[data-lcout]'); check('page check: dimensions, alt, size and failures', /1200×900/.test(s) && /No alt text/.test(s) && /Shown at 300 px but 1200 px wide/.test(s) && /Hidden by that site/.test(s) && /Did not load/.test(s) && /No width and height/.test(s), s); check('pasted page cannot run code', (await page.evaluate(() => window.HACK)) === undefined);
    await page.click('[data-lcadd]'); await page.waitForFunction(() => CPApp.state.items.length === 1); await t.settle(); check('readable images join the audit', true); await page.click('[data-clear]');
    await t.add(['photo-gps.jpg', 'iphone.heic', 'animated.gif', 'editor.svg', 'really-a-png.jpg', 'cmyk.jpg']); let a = await t.text('[data-stage]'); check('findings', /Wider than 1920/.test(a) && /GPS location/.test(a) && /HEIC does not display/.test(a) && /CMYK/.test(a) && /does not match/.test(a), a);
    await t.run(); await page.waitForFunction(() => /smaller/.test(document.querySelector('[data-stage]').innerText)); const r = await t.results(); check('real optimised copies, none larger', r.length === 6 && r[0].w === 1920 && r[0].type === 'image/webp' && r[2].type === 'image/gif' && r[3].type === 'image/svg+xml', r);
    const csv = (await t.file('[data-rep=csv]')).buf.toString(); check('audit CSV with savings', /Saving \(%\)/.test(csv) && csv.trim().split('\r\n').length === 7, csv); const inj = await page.evaluate(() => { const i = CPApp.state.items[0]; i.name = '=HYPERLINK("x")'; return 1; }); check('spreadsheet formulas are neutralised', inj && /'=HYPERLINK/.test((await t.file('[data-rep=csv]')).buf.toString()));
  }, { allow: /404|CORS|ERR_FAILED|Access-Control/ }),

  group('menu', '/', async (t, page) => {
    await page.fill('.directory [type=search]', 'dpi'); const v = await page.locator('.directory .tool-card:visible').allInnerTexts(); check('directory search', v.length >= 3 && v.length < 10 && v.some((x) => /DPI converter/.test(x)), v); await page.fill('.directory [type=search]', 'zzzz'); check('search with no match', await page.isVisible('.directory [data-none]')); await page.fill('.directory [type=search]', '');
    await page.click('.mega summary'); await page.fill('.mega [type=search]', 'instagram'); check('menu search finds by purpose', (await page.locator('.mega a:visible').count()) >= 2); await page.click('.mega a:visible >> nth=0'); check('menu opens the tool in place', (await page.evaluate(() => CPApp.state.tool)) === 'social' && !(await page.evaluate(() => document.querySelector('.mega').open))); check('address and canonical match', (await page.evaluate(() => location.pathname)) === '/social-media-image-sizes/');
  }),

  group('offline', '/', async (t, page) => {
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => { const k = await caches.keys(); return k.length === 1 && (await (await caches.open(k[0])).keys()).length >= 12; }); await t.ctx.setOffline(true);
    await page.goto(BASE + '/dpi-converter/'); await page.waitForFunction(() => window.CPApp); check('first visit is enough: another tool opens offline', (await page.evaluate(() => CPApp.state.tool)) === 'dpiconvert' && /DPI converter/.test(await t.text('h1')));
    await t.add(['sharp-300dpi.jpg']); await t.set('dpi', 150); await t.run(); check('tool works offline', (await t.results())[0].dpi === 150); await t.tool('edit'); await t.set('brightness', 20); await t.run(); check('filters (worker) work offline', (await t.results())[0].w === 1200);
  }, { sw: true, allow: /ERR_FAILED|ERR_INTERNET_DISCONNECTED|Failed to fetch|service worker/i }),

  // Safari cannot write WEBP or AVIF, and old browsers have no createImageBitmap or workers. Copy those limits in Chrome.
  group('limited', '/compress/', async (t, page) => {
    await t.add(['photo-rot6.jpg', 'odd-size.png']); await t.set('mode', 'quality').catch(() => {}); await t.run(); const mimes = async () => page.evaluate(() => CPApp.state.items.map((i) => i.result.blob.type + (i.result.name.match(/\.\w+$/) || [''])[0]));
    const honest = (list) => list.every((x) => ['image/jpeg.jpg', 'image/png.png', 'image/jpeg.jpeg'].includes(x));
    check('without WEBP support: compress still works', honest(await mimes()), await mimes());
    await t.tool('edit'); await t.set('saturation', 30); await t.run(); check('without workers: filters still work', (await t.results()).length === 2);
    await t.tool('audit'); const fm = await page.evaluate(() => { const f = document.querySelector('[data-opts] [name=format]'); return [f.value, ...[...f.options].filter((x) => x.disabled).map((x) => x.value)].join(); }); check('without WEBP support: it cannot be chosen', fm === 'jpg,webp,avif', fm); await t.run(); check('without WEBP support: audit copies are honest', honest(await mimes()), await mimes());
    await page.click('[data-clear]'); await t.add(['small.webp', 'exif.webp']); await t.tool('rotate'); await page.click('[data-rot="90"]'); await t.run(); check('without WEBP support: WEBP photos are saved as JPG or PNG', honest(await mimes()), await mimes());
  }, { limited: true }),

  group('memory', '/compress/', async (t, page) => {
    await page.evaluate(() => { let open = 0; const c = URL.createObjectURL.bind(URL), r = URL.revokeObjectURL.bind(URL), set = new Set(); URL.createObjectURL = (b) => { const u = c(b); set.add(u); return u; }; URL.revokeObjectURL = (u) => { set.delete(u); r(u); }; window.openUrls = () => set.size; });
    await t.add(['sharp-300dpi.jpg', 'odd-size.png', 'photo-gps.jpg']); for (let i = 0; i < 3; i++) await t.run(); await t.tool('split'); await t.run(); await page.click('[data-clear]'); check('object URLs are released', (await page.evaluate(() => window.openUrls())) === 0, await page.evaluate(() => window.openUrls()));
    const big = await page.evaluate(async () => { const c = IMG.makeCanvas(8000, 6000), g = c.getContext('2d'); g.fillStyle = '#fa0'; g.fillRect(0, 0, 8000, 6000); g.fillStyle = '#05f'; for (let i = 0; i < 400; i++) g.fillRect(Math.random() * 8000, Math.random() * 6000, 300, 300); const b = await IMG.encode(c, 'jpg', 0.9); await CPApp.addFiles([new File([b], 'big.jpg', { type: 'image/jpeg' })]); return CPApp.state.items[0].w; }); check('48 megapixel image opens', big === 8000);
    await t.tool('edit'); await t.set('contrast', 20); await page.evaluate(() => { window.ticks = 0; window.timer = setInterval(() => window.ticks++, 50); }); await t.run(); const r = await t.results(); check('48 megapixel filter finishes at full size', r[0].w === 8000, r);
  }),
]);
await browser.close();
console.log('\n' + pass + '/' + (pass + fail) + ' tool checks passed');
process.exit(fail ? 1 : 0);
