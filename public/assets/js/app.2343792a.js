/* Cartel Planet Image Tools — app UI.
 * Depends on lib.js (window.IMG). All work happens on the user's device.
 */
(function () {
  'use strict';
  const I = window.IMG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls) => '<svg class="i ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"></use></svg>';
  const track = (name, params) => { try { if (window.gtag) window.gtag('event', name, params || {}); } catch (e) { /* ignore */ } };

  const META = JSON.parse(($('#cp-tools') || { textContent: '{}' }).textContent);
  const WA = (JSON.parse(($('#cp-site') || { textContent: '{}' }).textContent).whatsapp) || '919053791515';
  const root = $('#app');
  if (!root) return;

  /* ---------------- state ---------------- */
  let uid = 0;
  const state = {
    tool: root.dataset.tool || 'convert',
    preset: JSON.parse(root.dataset.preset || '{}'),
    items: [],
    selected: 0,
    busy: false,
    rot: { deg: 0, flipH: false, flipV: false },
    logo: null,
    crop: null, // relative crop rect {x,y,w,h} in 0..1
  };
  const canvasCache = new Map(); // id -> canvas (small LRU)

  async function getCanvas(item) {
    if (canvasCache.has(item.id)) {
      const c = canvasCache.get(item.id); canvasCache.delete(item.id); canvasCache.set(item.id, c); return c;
    }
    const c = await I.decode(item.file);
    canvasCache.set(item.id, c);
    while (canvasCache.size > 4) canvasCache.delete(canvasCache.keys().next().value);
    return c;
  }

  /* ---------------- tool definitions ---------------- */
  const fmtOptions = (list, sel) => list.map((f) => '<option value="' + f + '"' + (f === sel ? ' selected' : '') + '>' + (f === 'keep' ? 'Same as original' : I.FORMATS[f].label) + '</option>').join('');
  const outFormat = (item, chosen) => {
    if (chosen && chosen !== 'keep') return chosen;
    const e = I.ext(item.name);
    if (e === 'jpeg' || e === 'jpg') return 'jpg';
    if (e === 'png' || e === 'webp' || e === 'bmp') return e;
    return 'jpg'; // HEIC, TIFF, RAW, GIF, SVG -> JPG by default
  };
  const quality = (o) => (o.quality == null ? 0.9 : o.quality / 100);
  const outName = (item, fmt, suffix) => I.baseName(item.name) + (suffix || '') + '.' + I.FORMATS[fmt].ext;

  const SIZE_PRESETS = [
    ['Social media', [
      ['ig-post', 'Instagram post 1080×1080', 1080, 1080], ['ig-portrait', 'Instagram portrait 1080×1350', 1080, 1350], ['ig-34', 'Instagram 3:4 1080×1440', 1080, 1440],
      ['ig-story', 'Instagram / WhatsApp story 1080×1920', 1080, 1920], ['yt-thumb', 'YouTube thumbnail HD 1280×720', 1280, 720], ['yt-thumb-4k', 'YouTube thumbnail 4K 3840×2160', 3840, 2160],
      ['fb-cover', 'Facebook cover 851×315', 851, 315], ['fb-post', 'Facebook post 1200×630', 1200, 630],
      ['li-banner', 'LinkedIn banner 1584×396', 1584, 396], ['x-header', 'X (Twitter) header 1500×500', 1500, 500],
      ['dp', 'Profile picture 500×500', 500, 500],
    ]],
    ['Documents & forms', [
      ['passport-in', 'India passport online, ICAO 630×810', 630, 810], ['passport', 'Passport photo print 35×45 mm (413×531)', 413, 531], ['visa-us', 'US visa photo 2×2 in (600×600)', 600, 600],
      ['form-photo', 'Exam form photo 200×230', 200, 230], ['signature', 'Signature 140×60', 140, 60],
    ]],
    ['Web & e-commerce', [
      ['product', 'Product image 2000×2000', 2000, 2000], ['og', 'Website share image 1200×630', 1200, 630],
      ['hd', 'Full HD 1920×1080', 1920, 1080], ['blog', 'Blog image 1200×800', 1200, 800],
    ]],
  ];
  const presetById = (id) => { for (const g of SIZE_PRESETS) for (const p of g[1]) if (p[0] === id) return p; return null; };

  const TOOLS = {
    convert: {
      options: (p) => `
        <label class="f">Convert to
          <select name="format">${fmtOptions(['jpg', 'png', 'webp', 'avif', 'bmp', 'ico'], p.to || 'jpg')}</select></label>
        <label class="f" data-show="format:jpg,webp,avif">Quality <output>${p.quality || 90}%</output>
          <input type="range" name="quality" min="10" max="100" step="1" value="${p.quality || 90}"></label>
        <label class="f" data-show="format:jpg,bmp">Fill transparent areas with
          <input type="color" name="bg" value="#ffffff"></label>
        <p class="hint" data-show="format:ico">ICO files include 16, 32, 48, 64, 128 and 256 px sizes.</p>`,
      run: async (item, o) => {
        const c = await getCanvas(item);
        const blob = await I.encode(c, o.format, quality(o), { bg: o.bg });
        return { blob, name: outName(item, o.format), w: c.width, h: c.height };
      },
      button: 'Convert',
    },

    compress: {
      options: (p) => `
        <div class="seg" role="radiogroup" aria-label="Compression mode">
          <label><input type="radio" name="mode" value="target" ${p.mode !== 'quality' ? 'checked' : ''}><span>Target file size</span></label>
          <label><input type="radio" name="mode" value="quality" ${p.mode === 'quality' ? 'checked' : ''}><span>Quality</span></label>
        </div>
        <div data-show="mode:target">
          <label class="f">Maximum size (KB)<input type="number" name="target" min="5" max="20000" value="${p.target || 100}"></label>
          <div class="chips" data-set="target">${[20, 50, 100, 200, 500, 1000].map((k) => '<button type="button" data-v="' + k + '">' + (k >= 1000 ? k / 1000 + ' MB' : k + ' KB') + '</button>').join('')}</div>
        </div>
        <label class="f" data-show="mode:quality">Quality <output>75%</output>
          <input type="range" name="quality" min="10" max="100" value="75"></label>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'webp', 'png'], p.format || 'keep')}</select></label>
        <label class="f">Limit width<select name="maxw">
          <option value="0">Keep original size</option><option value="3840">3840 px (4K)</option><option value="2560">2560 px</option>
          <option value="1920">1920 px (Full HD)</option><option value="1280">1280 px</option><option value="1080">1080 px</option><option value="800">800 px</option></select></label>
        <p class="hint">Tip: for web pages, 1920 px wide and WEBP gives the smallest files.</p>`,
      run: async (item, o) => {
        let c = await getCanvas(item);
        if (o.maxw && c.width > o.maxw) c = I.resize(c, o.maxw, c.height * o.maxw / c.width);
        let fmt = outFormat(item, o.format);
        if (fmt === 'bmp') fmt = 'jpg';
        let res;
        if (o.mode === 'quality') {
          if (fmt === 'png') fmt = 'jpg';
          res = { blob: await I.encode(c, fmt, quality(o)), width: c.width, height: c.height };
        } else {
          res = await I.encodeToTarget(c, fmt, o.target * 1024);
        }
        const orig = await getCanvas(item);
        const sameFmt = outFormat(item, 'keep') === fmt && I.ext(item.name) !== 'bmp';
        if (sameFmt && res.width === orig.width && res.blob.size >= item.file.size) {
          // Never hand back a bigger file than the user started with.
          return { blob: item.file, name: outName(item, fmt), w: orig.width, h: orig.height, note: 'Already well optimised, original kept.' };
        }
        const note = res.missed ? 'Could not reach ' + o.target + ' KB; this is the smallest possible.' :
          (res.width !== c.width ? 'Resized to ' + res.width + '×' + res.height + ' to fit.' : '');
        return { blob: res.blob, name: outName(item, fmt), w: res.width, h: res.height, note };
      },
      button: 'Compress',
    },

    resize: {
      options: (p) => `
        <div class="seg" role="radiogroup" aria-label="Resize mode">
          <label><input type="radio" name="mode" value="percent" ${!p.preset && p.mode !== 'pixels' ? 'checked' : ''}><span>Percent</span></label>
          <label><input type="radio" name="mode" value="pixels" ${p.mode === 'pixels' ? 'checked' : ''}><span>Pixels</span></label>
          <label><input type="radio" name="mode" value="preset" ${p.preset ? 'checked' : ''}><span>Presets</span></label>
        </div>
        <label class="f" data-show="mode:percent">Scale <output>50%</output><input type="range" name="percent" min="5" max="200" value="50"></label>
        <div class="row" data-show="mode:pixels">
          <label class="f">Width<input type="number" name="width" min="1" max="20000" placeholder="auto"></label>
          <label class="f">Height<input type="number" name="height" min="1" max="20000" placeholder="auto"></label>
        </div>
        <label class="chk" data-show="mode:pixels"><input type="checkbox" name="lock" checked> Keep aspect ratio</label>
        <label class="f" data-show="mode:preset">Size<select name="preset">${SIZE_PRESETS.map((g) => '<optgroup label="' + g[0] + '">' + g[1].map((s) => '<option value="' + s[0] + '"' + (s[0] === p.preset ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</optgroup>').join('')}</select></label>
        <label class="f" data-show="mode:preset">Fit<select name="fit"><option value="cover">Crop to fill (no borders)</option><option value="contain">Fit inside (add borders)</option><option value="stretch">Stretch</option></select></label>
        <label class="f" data-show="mode:preset">Border colour<input type="color" name="bg" value="#ffffff"></label>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>`,
      run: async (item, o) => {
        const c = await getCanvas(item);
        let out;
        if (o.mode === 'percent') out = I.resize(c, c.width * o.percent / 100, c.height * o.percent / 100);
        else if (o.mode === 'pixels') {
          let w = o.width, h = o.height;
          if (!w && !h) throw new Error('Enter a width or a height.');
          if (o.lock || !w || !h) {
            if (w && h) { const s = Math.min(w / c.width, h / c.height); w = c.width * s; h = c.height * s; }
            else if (w) h = c.height * w / c.width; else w = c.width * h / c.height;
          }
          out = I.resize(c, w, h);
        } else {
          const p = presetById(o.preset);
          out = I.fitInto(c, p[2], p[3], o.fit, o.bg);
        }
        const fmt = outFormat(item, o.format);
        const blob = await I.encode(out, fmt, 0.92, { bg: o.bg });
        return { blob, name: outName(item, fmt, '-' + out.width + 'x' + out.height), w: out.width, h: out.height };
      },
      button: 'Resize',
    },

    crop: {
      stage: true,
      options: () => `
        <label class="f">Aspect ratio<select name="aspect">
          <option value="free">Free</option><option value="1">1:1 Square</option><option value="0.8">4:5 Instagram portrait</option>
          <option value="1.7778">16:9 Widescreen</option><option value="0.5625">9:16 Story</option><option value="1.3333">4:3</option>
          <option value="1.5">3:2</option><option value="0.7778">35:45 Passport</option><option value="1.9048">1.91:1 Link preview</option></select></label>
        <div class="row">
          <label class="f">X<input type="number" name="cx" min="0"></label><label class="f">Y<input type="number" name="cy" min="0"></label>
        </div>
        <div class="row">
          <label class="f">Width<input type="number" name="cw" min="1"></label><label class="f">Height<input type="number" name="ch" min="1"></label>
        </div>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>
        <p class="hint">Drag the box or its corners. With several images, the same area is cropped from each.</p>`,
      run: async (item, o) => {
        const c = await getCanvas(item);
        const r = state.crop || { x: 0, y: 0, w: 1, h: 1 };
        const out = I.crop(c, r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height);
        const fmt = outFormat(item, o.format);
        return { blob: await I.encode(out, fmt, 0.92), name: outName(item, fmt, '-cropped'), w: out.width, h: out.height };
      },
      button: 'Crop',
    },

    rotate: {
      preview: true,
      options: () => `
        <div class="btn-grid">
          <button type="button" class="btn ghost" data-rot="-90">${icon('rotate-ccw')} Left</button>
          <button type="button" class="btn ghost" data-rot="90">${icon('rotate-cw')} Right</button>
          <button type="button" class="btn ghost" data-flip="h">${icon('flip-horizontal-2')} Flip H</button>
          <button type="button" class="btn ghost" data-flip="v">${icon('flip-vertical-2')} Flip V</button>
        </div>
        <label class="f">Straighten <output>0°</output><input type="range" name="angle" min="-45" max="45" value="0" step="0.5"></label>
        <label class="f">Background for straightened corners<input type="color" name="bg" value="#ffffff"></label>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>`,
      apply: (c, o) => I.rotateFree(I.rotate(c, state.rot.deg, state.rot.flipH, state.rot.flipV), o.angle, o.format === 'png' ? 'transparent' : o.bg),
      run: async (item, o) => {
        const out = TOOLS.rotate.apply(await getCanvas(item), o);
        const fmt = outFormat(item, o.format);
        return { blob: await I.encode(out, fmt, 0.92, { bg: o.bg }), name: outName(item, fmt, '-rotated'), w: out.width, h: out.height };
      },
      button: 'Rotate',
    },

    edit: {
      preview: true,
      options: () => `
        <div class="chips filters" data-filter>${Object.keys(I.FILTER_PRESETS).map((k) => '<button type="button" data-v="' + k + '">' + ({ none: 'Original', bw: 'B&amp;W' }[k] || k[0].toUpperCase() + k.slice(1)) + '</button>').join('')}</div>
        ${[['brightness', -100, 100], ['contrast', -100, 100], ['saturation', -100, 100], ['temperature', -100, 100], ['hue', -180, 180], ['vignette', 0, 100], ['sharpen', 0, 100], ['blur', 0, 20], ['sepia', 0, 100], ['invert', 0, 100]]
          .map((s) => '<label class="f">' + s[0][0].toUpperCase() + s[0].slice(1) + ' <output>0</output><input type="range" name="' + s[0] + '" min="' + s[1] + '" max="' + s[2] + '" value="0"></label>').join('')}
        <button type="button" class="btn ghost sm" data-reset>Reset all</button>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>`,
      apply: (c, o) => I.adjust(c, o),
      run: async (item, o) => {
        const out = I.adjust(await getCanvas(item), o);
        const fmt = outFormat(item, o.format);
        return { blob: await I.encode(out, fmt, 0.92), name: outName(item, fmt, '-edited'), w: out.width, h: out.height };
      },
      button: 'Apply edits',
    },

    watermark: {
      preview: true,
      options: () => `
        <div class="seg" role="radiogroup" aria-label="Watermark type">
          <label><input type="radio" name="mode" value="text" checked><span>Text</span></label>
          <label><input type="radio" name="mode" value="logo"><span>Logo</span></label>
        </div>
        <label class="f" data-show="mode:text">Text<input type="text" name="text" value="© Your Brand" maxlength="80"></label>
        <label class="f" data-show="mode:text">Colour<input type="color" name="color" value="#ffffff"></label>
        <div class="row" data-show="mode:text"><label class="chk"><input type="checkbox" name="bold" checked> Bold</label><label class="chk"><input type="checkbox" name="shadow" checked> Shadow</label></div>
        <label class="f" data-show="mode:logo">Logo image (PNG with transparency works best)<input type="file" name="logofile" accept="image/*"></label>
        <label class="f">Size <output>25%</output><input type="range" name="size" min="5" max="80" value="25"></label>
        <label class="f">Opacity <output>70%</output><input type="range" name="opacity" min="5" max="100" value="70"></label>
        <fieldset class="pos"><legend>Position</legend>
          ${['tl', 'tc', 'tr', 'cl', 'cc', 'cr', 'bl', 'bc', 'br'].map((p) => '<label><input type="radio" name="position" value="' + p + '"' + (p === 'br' ? ' checked' : '') + '><span></span></label>').join('')}
          <label class="tile"><input type="radio" name="position" value="tile"><span>Tile</span></label>
        </fieldset>
        <label class="f">Output format<select name="format">${fmtOptions(['keep', 'jpg', 'png', 'webp'], 'keep')}</select></label>`,
      apply: (c, o) => I.watermark(c, Object.assign({}, o, { logo: state.logo })),
      run: async (item, o) => {
        if (o.mode === 'logo' && !state.logo) throw new Error('Choose a logo image first.');
        const out = TOOLS.watermark.apply(await getCanvas(item), o);
        const fmt = outFormat(item, o.format);
        return { blob: await I.encode(out, fmt, 0.92), name: outName(item, fmt, '-watermarked'), w: out.width, h: out.height };
      },
      button: 'Add watermark',
    },

    exif: {
      options: () => `
        <p class="hint">Photos can carry your GPS location, the date and time, and your phone or camera's serial number. Select an image to see what it contains.</p>
        <div class="meta-view" data-meta></div>
        <p class="hint">JPG and PNG files are cleaned without re-compressing, so quality stays exactly the same.</p>`,
      run: async (item) => {
        const buf = await item.file.arrayBuffer();
        const info = I.readExif(buf);
        let blob = info.orientation === 1 || !info.orientation ? I.stripLossless(buf) : null;
        let note = 'Metadata removed, no quality loss.';
        if (!blob) {
          const c = await getCanvas(item);
          const fmt = outFormat(item, 'keep');
          blob = await I.encode(c, fmt, 0.95);
          note = 'Metadata removed (image re-saved at 95% quality).';
        }
        const e = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
        return { blob, name: I.baseName(item.name) + '-clean.' + e, w: item.w, h: item.h, note };
      },
      button: 'Remove metadata',
    },

    pdf: {
      reorder: true,
      combined: true,
      options: () => `
        <label class="f">Page size<select name="size"><option value="a4">A4</option><option value="letter">US Letter</option><option value="legal">Legal</option><option value="fit">Same as image</option></select></label>
        <label class="f">Orientation<select name="orientation"><option value="auto">Automatic</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
        <label class="f">Margin<select name="margin"><option value="0">None</option><option value="18" selected>Small</option><option value="40">Large</option></select></label>
        <label class="f">Image quality <output>85%</output><input type="range" name="quality" min="40" max="100" value="85"></label>
        <label class="f">File name<input type="text" name="filename" value="images.pdf"></label>
        <p class="hint">Use the arrows to change page order. Each image becomes one page.</p>`,
      runAll: async (items, o, step) => {
        const cs = [];
        for (const it of items) {
          let c = await getCanvas(it);
          if (Math.max(c.width, c.height) > 3000) { const s = 3000 / Math.max(c.width, c.height); c = I.resize(c, c.width * s, c.height * s); }
          cs.push(c); step();
        }
        const blob = await I.pdf(cs, { size: o.size, orientation: o.orientation, margin: o.margin, quality: o.quality / 100 });
        const name = (o.filename || 'images').replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '') + '.pdf';
        return { blob, name, note: items.length + ' page' + (items.length > 1 ? 's' : '') };
      },
      button: 'Create PDF',
    },

    favicon: {
      single: true,
      stage: true,
      options: () => `
        <label class="f">Shape<select name="shape"><option value="square">Square</option><option value="rounded">Rounded</option><option value="circle">Circle</option></select></label>
        <label class="f">Padding <output>0%</output><input type="range" name="pad" min="0" max="30" value="0"></label>
        <label class="chk"><input type="checkbox" name="usebg"> Add background colour</label>
        <label class="f">Background<input type="color" name="bg" value="#ffffff"></label>
        <p class="hint">You get favicon.ico, PNG icons for every device, a web manifest and the HTML to paste into your site.</p>`,
      square: (c, o) => {
        const S = 512, out = I.makeCanvas(S, S), ctx = out.getContext('2d');
        ctx.save();
        ctx.beginPath();
        if (o.shape === 'circle') ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
        else if (o.shape === 'rounded' && ctx.roundRect) ctx.roundRect(0, 0, S, S, S * 0.2);
        else ctx.rect(0, 0, S, S);
        ctx.clip();
        if (o.usebg) { ctx.fillStyle = o.bg; ctx.fillRect(0, 0, S, S); }
        const inner = S * (1 - o.pad / 50);
        const fitted = I.fitInto(c, inner, inner, 'contain', 'transparent');
        ctx.drawImage(fitted, (S - inner) / 2, (S - inner) / 2);
        ctx.restore();
        return out;
      },
      runAll: async (items, o, step) => {
        const sq = TOOLS.favicon.square(await getCanvas(items[0]), o);
        const files = [];
        const png = async (s, n) => files.push({ name: n, blob: await I.encode(I.resize(sq, s, s), 'png') });
        await png(16, 'favicon-16x16.png'); await png(32, 'favicon-32x32.png'); await png(48, 'favicon-48x48.png');
        await png(180, 'apple-touch-icon.png'); await png(192, 'android-chrome-192x192.png'); await png(512, 'android-chrome-512x512.png');
        step();
        files.push({ name: 'favicon.ico', blob: await I.encode(sq, 'ico', 1, { icoSizes: [16, 32, 48] }) });
        const manifest = { name: 'My Website', short_name: 'Website', icons: [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }], theme_color: '#ffffff', background_color: '#ffffff', display: 'standalone' };
        files.push({ name: 'site.webmanifest', blob: new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }) });
        files.push({ name: 'paste-into-head.html', blob: new Blob([FAVICON_HTML], { type: 'text/html' }) });
        return { blob: await I.zip(files), name: 'favicon-package.zip', note: files.length + ' files' };
      },
      button: 'Generate favicons',
    },

    palette: {
      single: true,
      stage: true,
      options: () => `
        <label class="f">Number of colours <output>6</output><input type="range" name="count" min="3" max="12" value="6"></label>
        <p class="hint">Click anywhere on the image to pick that exact colour. Click a swatch to copy its code.</p>`,
      runAll: async (items, o) => {
        const pal = I.palette(await getCanvas(items[0]), o.count);
        const css = ':root {\n' + pal.map((p, i) => '  --color-' + (i + 1) + ': ' + I.toHex(p.rgb) + ';').join('\n') + '\n}\n';
        return { blob: new Blob([css], { type: 'text/css' }), name: 'palette.css', note: 'CSS variables' };
      },
      button: 'Download palette (CSS)',
    },

    base64: {
      single: true,
      stage: true,
      options: () => `
        <label class="f">Encode as<select name="format">${fmtOptions(['keep', 'webp', 'jpg', 'png'], 'keep')}</select></label>
        <label class="f">Quality <output>85%</output><input type="range" name="quality" min="10" max="100" value="85"></label>
        <details class="f"><summary>Base64 to image</summary>
          <textarea name="decode" rows="4" placeholder="Paste a data:image/... string here"></textarea>
          <button type="button" class="btn ghost sm" data-decode>Turn into image</button></details>`,
      encodeItem: async (item, o) => {
        if (o.format === 'keep' && item.file.size < 3e6 && /^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(item.file.type)) return item.file;
        const fmt = outFormat(item, o.format);
        return I.encode(await getCanvas(item), fmt, o.quality / 100);
      },
      runAll: async (items, o) => {
        const blob = await TOOLS.base64.encodeItem(items[0], o);
        const uri = await blobToDataURL(blob);
        return { blob: new Blob([uri], { type: 'text/plain' }), name: I.baseName(items[0].name) + '-base64.txt', note: I.formatBytes(uri.length) + ' of text' };
      },
      button: 'Download as .txt',
    },

    combine: {
      reorder: true,
      combined: true,
      preview: true,
      options: () => `
        <div class="seg" role="radiogroup" aria-label="Layout">
          <label><input type="radio" name="layout" value="h" checked><span>Side by side</span></label>
          <label><input type="radio" name="layout" value="v"><span>Stacked</span></label>
          <label><input type="radio" name="layout" value="grid"><span>Grid</span></label>
        </div>
        <label class="f" data-show="layout:grid">Columns <output>2</output><input type="range" name="cols" min="2" max="6" value="2"></label>
        <label class="f">Gap <output>10</output><input type="range" name="gap" min="0" max="80" value="10"></label>
        <label class="f">Background<input type="color" name="bg" value="#ffffff"></label>
        <label class="f">Output format<select name="format">${fmtOptions(['jpg', 'png', 'webp'], 'jpg')}</select></label>`,
      build: async (items, o, maxSide) => {
        const cs = [];
        for (const it of items) cs.push(await getCanvas(it));
        if (!cs.length) return null;
        const gap = o.gap;
        let out;
        if (o.layout === 'grid') {
          const cols = Math.min(o.cols, cs.length), cell = Math.min(maxSide || 1200, Math.max(...cs.map((c) => Math.max(c.width, c.height))));
          const rows = Math.ceil(cs.length / cols);
          out = I.makeCanvas(cols * cell + gap * (cols + 1), rows * cell + gap * (rows + 1));
          const ctx = out.getContext('2d'); ctx.fillStyle = o.bg; ctx.fillRect(0, 0, out.width, out.height);
          cs.forEach((c, i) => ctx.drawImage(I.fitInto(c, cell, cell, 'cover'), gap + (i % cols) * (cell + gap), gap + Math.floor(i / cols) * (cell + gap)));
        } else {
          const horiz = o.layout === 'h';
          const side = Math.min(maxSide || 4000, Math.min(...cs.map((c) => (horiz ? c.height : c.width))));
          const scaled = cs.map((c) => (horiz ? I.resize(c, c.width * side / c.height, side) : I.resize(c, side, c.height * side / c.width)));
          const total = scaled.reduce((a, c) => a + (horiz ? c.width : c.height), 0) + gap * (scaled.length + 1);
          out = horiz ? I.makeCanvas(total, side + gap * 2) : I.makeCanvas(side + gap * 2, total);
          const ctx = out.getContext('2d'); ctx.fillStyle = o.bg; ctx.fillRect(0, 0, out.width, out.height);
          let pos = gap;
          scaled.forEach((c) => { if (horiz) { ctx.drawImage(c, pos, gap); pos += c.width + gap; } else { ctx.drawImage(c, gap, pos); pos += c.height + gap; } });
        }
        return out;
      },
      runAll: async (items, o, step) => {
        const out = await TOOLS.combine.build(items, o); step();
        return { blob: await I.encode(out, o.format, 0.92, { bg: o.bg }), name: 'combined.' + I.FORMATS[o.format].ext, w: out.width, h: out.height };
      },
      button: 'Combine images',
    },
  };

  const FAVICON_HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
