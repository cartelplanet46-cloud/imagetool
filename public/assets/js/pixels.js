/* Cartel Planet Image Tools — pixel maths.
 * The same file runs on the page (window.CPPixels) and as a Web Worker, so long jobs never freeze the screen.
 */
(function (root) {
  'use strict';

  function adjust(d, W, H, o) {
    const br = (o.brightness || 0) / 100, ct = (o.contrast || 0) / 100, sat = (o.saturation || 0) / 100;
    const sep = (o.sepia || 0) / 100, inv = (o.invert || 0) / 100, temp = (o.temperature || 0) / 100;
    const hue = ((o.hue || 0) * Math.PI) / 180, vig = (o.vignette || 0) / 100;
    if (!(br || ct || sat || sep || inv || temp || hue || vig)) return;
    const cf = ct >= 0 ? 1 + ct * 2 : 1 + ct; // contrast factor
    const cosH = Math.cos(hue), sinH = Math.sin(hue);
    const cxv = W / 2, cyv = H / 2, maxR = Math.sqrt(cxv * cxv + cyv * cyv);
    for (let i = 0, px = 0; i < d.length; i += 4, px++) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      if (br) { r += 255 * br; g += 255 * br; b += 255 * br; }
      if (ct) { r = (r - 128) * cf + 128; g = (g - 128) * cf + 128; b = (b - 128) * cf + 128; }
      if (temp) { r += 40 * temp; b -= 40 * temp; }
      if (hue) {
        const y = 0.299 * r + 0.587 * g + 0.114 * b;
        const iq = 0.596 * r - 0.274 * g - 0.322 * b, q = 0.211 * r - 0.523 * g + 0.312 * b;
        const i2 = iq * cosH - q * sinH, q2 = iq * sinH + q * cosH;
        r = y + 0.956 * i2 + 0.621 * q2; g = y - 0.272 * i2 - 0.647 * q2; b = y - 1.106 * i2 + 1.703 * q2;
      }
      if (sat) {
        const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = l + (r - l) * (1 + sat); g = l + (g - l) * (1 + sat); b = l + (b - l) * (1 + sat);
      }
      if (sep) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b, sg = 0.349 * r + 0.686 * g + 0.168 * b, sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r += (sr - r) * sep; g += (sg - g) * sep; b += (sb - b) * sep;
      }
      if (inv) { r += (255 - 2 * r) * inv; g += (255 - 2 * g) * inv; b += (255 - 2 * b) * inv; }
      if (vig) {
        const x = px % W, y = (px / W) | 0;
        const dist = Math.sqrt((x - cxv) * (x - cxv) + (y - cyv) * (y - cyv)) / maxR;
        const f = 1 - vig * Math.pow(dist, 2.2);
        r *= f; g *= f; b *= f;
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; // Uint8ClampedArray clamps for us
    }
  }

  function sharpen(sd, w, h, a) {
    const od = new Uint8ClampedArray(sd.length), c = 1 + 4 * a;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const up = y > 0 ? i - w * 4 : i, dn = y < h - 1 ? i + w * 4 : i;
        const lf = x > 0 ? i - 4 : i, rt = x < w - 1 ? i + 4 : i;
        for (let k = 0; k < 3; k++) od[i + k] = c * sd[i + k] - a * (sd[up + k] + sd[dn + k] + sd[lf + k] + sd[rt + k]);
        od[i + 3] = sd[i + 3];
      }
    }
    return od;
  }

  // Sharpness, brightness and contrast. Sharpness looks at the most detailed parts, so a
  // portrait with a soft background is judged on the face, not on the blur behind it.
  function metrics(d, w, h) {
    const g = new Float32Array(w * h);
    let sum = 0, sq = 0, dark = 0, light = 0;
    for (let i = 0, p = 0; p < g.length; i += 4, p++) {
      const a = d[i + 3] / 255, l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * a + 255 * (1 - a);
      g[p] = l; sum += l; sq += l * l; if (l < 4) dark++; if (l > 251) light++;
    }
    const n = g.length, mean = sum / n, B = 12, blocks = [];
    for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) {
      const x0 = Math.max(1, Math.floor(bx * w / B)), x1 = Math.min(w - 1, Math.floor((bx + 1) * w / B)), y0 = Math.max(1, Math.floor(by * h / B)), y1 = Math.min(h - 1, Math.floor((by + 1) * h / B));
      let s = 0, s2 = 0, c = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const q = y * w + x, v = 4 * g[q] - g[q - 1] - g[q + 1] - g[q - w] - g[q + w]; s += v; s2 += v * v; c++; }
      if (c > 8) blocks.push(s2 / c - (s / c) * (s / c));
    }
    blocks.sort((a, b) => a - b);
    return { sharpness: blocks.length ? blocks[Math.floor(blocks.length * 0.9)] : 0, brightness: mean, contrast: Math.sqrt(Math.max(0, sq / n - mean * mean)), dark: dark / n, light: light / n };
  }

  if (typeof document === 'undefined' && typeof root.postMessage === 'function' && typeof root.importScripts === 'function') {
    root.onmessage = (e) => {
      const { id, op, data, w, h, o } = e.data;
      try {
        if (op === 'metrics') return root.postMessage({ id, value: metrics(data, w, h) });
        let out = data;
        if (op === 'adjust') adjust(data, w, h, o); else out = sharpen(data, w, h, o);
        root.postMessage({ id, value: out }, [out.buffer]);
      } catch (err) { root.postMessage({ id, error: err.message }); }
    };
  }
  root.CPPixels = { adjust, sharpen, metrics };
})(typeof window !== 'undefined' ? window : globalThis);
