/* Cartel Planet Image Tools — analysis, DPI, print, SVG, splitting, grid, profile and audit tools.
 * app.js calls window.CPExtraTools(ctx) and merges the result into its tool list. A tool can have:
 *   options(preset)  settings form            run(item, opts)   one result per image
 *   apply(c, o, k)   live preview             view(ctx)         draws its own stage
 *   report: true     nothing to run, only read calc(box, item)  a calculator, works without images
 *   below(box)       extra block under the workspace
 */
window.CPExtraTools = function (app) {
  'use strict';
  const { I, $, $$, esc, icon, state, getCanvas, getInfo, fmtOptions, outFormat, outName, readOpts, toast, copy, addFiles, save, refresh } = app;
  const C = window.CPCalc, M = window.CPMeta, S = window.CPSvg, P = window.CPPresets;
  const r2 = M.round, num = (n, d) => Number(r2(n, d == null ? 2 : d)).toLocaleString('en-US', { maximumFractionDigits: d == null ? 2 : d });
  const ready = () => state.items.filter((i) => i.status === 'ready' || i.status === 'done');
  const none = (t) => ({ missing: true, text: t || 'Not in this file' });
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  /* ================= reports: shared table, copy and export ================= */
  const text = (v) => (v && v.missing ? v.text : v == null ? '' : String(v));
  function reportHtml(rows) {
    return '<dl class="report">' + rows.map(([k, v, note]) => '<div class="rep-row' + (v && v.missing ? ' missing' : '') + '"><dt>' + esc(k) + '</dt><dd>' + (v && v.html ? v.html : esc(text(v))) + (note ? '<span class="rep-note">' + esc(note) + '</span>' : '') + '</dd>' +
      (v && (v.missing || v.html) ? '' : '<button type="button" class="ic sm" data-copy="' + esc(text(v)) + '" aria-label="Copy ' + esc(k) + '">' + icon('copy') + '</button>') + '</div>').join('') + '</dl>';
  }
  const head = (t, sub) => '<div class="pv-head"><span>' + esc(t) + '</span>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</div>';
  const notes = (list) => list.map((n) => '<p class="warn">' + icon('info') + ' <span>' + esc(n) + '</span></p>').join('');
  const tag = (g, label) => '<span class="tag ' + g + '">' + esc(label) + '</span>';
  const EXPORT = `<div class="exports"><p class="f">Save the report</p><div class="btn-grid">
      <button type="button" class="btn ghost sm" data-rep="copy">${icon('copy')} Copy report</button>
      <button type="button" class="btn ghost sm" data-rep="csv">${icon('download')} CSV</button>
      <button type="button" class="btn ghost sm" data-rep="json">${icon('download')} JSON</button></div>
      <p class="hint">CSV and JSON include every image in your workspace.</p></div>`;

  // A cell starting with = + - @ could run as a formula in Excel, so it is marked as text.
  const cell = (v) => { let s = text(v); if (/^[=+\-@\t\r]/.test(s) && !/^-?[\d.]+$/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function toCsv(objects) {
    const keys = []; objects.forEach((o) => Object.keys(o).forEach((k) => { if (!keys.includes(k)) keys.push(k); }));
    return '\uFEFF' + [keys.map(cell).join(','), ...objects.map((o) => keys.map((k) => cell(o[k])).join(','))].join('\r\n') + '\r\n';
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rep]');
    if (!b) return;
    const tool = TOOLS[state.tool], items = ready();
    if (!tool || !tool.data || !items.length) return toast('Add an image first.', true);
    const kind = b.dataset.rep, o = readOpts();
    const pick = kind === 'copy' ? [state.items[state.selected]].filter((i) => items.includes(i)) : items;
    const data = [];
    for (const it of pick) data.push(await tool.data(it, await getInfo(it), o));
    if (kind === 'copy') return data.length ? copy(Object.entries(data[0]).map(([k, v]) => k + ': ' + text(v)).join('\n')) : toast('Select an image first.', true);
    const name = 'cartelplanet-' + (tool.file || state.tool) + '-report';
    if (kind === 'csv') save(new Blob([toCsv(data)], { type: 'text/csv' }), name + '.csv');
    else save(new Blob([JSON.stringify(data, (k, v) => (v && v.missing ? null : v), 2)], { type: 'application/json' }), name + '.json');
  });

  // Tools that only read: one list of [label, value, note] drives the screen, the copy button and the exports.
  const reportTool = (def) => Object.assign({
    report: true,
    view: async ({ stage, item, o, alive }) => {
      const info = await getInfo(item), extra = def.extra ? await def.extra(item, info, o) : '';
      if (!alive()) return;
      stage.innerHTML = head(item.name, def.title) + (def.top ? def.top(item, info, o) : '') + reportHtml(def.rows(item, info, o)) + notes(def.notes ? def.notes(item, info, o) : info.notes) + extra;
    },
    data: (item, info, o) => Object.assign({ 'File name': item.name }, Object.fromEntries(def.rows(item, info, o).map((r) => [r[0], r[1]]))),
  }, def);

  /* ================= shared facts ================= */
  const dims = (i) => i.displayWidth + ' × ' + i.displayHeight + ' px';
  const px = (i) => i.displayWidth * i.displayHeight;
  const mp = (i) => num(px(i) / 1e6, px(i) < 1e6 ? 3 : 2) + ' MP';
  const ratioText = (w, h) => { const r = C.ratio(w, h); return !r ? none() : r.text + (r.nearest && r.nearest.name !== r.text ? (r.exactCommon ? ' (same as ' : ' (close to ') + r.nearest.name + ')' : ''); };
  const dpiText = (d) => (d ? num(d.x) + (Math.abs(d.x - d.y) < 0.01 ? ' DPI' : ' × ' + num(d.y) + ' DPI') : none('No DPI stored in this file'));
  const sizeText = (inW, inH, u) => num(C.fromInches(inW, u), u === 'mm' ? 0 : 2) + ' × ' + num(C.fromInches(inH, u), u === 'mm' ? 0 : 2) + ' ' + u;
  const UNIT = (sel) => ['in', 'cm', 'mm'].map((u) => '<option value="' + u + '"' + (u === sel ? ' selected' : '') + '>' + { in: 'Inches', cm: 'Centimetres', mm: 'Millimetres' }[u] + '</option>').join('');

  function paperTable(w, h) {
    return '<div class="tbl-wrap"><table class="tbl"><caption>How many pixels per inch you would get on paper</caption><thead><tr><th>Print size</th><th>Pixels per inch</th><th>Guide</th></tr></thead><tbody>' +
      C.PAPER.filter((p) => p[0] !== 'passport').map((p) => { const d = C.dpiOnPaper(w, h, p[2], p[3]), g = C.printGrade(d); return '<tr><td>' + p[1] + '</td><td>' + num(d, 0) + '</td><td>' + tag(g.key, g.label) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="hint">The picture is assumed to fill the paper, with any extra cropped. This is a guide only: focus, printer, paper and viewing distance also matter.</p>';
  }

  /* ================= calculators ================= */
  const field = (label, name, val, attrs) => '<label class="f">' + label + '<input type="number" inputmode="decimal" name="' + name + '" value="' + (val == null ? '' : val) + '" min="0" step="any" ' + (attrs || '') + '></label>';
  const answer = (big, small) => '<p class="big">' + big + '</p>' + (small ? '<p class="muted">' + small + '</p>' : '');
  // Builds the form once, recalculates on every keystroke, and offers the selected image's size.
  function calcTool(def) {
    let last = null;
    return {
      calc: (box, item) => {
        const sig = item ? item.id + ':' + item.pos : null;
        if (!box.firstElementChild) {
          box.innerHTML = '<div class="calc-grid"><form class="calc-form" autocomplete="off"><div class="use-img" data-useimg></div>' + def.form(state.preset) + '</form><div class="calc-out" aria-live="polite" data-out></div></div>' + (def.after ? def.after() : '');
          const form = $('form', box), upd = (e) => {
            if (def.change) def.change(form, e);
            $$('[data-when]', form).forEach((n) => { const [k, v] = n.dataset.when.split(':'); const f = form.elements[k]; n.hidden = !v.split(',').includes(f.value); });
            $('[data-out]', box).innerHTML = def.solve(readOpts());
          };
          form.addEventListener('submit', (e) => e.preventDefault());
          form.addEventListener('input', upd); form.addEventListener('change', upd);
          box._upd = upd; last = null;
        }
        const form = $('form', box), use = $('[data-useimg]', box);
        const fill = () => { form.elements[def.w].value = item.w; form.elements[def.h].value = item.h; if (def.fill) def.fill(form, item); box._upd(); };
        use.hidden = !def.w;
        use.innerHTML = !def.w ? '' : item ? (item.thumb ? '<img src="' + item.thumb + '" alt="">' : '') + '<span><strong>' + esc(item.name) + '</strong><br>' + item.w + ' × ' + item.h + ' px</span><button type="button" class="btn ghost sm" data-fill>Use this size</button>' : '<span>Have an image? Its size can be filled in for you.</span><button type="button" class="btn ghost sm" data-pick>' + icon('plus') + ' Choose image</button>';
        const b = $('[data-fill]', use); if (b) b.addEventListener('click', fill);
        if (item && def.w && sig !== last) { last = sig; fill(); } else box._upd();
      },
    };
  }
  const chips = (name, list) => '<div class="chips" data-set="' + name + '">' + list.map((v) => '<button type="button" data-v="' + v + '">' + v + '</button>').join('') + '</div>';
  const seg = (name, list, sel) => '<div class="seg" role="radiogroup">' + list.map(([v, l]) => '<label><input type="radio" name="' + name + '" value="' + v + '"' + (v === sel ? ' checked' : '') + '><span>' + l + '</span></label>').join('') + '</div>';
  const paperOptions = '<option value="custom">Custom size</option>' + C.PAPER.map((p) => '<option value="' + p[0] + '"' + (p[0] === '4x6' ? ' selected' : '') + '>' + p[1] + '</option>').join('');
  const NEED = '<p class="muted">Fill in the boxes with numbers above zero to see the answer.</p>';
  // Choosing a paper size fills the width and height boxes in the chosen unit.
  function paperChange(f, e) {
    const p = C.PAPER.find((x) => x[0] === f.elements.paper.value), u = f.elements.unit.value, was = f.dataset.unit || 'in';
    if (e && e.target.name === 'unit' && !p) ['pw', 'ph'].forEach((k) => { const v = parseFloat(f.elements[k].value); if (v) f.elements[k].value = r2(C.fromInches(C.toInches(v, was), u), 2); });
    if (e && /^p[wh]$/.test(e.target.name)) f.elements.paper.value = 'custom';
    else if (p) { f.elements.pw.value = r2(C.fromInches(p[2], u), 2); f.elements.ph.value = r2(C.fromInches(p[3], u), 2); }
    f.dataset.unit = u;
  }
  // Exact inches: paper presets are not re-read from the rounded boxes.
  function paperInches(o) { const p = C.PAPER.find((x) => x[0] === o.paper); return p ? [p[2], p[3]] : [C.toInches(o.pw, o.unit), C.toInches(o.ph, o.unit)]; }
  const paperFields = '<label class="f">Print size<select name="paper">' + paperOptions + '</select></label><div class="row3">' + field('Width', 'pw', 4) + field('Height', 'ph', 6) + '<label class="f">Unit<select name="unit">' + UNIT('in') + '</select></label></div>';

  /* ================= metadata viewer ================= */
  const META_GROUPS = [
    ['Camera', ['Camera make', 'Camera model', 'Lens make', 'Lens', 'Camera serial no.', 'Lens serial no.', 'Camera owner']],
    ['Date and time', ['Date taken', 'Date digitised', 'Modified', 'Time zone']],
    ['Camera settings', ['Exposure time', 'F-number', 'ISO', 'Focal length (mm)', 'Focal length 35mm (mm)', 'Exposure compensation', 'Exposure program', 'Metering mode', 'Flash', 'White balance']],
    ['Image', ['Orientation', 'Colour space', 'X resolution', 'Y resolution', 'Resolution unit', 'Pixel width', 'Pixel height']],
    ['Software and rights', ['Software', 'Artist', 'Copyright', 'Description']],
  ];
  // "Not in this file" and "stored but empty" are different things, so they are shown differently.
  const metaValue = (f, k) => (!(k in f) ? none() : f[k] === '' || f[k] == null ? { missing: true, text: 'Present, but empty' } : f[k]);
  const extraMeta = (info) => [...Object.entries(info.iptc).map(([k, v]) => ['IPTC: ' + k, v]), ...Object.entries(info.xmp).map(([k, v]) => ['XMP: ' + k, v || { missing: true, text: 'Present, but empty' }]), ...Object.entries(info.text).map(([k, v]) => [k, v || { missing: true, text: 'Present, but empty' }])];
  const gpsShown = new Set(); // images whose location the visitor chose to reveal
  const gpsKey = (it) => it.id + ':' + it.pos;

  /* ================= quality analyser ================= */
  const softness = (v) => (v >= 350 ? ['good', 'Sharp'] : v >= 90 ? ['ok', 'Fairly sharp'] : v >= 25 ? ['warn', 'Soft'] : ['bad', 'Very soft or blurred']);
  async function analyse(item) {
    const v = item.versions[item.pos];
    if (v.quality) return v.quality;
    const c = await getCanvas(item), info = await getInfo(item);
    const big = Math.max(c.width, c.height), full = c.width * c.height > 4e6 ? I.crop(c, (c.width - Math.min(c.width, 2000)) / 2, (c.height - Math.min(c.height, 2000)) / 2, Math.min(c.width, 2000), Math.min(c.height, 2000)) : c;
    const m = await I.pixels(full, 'metrics'), web = big > 1200 ? await I.pixels(I.resize(c, c.width * 1200 / big, c.height * 1200 / big), 'metrics') : m;
    v.quality = { full: m, web, bpp: item.size * 8 / (c.width * c.height), info };
    return v.quality;
  }
  function verdicts(item, q) {
    const { info } = q, w = item.w, h = item.h, long = Math.max(w, h), short = Math.min(w, h), soft = softness(q.web.sharpness), out = {};
    const poor = info.jpegQuality && info.jpegQuality < 45;
    const add = (list, bad, msg) => { if (bad) list.push(msg); };
    let why = [];
    add(why, long < 800, 'Only ' + long + ' px on the long side, so it will look small or stretched in a wide layout.');
    add(why, soft[0] === 'bad', 'The picture looks blurred.'); add(why, poor, 'Strong JPEG compression may show as blocks.');
    const heavy = item.size > 500 * 1024 || long > 2560;
    if (heavy) why.push(I.formatBytes(item.size) + ' is heavy for a web page. Compress it before you upload.');
    if (['heic', 'tiff', 'bmp'].includes(info.format) || info.raw) why.push(info.formatLabel + ' files do not show in every browser. Convert to JPG or WEBP.');
    out.web = [long < 500 || soft[0] === 'bad' ? 'bad' : why.length ? 'warn' : 'good', long < 500 || soft[0] === 'bad' ? 'Not a good fit' : why.length ? 'Usable after a fix' : 'Suitable', why];
    why = [];
    add(why, short < 1080, 'Instagram and Facebook posts are 1080 px wide. This image is ' + short + ' px on the short side, so it would be enlarged.');
    add(why, soft[0] === 'bad' || soft[0] === 'warn', 'The picture looks ' + soft[1].toLowerCase() + ' on a phone screen.'); add(why, poor, 'It is already heavily compressed, and social apps compress again.');
    out.social = [short < 600 || soft[0] === 'bad' ? 'bad' : why.length ? 'warn' : 'good', short < 600 || soft[0] === 'bad' ? 'Not a good fit' : why.length ? 'Usable, with limits' : 'Suitable', why];
    const a4 = C.dpiOnPaper(w, h, 210 / 25.4, 297 / 25.4), p46 = C.dpiOnPaper(w, h, 4, 6);
    why = ['4×6 in photo: about ' + num(p46, 0) + ' pixels per inch. A4 page: about ' + num(a4, 0) + '.'];
    const at = C.printSize(long, short, 300); why.push('At 300 pixels per inch it covers ' + sizeText(at.w, at.h, 'in') + '.');
    add(why, softness(q.full.sharpness)[0] === 'bad', 'At full size the picture looks blurred, and a print will show it.');
    out.print = [p46 < 150 ? 'bad' : a4 < 150 ? 'warn' : 'good', p46 < 150 ? 'Too few pixels for most prints' : a4 < 150 ? 'Small prints only' : a4 < 199.5 ? 'Photo prints, and A4 from a little distance' : 'Enough pixels up to A4', why];
    return out;
  }

  /* ================= website audit ================= */
  const WEB_OK = ['jpg', 'png', 'webp', 'avif', 'gif', 'svg', 'ico'];
  function auditIssues(item, info, o) {
    const L = [];
    if (!WEB_OK.includes(info.format)) L.push(['bad', info.formatLabel + ' does not display in every browser']);
    if (!info.vector && item.w > o.maxw) L.push(['warn', 'Wider than ' + o.maxw + ' px']);
    if (item.size > o.maxkb * 1024) L.push(['warn', 'Over ' + o.maxkb + ' KB']);
    if (info.format === 'gif' && info.animated) L.push(['warn', 'Animated GIF: a short video is usually much smaller']);
    if (info.format === 'png' && !info.alpha && item.size > 100 * 1024) L.push(['warn', 'PNG without transparency: JPG or WEBP is smaller for photos']);
    if (info.jpegQuality > 92) L.push(['warn', 'Saved at very high JPEG quality (about ' + info.jpegQuality + ')']);
    if (info.model === 'CMYK') L.push(['bad', 'CMYK colours are for print and can look wrong on screens']);
    if (info.gps) L.push(['bad', 'Contains a GPS location']); else if (info.hasExif) L.push(['info', 'Contains camera metadata']);
    if (info.unsafe) L.push(['bad', 'Contains scripts or links to other sites: clean it with the SVG compressor']);
    if (info.notes.some((n) => /content is really/.test(n))) L.push(['warn', 'File extension does not match the format']);
    if (/\s|[^\x20-\x7E]/.test(item.name)) L.push(['info', 'Spaces or special characters in the file name']);
    return L;
  }

  function linkImage(url, ms) { // loads a remote image straight from its own website, without cookies being readable or data going through us
    return new Promise((res) => {
      const img = new Image(), t = setTimeout(() => { img.src = ''; res(null); }, ms);
      img.referrerPolicy = 'no-referrer';
      img.onload = () => { clearTimeout(t); res({ w: img.naturalWidth, h: img.naturalHeight }); };
      img.onerror = () => { clearTimeout(t); res(null); };
      img.src = url;
    });
  }
  async function fetchImage(url) {
    try { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000) }); if (!r.ok) return null; const b = await r.blob(); return /^image\//.test(b.type) ? b : null; } catch (e) { return null; }
  }
  function findImages(input, base) {
    const out = [], abs = (u) => { try { const x = new URL(u, base || undefined); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };
    if (/<[a-z!][\s\S]*>/i.test(input)) {
      // DOMParser documents are inert: nothing in the pasted page runs or loads.
      const doc = new DOMParser().parseFromString(input, 'text/html');
      doc.querySelectorAll('img').forEach((n) => {
        const raw = n.getAttribute('src') || n.getAttribute('data-src') || n.getAttribute('data-lazy-src') || ((n.getAttribute('srcset') || '').trim().split(/[\s,]/)[0]);
        out.push({ raw: raw || '(no src)', url: raw && !/^data:/.test(raw) ? abs(raw) : null, inline: /^data:/.test(raw || ''), html: true, alt: n.getAttribute('alt'), dw: n.getAttribute('width'), dh: n.getAttribute('height'), lazy: n.getAttribute('loading') === 'lazy', srcset: n.hasAttribute('srcset') });
      });
    } else input.split(/\s+/).filter(Boolean).forEach((u) => out.push({ raw: u, url: abs(u) }));
    return out.slice(0, 100);
  }

  /* ================= profile cropper ================= */
  const pfp = new Map(); // image version -> {x, y, zoom}
  const pfpPos = (it) => { const k = gpsKey(it); if (!pfp.has(k)) pfp.set(k, { x: 0.5, y: 0.5, zoom: 1 }); return pfp.get(k); };
  function pfpRatio(o) { return o.shape === 'custom' && o.rw > 0 && o.rh > 0 ? o.rw / o.rh : 1; }
  function pfpDraw(c, pos, o, W) {
    const ratio = pfpRatio(o), H = Math.max(1, Math.round(W / ratio)), out = I.makeCanvas(W, H), ctx = out.getContext('2d');
    const scale = Math.max(W / c.width, H / c.height) * pos.zoom, vw = W / scale, vh = H / scale;
    pos.x = Math.min(1 - vw / 2 / c.width, Math.max(vw / 2 / c.width, pos.x)); pos.y = Math.min(1 - vh / 2 / c.height, Math.max(vh / 2 / c.height, pos.y));
    const ring = o.ring ? (o.ringw / 100) * Math.min(W, H) : 0;
    const shape = (inset) => { ctx.beginPath(); if (o.shape === 'circle') ctx.arc(W / 2, H / 2, W / 2 - inset, 0, Math.PI * 2); else if (o.shape === 'rounded') ctx.roundRect(inset, inset, W - 2 * inset, H - 2 * inset, W * 0.18); else ctx.rect(inset, inset, W - 2 * inset, H - 2 * inset); };
    if (o.fillbg || o.format === 'jpg') { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H); }
    ctx.save(); shape(0); ctx.clip();
    const sx = pos.x * c.width - vw / 2, sy = pos.y * c.height - vh / 2;
    const part = I.resize(I.crop(c, sx, sy, vw, vh), W, H);
    ctx.drawImage(part, 0, 0);
    if (ring) { shape(ring / 2); ctx.lineWidth = ring; ctx.strokeStyle = o.ringc; ctx.stroke(); }
    ctx.restore();
    return out;
  }

  /* ================= splitter ================= */
  function cuts(total, n, size) {
    if (size) { const a = [0]; while (a[a.length - 1] + size < total) a.push(a[a.length - 1] + size); a.push(total); return a; }
    return Array.from({ length: n + 1 }, (_, i) => Math.round(i * total / n));
  }
  const splitCuts = (w, h, o) => (o.mode === 'size' ? { x: cuts(w, 0, Math.max(1, Math.round(o.tw || w))), y: cuts(h, 0, Math.max(1, Math.round(o.th || h))) } : { x: cuts(w, Math.min(o.cols || 1, w)), y: cuts(h, Math.min(o.rows || 1, h)) });
  const MAX_PIECES = 400;

  /* ================= social sizes ================= */
  const focus = new Map();
  const focusOf = (it) => focus.get(gpsKey(it)) || { x: 0.5, y: 0.5 };
  const chosen = () => $$('[name^="s_"]:checked', $('[data-opts]')).map((n) => P.byId(n.name.slice(2)));

  /* ================= the tools ================= */
  const TOOLS = {
    /* ---- Analyse ---- */
    imagesize: reportTool({
      title: 'Image size report', file: 'image-size',
      options: () => EXPORT,
      rows: (it, i) => [
        ['Dimensions', dims(i), i.orientation >= 5 ? 'Stored as ' + i.width + ' × ' + i.height + ' and turned by its orientation tag.' : ''],
        ['Width', i.displayWidth + ' px'], ['Height', i.displayHeight + ' px'],
        ['File size', I.formatBytes(it.size)], ['File size in bytes', it.size.toLocaleString('en-US') + ' bytes'], ['File size in KB', num(it.size / 1024) + ' KB', '1 KB = 1,024 bytes'], ['File size in MB', num(it.size / 1048576, 3) + ' MB'],
        ['Format', i.formatLabel], ['Megapixels', i.vector ? none('Not applicable to SVG') : mp(i)], ['Aspect ratio', ratioText(i.displayWidth, i.displayHeight)],
        ['Colour space', i.colorSpace || none(i.vector ? 'Not applicable to SVG' : 'Not stated in the file (usually treated as sRGB)')], ['Colour type', i.model || none(i.vector ? 'Vector' : null)],
        ['Bit depth', i.bitDepth ? i.bitDepth + ' bits per channel' : none(i.vector ? 'Not applicable to SVG' : 'Not stated in the file')], ['Transparency', i.alpha == null ? none('Unknown') : i.alpha ? 'Supported by this file' : 'No'],
        ['DPI', i.vector ? none('Not applicable to SVG') : dpiText(i.dpi)], ...(i.frames > 1 ? [['Animation', i.frames + ' frames']] : []), ...(i.jpegQuality ? [['JPEG quality', 'About ' + i.jpegQuality + ' out of 100', 'Estimated from the compression tables.']] : []),
      ],
      data: (it, i) => ({
        'File name': it.name, Format: i.formatLabel, 'Width (px)': i.displayWidth, 'Height (px)': i.displayHeight, 'Size (bytes)': it.size, 'Size (KB)': r2(it.size / 1024), 'Size (MB)': r2(it.size / 1048576, 3), Megapixels: r2(px(i) / 1e6, 3),
        'Aspect ratio': ratioText(i.displayWidth, i.displayHeight), 'Colour space': i.colorSpace || none(''), 'Colour type': i.model || none(''), 'Bit depth': i.bitDepth || none(''), Transparency: i.alpha == null ? none('') : i.alpha ? 'Yes' : 'No', 'DPI horizontal': i.dpi ? i.dpi.x : none(''), 'DPI vertical': i.dpi ? i.dpi.y : none(''),
      }),
    }),

    resolution: reportTool({
      title: 'Resolution report',
      options: () => '<p class="f">Compare with your own size</p><div class="row">' + field('Width (px)', 'cw', '') + field('Height (px)', 'ch', '') + '</div>' + EXPORT,
      rows: (it, i) => {
        const w = i.displayWidth, h = i.displayHeight, long = Math.max(w, h), short = Math.min(w, h), a4 = C.dpiOnPaper(w, h, 210 / 25.4, 297 / 25.4), p = C.dpiOnPaper(w, h, 4, 6);
        return [['Resolution', dims(i)], ['Total pixels', px(i).toLocaleString('en-US')], ['Megapixels', mp(i)], ['Orientation', C.ratio(w, h) ? C.ratio(w, h).orientation : none()],
          ['Websites', long >= 1920 ? 'Enough for a full-width banner (1920 px)' : long >= 1200 ? 'Enough for article and product images' : long >= 600 ? 'Small images and thumbnails' : 'Icons and tiny thumbnails only'],
          ['Social media', short >= 1080 ? 'Enough for 1080 px posts and stories' : short >= 600 ? 'Will be enlarged for 1080 px posts' : 'Too small for most posts'],
          ['Printing', a4 >= 199.5 ? 'Enough for A4 at 200 or more pixels per inch' : p >= 199.5 ? 'Enough for 4×6 in photos' : p >= 149.5 ? '4×6 in at about ' + num(p, 0) + ' pixels per inch' : 'Too few pixels for a photo print']];
      },
      extra: (it, i, o) => {
        const w = i.displayWidth, h = i.displayHeight, list = [...C.RESOLUTIONS, ['Instagram post', 1080, 1350], ['Story', 1080, 1920]];
        if (o.cw > 0 && o.ch > 0) list.unshift(['Your size', Math.round(o.cw), Math.round(o.ch)]);
        return '<div class="tbl-wrap"><table class="tbl"><caption>Compared with common resolutions</caption><thead><tr><th>Resolution</th><th>Pixels</th><th>This image</th></tr></thead><tbody>' + list.map(([n, a, b]) => {
          const [tw, th] = n !== 'Your size' && (a > b) !== (w > h) && n !== 'Story' && n !== 'Instagram post' ? [b, a] : [a, b], s = Math.max(tw / w, th / h);
          return '<tr><td>' + n + '</td><td>' + tw + ' × ' + th + '</td><td>' + (s <= 1 ? tag('good', 'Fills it') : tag(s <= 1.25 ? 'ok' : 'warn', 'Needs ' + num(s) + '× enlarging')) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      },
    }),

    ratio: reportTool({
      title: 'Aspect ratio', file: 'aspect-ratio',
      options: () => EXPORT + '<button type="button" class="btn ghost block sm" data-go="crop">' + icon('crop') + ' Crop to another ratio</button><button type="button" class="btn ghost block sm" data-go="ratiocalc">' + icon('calculator') + ' Work out a missing side</button>',
      top: (it, i) => { const r = C.ratio(i.displayWidth, i.displayHeight); return r ? '<div class="ratio-hero"><span class="ratio-shape" style="aspect-ratio:' + r.decimal + ';' + (r.decimal >= 1 ? 'width:120px' : 'height:120px') + '"></span><div><p class="big">' + (!r.nearest ? r.text : (r.exactCommon ? '' : '≈ ') + r.nearest.name) + '</p><p class="muted">' + esc(r.nearest ? r.nearest.use : 'Not a standard ratio') + '</p></div></div>' : ''; },
      rows: (it, i) => { const r = C.ratio(i.displayWidth, i.displayHeight); return !r ? [['Aspect ratio', none()]] : [['Exact ratio', r.text], ['Nearest standard ratio', r.nearest ? r.nearest.name + (r.exactCommon ? ' (exact match)' : ' (' + num(r.nearest.off * 100, 2) + '% off)') : none('None within 1.5%')], ['Decimal ratio', num(r.decimal, 4)], ['Orientation', r.orientation], ['Dimensions', dims(i)]]; },
    }),

    dpicheck: reportTool({
      title: 'DPI report', file: 'dpi',
      options: () => '<label class="f">Show print sizes in<select name="unit">' + UNIT('in') + '</select></label><button type="button" class="btn primary block" data-go="dpiconvert">' + icon('ruler') + ' Change the DPI</button>' + EXPORT,
      top: (it, i) => (i.vector ? '' : i.dpi ? '' : '<p class="warn">' + icon('info') + ' <span>This file has no DPI value. That is normal for screenshots, WEBP files and images saved by apps. Programs then assume 72 or 96, which only changes the suggested print size, not the picture.</span></p>'),
      rows: (it, i, o) => {
        const u = o.unit || 'in', at = (d) => { const s = C.printSize(i.displayWidth, i.displayHeight, d); return sizeText(s.w, s.h, u); };
        const turned = i.orientation >= 5, dx = i.dpi && (turned ? i.dpi.y : i.dpi.x), dy = i.dpi && (turned ? i.dpi.x : i.dpi.y);
        return [['Horizontal DPI', i.dpi ? num(i.dpi.x) : none('Not stored')], ['Vertical DPI', i.dpi ? num(i.dpi.y) : none('Not stored')], ['Where it is stored', i.dpiSource || none('Not stored')], ['Pixel dimensions', dims(i)], ['Format', i.formatLabel], ['File size', I.formatBytes(it.size)],
          ['Print size at the stored DPI', i.dpi ? sizeText(i.displayWidth / dx, i.displayHeight / dy, u) : none('Needs a stored DPI')], ['Print size at 300 DPI', i.vector ? none('SVG prints sharply at any size') : at(300)], ['Print size at 150 DPI', i.vector ? none('SVG prints sharply at any size') : at(150)]];
      },
      extra: (it, i) => (i.vector ? '' : paperTable(i.displayWidth, i.displayHeight)),
    }),

    metadata: {
      report: true,
      options: () => '<label class="chk"><input type="checkbox" name="missing" checked> Show fields this file does not have</label><button type="button" class="btn ghost block sm" data-go="exif">' + icon('shield-off') + ' Remove all metadata</button>' + EXPORT + '<p class="hint">The location is left out of reports until you choose to show it.</p>',
      view: async ({ stage, item, o, alive }) => {
        const i = await getInfo(item);
        if (!alive()) return;
        const f = i.fields, seen = gpsShown.has(gpsKey(item));
        const groups = META_GROUPS.map(([n, keys]) => [n, keys.map((k) => [k, metaValue(f, k)]).filter((r) => o.missing || !r[1].missing || r[1].text !== 'Not in this file')]).filter((g) => g[1].length);
        const more = extraMeta(i);
        stage.innerHTML = head(item.name, i.hasMeta ? 'Metadata found' : 'No metadata found') +
          '<section class="meta-sec"><h3>Location</h3>' + (i.gps ? (seen ? reportHtml([['Latitude', i.gps.lat], ['Longitude', i.gps.lon], ...(i.gps.altitude != null ? [['Altitude', i.gps.altitude + ' m']] : [])]) : '<p class="warn">' + icon('map-pin') + ' <span><strong>This photo contains the place where it was taken.</strong> That can be a home, school or workplace. Check that nobody else can see your screen before you show it, and remove it before you share the photo.</span></p><button type="button" class="btn ghost sm" data-showgps>Show the coordinates</button>') : '<p class="muted">No GPS location in this file.</p>') + '</section>' +
          groups.map(([n, rows]) => '<section class="meta-sec"><h3>' + n + '</h3>' + reportHtml(rows) + '</section>').join('') + (more.length ? '<section class="meta-sec"><h3>Other details</h3>' + reportHtml(more) + '</section>' : '') + notes(i.notes);
        const b = $('[data-showgps]', stage); if (b) b.addEventListener('click', () => { gpsShown.add(gpsKey(item)); refresh(); });
      },
      data: (it, i) => Object.assign({ 'File name': it.name, Format: i.formatLabel }, Object.fromEntries(META_GROUPS.flatMap((g) => g[1]).map((k) => [k, metaValue(i.fields, k)])), Object.fromEntries(extraMeta(i)),
        i.gps ? (gpsShown.has(gpsKey(it)) ? { Latitude: i.gps.lat, Longitude: i.gps.lon } : { Location: 'Present (hidden)' }) : { Location: none() }),
    },

    quality: {
      report: true, file: 'image-quality',
      options: () => EXPORT + '<p class="hint">Sharpness is an estimate from fine detail in the picture. Flat graphics, fog and deliberate blur can score low even when nothing is wrong.</p>',
      view: async ({ stage, item, alive }) => {
        const i = await getInfo(item);
        if (i.vector) { stage.innerHTML = head(item.name, 'Quality') + notes(['SVG images are drawn from shapes, so they stay sharp on screens and in print at any size. There is no pixel quality to measure.']); return; }
        stage.innerHTML = head(item.name, 'Checking…');
        const q = await analyse(item), v = verdicts(item, q);
        if (!alive()) return;
        const card = (ic, n, x) => '<div class="verdict ' + x[0] + '"><h3>' + icon(ic) + ' ' + n + '</h3>' + tag(x[0], x[1]) + '<ul>' + x[2].map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></div>';
        stage.innerHTML = head(item.name, 'Quality report') + '<div class="verdicts">' + card('globe', 'Website', v.web) + card('share-2', 'Social media', v.social) + card('printer', 'Printing', v.print) + '</div>' + reportHtml(TOOLS.quality.rows(item, i, q)) + notes(i.notes);
      },
      rows: (it, i, q) => {
        const f = softness(q.full.sharpness), w = softness(q.web.sharpness), m = q.full, exp = m.dark > 0.35 ? 'Large areas are pure black' : m.light > 0.45 ? 'Large areas are pure white' : m.brightness < 60 ? 'Dark' : m.brightness > 200 ? 'Bright' : 'Balanced';
        return [['Dimensions', dims(i) + ' (' + mp(i) + ')'], ['Sharpness on a screen', w[1]], ['Sharpness at full size', f[1]], ['Brightness', exp], ['Contrast', m.contrast < 25 ? 'Low' : m.contrast < 85 ? 'Normal' : 'High'],
          ['Compression', i.jpegQuality ? 'JPEG quality about ' + i.jpegQuality + (i.jpegQuality < 45 ? ' (heavy)' : i.jpegQuality < 75 ? ' (medium)' : ' (light)') : i.format === 'png' || i.compression === 'Lossless' ? 'Lossless' : none('Not stated in the file')], ['File weight', num(q.bpp) + ' bits per pixel'], ['DPI', dpiText(i.dpi)], ['Format', i.formatLabel]];
      },
      data: async (it, i) => { if (i.vector) return { 'File name': it.name, Format: 'SVG' }; const q = await analyse(it), v = verdicts(it, q); return Object.assign({ 'File name': it.name, Website: v.web[1], 'Social media': v.social[1], Printing: v.print[1] }, Object.fromEntries(TOOLS.quality.rows(it, i, q).map((r) => [r[0], r[1]]))); },
    },

    audit: {
      label: 'Website audit', stage: true, file: 'website-image-audit',
      options: () => `
        <label class="f">Widest image your pages need<select name="maxw"><option value="2560">2560 px</option><option value="1920" selected>1920 px (full-width banner)</option><option value="1200">1200 px (article image)</option><option value="800">800 px (product card)</option></select></label>
        <label class="f">Flag files over (KB)<input type="number" name="maxkb" value="200" min="10" max="5000"></label>
        <label class="f">Optimise to<select name="format">${fmtOptions(['webp', 'jpg', 'avif'], 'webp')}</select></label>
        <label class="f">Quality <output>80%</output><input type="range" name="quality" min="40" max="95" value="80"></label>
        <button type="button" class="btn ghost block sm" data-folder>${icon('folder-open')} Add a whole folder</button>
        ${EXPORT}<p class="hint">Press the button to make real optimised copies and see the exact saving, not an estimate.</p>`,
      view: async ({ stage, o, alive }) => {
        const items = ready(), rows = [];
        for (const it of items) { const i = await getInfo(it); rows.push({ it, i, list: auditIssues(it, i, o), r: it.result }); }
        if (!alive()) return;
        const total = items.reduce((a, i) => a + i.size, 0), need = rows.filter((r) => r.list.some((x) => x[0] !== 'info')).length, done = rows.filter((r) => r.r), after = done.reduce((a, r) => a + r.r.blob.size, 0), before = done.reduce((a, r) => a + r.it.size, 0);
        stage.innerHTML = head('Website image audit', plural(items.length, 'image')) + '<div class="stats"><div><strong>' + I.formatBytes(total) + '</strong><span>total weight</span></div><div><strong>' + need + ' of ' + items.length + '</strong><span>need attention</span></div><div><strong>' + (done.length ? Math.max(0, Math.round((1 - after / before) * 100)) + '%' : '—') + '</strong><span>' + (done.length ? I.formatBytes(before - after) + ' saved' : 'saving, after you run it') + '</span></div></div>' +
          '<div class="tbl-wrap"><table class="tbl audit"><thead><tr><th>Image</th><th>Size</th><th>Findings</th>' + (done.length ? '<th>Optimised</th>' : '') + '</tr></thead><tbody>' + rows.sort((a, b) => b.it.size - a.it.size).map(({ it, i, list, r }) => '<tr><td class="nm" title="' + esc(it.name) + '">' + esc(it.name) + '<span class="muted">' + i.formatLabel + ' · ' + it.w + '×' + it.h + '</span></td><td data-l="Size">' + I.formatBytes(it.size) + '</td><td>' + (list.length ? list.map((x) => tag(x[0], x[1])).join(' ') : tag('good', 'Looks good')) + '</td>' + (done.length ? '<td data-l="Optimised">' + (r ? I.formatBytes(r.blob.size) + '<span class="muted">' + (r.blob.size < it.size ? Math.round((1 - r.blob.size / it.size) * 100) + '% smaller' : 'no change') + '</span>' : '') + '</td>' : '') + '</tr>').join('') + '</tbody></table></div>';
      },
      run: async (item, o) => {
        const i = await getInfo(item), same = (note) => ({ blob: item.file, name: item.name, w: item.w, h: item.h, note });
        if (i.vector) { const r = await S.optimize(await item.file.text()); return r.after < item.size ? { blob: new Blob([r.text], { type: 'image/svg+xml' }), name: item.name, w: item.w, h: item.h } : same('Already small.'); }
        if (i.animated) return same('Animated, so it was left as it is.');
        let c = await getCanvas(item);
        if (c.width > o.maxw) c = I.resize(c, o.maxw, c.height * o.maxw / c.width);
        const blob = await I.encode(c, o.format, o.quality / 100);
        return blob.size < item.size ? { blob, name: outName(item, o.format), w: c.width, h: c.height, dpi: 0 } : same('Already smaller than an optimised copy.');
      },
      data: (it, i, o) => { const r = it.result, l = auditIssues(it, i, o); return { 'File name': it.name, Format: i.formatLabel, 'Width (px)': it.w, 'Height (px)': it.h, 'Size (KB)': r2(it.size / 1024), Findings: l.map((x) => x[1]).join('; ') || 'Looks good', 'Optimised size (KB)': r ? r2(r.blob.size / 1024) : none(''), 'Saving (%)': r ? Math.max(0, Math.round((1 - r.blob.size / it.size) * 100)) : none('') }; },
      button: 'Optimise and measure',
      below: (box) => {
        box.innerHTML = `<details class="linkcheck"><summary>${icon('link')} Check images from a web page or links</summary>
          <p class="hint">Paste image links, one per line, or a page's HTML (open the page, press Ctrl+U, select all and copy). Your browser then loads those images directly from that website. Nothing is sent to us.</p>
          <label class="f">Page address, needed when the HTML uses short links like /photo.jpg<input type="text" name="lc-base" inputmode="url" placeholder="https://example.com/page"></label>
          <label class="f">Links or HTML<textarea name="lc-input" rows="5" placeholder="https://example.com/banner.jpg"></textarea></label>
          <button type="button" class="btn primary sm" data-lcrun>${icon('scan-search')} Check images</button><div data-lcout aria-live="polite"></div></details>`;
        const out = $('[data-lcout]', box);
        $('[data-lcrun]', box).addEventListener('click', async (e) => {
          const btn = e.currentTarget, list = findImages($('[name=lc-input]', box).value, $('[name=lc-base]', box).value.trim());
          if (!list.length) { out.innerHTML = '<p class="warn">No images found in that text.</p>'; return; }
          btn.disabled = true; let n = 0; const files = [];
          const say = () => { out.innerHTML = '<p class="muted">Checking ' + n + ' of ' + list.length + '…</p>'; }; say();
          const queue = list.slice(); // six at a time, like a browser loading a page
          await Promise.all(Array.from({ length: 6 }, async () => { for (let x; (x = queue.shift());) { if (x.url) { x.size = await linkImage(x.url, 12000); x.blob = x.size ? await fetchImage(x.url) : null; } n++; say(); } }));
          btn.disabled = false;
          const rows = list.map((x) => {
            const f = [];
            if (x.inline) f.push(['info', 'Embedded in the page']); else if (!x.url) f.push(['warn', x.raw === '(no src)' ? 'No image address' : 'Short link: add the page address']); else if (!x.size) f.push(['bad', 'Did not load']);
            if (x.html && x.alt === null) f.push(['warn', 'No alt text']);
            if (x.html && !(x.dw && x.dh)) f.push(['warn', 'No width and height, so the page can jump']);
            if (x.size && x.dw > 0 && x.size.w > x.dw * 2.2) f.push(['warn', 'Shown at ' + x.dw + ' px but ' + x.size.w + ' px wide']);
            if (x.size && !x.dw && x.size.w > 2560) f.push(['warn', 'Very wide']);
            if (x.blob && x.blob.size > 200 * 1024) f.push(['warn', 'Over 200 KB']);
            if (x.blob) { const nm = decodeURIComponent(new URL(x.url).pathname.split('/').pop() || 'image').replace(/[^\w.-]+/g, '-'), t = x.blob.type.split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg'); files.push(new File([x.blob], /\.\w{3,4}$/.test(nm) ? nm : nm + '.' + t, { type: x.blob.type })); }
            return '<tr><td class="nm" title="' + esc(x.raw) + '">' + esc(x.raw.slice(0, 120)) + '</td><td>' + (x.size ? x.size.w + '×' + x.size.h : '—') + '</td><td>' + (x.blob ? I.formatBytes(x.blob.size) : x.size ? 'Hidden by that site' : '—') + '</td><td>' + (f.length ? f.map((y) => tag(y[0], y[1])).join(' ') : tag('good', 'Looks good')) + '</td></tr>';
          });
          out.innerHTML = '<div class="tbl-wrap"><table class="tbl audit"><thead><tr><th>Image</th><th>Pixels</th><th>File size</th><th>Findings</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div><p class="hint">Many websites do not let other pages read their file sizes. Download those images and add them above for a full audit.</p>' + (files.length ? '<button type="button" class="btn ghost sm" data-lcadd>' + icon('plus') + ' Add ' + plural(files.length, 'image') + ' to the audit</button>' : '');
          const add = $('[data-lcadd]', out); if (add) add.addEventListener('click', () => { addFiles(files); add.remove(); });
        });
      },
    },

    /* ---- DPI and print ---- */
    dpiconvert: {
      label: 'DPI', stage: true,
      options: () => `
        <label class="f">New DPI<input type="number" name="dpi" value="300" min="1" max="4800" step="any"></label>${chips('dpi', [72, 96, 150, 300, 600, 1200])}
        ${seg('mode', [['meta', 'Change DPI only'], ['resample', 'Resize for print']], 'meta')}
        <p class="hint" data-show="mode:meta">Keeps every pixel exactly as it is. Only the print-size setting inside the file changes, so the picture does not gain detail.</p>
        <div data-show="mode:resample"><div class="row"><label class="f">Print width<input type="number" name="pw" value="6" min="0.1" step="any"></label><label class="f">Unit<select name="unit">${UNIT('in')}</select></label></div><p class="hint">Makes new pixels to match the print width at the DPI above. Enlarging cannot add real detail.</p></div>
        <label class="f">Save as<select name="format">${fmtOptions(['keep', 'jpg', 'png'], 'keep')}</select></label>`,
      view: async ({ stage, item, o, alive }) => {
        const i = await getInfo(item);
        if (!alive()) return;
        const u = o.unit, plan = TOOLS.dpiconvert.plan(item, o), s = C.printSize(plan.w, plan.h, o.dpi);
        stage.innerHTML = head(item.name, 'Before and after') + '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Now</th><th>After</th></tr></thead><tbody><tr><td>DPI</td><td>' + esc(text(dpiText(i.dpi))) + '</td><td><strong>' + num(o.dpi) + ' DPI</strong></td></tr><tr><td>Pixels</td><td>' + item.w + ' × ' + item.h + '</td><td>' + plan.w + ' × ' + plan.h + (plan.w === item.w ? ' (no change)' : '') + '</td></tr><tr><td>Print size</td><td>' + (i.dpi ? sizeText(item.w / i.dpi.x, item.h / i.dpi.y, u) : 'Not set') + '</td><td>' + (s ? sizeText(s.w, s.h, u) : '—') + '</td></tr></tbody></table></div>' +
          (plan.w > item.w ? notes(['This enlarges the image ' + num(plan.w / item.w) + ' times. It will be the right size, but not sharper.']) : '') + (!['jpg', 'png', 'bmp', 'tiff'].includes(i.format) && o.format === 'keep' ? notes([i.formatLabel + ' files cannot carry a DPI value that print programs read, so you will get a ' + (i.alpha ? 'PNG' : 'JPG') + '.']) : '');
      },
      plan: (item, o) => { if (o.mode !== 'resample') return { w: item.w, h: item.h }; const w = Math.max(1, Math.round(C.toInches(o.pw || 1, o.unit) * o.dpi)); return { w, h: Math.max(1, Math.round(item.h * w / item.w)) }; },
      run: async (item, o) => {
        if (!(o.dpi >= 1 && o.dpi <= 4800)) throw new Error('Enter a DPI between 1 and 4800.');
        const i = await getInfo(item), plan = TOOLS.dpiconvert.plan(item, o), was = i.dpi ? num(i.dpi.x) + ' → ' : 'Set to ', done = was + num(o.dpi) + ' DPI. ';
        if (plan.w * plan.h > 1.2e8) throw new Error('That would be ' + plan.w + ' × ' + plan.h + ' pixels, which is too large for a browser.');
        if (o.mode === 'meta' && (o.format === 'keep' || o.format === i.format)) {
          const b = M.setDpi(await item.file.arrayBuffer(), o.dpi, o.dpi);
          if (b) return { blob: new Blob([b], { type: 'image/' + (i.format === 'jpg' ? 'jpeg' : i.format) }), name: I.baseName(item.name) + '-' + r2(o.dpi) + 'dpi.' + I.ext(item.name), w: item.w, h: item.h, note: done + 'Pixels unchanged.', dpi: 0 };
        }
        let c = await getCanvas(item);
        if (plan.w !== c.width) c = I.resize(c, plan.w, plan.h);
        const fmt = o.format !== 'keep' ? o.format : i.format === 'png' || i.alpha ? 'png' : 'jpg';
        const b = M.setDpi(await (await I.encode(c, fmt, 0.95)).arrayBuffer(), o.dpi, o.dpi);
        return { blob: new Blob([b], { type: I.FORMATS[fmt].mime }), name: outName(item, fmt, '-' + r2(o.dpi) + 'dpi'), w: c.width, h: c.height, note: done + (plan.w !== item.w ? 'Resized to ' + plan.w + '×' + plan.h + '.' : 'Saved as ' + I.FORMATS[fmt].label + '.'), dpi: 0 };
      },
      button: 'Change DPI',
    },

    dpicalc: calcTool({
      w: 'w', h: 'h',
      form: () => seg('mode', [['dpi', 'Find DPI'], ['pixels', 'Pixels needed'], ['size', 'Largest print']], 'dpi') +
        '<div class="row" data-when="mode:dpi,size">' + field('Image width (px)', 'w', 2400) + field('Image height (px)', 'h', 3000) + '</div><div data-when="mode:dpi,pixels">' + paperFields + '</div><div data-when="mode:size"><label class="f">Show answer in<select name="unit2">' + UNIT('in') + '</select></label></div><div data-when="mode:pixels,size">' + field('DPI', 'dpi', 300) + chips('dpi', [150, 200, 300, 600]) + '</div>',
      change: paperChange,
      solve: (o) => {
        let [pw, ph] = paperInches(o);
        if (o.mode === 'dpi' && o.paper !== 'custom' && (pw > ph) !== (o.w > o.h)) [pw, ph] = [ph, pw]; // paper can be turned
        if (o.mode === 'dpi') { const d = C.dpiFor(o.w, o.h, pw, ph); if (!d) return NEED; const g = C.printGrade(d.min), off = Math.abs(d.x / d.y - 1) > 0.01; return answer(num(d.min, 0) + ' DPI', num(o.w) + ' × ' + num(o.h) + ' px printed at ' + sizeText(pw, ph, o.unit)) + tag(g.key, g.label) + '<p>' + g.note + '</p>' + (off ? '<p class="muted">Width gives ' + num(d.x, 1) + ' DPI and height gives ' + num(d.y, 1) + '. The shapes do not match, so part of the image is cropped when it fills the paper.</p>' : '') + '<p class="formula">DPI = pixels ÷ inches = ' + num(o.w) + ' ÷ ' + num(pw) + ' = ' + num(d.x, 1) + '</p>'; }
        if (o.mode === 'pixels') { const p = C.pixelsFor(pw, ph, o.dpi); return p ? answer(p.w + ' × ' + p.h + ' px', 'needed for ' + sizeText(pw, ph, o.unit) + ' at ' + num(o.dpi) + ' DPI (' + num(p.w * p.h / 1e6) + ' megapixels)') + '<p class="formula">Pixels = inches × DPI = ' + num(pw) + ' × ' + num(o.dpi) + ' = ' + p.w + '</p>' : NEED; }
        const s = C.printSize(o.w, o.h, o.dpi); return s ? answer(sizeText(s.w, s.h, o.unit2), 'largest print from ' + num(o.w) + ' × ' + num(o.h) + ' px at ' + num(o.dpi) + ' DPI') + '<p class="formula">Inches = pixels ÷ DPI = ' + num(o.w) + ' ÷ ' + num(o.dpi) + ' = ' + num(s.w) + '</p>' : NEED;
      },
    }),

    ppi: calcTool({
      form: () => '<label class="f">Screen<select name="screen"><option value="">Choose a common screen</option>' + [['24 inch Full HD monitor', 1920, 1080, 24], ['27 inch QHD monitor', 2560, 1440, 27], ['27 inch 4K monitor', 3840, 2160, 27], ['15.6 inch Full HD laptop', 1920, 1080, 15.6], ['55 inch 4K TV', 3840, 2160, 55], ['6.7 inch phone, 1080 × 2400', 1080, 2400, 6.7]].map((s) => '<option value="' + s.slice(1).join(',') + '">' + s[0] + '</option>').join('') + '</select></label><div class="row">' + field('Pixels across', 'w', 1920) + field('Pixels down', 'h', 1080) + '</div><div class="row">' + field('Diagonal', 'diag', 24) + '<label class="f">Unit<select name="unit"><option value="in">Inches</option><option value="cm">Centimetres</option></select></label></div>',
      change: (f, e) => { if (e && e.target.name === 'screen' && e.target.value) { const s = e.target.value.split(','); f.elements.w.value = s[0]; f.elements.h.value = s[1]; f.elements.diag.value = s[2]; f.elements.unit.value = 'in'; } else if (e && e.target.name !== 'screen') f.elements.screen.value = ''; },
      solve: (o) => {
        const d = C.toInches(o.diag, o.unit), p = C.ppi(o.w, o.h, d);
        if (!p) return NEED;
        const pxd = Math.hypot(o.w, o.h);
        return answer(num(p, 1) + ' PPI', 'pixels per inch, the same across and down on screens with square pixels') + reportHtml([['Horizontal density', num(p, 1) + ' pixels per inch'], ['Vertical density', num(p, 1) + ' pixels per inch'], ['Pixels per centimetre', num(p / 2.54, 1)], ['Dot pitch', num(25.4 / p, 4) + ' mm'], ['Screen width', sizeText(o.w / p, o.h / p, 'in')], ['Total pixels', num(o.w * o.h / 1e6) + ' million']]) +
          '<p class="formula">PPI = √(width² + height²) ÷ diagonal<br>= √(' + num(o.w) + '² + ' + num(o.h) + '²) ÷ ' + num(d) + '<br>= ' + num(pxd, 1) + ' ÷ ' + num(d) + ' = ' + num(p, 1) + '</p>';
      },
    }),

    px2in: calcTool({
      w: 'w', h: 'h',
      form: () => seg('mode', [['px', 'Pixels to inches'], ['in', 'Inches to pixels']], 'px') + '<div class="row" data-when="mode:px">' + field('Width (px)', 'w', 1200) + field('Height (px)', 'h', 1800) + '</div><div class="row" data-when="mode:in">' + field('Width (in)', 'iw', 4) + field('Height (in)', 'ih', 6) + '</div>' + field('DPI (pixels per inch)', 'dpi', 300) + chips('dpi', [72, 96, 150, 300, 600]),
      solve: (o) => {
        if (o.mode === 'in') { const p = C.pixelsFor(o.iw, o.ih, o.dpi); return p ? answer(p.w + ' × ' + p.h + ' px', num(o.iw) + ' × ' + num(o.ih) + ' in at ' + num(o.dpi) + ' DPI') + '<p class="formula">Pixels = inches × DPI</p>' : NEED; }
        const s = C.printSize(o.w, o.h, o.dpi); if (!s) return NEED;
        return answer(num(s.w, 3) + ' × ' + num(s.h, 3) + ' in', num(o.w) + ' × ' + num(o.h) + ' px at ' + num(o.dpi) + ' DPI') + reportHtml([['In centimetres', sizeText(s.w, s.h, 'cm')], ['In millimetres', num(s.w * 25.4, 1) + ' × ' + num(s.h * 25.4, 1) + ' mm']]) + '<p class="formula">Inches = pixels ÷ DPI = ' + num(o.w) + ' ÷ ' + num(o.dpi) + ' = ' + num(s.w, 3) + '</p>';
      },
      after: () => '<div class="tbl-wrap"><table class="tbl"><caption>Quick table</caption><thead><tr><th>Pixels</th><th>72 DPI</th><th>96 DPI</th><th>150 DPI</th><th>300 DPI</th></tr></thead><tbody>' + [100, 300, 600, 1000, 1200, 1920, 3000].map((n) => '<tr><td>' + n + ' px</td>' + [72, 96, 150, 300].map((d) => '<td>' + num(n / d) + ' in</td>').join('') + '</tr>').join('') + '</tbody></table></div>',
    }),

    print: calcTool({
      w: 'w', h: 'h',
      form: () => seg('mode', [['size', 'Pixels to print size'], ['need', 'Print size to pixels']], 'size') + '<div class="row" data-when="mode:size">' + field('Image width (px)', 'w', 3000) + field('Image height (px)', 'h', 2000) + '</div>' + paperFields + '<label class="f">Paper direction<select name="land"><option value="auto">Match the image</option><option value="p">Upright</option><option value="l">Sideways</option></select></label>',
      change: paperChange,
      solve: (o) => {
        let [pw, ph] = paperInches(o); if (o.land === 'l' ? pw < ph : o.land === 'p' ? pw > ph : o.mode === 'size' && (pw > ph) !== (o.w > o.h)) [pw, ph] = [ph, pw];
        const L = [72, 150, 300, 600], table = (cap, h2, f) => '<div class="tbl-wrap"><table class="tbl"><caption>' + cap + '</caption><thead><tr><th>DPI</th><th>' + h2 + '</th><th>Guide</th></tr></thead><tbody>' + L.map((d) => '<tr><td>' + d + '</td><td>' + f(d) + '</td><td>' + { 72: 'Large banners seen from far away', 150: 'Posters and wall prints', 300: 'Photos, brochures, books', 600: 'Fine line art and small text' }[d] + '</td></tr>').join('') + '</tbody></table></div>';
        if (o.mode === 'need') { const p = C.pixelsFor(pw, ph, 300); return p ? answer(p.w + ' × ' + p.h + ' px', 'for ' + sizeText(pw, ph, o.unit) + ' at 300 DPI') + table('Pixels needed for this print', 'Pixels', (d) => { const q = C.pixelsFor(pw, ph, d); return q.w + ' × ' + q.h; }) : NEED; }
        const s = C.printSize(o.w, o.h, 300); if (!s) return NEED;
        let out = answer(sizeText(s.w, s.h, o.unit), 'at 300 DPI from ' + num(o.w) + ' × ' + num(o.h) + ' px');
        if (pw > 0 && ph > 0) { const d = C.dpiFor(o.w, o.h, pw, ph).min, g = C.printGrade(d), fit = o.w / o.h > pw / ph ? ['sides', 1 - (o.h * pw / ph) / o.w] : ['top and bottom', 1 - (o.w * ph / pw) / o.h]; out += '<div class="on-paper"><p><strong>On ' + sizeText(pw, ph, o.unit) + ' paper:</strong> about ' + num(d, 0) + ' pixels per inch</p>' + tag(g.key, g.label) + '<p class="muted">' + g.note + (fit[1] > 0.01 ? ' To fill the paper, about ' + Math.round(fit[1] * 100) + '% is cropped from the ' + fit[0] + '.' : '') + '</p></div>'; }
        return out + table('Print size at each quality level', 'Print size', (d) => { const q = C.printSize(o.w, o.h, d); return sizeText(q.w, q.h, o.unit); }) + '<p class="hint">These are pixel guides, not a promise of print quality. Focus, printer, paper and viewing distance also matter.</p>';
      },
    }),

    ratiocalc: calcTool({
      w: 'w', h: 'h',
      form: () => seg('mode', [['find', 'Find the ratio'], ['side', 'Find a missing side']], 'find') + '<div class="row" data-when="mode:find">' + field('Width', 'w', 1920) + field('Height', 'h', 1080) + '</div><div data-when="mode:side"><p class="f">Ratio</p><div class="chips" data-ratio>' + ['1:1', '4:5', '3:4', '2:3', '9:16', '4:3', '3:2', '16:9', '21:9'].map((r) => '<button type="button" data-r="' + r + '">' + r + '</button>').join('') + '</div><div class="row">' + field('Ratio width', 'rw', 16) + field('Ratio height', 'rh', 9) + '</div><div class="row">' + field('New width', 'nw', 1280) + field('New height', 'nh', '', 'placeholder="?"') + '</div><p class="hint">Type either side and the other one is worked out.</p></div>',
      fill: (f, it) => { f.elements.rw.value = it.w; f.elements.rh.value = it.h; },
      change: (f, e) => {
        if (!f.dataset.wired) { f.dataset.wired = 1; f.addEventListener('click', (ev) => { const b = ev.target.closest('[data-r]'); if (!b) return; const [a, c] = b.dataset.r.split(':'); f.elements.rw.value = a; f.elements.rh.value = c; f.elements.rw.dispatchEvent(new Event('input', { bubbles: true })); }); }
        const E = f.elements, v = (k) => parseFloat(E[k].value);
        if (e && e.target.name === 'nh') { const w = C.missingSide(v('rw'), v('rh'), v('nh'), false); E.nw.value = w ? r2(w) : ''; f.dataset.from = 'h'; }
        else { if (e && e.target.name === 'nw') f.dataset.from = 'w'; if (f.dataset.from === 'h') { const w = C.missingSide(v('rw'), v('rh'), v('nh'), false); E.nw.value = w ? r2(w) : ''; } else { const h = C.missingSide(v('rw'), v('rh'), v('nw'), true); E.nh.value = h ? r2(h) : ''; } }
      },
      solve: (o) => {
        if (o.mode === 'side') { if (!(o.rw > 0 && o.rh > 0 && o.nw > 0 && o.nh > 0)) return NEED; const whole = [Math.round(o.nw), Math.round(o.nh)]; return answer(num(o.nw) + ' × ' + num(o.nh), 'at ' + num(o.rw) + ':' + num(o.rh)) + (whole[0] !== o.nw || whole[1] !== o.nh ? '<p>In whole pixels: <strong>' + whole.join(' × ') + '</strong></p>' : '') + '<p class="formula">Height = width × ' + num(o.rh) + ' ÷ ' + num(o.rw) + '</p>'; }
        const r = C.ratio(o.w, o.h); if (!r) return NEED;
        return answer(r.text, r.nearest ? (!r.exactCommon ? 'Very close to ' + r.nearest.name + '. ' : r.nearest.name !== r.text ? 'Usually written as ' + r.nearest.name + '. ' : '') + r.nearest.use : 'Not one of the standard ratios') + reportHtml([['Decimal', num(r.decimal, 4)], ['Orientation', r.orientation]]) + '<div class="ratio-hero"><span class="ratio-shape" style="aspect-ratio:' + r.decimal + ';' + (r.decimal >= 1 ? 'width:140px' : 'height:140px') + '"></span></div>';
      },
    }),

    /* ---- Optimise ---- */
    svg: {
      label: 'SVG', stage: true,
      options: () => `
        <label class="f">Number precision<select name="digits"><option value="4">Highest (4 decimals)</option><option value="3" selected>Balanced (3 decimals)</option><option value="2">Smallest (2 decimals)</option></select></label>
        <ul class="ticks-list"><li>${icon('check')} Titles, descriptions and accessibility labels stay</li><li>${icon('check')} Classes, ids, styles and animation stay</li><li>${icon('check')} Scripts and links to outside files are removed</li><li>${icon('check')} Before and after are compared pixel by pixel</li></ul>`,
      work: async (item, o) => { if ((await getInfo(item)).format !== 'svg') throw new Error('This is not an SVG file. Use the Compress tool for photos and other images.'); return S.optimize(await item.file.text(), { digits: Number(o.digits) }); },
      view: async ({ stage, item, o, alive }) => {
        const r = await TOOLS.svg.work(item, o), a = await S.draw(r.safe, 700), b = await S.draw(r.text === r.safe || !r.unchanged ? r.text : r.safe, 700);
        if (!alive()) return;
        stage.innerHTML = head(item.name, 'Before and after') + '<div class="ba"><figure><div class="pv"></div><figcaption>Original · ' + I.formatBytes(r.before) + '</figcaption></figure><figure><div class="pv"></div><figcaption>Optimised · ' + I.formatBytes(r.after) + '</figcaption></figure></div>' +
          '<div class="stats"><div><strong>' + num(r.saved * 100, 1) + '%</strong><span>smaller</span></div><div><strong>' + num(r.diff * 100, 2) + '%</strong><span>of pixels look different</span></div><div><strong>' + (r.removed.scripts + r.removed.external) + '</strong><span>scripts and outside links removed</span></div></div>' + (r.unchanged ? '<p class="muted">This SVG is already compact, so it stays as it is.</p>' : '');
        $$('.pv', stage).forEach((n, k) => { const c = k ? b : a; c.className = 'pv-canvas'; n.appendChild(c); });
      },
      run: async (item, o) => { const r = await TOOLS.svg.work(item, o); return { blob: new Blob([r.text], { type: 'image/svg+xml' }), name: I.baseName(item.name) + '-optimised.svg', w: item.w, h: item.h, note: r.unchanged ? 'Already compact, nothing to remove.' : r.removed.scripts + r.removed.external ? 'Removed ' + plural(r.removed.scripts, 'script') + ' and ' + plural(r.removed.external, 'outside link') + '.' : '' }; },
      button: 'Compress SVG',
    },

    /* ---- Edit ---- */
    split: {
      label: 'Split', stage: true,
      options: () => `${seg('mode', [['grid', 'Rows and columns'], ['size', 'Piece size']], 'grid')}
        <div data-show="mode:grid"><p class="hint">Rows × columns</p><div class="chips" data-grid>${['1×2', '1×3', '2×2', '3×3', '3×4', '4×4'].map((g) => '<button type="button" data-g="' + g + '">' + g + '</button>').join('')}</div>
        <div class="row"><label class="f">Rows<input type="number" name="rows" value="3" min="1" max="20"></label><label class="f">Columns<input type="number" name="cols" value="3" min="1" max="20"></label></div></div>
        <div data-show="mode:size"><div class="row"><label class="f">Piece width (px)<input type="number" name="tw" value="1080" min="1"></label><label class="f">Piece height (px)<input type="number" name="th" value="1080" min="1"></label></div><p class="hint">Pieces at the right and bottom edges can be smaller.</p></div>
        <label class="f">Save as<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>
        <p class="hint">Pieces are numbered left to right, then top to bottom.</p>`,
      view: async ({ stage, item, o, alive }) => {
        const c = await getCanvas(item);
        if (!alive()) return;
        const cut = splitCuts(c.width, c.height, o), rows = cut.y.length - 1, cols = cut.x.length - 1, n = rows * cols, k = Math.min(1, 1000 / Math.max(c.width, c.height)), pv = I.resize(c, c.width * k, c.height * k), ctx = pv.getContext('2d');
        const lines = (w, col) => { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); cut.x.slice(1, -1).forEach((x) => { ctx.moveTo(x * k, 0); ctx.lineTo(x * k, pv.height); }); cut.y.slice(1, -1).forEach((y) => { ctx.moveTo(0, y * k); ctx.lineTo(pv.width, y * k); }); ctx.stroke(); };
        if (n <= MAX_PIECES) {
          lines(5, 'rgba(0,0,0,.45)'); lines(2, '#fff');
          const fs = Math.max(9, Math.min(26, Math.min(pv.width / cols, pv.height / rows) * 0.28)); ctx.font = '700 ' + fs + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const x = (cut.x[q] + cut.x[q + 1]) / 2 * k, y = (cut.y[r] + cut.y[r + 1]) / 2 * k; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(x, y, fs * 0.95, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(r * cols + q + 1, x, y + 1); }
        }
        stage.innerHTML = head(plural(n, 'piece') + ' · ' + rows + ' × ' + cols, 'About ' + (cut.x[1] - cut.x[0]) + ' × ' + (cut.y[1] - cut.y[0]) + ' px each') + (n > MAX_PIECES ? notes(['That makes more than ' + MAX_PIECES + ' pieces. Choose fewer rows and columns, or a larger piece size.']) : '') + '<div class="pv"></div>';
        pv.className = 'pv-canvas'; $('.pv', stage).appendChild(pv);
      },
      run: async (item, o) => {
        const c = await getCanvas(item), cut = splitCuts(c.width, c.height, o), rows = cut.y.length - 1, cols = cut.x.length - 1, fmt = outFormat(item, o.format), parts = [], base = I.baseName(item.name), pad = (n, m) => String(n).padStart(String(m).length, '0');
        if (rows * cols > MAX_PIECES) throw new Error('That makes more than ' + MAX_PIECES + ' pieces.');
        for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
          const p = I.crop(c, cut.x[q], cut.y[r], cut.x[q + 1] - cut.x[q], cut.y[r + 1] - cut.y[r]);
          parts.push({ blob: await I.encode(p, fmt, 0.95), name: base + '-' + pad(r * cols + q + 1, rows * cols) + '-r' + pad(r + 1, rows) + '-c' + pad(q + 1, cols) + '.' + I.FORMATS[fmt].ext, w: p.width, h: p.height });
        }
        return { parts, zipName: base + '-' + rows + 'x' + cols + '-pieces.zip', w: c.width, h: c.height, note: plural(parts.length, 'piece') };
      },
      button: 'Split image',
    },

    grid: {
      label: 'Grid', preview: true,
      options: () => `${seg('mode', [['count', 'Rows and columns'], ['cell', 'Square cells']], 'count')}
        <div class="row" data-show="mode:count"><label class="f">Rows<input type="number" name="rows" value="4" min="1" max="100"></label><label class="f">Columns<input type="number" name="cols" value="4" min="1" max="100"></label></div>
        <label class="f" data-show="mode:cell">Cells across<input type="number" name="cells" value="8" min="1" max="100"></label>
        <label class="f">Line colour<input type="color" name="color" value="#ff0000"></label>
        <label class="f">Opacity <output>80%</output><input type="range" name="opacity" min="5" max="100" value="80"></label>
        <label class="f">Line thickness <output>3 px</output><input type="range" name="thick" data-unit=" px" min="1" max="40" value="3"></label>
        <label class="chk"><input type="checkbox" name="show" checked> Show grid</label>
        <label class="chk"><input type="checkbox" name="border" checked> Outline the edge</label>
        <label class="chk"><input type="checkbox" name="diag"> Diagonal lines in each cell</label>
        <label class="chk"><input type="checkbox" name="labels"> Number the cells (A1, B1…)</label>
        <label class="f">Save as<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>`,
      apply: (c, o, k) => {
        k = k || 1;
        const out = I.crop(c, 0, 0, c.width, c.height);
        if (!o.show) return out;
        const W = out.width, H = out.height, lay = I.makeCanvas(W, H), x = lay.getContext('2d'), t = Math.max(0.5, o.thick * k), lim = (n) => Math.max(1, Math.min(100, Math.round(n) || 1));
        const cw = o.mode === 'cell' ? W / lim(o.cells) : W / lim(o.cols), ch = o.mode === 'cell' ? cw : H / lim(o.rows), cols = Math.ceil(W / cw - 1e-6), rows = Math.ceil(H / ch - 1e-6);
        // Drawn solid on its own layer, then faded once, so crossings are not darker.
        x.strokeStyle = o.color; x.lineWidth = t; x.beginPath();
        for (let i = 1; i < cols; i++) { x.moveTo(i * cw, 0); x.lineTo(i * cw, H); }
        for (let i = 1; i < rows; i++) { x.moveTo(0, i * ch); x.lineTo(W, i * ch); }
        if (o.diag) for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { x.moveTo(q * cw, r * ch); x.lineTo((q + 1) * cw, (r + 1) * ch); x.moveTo((q + 1) * cw, r * ch); x.lineTo(q * cw, (r + 1) * ch); }
        x.stroke();
        if (o.border) x.strokeRect(t / 2, t / 2, W - t, H - t);
        if (o.labels) { const fs = Math.min(cw, ch) * 0.2, name = (n) => (n >= 26 ? String.fromCharCode(64 + Math.floor(n / 26)) : '') + String.fromCharCode(65 + n % 26); x.font = '700 ' + fs + 'px system-ui, sans-serif'; x.textBaseline = 'top'; x.fillStyle = o.color; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) x.fillText(name(q) + (r + 1), q * cw + t + fs * 0.25, r * ch + t + fs * 0.2); }
        const ctx = out.getContext('2d'); ctx.globalAlpha = o.opacity / 100; ctx.drawImage(lay, 0, 0); ctx.globalAlpha = 1;
        return out;
      },
      run: async (item, o) => { const out = TOOLS.grid.apply(await getCanvas(item), o, 1), fmt = outFormat(item, o.format); return { blob: await I.encode(out, fmt, 0.95), name: outName(item, fmt, '-grid'), w: out.width, h: out.height }; },
      button: 'Add grid',
    },

    pfp: {
      label: 'Profile crop', stage: true,
      options: () => `
        ${seg('shape', [['circle', 'Circle'], ['square', 'Square'], ['rounded', 'Rounded'], ['custom', 'Ratio']], 'circle')}
        <div class="row" data-show="shape:custom"><label class="f">Ratio width<input type="number" name="rw" value="4" min="1"></label><label class="f">Ratio height<input type="number" name="rh" value="5" min="1"></label></div>
        <label class="f">Zoom <output>1×</output><input type="range" name="zoom" data-unit="×" min="1" max="5" step="0.02" value="1"></label>
        <label class="f">Size<select name="size">${P.profile.map((p) => '<option value="' + p.w + '"' + (p.id === 'dp' ? ' selected' : '') + '>' + (p.id === 'dp' ? 'General purpose' : p.group) + ' ' + p.w + '×' + p.h + '</option>').join('')}<option value="1080">Large 1080×1080</option><option value="0">Full quality (no resizing)</option></select></label>
        <label class="chk"><input type="checkbox" name="ring"> Add a border</label>
        <div class="row" data-show="ring:true"><label class="f">Border colour<input type="color" name="ringc" value="#fb6200"></label><label class="f">Width<input type="number" name="ringw" value="4" min="1" max="20"></label></div>
        <label class="f">Save as<select name="format"><option value="png">PNG (transparent corners)</option><option value="webp">WEBP (transparent corners)</option><option value="jpg">JPG (filled corners)</option></select></label>
        <label class="chk"><input type="checkbox" name="fillbg"> Fill the background</label><label class="f">Background colour<input type="color" name="bg" value="#ffffff"></label>
        <p class="hint">Drag the picture to move it. Scroll or pinch the slider to zoom. Arrow keys work too. Apps like Instagram and WhatsApp cut the circle themselves, so a square upload is fine there.</p>`,
      view: async ({ stage, item, o, alive }) => {
        const c = await getCanvas(item);
        if (!alive()) return;
        const pos = pfpPos(item), z = $('[name=zoom]', $('[data-opts]')), fresh = stage.dataset.pfp !== gpsKey(item) || !$('.pfp-main', stage);
        if (fresh) { z.value = pos.zoom; z.parentElement.querySelector('output').textContent = pos.zoom + '×'; } else pos.zoom = o.zoom;
        const k = Math.min(1, 1200 / Math.max(c.width, c.height)), small = k < 1 ? I.resize(c, c.width * k, c.height * k) : c, W = 360;
        if (fresh) {
          stage.dataset.pfp = gpsKey(item);
          stage.innerHTML = head('Drag to position', '') + '<div class="pfp"><div class="pv pfp-main" tabindex="0" role="application" aria-label="Move the picture with the arrow keys, plus and minus to zoom"></div><div class="pfp-small"><p class="muted">How it looks small</p></div></div>';
        }
        const main = $('.pfp-main', stage), mini = $('.pfp-small', stage);
        const draw = () => { const opt = readOpts(), big = pfpDraw(small, pos, opt, W); big.className = 'pv-canvas'; main.replaceChildren(big); mini.querySelectorAll('canvas').forEach((n) => n.remove()); [96, 48, 32].forEach((s) => mini.appendChild(I.resize(big, s, s * big.height / big.width))); };
        const zoom = (v) => { pos.zoom = Math.min(5, Math.max(1, v)); z.value = pos.zoom; z.parentElement.querySelector('output').textContent = r2(pos.zoom) + '×'; draw(); };
        const move = (dx, dy) => { const s = Math.max(W / small.width, (W / pfpRatio(readOpts())) / small.height) * pos.zoom; pos.x -= dx / s / small.width; pos.y -= dy / s / small.height; draw(); };
        let last = null;
        main.onpointerdown = (e) => { last = [e.clientX, e.clientY]; main.setPointerCapture(e.pointerId); };
        main.onpointermove = (e) => { if (!last) return; const f = W / main.firstElementChild.getBoundingClientRect().width; move((e.clientX - last[0]) * f, (e.clientY - last[1]) * f); last = [e.clientX, e.clientY]; };
        main.onpointerup = main.onpointercancel = () => { last = null; };
        main.onwheel = (e) => { e.preventDefault(); zoom(pos.zoom * (e.deltaY < 0 ? 1.06 : 0.94)); };
        main.onkeydown = (e) => { const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (d) { e.preventDefault(); move(d[0], d[1]); } else if (e.key === '+' || e.key === '=') zoom(pos.zoom + 0.1); else if (e.key === '-') zoom(pos.zoom - 0.1); };
        draw();
      },
      run: async (item, o) => {
        const c = await getCanvas(item), pos = pfpPos(item), ratio = pfpRatio(o);
        const natural = Math.round(Math.min(c.width, c.height * ratio) / pos.zoom), size = Number(o.size), W = size || Math.max(16, natural);
        const out = pfpDraw(c, pos, o, W);
        return { blob: await I.encode(out, o.format, 0.95, { bg: o.bg }), name: outName(item, o.format, '-profile'), w: out.width, h: out.height, note: size > natural * 1.05 ? 'Enlarged from ' + natural + ' px, so it may look soft.' : '' };
      },
      button: 'Crop profile picture',
    },

    social: {
      label: 'Social sizes', stage: true,
      options: (p) => `<div class="soc">${P.SOCIAL.map(([g, list], n) => '<details' + (n === 0 ? ' open' : '') + '><summary>' + esc(g) + '</summary>' + list.map((s) => '<label class="chk"><input type="checkbox" name="s_' + s[0] + '"' + (['ig-post', 'ig-story', 'fb-post'].includes(s[0]) ? ' checked' : '') + '> <span>' + esc(s[1]) + ' <span class="muted">' + s[2] + '×' + s[3] + '</span></span></label>').join('') + '</details>').join('')}</div>
        <label class="f">Fit<select name="fit"><option value="cover">Crop to fill</option><option value="contain">Show the whole picture, add borders</option></select></label>
        <label class="f">Border colour<input type="color" name="bg" value="#ffffff"></label>
        <label class="f">Save as<select name="format">${fmtOptions(['jpg', 'png', 'webp'], 'jpg')}</select></label>`,
      view: async ({ stage, item, o, alive }) => {
        const c = await getCanvas(item), list = chosen(), k = Math.min(1, 900 / Math.max(c.width, c.height)), small = I.resize(c, c.width * k, c.height * k), f = focusOf(item);
        if (!alive()) return;
        stage.innerHTML = head(plural(list.length, 'size') + ' selected', o.fit === 'cover' ? 'Click the most important part of the picture' : '') + '<div class="soc-src pv"><span class="dot"' + (o.fit === 'cover' ? '' : ' hidden') + '></span></div><div class="soc-grid"></div>';
        const src = $('.soc-src', stage), dot = $('.dot', stage), wrap = document.createElement('div'); wrap.className = 'soc-wrap'; small.className = 'pv-canvas'; src.prepend(wrap); wrap.append(small, dot);
        dot.style.left = f.x * 100 + '%'; dot.style.top = f.y * 100 + '%';
        small.addEventListener('click', (e) => { const r = small.getBoundingClientRect(); focus.set(gpsKey(item), { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); refresh(); });
        const grid = $('.soc-grid', stage);
        list.forEach((p) => { const s = 150 / Math.max(p.w, p.h), t = I.fitInto(small, p.w * s, p.h * s, o.fit, o.bg, f), fig = document.createElement('figure'), up = Math.max(p.w / c.width, p.h / c.height); fig.appendChild(t); fig.insertAdjacentHTML('beforeend', '<figcaption><strong>' + esc(p.group) + '</strong><br>' + esc(p.label) + '<br><span class="muted">' + p.w + '×' + p.h + '</span>' + (o.fit === 'cover' && up > 1.05 ? '<br>' + tag('warn', 'Enlarged ' + num(up, 1) + '×') : '') + '</figcaption>'); grid.appendChild(fig); });
        if (!list.length) grid.innerHTML = '<p class="muted">Tick at least one size.</p>';
      },
      run: async (item, o) => {
        const list = chosen(); if (!list.length) throw new Error('Tick at least one size.');
        const c = await getCanvas(item), base = I.baseName(item.name), parts = [];
        for (const p of list) parts.push({ blob: await I.encode(I.fitInto(c, p.w, p.h, o.fit, o.bg, focusOf(item)), o.format, 0.92, { bg: o.bg }), name: base + '-' + p.id + '-' + p.w + 'x' + p.h + '.' + I.FORMATS[o.format].ext, w: p.w, h: p.h });
        return { parts, zipName: base + '-social-sizes.zip', w: c.width, h: c.height, note: plural(parts.length, 'size') };
      },
      button: 'Make all sizes',
    },
  };

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-g]');
    if (g) { const [r, c] = g.dataset.g.split('×'), f = g.closest('form'); $('[name=rows]', f).value = r; $('[name=cols]', f).value = c; $('[name=cols]', f).dispatchEvent(new Event('input', { bubbles: true })); }
    if (e.target.closest('[data-folder]')) { const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.addEventListener('change', () => { if (i.files.length) addFiles(i.files); }); i.click(); }
  });
  return TOOLS;
};