`;

  function blobToDataURL(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
  }

  /* ---------------- layout ---------------- */
  root.innerHTML = `
    <div class="app-drop" data-drop>
      <div class="drop-inner">
        <span class="drop-icon">${icon('upload')}</span>
        <p class="drop-title">Drop images here</p>
        <p class="drop-sub">or <button type="button" class="link" data-pick>choose files</button> · paste with Ctrl+V</p>
        <p class="drop-fmt">JPG · PNG · WEBP · HEIC · AVIF · GIF · SVG · BMP · TIFF · ICO · RAW</p>
        <p class="drop-trust">${icon('shield-check')} Your images stay on this device. Nothing is uploaded.</p>
      </div>
    </div>
    <div class="work" hidden>
      <div class="work-main">
        <div class="bar">
          <strong data-count></strong>
          <span class="file-chip" data-chip></span>
          <span class="bar-actions">
            <button type="button" class="btn ghost sm" data-pick>${icon('plus')} <span data-addlbl>Add</span></button>
            <button type="button" class="btn ghost sm" data-clear>${icon('trash-2')} Clear</button>
          </span>
        </div>
        <div class="stage" data-stage hidden></div>
        <ul class="queue" data-queue></ul>
      </div>
      <aside class="panel" aria-label="Settings">
        <div class="panel-inner">
          <form data-opts autocomplete="off"></form>
          <div class="results" data-results hidden></div>
          <div class="run-wrap"><button type="button" class="btn primary block" data-run></button></div>
        </div>
      </aside>
    </div>
    <input type="file" data-file multiple accept="image/*,.heic,.heif,.tif,.tiff,.cr2,.cr3,.nef,.arw,.dng,.orf,.rw2,.raf,.pef,.srw" hidden>
    <div class="toast" data-toast role="status" aria-live="polite"></div>`;

  $('[data-opts]', root).addEventListener('submit', (e) => e.preventDefault());
  const el = {
    drop: $('[data-drop]', root), work: $('.work', root), queue: $('[data-queue]', root), stage: $('[data-stage]', root),
    opts: $('[data-opts]', root), run: $('[data-run]', root), results: $('[data-results]', root), file: $('[data-file]', root),
    count: $('[data-count]', root), toast: $('[data-toast]', root),
  };

  let toastTimer;
  function toast(msg, bad) {
    el.toast.textContent = msg;
    el.toast.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.className = 'toast'; }, 3200);
  }

  /* ---------------- files ---------------- */
  async function addFiles(list) {
    const files = Array.from(list).filter(I.isSupportedFile);
    const skipped = list.length - files.length;
    if (!files.length) { toast('Those files are not images.', true); return; }
    const tool = TOOLS[state.tool];
    if (tool.single && state.items.length) { state.items = []; canvasCache.clear(); }
    const toAdd = tool.single ? files.slice(0, 1) : files;
    for (const f of toAdd) state.items.push({ id: ++uid, file: f, name: f.name, size: f.size, status: 'loading' });
    render();
    for (const item of state.items.filter((i) => i.status === 'loading')) {
      try {
        const c = await getCanvas(item);
        item.w = c.width; item.h = c.height;
        const t = I.fitInto(c, 160, 160 * c.height / c.width, 'stretch');
        item.thumb = t.toDataURL(/png|webp|gif|svg|ico|avif/.test(item.file.type) ? 'image/png' : 'image/jpeg', 0.75);
        item.status = 'ready';
      } catch (e) {
        item.status = 'error'; item.error = e.message || 'Could not read this file.';
      }
      renderQueue();
    }
    if (skipped) toast(skipped + ' file(s) skipped: not an image.', true);
    track('images_added', { tool: state.tool, count: toAdd.length });
    onItemsChanged();
  }

  function clearAll() {
    state.items.forEach((i) => i.result && URL.revokeObjectURL(i.result.url));
    state.items = []; state.crop = null; canvasCache.clear();
    clearResults();
    render();
  }

  /* ---------------- render ---------------- */
  function render() {
    const has = state.items.length > 0;
    el.drop.hidden = has;
    el.work.hidden = !has;
    root.classList.toggle('has-files', has);
    const tool = TOOLS[state.tool];
    el.run.innerHTML = icon('zap') + ' ' + tool.button;
    renderQueue();
  }

  function renderQueue() {
    const tool = TOOLS[state.tool];
    const n = state.items.length;
    const total = state.items.reduce((a, i) => a + i.size, 0);
    el.count.textContent = n + ' image' + (n === 1 ? '' : 's') + ' · ' + I.formatBytes(total);
    const first = state.items[0];
    $('[data-chip]', root).innerHTML = first ? (first.thumb ? '<img src="' + first.thumb + '" alt="">' : '') + '<span title="' + esc(first.name) + '">' + esc(first.name) + '</span><span class="muted">' + (first.w ? first.w + '×' + first.h : '') + '</span>' : '';
    root.classList.toggle('single-mode', !!tool.single);
    $('[data-addlbl]', root).textContent = tool.single ? 'Replace' : 'Add';
    el.queue.innerHTML = state.items.map((it, idx) => {
      const r = it.result;
      let status = '';
      if (it.status === 'loading') status = '<span class="badge">Reading…</span>';
      else if (it.status === 'working') status = '<span class="badge">Working…</span>';
      else if (it.status === 'error') status = '<span class="badge bad">' + esc(it.error) + '</span>';
      else if (r) {
        const saved = it.size ? Math.round((1 - r.blob.size / it.size) * 100) : 0;
        status = '<span class="badge ok">' + I.formatBytes(r.blob.size) + (saved > 0 ? ' · ' + saved + '% smaller' : '') + '</span>' +
          (r.note ? '<span class="note">' + esc(r.note) + '</span>' : '');
      }
      return '<li class="item' + (idx === state.selected ? ' sel' : '') + '" data-idx="' + idx + '">' +
        '<button type="button" class="thumb" data-select aria-label="Select ' + esc(it.name) + '">' + (it.thumb ? '<img src="' + it.thumb + '" alt="">' : '') + '</button>' +
        '<div class="info"><span class="name" title="' + esc(it.name) + '">' + esc(it.name) + '</span>' +
        '<span class="meta">' + (it.w ? it.w + '×' + it.h + ' · ' : '') + I.formatBytes(it.size) + '</span>' + status + '</div>' +
        '<div class="acts">' +
        (tool.reorder ? '<button type="button" class="ic" data-up aria-label="Move up"' + (idx === 0 ? ' disabled' : '') + '>' + icon('arrow-up') + '</button><button type="button" class="ic" data-down aria-label="Move down"' + (idx === n - 1 ? ' disabled' : '') + '>' + icon('arrow-down') + '</button>' : '') +
        (r && !tool.combined ? '<a class="ic dl" href="' + r.url + '" download="' + esc(r.name) + '" aria-label="Download ' + esc(r.name) + '">' + icon('download') + '</a>' : '') +
        '<button type="button" class="ic" data-remove aria-label="Remove">' + icon('x') + '</button></div></li>';
    }).join('');
  }

  /* ---------------- options panel ---------------- */
  function renderOptions() {
    const tool = TOOLS[state.tool];
    el.opts.innerHTML = tool.options(state.preset);
    $$('input[type=range]', el.opts).forEach(syncOutput);
    updateShows();
    if (state.tool === 'convert') {
      I.canEncode('image/avif').then((ok) => { const o = $('option[value=avif]', el.opts); if (o && !ok) { o.disabled = true; o.textContent += ' (not supported in this browser)'; } });
      I.canEncode('image/webp').then((ok) => { const o = $('option[value=webp]', el.opts); if (o && !ok) { o.disabled = true; o.textContent += ' (not supported in this browser)'; } });
    }
    clearResults();
  }

  function readOpts() {
    const o = {};
    $$('input, select, textarea', el.opts).forEach((f) => {
      if (!f.name || f.type === 'file') return;
      if (f.type === 'radio') { if (f.checked) o[f.name] = f.value; return; }
      if (f.type === 'checkbox') { o[f.name] = f.checked; return; }
      if (f.type === 'number' || f.type === 'range') { o[f.name] = f.value === '' ? 0 : Number(f.value); return; }
      o[f.name] = f.value;
    });
    if (o.margin != null) o.margin = Number(o.margin);
    if (o.maxw != null) o.maxw = Number(o.maxw);
    return o;
  }

  function syncOutput(r) {
    const out = r.parentElement.querySelector('output');
    if (!out) return;
    const unit = /quality|percent|opacity|size|pad/.test(r.name) ? '%' : r.name === 'angle' || r.name === 'hue' ? '°' : '';
    out.textContent = r.value + unit;
  }

  function updateShows() {
    const o = readOpts();
    $$('[data-show]', el.opts).forEach((n) => {
      const [k, vals] = n.dataset.show.split(':');
      n.hidden = !vals.split(',').includes(String(o[k]));
    });
  }

  /* ---------------- preview & stages ---------------- */
  let previewToken = 0;
  async function updateStage() {
    const tool = TOOLS[state.tool];
    const item = state.items[state.selected];
    const showStage = (tool.preview || tool.stage) && item && item.status !== 'error';
    el.stage.hidden = !showStage;
    root.classList.toggle('stage-mode', !!(tool.stage || tool.single));
    if (!showStage || item.status === 'loading') return;
    const token = ++previewToken;
    const src = await getCanvas(item);
    if (token !== previewToken) return;
    const o = readOpts();
    const small = Math.max(src.width, src.height) > 1000 ? I.resize(src, src.width * 1000 / Math.max(src.width, src.height), src.height * 1000 / Math.max(src.width, src.height)) : src;
    if (state.tool === 'crop') return cropStage(src);
    if (state.tool === 'palette') return paletteStage(small, o);
    if (state.tool === 'favicon') return faviconStage(small, o);
    if (state.tool === 'base64') return base64Stage(item, o, token);
    if (state.tool === 'combine') {
      const out = await TOOLS.combine.build(state.items.filter((i) => i.status === 'ready'), Object.assign({}, o, { gap: Math.round(o.gap / 3) }), 400);
      if (token !== previewToken || !out) return;
      return showPreview(out, 'Preview · ' + state.items.length + ' images');
    }
    let out = small;
    try {
      if (state.tool === 'watermark' || state.tool === 'edit') {
        // scale numeric sizes so preview matches full-size output
        const prev = TOOLS[state.tool].apply(small, Object.assign({}, o, { blur: o.blur ? o.blur * small.width / src.width : 0 }));
        out = prev;
      } else if (TOOLS[state.tool].apply) out = TOOLS[state.tool].apply(small, o);
    } catch (e) { /* keep original preview */ }
    if (token !== previewToken) return;
    showPreview(out, 'Live preview', small);
  }

  function showPreview(canvas, label, before) {
    el.stage.innerHTML = '<div class="pv-head"><span>' + esc(label) + '</span>' + (before ? '<button type="button" class="btn ghost sm" data-hold>Hold to compare</button>' : '') + '</div><div class="pv"></div>';
    const pv = $('.pv', el.stage);
    canvas.className = 'pv-canvas';
    pv.appendChild(canvas);
    if (before) {
      before = I.crop(before, 0, 0, before.width, before.height);
      before.className = 'pv-canvas before';
      pv.appendChild(before);
      const hold = $('[data-hold]', el.stage);
      const on = () => pv.classList.add('show-before'), off = () => pv.classList.remove('show-before');
      hold.addEventListener('pointerdown', on); hold.addEventListener('pointerup', off); hold.addEventListener('pointerleave', off);
      hold.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') on(); });
      hold.addEventListener('keyup', off);
    }
  }

  /* crop editor */
  function cropStage(src) {
    el.stage.innerHTML = '<div class="pv-head"><span>Drag to choose the area</span><span class="muted" data-cropinfo></span></div><div class="crop-wrap"><div class="crop-box"><span class="h nw"></span><span class="h ne"></span><span class="h sw"></span><span class="h se"></span></div></div>';
    const wrap = $('.crop-wrap', el.stage), box = $('.crop-box', el.stage);
    const disp = Math.max(src.width, src.height) > 1400 ? I.resize(src, src.width * 1400 / Math.max(src.width, src.height), src.height * 1400 / Math.max(src.width, src.height)) : I.crop(src, 0, 0, src.width, src.height);
    disp.className = 'crop-img';
    wrap.insertBefore(disp, box);
    if (!state.crop) state.crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    const aspectSel = $('[name=aspect]', el.opts);
    const ratio = () => (aspectSel.value === 'free' ? null : Number(aspectSel.value) * src.height / src.width); // relative w/h
    const clamp = () => {
      const r = state.crop;
      r.w = Math.min(1, Math.max(0.02, r.w)); r.h = Math.min(1, Math.max(0.02, r.h));
      r.x = Math.min(1 - r.w, Math.max(0, r.x)); r.y = Math.min(1 - r.h, Math.max(0, r.y));
    };
    const draw = () => {
      clamp();
      const r = state.crop;
      Object.assign(box.style, { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' });
      const px = { cx: Math.round(r.x * src.width), cy: Math.round(r.y * src.height), cw: Math.round(r.w * src.width), ch: Math.round(r.h * src.height) };
      Object.keys(px).forEach((k) => { const f = $('[name=' + k + ']', el.opts); if (f && document.activeElement !== f) f.value = px[k]; });
      $('[data-cropinfo]', el.stage).textContent = px.cw + ' × ' + px.ch + ' px';
    };
    const applyRatio = () => {
      const k = ratio(); if (!k) return;
      const r = state.crop, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      let w = r.w, h = w / k;
      if (h > 1) { h = 1; w = h * k; }
      if (w > 1) { w = 1; h = w / k; }
      Object.assign(r, { w, h, x: cx - w / 2, y: cy - h / 2 });
    };
    applyRatio(); draw();
    aspectSel.onchange = () => { if (aspectSel.value !== 'free') { state.crop = { x: 0, y: 0, w: 1, h: 1 }; applyRatio(); } draw(); };
    ['cx', 'cy', 'cw', 'ch'].forEach((k) => {
      const f = $('[name=' + k + ']', el.opts);
      f.oninput = () => {
        const v = Number(f.value) || 0, r = state.crop;
        if (k === 'cx') r.x = v / src.width; if (k === 'cy') r.y = v / src.height;
        if (k === 'cw') { r.w = v / src.width; if (ratio()) r.h = r.w / ratio(); }
        if (k === 'ch') { r.h = v / src.height; if (ratio()) r.w = r.h * ratio(); }
        draw();
      };
    });
    let drag = null;
    box.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      box.setPointerCapture(e.pointerId);
      const rect = wrap.getBoundingClientRect();
      drag = { mode: e.target.classList.contains('h') ? [...e.target.classList].find((c) => c.length === 2) : 'move', sx: e.clientX, sy: e.clientY, start: Object.assign({}, state.crop), W: rect.width, H: rect.height };
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = (e.clientX - drag.sx) / drag.W, dy = (e.clientY - drag.sy) / drag.H, s = drag.start, r = state.crop;
      if (drag.mode === 'move') { r.x = s.x + dx; r.y = s.y + dy; }
      else {
        let x1 = s.x, y1 = s.y, x2 = s.x + s.w, y2 = s.y + s.h;
        if (drag.mode.includes('w')) x1 = Math.min(x2 - 0.02, Math.max(0, s.x + dx)); else x2 = Math.max(x1 + 0.02, Math.min(1, x2 + dx));
        if (drag.mode.includes('n')) y1 = Math.min(y2 - 0.02, Math.max(0, s.y + dy)); else y2 = Math.max(y1 + 0.02, Math.min(1, y2 + dy));
        let w = x2 - x1, h = y2 - y1;
        const k = ratio();
        if (k) { h = w / k; if (drag.mode.includes('n')) y1 = y2 - h; else y2 = y1 + h; if (y1 < 0 || y2 > 1) { h = drag.mode.includes('n') ? y2 : 1 - y1; w = h * k; if (drag.mode.includes('w')) x1 = x2 - w; } }
        Object.assign(r, { x: x1, y: drag.mode.includes('n') ? y2 - h : y1, w, h });
      }
      draw();
    });
    const end = () => { drag = null; };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  }

  /* palette */
  function paletteStage(small, o) {
    const pal = I.palette(small, o.count);
    el.stage.innerHTML = '<div class="pv-head"><span>Colour palette</span><span class="muted">Click the image to pick a colour</span></div>' +
      '<div class="pal-grid"><div class="pv pick"></div><div><ul class="swatches">' + pal.map((p) => swatch(p.rgb, Math.round(p.weight * 100) + '%')).join('') +
      '</ul><div class="picked" data-picked></div></div></div>';
    small = I.crop(small, 0, 0, small.width, small.height);
    small.className = 'pv-canvas';
    $('.pv', el.stage).appendChild(small);
    small.addEventListener('click', (e) => {
      const r = small.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) * small.width / r.width), y = Math.floor((e.clientY - r.top) * small.height / r.height);
      const d = small.getContext('2d').getImageData(x, y, 1, 1).data;
      $('[data-picked]', el.stage).innerHTML = '<p class="muted">Picked colour</p><ul class="swatches">' + swatch([d[0], d[1], d[2]], '') + '</ul>';
    });
  }
  function swatch(rgb, share) {
    const hex = I.toHex(rgb);
    return '<li><button type="button" class="sw" data-copy="' + hex + '" style="--c:' + hex + '"><span class="chip"></span><span class="hex">' + hex.toUpperCase() + '</span><span class="muted">rgb(' + rgb.join(', ') + ')</span><span class="muted">' + I.toHsl(rgb) + '</span>' + (share ? '<span class="muted">' + share + '</span>' : '') + '</button></li>';
  }

  /* favicon */
  function faviconStage(small, o) {
    const sq = TOOLS.favicon.square(small, o);
    el.stage.innerHTML = '<div class="pv-head"><span>Favicon preview</span></div><div class="fav-row"></div><p class="muted">How it looks in a browser tab:</p><div class="fav-tab"><span data-tabicon></span><span>My Website</span></div><pre class="code"><code>' + esc(FAVICON_HTML) + '</code></pre>';
    const row = $('.fav-row', el.stage);
    [16, 32, 48, 180, 192].forEach((s) => {
      const c = I.resize(sq, s, s);
      const fig = document.createElement('figure');
      fig.appendChild(c); fig.insertAdjacentHTML('beforeend', '<figcaption>' + s + 'px</figcaption>');
      row.appendChild(fig);
    });
    $('[data-tabicon]', el.stage).appendChild(I.resize(sq, 16, 16));
  }

  /* base64 */
  async function base64Stage(item, o, token) {
    const blob = await TOOLS.base64.encodeItem(item, o);
    const uri = await blobToDataURL(blob);
    if (token !== previewToken) return;
    const big = uri.length > 1.5e6;
    el.stage.innerHTML = '<div class="pv-head"><span>Base64 output · ' + I.formatBytes(uri.length) + '</span></div>' +
      (big ? '<p class="warn">This is large. For images over a few KB, a normal image file usually loads faster than Base64.</p>' : '') +
      '<textarea class="b64" readonly rows="6"></textarea>' +
      '<div class="btn-grid"><button type="button" class="btn ghost sm" data-copyb64="uri">Copy data URI</button><button type="button" class="btn ghost sm" data-copyb64="img">Copy &lt;img&gt; tag</button><button type="button" class="btn ghost sm" data-copyb64="css">Copy CSS background</button><button type="button" class="btn ghost sm" data-copyb64="raw">Copy raw Base64</button></div>';
    const ta = $('.b64', el.stage);
    ta.value = big ? uri.slice(0, 200000) + '\n… (truncated in view, use the copy buttons for the full text)' : uri;
    el.stage.dataset.uri = '';
    el.stage._uri = uri;
  }

  /* ---------------- run ---------------- */
  function clearResults() {
    el.results.hidden = true; el.results.innerHTML = '';
    state.items.forEach((i) => { if (i.result) { URL.revokeObjectURL(i.result.url); i.result = null; } if (i.status === 'done') i.status = 'ready'; });
    if (state.combinedUrl) { URL.revokeObjectURL(state.combinedUrl); state.combinedUrl = null; }
  }

  async function run() {
    if (state.busy) return;
    const tool = TOOLS[state.tool];
    const items = state.items.filter((i) => i.status !== 'error' && i.status !== 'loading');
    if (!items.length) { toast('Add an image first.', true); return; }
    state.busy = true;
    el.run.disabled = true;
    clearResults();
    const o = readOpts();
    const t0 = performance.now();
    let done = 0;
    const setProgress = () => { el.run.innerHTML = '<span class="spin"></span> Working… ' + (items.length > 1 ? done + '/' + items.length : ''); };
    setProgress();
    try {
      if (tool.runAll) {
        const r = await tool.runAll(items, o, () => { done++; setProgress(); });
        r.url = URL.createObjectURL(r.blob);
        state.combinedUrl = r.url;
        showResults([r], true);
      } else {
        const out = [];
        for (const it of items) {
          it.status = 'working'; renderQueue();
          await new Promise((r) => setTimeout(r, 0));
          try {
            const r = await tool.run(it, o);
            r.url = URL.createObjectURL(r.blob);
            it.result = r; it.status = 'done'; out.push(r);
          } catch (e) {
            it.status = 'error'; it.error = e.message || 'Failed';
          }
          done++; setProgress(); renderQueue();
        }
        showResults(out, false);
      }
      track('tool_run', { tool: state.tool, count: items.length, ms: Math.round(performance.now() - t0) });
    } catch (e) {
      toast(e.message || 'Something went wrong.', true);
    } finally {
      state.busy = false;
      el.run.disabled = false;
      el.run.innerHTML = icon('zap') + ' ' + tool.button;
    }
  }

  function showResults(results, combined) {
    if (!results.length) { toast('Nothing could be processed.', true); return; }
    const before = state.items.reduce((a, i) => a + (i.status === 'done' || combined ? i.size : 0), 0);
    const after = results.reduce((a, r) => a + r.blob.size, 0);
    const saved = before && !combined ? Math.round((1 - after / before) * 100) : 0;
    let html = '<div class="res-head">' + icon('check', 'ok') + '<div><strong>' + (combined ? esc(results[0].name) : results.length + ' file' + (results.length > 1 ? 's' : '') + ' ready') + '</strong>' +
      '<span class="muted">' + I.formatBytes(after) + (saved > 0 ? ' · saved ' + saved + '% (' + I.formatBytes(before - after) + ')' : '') + (results[0].note && combined ? ' · ' + esc(results[0].note) : '') + '</span></div></div>';
    if (combined || results.length === 1) html += '<a class="btn primary block" href="' + results[0].url + '" download="' + esc(results[0].name) + '" data-dl>' + icon('download') + ' Download</a>';
    else html += '<button type="button" class="btn primary block" data-zip>' + icon('download') + ' Download all (ZIP)</button>';
    if (!combined && TOOLS[state.tool].run) html += '<button type="button" class="btn ghost block sm" data-chain>' + icon('arrow-right') + ' Keep editing these results</button>';
    html += '<p class="share-line">Found this useful? <button type="button" class="link" data-share>Share it with a friend</button></p>';
    const c = META[state.tool] && META[state.tool].cta;
    if (c) {
      const wa = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Hi Cartel Planet, I used your ' + TOOLS[state.tool].name + ' tool. I am interested in: ' + c.interest + '.');
      html += '<div class="res-cta"><strong>' + icon('rocket') + ' ' + esc(c.title) + '</strong><p>' + esc(c.text) + '</p>' +
        '<div class="res-cta-btns"><a class="btn primary sm" href="/business/?interest=' + encodeURIComponent(c.interest) + '&src=' + state.tool + '#register" data-cta="result_' + state.tool + '">' + esc(c.button) + '</a>' +
        '<a class="btn wa sm" href="' + wa + '" target="_blank" rel="noopener" data-cta="result_wa_' + state.tool + '">' + icon('message-circle') + ' WhatsApp</a></div>' +
        '<span class="res-powered">Free tool powered by <a href="https://www.cartelplanet.in/?utm_source=imagetools&utm_medium=referral&utm_campaign=result_powered" target="_blank" rel="noopener">Cartel Planet</a></span></div>';
    }
    el.results.innerHTML = html;
    el.results.hidden = false;
    el.results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    toast('Done! ' + (saved > 0 ? 'Saved ' + saved + '%.' : 'Your file is ready.'));
  }

  async function downloadZip() {
    const entries = state.items.filter((i) => i.result).map((i) => ({ name: i.result.name, blob: i.result.blob }));
    const z = await I.zip(entries);
    triggerDownload(z, 'cartelplanet-' + state.tool + '-' + entries.length + '-images.zip');
    track('download', { tool: state.tool, kind: 'zip', count: entries.length });
  }
  function triggerDownload(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  // Replace inputs with outputs so the user can run another tool on them.
  function chain() {
    state.items = state.items.map((i) => {
      if (!i.result) return i;
      const f = new File([i.result.blob], i.result.name, { type: i.result.blob.type });
      return { id: ++uid, file: f, name: f.name, size: f.size, status: 'loading' };
    });
    canvasCache.clear(); state.crop = null;
    clearResults();
    const pending = state.items.filter((i) => i.status === 'loading').map((i) => i.file);
    state.items = state.items.filter((i) => i.status !== 'loading');
    addFiles(pending);
    $('.tool-tabs').scrollIntoView({ behavior: 'smooth' });
    toast('Results loaded. Pick the next tool above.');
  }

  /* ---------------- tool switching ---------------- */
  function setTool(id, push) {
    if (!TOOLS[id] || state.busy) return;
    state.tool = id;
    if (push !== false) state.preset = {};
    $$('.tool-tabs a').forEach((a) => a.setAttribute('aria-current', a.dataset.tool === id ? 'page' : 'false'));
    const m = META[id];
    if (m && push) {
      history.pushState({ tool: id }, '', m.path);
      document.title = m.title;
      const h1 = $('[data-hero-h1]'), sub = $('[data-hero-sub]');
      if (h1) h1.textContent = m.h1;
      if (sub) sub.textContent = m.sub;
    }
    if (TOOLS[id].single && state.items.length > 1) state.items = state.items.slice(state.selected, state.selected + 1);
    state.selected = 0;
    renderOptions(); render(); onItemsChanged();
    track('tool_view', { tool: id });
  }

  function onItemsChanged() {
    if (state.selected >= state.items.length) state.selected = 0;
    updateStage();
    if (state.tool === 'exif') showMeta();
  }

  async function showMeta() {
    const box = $('[data-meta]', el.opts);
    const it = state.items[state.selected];
    if (!box) return;
    if (!it) { box.innerHTML = ''; return; }
    const info = I.readExif(await it.file.arrayBuffer());
    const rows = Object.entries(info.fields).filter(([, v]) => v !== null && v !== '' && v !== undefined);
    box.innerHTML = '<p class="meta-title">' + esc(it.name) + '</p>' +
      (info.gps ? '<p class="warn">' + icon('map-pin') + ' This photo contains its GPS location: ' + info.gps.lat + ', ' + info.gps.lon + '. Anyone you send it to can see where it was taken.</p>' : '') +
      (rows.length ? '<dl>' + rows.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(Array.isArray(v) ? v.join(', ') : v) + '</dd>').join('') + '</dl>' :
        (info.hasMeta ? '<p class="muted">Hidden metadata found (XMP, IPTC or text blocks).</p>' : '<p class="muted">No metadata found in this file.</p>'));
  }

  /* ---------------- events ---------------- */
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button, a');
    if (!t || !root.contains(t)) return;
    if (t.matches('[data-pick]')) el.file.click();
    else if (t.matches('[data-clear]')) clearAll();
    else if (t.matches('[data-run]')) run();
    else if (t.matches('[data-zip]')) downloadZip();
    else if (t.matches('[data-chain]')) chain();
    else if (t.matches('[data-share]')) share();
    else if (t.matches('[data-dl]') || t.matches('a.dl')) track('download', { tool: state.tool, kind: 'file' });
    else if (t.matches('[data-copy]')) copy(t.dataset.copy);
    else if (t.matches('[data-copyb64]')) {
      const uri = el.stage._uri || '', raw = uri.split(',')[1] || '';
      copy({ uri, raw, img: '<img src="' + uri + '" alt="">', css: "background-image: url('" + uri + "');" }[t.dataset.copyb64]);
    } else if (t.matches('[data-decode]')) {
      const v = ($('[name=decode]', el.opts).value || '').trim();
      const m = v.match(/^data:(image\/[\w+.-]+);base64,(.+)$/s) || (v.length > 20 ? [null, 'image/png', v] : null);
      if (!m) { toast('Paste a data:image/... string.', true); return; }
      try {
        const bin = atob(m[2].replace(/\s/g, '')), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const extn = m[1].split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg');
        triggerDownload(new Blob([u8], { type: m[1] }), 'decoded.' + extn);
      } catch (err) { toast('That is not valid Base64.', true); }
    } else if (t.matches('[data-rot]')) { state.rot.deg = (state.rot.deg + Number(t.dataset.rot) + 360) % 360; updateStage(); }
    else if (t.matches('[data-flip]')) {
      // flips are applied before rotation in screen space
      if ((t.dataset.flip === 'h') !== (state.rot.deg % 180 !== 0)) state.rot.flipH = !state.rot.flipH; else state.rot.flipV = !state.rot.flipV;
      updateStage();
    } else if (t.closest('[data-set]') && t.dataset.v) {
      const f = $('[name=' + t.closest('[data-set]').dataset.set + ']', el.opts); f.value = t.dataset.v; f.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (t.closest('[data-filter]') && t.dataset.v) {
      const p = I.FILTER_PRESETS[t.dataset.v];
      $$('input[type=range]', el.opts).forEach((r) => { if (r.name in { brightness: 1, contrast: 1, saturation: 1, temperature: 1, hue: 1, vignette: 1, sharpen: 1, blur: 1, sepia: 1, invert: 1 }) { r.value = p[r.name] || 0; syncOutput(r); } });
      $$('[data-filter] button', el.opts).forEach((b) => b.classList.toggle('on', b === t));
      updateStage();
    } else if (t.matches('[data-reset]')) {
      $$('input[type=range]', el.opts).forEach((r) => { r.value = 0; syncOutput(r); });
      updateStage();
    } else if (t.matches('[data-select]')) {
      state.selected = Number(t.closest('.item').dataset.idx);
      renderQueue(); onItemsChanged();
    } else if (t.matches('[data-remove]')) {
      const idx = Number(t.closest('.item').dataset.idx);
      const [it] = state.items.splice(idx, 1);
      if (it.result) URL.revokeObjectURL(it.result.url);
      canvasCache.delete(it.id);
      if (state.selected >= idx && state.selected > 0) state.selected--;
      render(); onItemsChanged();
    } else if (t.matches('[data-up], [data-down]')) {
      const idx = Number(t.closest('.item').dataset.idx), to = idx + (t.matches('[data-up]') ? -1 : 1);
      [state.items[idx], state.items[to]] = [state.items[to], state.items[idx]];
      renderQueue(); updateStage();
    }
  });

  let stageTimer;
  el.opts.addEventListener('input', (e) => {
    if (e.target.type === 'range') syncOutput(e.target);
    updateShows();
    if (e.target.name === 'decode' || /^c[xywh]$/.test(e.target.name)) return;
    if (e.target.closest('[data-filter]') == null && state.tool === 'edit') $$('[data-filter] button', el.opts).forEach((b) => b.classList.remove('on'));
    clearTimeout(stageTimer);
    stageTimer = setTimeout(updateStage, state.tool === 'edit' ? 120 : 60);
  });
  el.opts.addEventListener('change', async (e) => {
    updateShows();
    if (e.target.name === 'logofile' && e.target.files[0]) {
      try { state.logo = await I.decode(e.target.files[0]); updateStage(); } catch (err) { toast('That logo could not be read.', true); }
    }
    if (e.target.name === 'format' || e.target.type === 'radio') updateStage();
  });

  el.file.addEventListener('change', () => { addFiles(el.file.files); el.file.value = ''; });

  // drag & drop anywhere on the page
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dragDepth++; document.body.classList.add('dragging'); } });
  window.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) document.body.classList.remove('dragging'); });
  window.addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging');
    addFiles(e.dataTransfer.files);
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  el.drop.addEventListener('click', (e) => { if (!e.target.closest('button')) el.file.click(); });
  el.drop.setAttribute('tabindex', '0');
  el.drop.setAttribute('role', 'button');
  el.drop.setAttribute('aria-label', 'Choose images');
  el.drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.file.click(); } });

  // paste images
  window.addEventListener('paste', (e) => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const files = Array.from((e.clipboardData || {}).files || []);
    if (files.length) { e.preventDefault(); addFiles(files); }
  });

  // tool tabs (server-rendered links) switch in place so files are kept
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-tool]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (!TOOLS[a.dataset.tool]) return;
    e.preventDefault();
    setTool(a.dataset.tool, true);
    if (!a.closest('.tool-tabs')) $('.tool-tabs').scrollIntoView({ behavior: 'smooth' });
  });
  window.addEventListener('popstate', (e) => {
    const id = (e.state && e.state.tool) || root.dataset.tool;
    setTool(id, false);
    const m = META[id];
    if (m) { document.title = m.title; const h1 = $('[data-hero-h1]'), sub = $('[data-hero-sub]'); if (h1) h1.textContent = m.h1; if (sub) sub.textContent = m.sub; }
  });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
    catch (e) { toast('Copy failed. Select the text and copy it manually.', true); }
  }

  async function share() {
    const data = { title: 'Free image tools, no upload', text: 'Compress, resize, convert and edit images free. Nothing gets uploaded.', url: location.origin + location.pathname };
    track('share_click', { tool: state.tool });
    if (navigator.share) { try { await navigator.share(data); } catch (e) { /* cancelled */ } }
    else copy(data.url);
  }
  window.cpShare = share;

  history.replaceState({ tool: state.tool }, '', location.href);
  renderOptions();
  render();
  $$('.tool-tabs a').forEach((a) => a.setAttribute('aria-current', a.dataset.tool === state.tool ? 'page' : 'false'));

  // expose for testing
  window.CPApp = { state, TOOLS, addFiles, run, setTool, readOpts };
})();

/* Site chrome: theme toggle, install prompt, share button, service worker. */
(function () {
  'use strict';
  const btn = document.querySelector('[data-theme-toggle]');
  const saved = localStorage.getItem('cp-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  if (btn) btn.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('cp-theme', next);
  });
  document.querySelectorAll('[data-share-site]').forEach((b) => b.addEventListener('click', () => window.cpShare && window.cpShare()));

  const ev = (name, params) => { if (window.gtag) window.gtag('event', name, params || {}); };
  // Count every marketing call-to-action click (WhatsApp, register, header Pro).
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('[data-cta]');
    if (a) ev(/wa\.me/.test(a.href || '') ? 'whatsapp_click' : 'cta_click', { cta: a.dataset.cta, page: location.pathname });
  });

  // Registration / enquiry forms. Posts to /api/lead.php; falls back to WhatsApp if the server can't take it.
  const qs = new URLSearchParams(location.search);
  document.querySelectorAll('form[data-lead]').forEach((f) => {
    const sel = f.querySelector('select[name=interest]');
    if (sel && qs.get('interest')) { const v = qs.get('interest'); const o = [...sel.options].find((x) => x.value === v); if (o) sel.value = v; }
    const src = f.querySelector('[name=source]');
    if (src && qs.get('src')) src.value += ':' + qs.get('src').replace(/[^a-z0-9_-]/gi, '').slice(0, 30);
    const status = f.querySelector('.lf-status');
    const say = (t, bad) => { status.textContent = t; status.className = 'lf-status' + (bad ? ' bad' : ' ok'); };
    let started = false;
    f.addEventListener('input', () => { if (!started) { started = true; ev('form_start', { form: src ? src.value : '' }); } });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const phone = (d.phone || '').replace(/[^\d+]/g, '');
      if (!d.name || d.name.trim().length < 2) return say('Please enter your name.', true), f.name.focus();
      if (phone.replace(/\D/g, '').length < 10) return say('Please enter a valid WhatsApp or phone number.', true), f.phone.focus();
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return say('Please check your email address.', true), f.email.focus();
      if (!d.consent) return say('Please tick the box so we can contact you.', true);
      d.page = location.pathname;
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; say('Sending…');
      const waText = 'Hi Cartel Planet, I want to register.\nName: ' + d.name + '\nPhone: ' + phone + (d.email ? '\nEmail: ' + d.email : '') + (d.website ? '\nWebsite: ' + d.website : '') + '\nInterested in: ' + d.interest + (d.message ? '\n' + d.message : '');
      const wa = 'https://wa.me/' + (window.CP_WA || '919053791515') + '?text=' + encodeURIComponent(waText);
      try {
        const r = await fetch(f.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) throw new Error(j.error || 'failed');
        ev('generate_lead', { form: d.source, interest: d.interest });
        f.innerHTML = '<div class="lf-done"><h2>Thank you, ' + d.name.replace(/[<>&"]/g, '') + '!</h2><p>We have your details and will contact you within one working day. Want a faster reply?</p><a class="btn wa" target="_blank" rel="noopener" data-cta="lead_done_wa" href="' + wa + '">Message us on WhatsApp now</a></div>';
      } catch (err) {
        btn.disabled = false;
        if (/Too many/.test(err.message)) return say('You have sent several requests already. Please message us on WhatsApp instead.', true);
        say('We could not send the form. Opening WhatsApp so you can send it there…', true);
        ev('generate_lead', { form: d.source, interest: d.interest, via: 'whatsapp_fallback' });
        window.open(wa, '_blank', 'noopener');
      }
    });
  });

  let deferred;
  const inst = document.querySelector('[data-install]');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (inst) inst.hidden = false; });
  if (inst) inst.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    const r = await deferred.userChoice;
    if (window.gtag) window.gtag('event', 'pwa_install', { outcome: r.outcome });
    deferred = null; inst.hidden = true;
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js?v=4', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {}));
  }
})();
