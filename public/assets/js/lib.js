/* Cartel Planet Image Tools — image library.
 * Everything here runs in the browser. No file ever leaves the device.
 * Exposes window.IMG with decode/encode/resize/zip/pdf/exif helpers.
 */
(function () {
  'use strict';

  const VENDOR = '/assets/js/vendor/';
  const scriptCache = {};
  function loadScript(src) {
    if (!scriptCache[src]) {
      scriptCache[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Could not load ' + src));
        document.head.appendChild(s);
      });
    }
    return scriptCache[src];
  }

  /* ---------- small helpers ---------- */
  const ext = (name) => (name.split('.').pop() || '').toLowerCase();
  const baseName = (name) => name.replace(/\.[^.]+$/, '');
  function formatBytes(b) {
    if (b == null) return '';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed'))), type, quality);
    });
  }

  /* ---------- format support detection ---------- */
  const encodeSupport = {};
  async function canEncode(mime) {
    if (mime in encodeSupport) return encodeSupport[mime];
    try {
      const b = await canvasToBlob(makeCanvas(2, 2), mime, 0.8);
      encodeSupport[mime] = b.type === mime;
    } catch (e) {
      encodeSupport[mime] = false;
    }
    return encodeSupport[mime];
  }

  /* ---------- decoding ---------- */
  const RAW_EXT = ['cr2', 'cr3', 'nef', 'arw', 'dng', 'orf', 'rw2', 'raf', 'pef', 'srw', 'raw'];
  const HEIC_EXT = ['heic', 'heif'];
  const TIFF_EXT = ['tif', 'tiff'];

  function isSupportedFile(file) {
    const e = ext(file.name);
    return (file.type && file.type.startsWith('image/')) ||
      RAW_EXT.includes(e) || HEIC_EXT.includes(e) || TIFF_EXT.includes(e) ||
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg', 'ico', 'avif'].includes(e);
  }

  function imageFromBlob(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as an image.')); };
      img.src = url;
    });
  }

  async function blobToCanvas(blob) {
    // createImageBitmap applies EXIF orientation in modern browsers.
    if (window.createImageBitmap && blob.type !== 'image/svg+xml') {
      try {
        const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
        const c = makeCanvas(bmp.width, bmp.height);
        c.getContext('2d').drawImage(bmp, 0, 0);
        bmp.close && bmp.close();
        return c;
      } catch (e) { /* fall back to <img> */ }
    }
    const { img, url } = await imageFromBlob(blob);
    let w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) { w = 1024; h = 1024; } // SVG without intrinsic size
    if (blob.type === 'image/svg+xml' && Math.max(w, h) < 1024) {
      const s = 1024 / Math.max(w, h); w *= s; h *= s; // rasterise SVGs sharply
    }
    const c = makeCanvas(w, h);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c;
  }

  async function decodeHeic(file) {
    // Safari can decode HEIC natively; try that first.
    try { return await blobToCanvas(file); } catch (e) { /* use the decoder */ }
    await loadScript(VENDOR + 'heic2any.min.js');
    let out = await window.heic2any({ blob: file, toType: 'image/png' });
    if (Array.isArray(out)) out = out[0];
    return blobToCanvas(out);
  }

  async function decodeTiff(file) {
    try { return await blobToCanvas(file); } catch (e) { /* use the decoder */ }
    await loadScript(VENDOR + 'pako_inflate.min.js');
    await loadScript(VENDOR + 'utif.js');
    const buf = await file.arrayBuffer();
    const ifds = window.UTIF.decode(buf);
    const page = ifds.find((i) => i.t256) || ifds[0];
    window.UTIF.decodeImage(buf, page, ifds);
    const rgba = window.UTIF.toRGBA8(page);
    const c = makeCanvas(page.width, page.height);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer, rgba.byteOffset, rgba.length), page.width, page.height), 0, 0);
    return c;
  }

  // Camera RAW files carry a full-size JPEG preview. We extract the largest one.
  async function decodeRaw(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let best = null;
    for (let i = 0; i < bytes.length - 3; i++) {
      if (bytes[i] === 0xFF && bytes[i + 1] === 0xD8 && bytes[i + 2] === 0xFF) {
        const end = findJpegEnd(bytes, i);
        if (end > 0 && (!best || end - i > best[1] - best[0])) best = [i, end];
        if (end > 0) i = end;
      }
    }
    if (!best || best[1] - best[0] < 20000) {
      throw new Error('No preview image was found inside this RAW file.');
    }
    return blobToCanvas(new Blob([bytes.subarray(best[0], best[1])], { type: 'image/jpeg' }));
  }

  // Walks JPEG segments from SOI and returns the offset just after EOI, or -1.
  function findJpegEnd(b, start) {
    let p = start + 2;
    while (p < b.length - 4) {
      if (b[p] !== 0xFF) return -1;
      const m = b[p + 1];
      if (m === 0xD9) return p + 2;
      if (m === 0xFF) { p++; continue; }
      if ((m >= 0xD0 && m <= 0xD7) || m === 0x01) { p += 2; continue; }
      const len = (b[p + 2] << 8) | b[p + 3];
      if (m === 0xDA) { // start of scan: skip entropy-coded data
        p += 2 + len;
        while (p < b.length - 1) {
          if (b[p] === 0xFF && b[p + 1] !== 0x00 && !(b[p + 1] >= 0xD0 && b[p + 1] <= 0xD7)) break;
          p++;
        }
        continue;
      }
      p += 2 + len;
    }
    return -1;
  }

  const MAX_BYTES = 300 * 1048576, MAX_PIXELS = 268e6; // beyond this browsers run out of memory or return a blank canvas
  async function decode(file) {
    const e = ext(file.name);
    if (!file.size) throw new Error('This file is empty.');
    if (file.size > MAX_BYTES) throw new Error('This file is over 300 MB, which is too large for a browser.');
    return decodeAny(file, e);
  }
  async function checkPixels(file) {
    const h = window.CPMeta.inspect(await file.slice(0, 1048576).arrayBuffer());
    if (h.width * h.height > MAX_PIXELS && !h.vector) throw new Error('This image is ' + Math.round(h.width * h.height / 1e6) + ' megapixels, which is more than browsers can open.');
  }
  async function decodeAny(file, e) {
    if (HEIC_EXT.includes(e) || /heic|heif/.test(file.type)) return decodeHeic(file);
    if (TIFF_EXT.includes(e) || file.type === 'image/tiff') return decodeTiff(file);
    if (RAW_EXT.includes(e)) return decodeRaw(file);
    await checkPixels(file);
    if (e === 'svg' && file.type !== 'image/svg+xml') file = new Blob([file], { type: 'image/svg+xml' });
    return blobToCanvas(file);
  }

  /* ---------- geometry ---------- */
  // High quality downscale: halve repeatedly, then do the final step.
  function resize(src, w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    let cur = src;
    while (cur.width / 2 >= w && cur.height / 2 >= h) {
      const half = makeCanvas(cur.width / 2, cur.height / 2);
      const hc = half.getContext('2d');
      hc.imageSmoothingQuality = 'high';
      hc.drawImage(cur, 0, 0, half.width, half.height);
      cur = half;
    }
    const out = makeCanvas(w, h);
    const ctx = out.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cur, 0, 0, w, h);
    return out;
  }

  // Start of a crop of length `part` centred on `f` (0..1), kept inside the image.
  const place = (f, total, part) => Math.max(0, Math.min(total - part, (f == null ? 0.5 : f) * total - part / 2));

  // fit: 'cover' crops to fill, 'contain' pads with bg, 'stretch' distorts.
  function fitInto(src, w, h, fit, bg, focus) {
    if (fit === 'stretch') return resize(src, w, h);
    const sr = src.width / src.height, tr = w / h;
    if (fit === 'cover') {
      let cw = src.width, ch = src.height, cx = 0, cy = 0;
      if (sr > tr) { cw = src.height * tr; cx = place(focus && focus.x, src.width, cw); } else { ch = src.width / tr; cy = place(focus && focus.y, src.height, ch); }
      return resize(crop(src, cx, cy, cw, ch), w, h);
    }
    const s = Math.min(w / src.width, h / src.height);
    const scaled = resize(src, src.width * s, src.height * s);
    const out = makeCanvas(w, h);
    const ctx = out.getContext('2d');
    if (bg && bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(scaled, Math.round((w - scaled.width) / 2), Math.round((h - scaled.height) / 2));
    return out;
  }

  function crop(src, x, y, w, h) {
    const out = makeCanvas(w, h);
    out.getContext('2d').drawImage(src, Math.round(x), Math.round(y), Math.round(w), Math.round(h), 0, 0, out.width, out.height);
    return out;
  }

  function rotate(src, deg, flipH, flipV) {
    deg = ((deg % 360) + 360) % 360;
    const swap = deg === 90 || deg === 270;
    const out = makeCanvas(swap ? src.height : src.width, swap ? src.width : src.height);
    const ctx = out.getContext('2d');
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    return out;
  }

  // Rotate by any angle; expands the canvas so nothing is cut off.
  function rotateFree(src, deg, bg) {
    if (!deg) return src;
    const r = (deg * Math.PI) / 180;
    const w = Math.abs(src.width * Math.cos(r)) + Math.abs(src.height * Math.sin(r));
    const h = Math.abs(src.width * Math.sin(r)) + Math.abs(src.height * Math.cos(r));
    const out = makeCanvas(w, h);
    const ctx = out.getContext('2d');
    if (bg && bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(0, 0, out.width, out.height); }
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate(r);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    return out;
  }

  /* ---------- colour adjustments (pixel level, works in every browser) ---------- */
  const FILTER_PRESETS = {
    none: {},
    bw: { saturation: -100, contrast: 15 },
    sepia: { sepia: 100 },
    vintage: { sepia: 45, contrast: -10, brightness: 5, saturation: -20, vignette: 40 },
    warm: { temperature: 35, saturation: 10 },
    cool: { temperature: -35 },
    vivid: { saturation: 45, contrast: 15 },
    fade: { contrast: -25, brightness: 10, saturation: -25 },
    dramatic: { contrast: 40, saturation: -15, vignette: 50 },
    invert: { invert: 100 },
  };

  // Pixel work runs in a background worker for larger images, and on the page if workers are blocked.
  let worker = null, jobId = 0;
  const jobs = new Map();
  function getWorker() {
    if (worker === null) {
      try {
        worker = new Worker(window.CP_WORKER || '/assets/js/pixels.js');
        worker.onmessage = (e) => { const j = jobs.get(e.data.id); if (!j) return; jobs.delete(e.data.id); if (e.data.error) j.reject(new Error(e.data.error)); else j.resolve(e.data.value); };
        worker.onerror = () => { worker = false; jobs.forEach((j) => j.reject(new Error('worker'))); jobs.clear(); };
      } catch (e) { worker = false; }
    }
    return worker;
  }
  function pixelJob(op, data, w, h, o) {
    return new Promise((resolve, reject) => { const id = ++jobId; jobs.set(id, { resolve, reject }); getWorker().postMessage({ id, op, data, w, h, o }); });
  }
  async function pixels(canvas, op, o) {
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const id = ctx.getImageData(0, 0, w, h);
    let out;
    try { if (w * h < 400000 || !getWorker()) throw new Error('inline'); out = await pixelJob(op, id.data, w, h, o); }
    catch (e) {
      const P = window.CPPixels;
      if (op === 'metrics') return P.metrics(id.data, w, h);
      if (op === 'adjust') { P.adjust(id.data, w, h, o); out = id.data; } else out = P.sharpen(id.data, w, h, o);
    }
    if (op === 'metrics') return out;
    ctx.putImageData(new ImageData(out, w, h), 0, 0);
    return canvas;
  }

  async function adjust(src, o) {
    let res = crop(src, 0, 0, src.width, src.height);
    if (['brightness', 'contrast', 'saturation', 'temperature', 'hue', 'vignette', 'sepia', 'invert'].some((k) => o[k])) await pixels(res, 'adjust', o);
    if (o.blur) res = blur(res, o.blur);
    if (o.sharpen) await pixels(res, 'sharpen', o.sharpen / 100);
    return res;
  }

  function blur(src, radius) {
    const out = makeCanvas(src.width, src.height);
    const ctx = out.getContext('2d');
    if ('filter' in ctx) {
      ctx.filter = 'blur(' + radius + 'px)';
      ctx.drawImage(src, 0, 0);
      ctx.filter = 'none';
      // Some browsers expose .filter but ignore it; detect a no-op by sampling later is overkill.
      return out;
    }
    ctx.drawImage(src, 0, 0);
    return out;
  }

  /* ---------- encoding ---------- */
  const FORMATS = {
    jpg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG', lossy: true },
    png: { mime: 'image/png', ext: 'png', label: 'PNG', lossy: false },
    webp: { mime: 'image/webp', ext: 'webp', label: 'WEBP', lossy: true },
    avif: { mime: 'image/avif', ext: 'avif', label: 'AVIF', lossy: true },
    bmp: { mime: 'image/bmp', ext: 'bmp', label: 'BMP', lossy: false },
    ico: { mime: 'image/x-icon', ext: 'ico', label: 'ICO', lossy: false },
  };

  function flatten(canvas, bg) {
    const out = makeCanvas(canvas.width, canvas.height);
    const ctx = out.getContext('2d');
    ctx.fillStyle = bg || '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    return out;
  }

  async function encode(canvas, fmt, quality, opts) {
    opts = opts || {};
    const q = quality == null ? 0.9 : quality;
    if (fmt === 'bmp') return encodeBMP(flatten(canvas, opts.bg));
    if (fmt === 'ico') return encodeICO(canvas, opts.icoSizes);
    const f = FORMATS[fmt] || FORMATS.jpg;
    if ((fmt === 'webp' || fmt === 'avif') && !(await canEncode(f.mime))) {
      throw new Error(f.label + ' export is not supported by this browser. Try Chrome, Edge or Firefox.');
    }
    const src = fmt === 'jpg' ? flatten(canvas, opts.bg) : canvas;
    return canvasToBlob(src, f.mime, f.lossy ? q : undefined);
  }

  function encodeBMP(canvas) {
    const w = canvas.width, h = canvas.height;
    const px = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    const rowSize = Math.ceil((w * 3) / 4) * 4;
    const size = 54 + rowSize * h;
    const buf = new ArrayBuffer(size), v = new DataView(buf), u8 = new Uint8Array(buf);
    v.setUint16(0, 0x424D); v.setUint32(2, size, true); v.setUint32(10, 54, true);
    v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
    v.setUint16(26, 1, true); v.setUint16(28, 24, true); v.setUint32(34, rowSize * h, true);
    for (let y = 0; y < h; y++) {
      let o = 54 + (h - 1 - y) * rowSize;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        u8[o++] = px[i + 2]; u8[o++] = px[i + 1]; u8[o++] = px[i];
      }
    }
    return new Blob([buf], { type: 'image/bmp' });
  }

  async function encodeICO(canvas, sizes) {
    sizes = sizes || [16, 32, 48, 64, 128, 256];
    const square = fitInto(canvas, Math.max(canvas.width, canvas.height), Math.max(canvas.width, canvas.height), 'contain', 'transparent');
    const pngs = [];
    for (const s of sizes) {
      const b = await canvasToBlob(resize(square, s, s), 'image/png');
      pngs.push({ s, data: new Uint8Array(await b.arrayBuffer()) });
    }
    const head = 6 + 16 * pngs.length;
    let total = head + pngs.reduce((a, p) => a + p.data.length, 0);
    const buf = new ArrayBuffer(total), v = new DataView(buf), u8 = new Uint8Array(buf);
    v.setUint16(2, 1, true); v.setUint16(4, pngs.length, true);
    let off = head;
    pngs.forEach((p, i) => {
      const e = 6 + 16 * i;
      u8[e] = p.s >= 256 ? 0 : p.s; u8[e + 1] = p.s >= 256 ? 0 : p.s;
      v.setUint16(e + 4, 1, true); v.setUint16(e + 6, 32, true);
      v.setUint32(e + 8, p.data.length, true); v.setUint32(e + 12, off, true);
      u8.set(p.data, off); off += p.data.length;
    });
    return new Blob([buf], { type: 'image/x-icon' });
  }

  // Compress to fit under targetBytes: binary-search quality, then shrink dimensions if needed.
  async function encodeToTarget(canvas, fmt, targetBytes, onStep) {
    let cur = canvas;
    let best = null;
    const lossy = fmt === 'jpg' || fmt === 'webp' || fmt === 'avif';
    for (let round = 0; round < 8; round++) {
      if (lossy) {
        let lo = 0.05, hi = 0.95, found = null;
        const top = await encode(cur, fmt, hi);
        if (top.size <= targetBytes) found = { blob: top, q: hi };
        else {
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            const b = await encode(cur, fmt, mid);
            if (b.size <= targetBytes) { found = { blob: b, q: mid }; lo = mid; } else hi = mid;
            onStep && onStep();
          }
        }
        if (found) return { blob: found.blob, quality: found.q, width: cur.width, height: cur.height };
        const smallest = await encode(cur, fmt, 0.05);
        best = smallest;
        const factor = Math.max(0.3, Math.min(0.9, Math.sqrt(targetBytes / smallest.size) * 0.9));
        cur = resize(cur, cur.width * factor, cur.height * factor);
      } else {
        const b = await encode(cur, fmt);
        if (b.size <= targetBytes) return { blob: b, quality: 1, width: cur.width, height: cur.height };
        best = b;
        const factor = Math.max(0.3, Math.min(0.92, Math.sqrt(targetBytes / b.size) * 0.95));
        cur = resize(cur, cur.width * factor, cur.height * factor);
      }
      if (cur.width < 16 || cur.height < 16) break;
    }
    return { blob: best, quality: 0.05, width: cur.width, height: cur.height, missed: true };
  }

  /* ---------- watermark ---------- */
  function watermark(src, o) {
    const out = makeCanvas(src.width, src.height);
    const ctx = out.getContext('2d');
    ctx.drawImage(src, 0, 0);
    ctx.globalAlpha = (o.opacity == null ? 70 : o.opacity) / 100;
    const W = out.width, H = out.height, pad = Math.round(Math.min(W, H) * 0.03);
    let mw, mh, draw;
    if (o.mode === 'logo' && o.logo) {
      mw = W * (o.size / 100); mh = mw * (o.logo.height / o.logo.width);
      draw = (x, y) => ctx.drawImage(o.logo, x, y, mw, mh);
    } else {
      const fontPx = Math.max(8, Math.round(W * (o.size / 100) / Math.max(4, (o.text || '').length) * 1.6));
      ctx.font = (o.bold ? '700 ' : '500 ') + fontPx + 'px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textBaseline = 'top';
      mw = ctx.measureText(o.text || '').width; mh = fontPx * 1.15;
      draw = (x, y) => {
        if (o.shadow) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = fontPx / 6; }
        ctx.fillStyle = o.color || '#ffffff';
        ctx.fillText(o.text || '', x, y);
        ctx.shadowBlur = 0;
      };
    }
    if (o.position === 'tile') {
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 6); ctx.translate(-W / 2, -H / 2);
      const stepX = mw * 1.8, stepY = mh * 3.5;
      for (let y = -H; y < H * 2; y += stepY) {
        for (let x = -W + ((y / stepY) % 2) * stepX / 2; x < W * 2; x += stepX) draw(x, y);
      }
      ctx.restore();
    } else {
      const p = o.position || 'br';
      const x = p[1] === 'l' ? pad : p[1] === 'r' ? W - mw - pad : (W - mw) / 2;
      const y = p[0] === 't' ? pad : p[0] === 'b' ? H - mh - pad : (H - mh) / 2;
      draw(x, y);
    }
    ctx.globalAlpha = 1;
    return out;
  }

  /* ---------- colour palette (median cut) ---------- */
  function palette(src, count) {
    const small = resize(src, Math.min(160, src.width), Math.min(160, src.width) * src.height / src.width);
    const d = small.getContext('2d').getImageData(0, 0, small.width, small.height).data;
    const px = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 125) px.push([d[i], d[i + 1], d[i + 2]]);
    if (!px.length) return [];
    let boxes = [px];
    while (boxes.length < count) {
      let bi = -1, bRange = -1, bCh = 0;
      boxes.forEach((b, i) => {
        if (b.length < 2) return;
        for (let c = 0; c < 3; c++) {
          let mn = 255, mx = 0;
          for (const p of b) { if (p[c] < mn) mn = p[c]; if (p[c] > mx) mx = p[c]; }
          if (mx - mn > bRange) { bRange = mx - mn; bi = i; bCh = c; }
        }
      });
      if (bi < 0) break;
      const b = boxes[bi].sort((a, z) => a[bCh] - z[bCh]);
      const mid = b.length >> 1;
      boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
    }
    const merged = [];
    boxes.forEach((b) => {
      const s = b.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]);
      const rgb = s.map((v) => Math.round(v / b.length)), weight = b.length / px.length;
      const near = merged.find((m) => Math.abs(m.rgb[0] - rgb[0]) + Math.abs(m.rgb[1] - rgb[1]) + Math.abs(m.rgb[2] - rgb[2]) < 24);
      if (near) near.weight += weight; else merged.push({ rgb, weight });
    });
    return merged.sort((a, z) => z.weight - a.weight);
  }
  const toHex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
  function toHsl(rgb) {
    let [r, g, b] = rgb.map((v) => v / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const dd = mx - mn;
      s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      h *= 60;
    }
    return 'hsl(' + Math.round(h) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)';
  }

  /* ---------- ZIP (store, no compression; images are already compressed) ---------- */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  async function zip(entries) { // entries: [{name, blob}]
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const used = new Set();
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const e of entries) {
      let name = e.name, n = 1;
      while (used.has(name)) name = baseName(e.name) + '-' + (n++) + '.' + ext(e.name);
      used.add(name);
      const data = new Uint8Array(await e.blob.arrayBuffer());
      const nameB = enc.encode(name), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, nameB.length, true);
      parts.push(lh.buffer, nameB, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, nameB.length, true); ch.setUint32(42, offset, true);
      central.push(ch.buffer, nameB);
      offset += 30 + nameB.length + data.length;
    }
    const cdSize = central.reduce((a, p) => a + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  }

  /* ---------- PDF (images as JPEG pages) ---------- */
  const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792], legal: [612, 1008] };
  async function pdf(canvases, o) {
    o = o || {};
    const enc = new TextEncoder();
    const chunks = [];
    let len = 0;
    const offsets = [];
    const push = (x) => { const u = typeof x === 'string' ? enc.encode(x) : x; chunks.push(u); len += u.length; };
    const obj = (id, body) => { offsets[id] = len; push(id + ' 0 obj\n'); body(); push('\nendobj\n'); };
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const n = canvases.length;
    // ids: 1 catalog, 2 pages, then per page: page, content, image
    const pageIds = [];
    for (let i = 0; i < n; i++) pageIds.push(3 + i * 3);
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Kids [' + pageIds.map((p) => p + ' 0 R').join(' ') + '] /Count ' + n + ' >>'));
    const margin = o.margin || 0;
    for (let i = 0; i < n; i++) {
      const c = canvases[i];
      const jpg = new Uint8Array(await (await encode(c, 'jpg', o.quality || 0.85)).arrayBuffer());
      let pw, ph;
      if (o.size === 'fit' || !PAGE_SIZES[o.size]) {
        pw = c.width * 0.75 + margin * 2; ph = c.height * 0.75 + margin * 2; // 96dpi px -> pt
      } else {
        [pw, ph] = PAGE_SIZES[o.size];
        const land = o.orientation === 'landscape' || (o.orientation !== 'portrait' && c.width > c.height);
        if (land) [pw, ph] = [ph, pw];
      }
      const s = Math.min((pw - margin * 2) / c.width, (ph - margin * 2) / c.height);
      const dw = c.width * s, dh = c.height * s, dx = (pw - dw) / 2, dy = (ph - dh) / 2;
      const pid = pageIds[i], cid = pid + 1, iid = pid + 2;
      obj(pid, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' + ph.toFixed(2) + '] /Resources << /XObject << /Im' + i + ' ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R >>'));
      const content = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ' cm /Im' + i + ' Do Q';
      obj(cid, () => { push('<< /Length ' + content.length + ' >>\nstream\n'); push(content); push('\nendstream'); });
      obj(iid, () => {
        push('<< /Type /XObject /Subtype /Image /Width ' + c.width + ' /Height ' + c.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>\nstream\n');
        push(jpg); push('\nendstream');
      });
    }
    const total = 3 + n * 3;
    const xref = len;
    let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (let i = 1; i < total; i++) x += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    push(x);
    push('trailer\n<< /Size ' + total + ' /Root 1 0 R /Info << /Producer (Cartel Planet Image Tools) >> >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(chunks, { type: 'application/pdf' });
  }

  /* ---------- metadata: read EXIF, strip losslessly ---------- */
  // Short summary used by the Remove EXIF tool. The full reader lives in meta.js.
  function readExif(buf) {
    const m = window.CPMeta.inspect(buf);
    const fields = Object.assign({}, m.text, m.fields, m.iptc, m.xmp);
    ['X resolution', 'Y resolution', 'Resolution unit'].forEach((k) => delete fields[k]);
    return { fields, gps: m.gps, orientation: m.orientation, hasMeta: m.hasMeta };
  }

  // Returns a Blob without metadata, or null if lossless stripping is not possible.
  function stripLossless(buf, mime) {
    const b = new Uint8Array(buf), v = new DataView(buf);
    if (b[0] === 0xFF && b[1] === 0xD8) {
      const keep = [b.subarray(0, 2)];
      let p = 2;
      while (p < b.length - 4 && b[p] === 0xFF) {
        const m = b[p + 1];
        if (m === 0xDA) { keep.push(b.subarray(p)); break; }
        const l = v.getUint16(p + 2);
        const isIcc = m === 0xE2 && String.fromCharCode(...b.subarray(p + 4, p + 15)) === 'ICC_PROFILE';
        const isAdobe = m === 0xEE; // tells decoders how colours are stored, so removing it can change them
        const drop = m === 0xE1 || m === 0xED || m === 0xFE || (m >= 0xE2 && m <= 0xEF && !isIcc && !isAdobe);
        if (!drop) keep.push(b.subarray(p, p + 2 + l));
        p += 2 + l;
      }
      return new Blob(keep, { type: 'image/jpeg' });
    }
    if (b[0] === 0x89 && b[1] === 0x50) {
      const keep = [b.subarray(0, 8)];
      let p = 8;
      while (p < b.length - 8) {
        const l = v.getUint32(p), t = String.fromCharCode(b[p + 4], b[p + 5], b[p + 6], b[p + 7]);
        if (!['tEXt', 'iTXt', 'zTXt', 'eXIf', 'tIME'].includes(t)) keep.push(b.subarray(p, p + 12 + l));
        p += 12 + l;
      }
      return new Blob(keep, { type: 'image/png' });
    }
    const webp = window.CPMeta.stripWebp(b);
    return webp ? new Blob([webp], { type: 'image/webp' }) : null;
  }

  window.IMG = {
    loadScript, ext, baseName, formatBytes, makeCanvas, canvasToBlob, canEncode, isSupportedFile,
    decode, RAW_EXT, pixels, resize, fitInto, crop, rotate, rotateFree, adjust, FILTER_PRESETS, encode, encodeToTarget,
    FORMATS, watermark, palette, toHex, toHsl, zip, crc32, pdf, readExif, stripLossless, flatten,
  };
})();
