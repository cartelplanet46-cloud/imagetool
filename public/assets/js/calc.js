/* Cartel Planet Image Tools — calculator maths. Pure functions, no DOM.
 * window.CPCalc in the browser; also loaded by the unit tests in Node.
 */
(function (root) {
  'use strict';
  const PER_INCH = { in: 1, cm: 2.54, mm: 25.4 };
  const toInches = (v, unit) => v / PER_INCH[unit];
  const fromInches = (v, unit) => v * PER_INCH[unit];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const pos = (...n) => n.every((x) => Number.isFinite(x) && x > 0);

  const COMMON_RATIOS = [
    ['1:1', 1, 'Square: Instagram post, profile picture'], ['5:4', 5 / 4, 'Large prints, 8×10 in landscape'], ['4:3', 4 / 3, 'Phone and compact cameras'], ['3:2', 3 / 2, 'DSLR and mirrorless cameras, 4×6 in prints'],
    ['16:10', 1.6, 'Laptop screens'], ['16:9', 16 / 9, 'YouTube, TV and Full HD'], ['1.91:1', 1.91, 'Link previews on Facebook and LinkedIn'], ['2:1', 2, 'Wide banners'], ['21:9', 21 / 9, 'Ultra-wide and cinema'], ['3:1', 3, 'X (Twitter) header'], ['4:1', 4, 'LinkedIn profile banner'],
    ['4:5', 4 / 5, 'Instagram portrait post'], ['3:4', 3 / 4, 'Phone photos in portrait, Instagram grid'], ['2:3', 2 / 3, 'Pinterest pin, 4×6 in portrait'], ['7:9', 7 / 9, 'Passport photo 35×45 mm'], ['1:√2', 1 / Math.SQRT2, 'A4, A3 and A5 paper'], ['√2:1', Math.SQRT2, 'A4, A3 and A5 paper, landscape'], ['9:16', 9 / 16, 'Stories, Reels and Shorts'],
  ];
  // Exact ratio in lowest terms plus the nearest well-known ratio (within 1.5%).
  function ratio(w, h) {
    if (!pos(w, h)) return null;
    // Whole numbers give an exact ratio; decimals are scaled up first (2.5 × 4 becomes 5:8).
    let a = w, b = h, k = 0;
    while ((a % 1 || b % 1) && k++ < 4) { a = +(a * 10).toFixed(6); b = +(b * 10).toFixed(6); }
    a = Math.round(a); b = Math.round(b);
    const g = gcd(a, b) || 1, dec = w / h;
    let best = null;
    for (const [name, v, use] of COMMON_RATIOS) { const off = Math.abs(dec / v - 1); if (off < 0.015 && (!best || off < best.off)) best = { name, off, use, value: v }; }
    return { w: a / g, h: b / g, text: a / g + ':' + b / g, decimal: dec, nearest: best, exactCommon: !!best && best.off < 1e-9, orientation: a === b ? 'Square' : a > b ? 'Landscape' : 'Portrait' };
  }
  const missingSide = (rw, rh, known, isWidth) => (pos(rw, rh, known) ? (isWidth ? known * rh / rw : known * rw / rh) : null);

  const ppi = (w, h, diag) => (pos(w, h, diag) ? Math.hypot(w, h) / diag : null);
  const printSize = (wpx, hpx, dpi) => (pos(wpx, hpx, dpi) ? { w: wpx / dpi, h: hpx / dpi } : null); // inches
  const pixelsFor = (wIn, hIn, dpi) => (pos(wIn, hIn, dpi) ? { w: Math.ceil(wIn * dpi - 1e-6), h: Math.ceil(hIn * dpi - 1e-6) } : null);
  const dpiFor = (wpx, hpx, wIn, hIn) => (pos(wpx, hpx, wIn, hIn) ? { x: wpx / wIn, y: hpx / hIn, min: Math.min(wpx / wIn, hpx / hIn) } : null);

  // Effective DPI when the picture is cropped to fill the paper, whichever way round fits better.
  function dpiOnPaper(wpx, hpx, wIn, hIn) {
    if ((wpx > hpx) !== (wIn > hIn)) [wIn, hIn] = [hIn, wIn];
    return Math.min(wpx / wIn, hpx / hIn);
  }
  // Guidance, not a guarantee: printer, paper, focus and viewing distance matter too.
  function printGrade(dpi) {
    if (dpi >= 299.5) return { key: 'good', label: 'Enough pixels for close viewing', note: 'Photo prints, brochures and books are usually prepared at 300 DPI.' };
    if (dpi >= 199.5) return { key: 'good', label: 'Usually fine for photo prints', note: 'Most people do not notice the difference from 300 DPI at arm’s length.' };
    if (dpi >= 149.5) return { key: 'ok', label: 'Fine from a little further away', note: 'Suits posters and wall prints. Fine text may look soft up close.' };
    if (dpi >= 99.5) return { key: 'warn', label: 'Soft up close', note: 'Works for large posters seen from about a metre or more.' };
    return { key: 'bad', label: 'Likely to look blocky', note: 'Fewer pixels than most prints need. Choose a smaller print or a larger image.' };
  }
  const PAPER = [
    ['4x6', '4×6 in (10×15 cm)', 4, 6], ['5x7', '5×7 in (13×18 cm)', 5, 7], ['8x10', '8×10 in (20×25 cm)', 8, 10], ['a5', 'A5 (148×210 mm)', 148 / 25.4, 210 / 25.4],
    ['a4', 'A4 (210×297 mm)', 210 / 25.4, 297 / 25.4], ['a3', 'A3 (297×420 mm)', 297 / 25.4, 420 / 25.4], ['passport', 'Passport photo (35×45 mm)', 35 / 25.4, 45 / 25.4],
  ];
  const RESOLUTIONS = [
    ['HD 720p', 1280, 720], ['Full HD 1080p', 1920, 1080], ['QHD 1440p', 2560, 1440], ['4K UHD', 3840, 2160], ['5K', 5120, 2880], ['8K UHD', 7680, 4320],
  ];
  root.CPCalc = { PER_INCH, toInches, fromInches, gcd, ratio, missingSide, ppi, printSize, pixelsFor, dpiFor, dpiOnPaper, printGrade, PAPER, RESOLUTIONS, COMMON_RATIOS };
})(typeof window !== 'undefined' ? window : globalThis);
