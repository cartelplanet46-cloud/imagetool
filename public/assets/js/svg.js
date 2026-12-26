/* Cartel Planet Image Tools — SVG cleaner. window.CPSvg
 * 1. Removes scripts and links to outside files (always).
 * 2. Removes editor leftovers, comments and spare whitespace, and shortens numbers.
 * 3. Draws both versions and compares them, and backs off if anything visible changed.
 * Titles, descriptions, ARIA attributes, ids, classes, styles and animations are kept.
 */
(function () {
  'use strict';
  const SVG = 'http://www.w3.org/2000/svg', XLINK = 'http://www.w3.org/1999/xlink', XMLNS = 'http://www.w3.org/2000/xmlns/', XHTML = 'http://www.w3.org/1999/xhtml';
  const EDITOR_NS = /inkscape|sodipodi|ns\.adobe\.com|bohemiancoding|figma|serif\.com|vectornator|creativecommons|purl\.org|22-rdf-syntax|sketchtool|coreldraw|svg-edit|openswatchbook|boxy-svg/i;
  const UNSAFE_EL = /^(script|iframe|object|embed|link|meta|base|form|handler|listener)$/i;
  const bytes = (s) => new Blob([s]).size;

  function parse(text) {
    const doc = new DOMParser().parseFromString(text.replace(/^\uFEFF/, '').trimStart(), 'image/svg+xml');
    if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.localName !== 'svg') throw new Error('This SVG is damaged or is not valid SVG code.');
    return doc;
  }

  /* ---------- safety ---------- */
  const safeRef = (v) => /^\s*(#|data:(image|font|application\/(x-)?font)[/\w.+-]*[;,])/i.test(v) || !v.trim();
  function safeCss(css, count) {
    // Decode CSS escapes first so "\75rl(" cannot hide a link.
    const plain = css.replace(/\\([0-9a-f]{1,6})\s?/gi, (m, h) => { const n = parseInt(h, 16); return n >= 32 && n < 127 ? String.fromCharCode(n) : m; });
    const src = /url\s*\(|@import|expression|javascript:|image-set|image\s*\(/i.test(plain) ? plain : css;
    return src
      .replace(/@import[^;]*(;|$)/gi, () => { count.external++; return ''; })
      .replace(/url\(\s*(['"]?)([^)]*?)\1\s*\)/gi, (m, q, u) => { if (safeRef(u)) return m; count.external++; return 'none'; })
      .replace(/(?:-webkit-)?image-set\([^)]*\)/gi, () => { count.external++; return 'none'; })
      .replace(/expression\s*\(|javascript\s*:/gi, () => { count.scripts++; return ''; });
  }
  function sanitize(doc) {
    const count = { scripts: 0, external: 0 };
    for (const n of Array.from(doc.childNodes)) if (n.nodeType === 7) { n.remove(); count.external++; } // <?xml-stylesheet?>
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      if (UNSAFE_EL.test(el.localName)) { el.remove(); count.scripts++; continue; }
      for (const a of Array.from(el.attributes)) {
        const name = a.localName.toLowerCase();
        if (/^on/.test(name)) { el.removeAttributeNode(a); count.scripts++; continue; }
        if (name === 'href' || name === 'src' || name === 'srcset' || name === 'data' || name === 'action' || name === 'poster' || name === 'background') {
          const v = a.value.replace(/[\u0000-\u0020]+/g, '');
          const link = el.localName === 'a' && name === 'href';
          if (link ? /^(javascript|data|vbscript):/i.test(v) : !safeRef(v)) { el.removeAttributeNode(a); if (/^(javascript|vbscript):/i.test(v)) count.scripts++; else count.external++; }
        } else if (/^(animate|set|animateTransform|animateMotion)$/i.test(el.localName) && /^(to|from|by|values)$/.test(name) && /(javascript|data|vbscript)\s*:/i.test(a.value)) { el.removeAttributeNode(a); count.scripts++; }
        else if (/url\s*\(|\\/i.test(a.value) || name === 'style') { const s = safeCss(a.value, count); if (s !== a.value) a.value = s; }
      }
      if (el.localName === 'style') { const s = safeCss(el.textContent, count); if (s !== el.textContent) el.textContent = s; }
    }
    return count;
  }

  /* ---------- number shortening ---------- */
  const fmt = (n, d) => { let s = (+n.toFixed(d)).toString(); if (s.includes('e')) s = n.toFixed(d); s = s.replace(/^(-?)0\./, '$1.'); return s === '-0' || s === '' ? '0' : s; };
  const NUM = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
  const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
  function shortPath(d, digits) {
    const out = [], re = /\s*,?\s*/y, num = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy, flag = /[01]/y;
    let p = 0;
    const skip = () => { re.lastIndex = p; re.exec(d); p = re.lastIndex; };
    skip();
    while (p < d.length) {
      const c = d[p], need = ARGS[c.toLowerCase()];
      if (need === undefined) return null; // not a path we fully understand: leave it alone
      p++; let s = c, prev = '', first = true;
      if (need === 0) { out.push(s); skip(); continue; }
      while (true) {
        skip();
        if (p >= d.length || /[a-z]/i.test(d[p])) { if (first) return null; break; }
        for (let i = 0; i < need; i++) {
          skip();
          const isFlag = c.toLowerCase() === 'a' && (i === 3 || i === 4), r = isFlag ? flag : num;
          r.lastIndex = p; const m = r.exec(d);
          if (!m) return null;
          p = r.lastIndex;
          const t = isFlag ? m[0] : fmt(parseFloat(m[0]), c.toLowerCase() === 'a' && i === 2 ? Math.max(digits, 2) : digits);
          s += prev === '' || t[0] === '-' || (t[0] === '.' && prev.includes('.')) ? t : ' ' + t;
          prev = t;
        }
        first = false;
      }
      out.push(s);
    }
    return out.join('');
  }
  const GEOM = new Set(['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'fx', 'fy', 'dx', 'dy', 'stroke-width', 'stroke-dashoffset', 'font-size']);
  const HEX = /^#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3$/i;

  function shorten(doc, digits, hasStyle) {
    for (const el of doc.querySelectorAll('*')) {
      if (el.namespaceURI !== SVG) continue;
      for (const a of Array.from(el.attributes)) {
        const n = a.name, v = a.value;
        if (n === 'd' && el.localName === 'path') { const s = shortPath(v, digits); if (s !== null && s.length < v.length) a.value = s; }
        else if (n === 'points') { const s = (v.match(NUM) || []).map((x) => fmt(parseFloat(x), digits)).join(' '); if (s.length < v.length) a.value = s; }
        else if (GEOM.has(n) && /^\s*[+-]?[\d.]+(px)?\s*$/.test(v) && !(el === doc.documentElement)) { const s = fmt(parseFloat(v), digits); if (s.length < v.length && s !== 'NaN') a.value = s; }
        else if (/[Tt]ransform$/.test(n)) { const s = v.replace(NUM, (x) => { const y = fmt(parseFloat(x), digits + 3); return y.length < x.length ? y : x; }).replace(/\s+/g, ' ').trim(); if (s.length < v.length) a.value = s; }
        else if (!hasStyle && /^(fill|stroke|stop-color|flood-color)$/.test(n) && HEX.test(v)) a.value = v.replace(HEX, '#$1$2$3');
      }
    }
  }

  /* ---------- cleaning ---------- */
  function clean(doc, digits) {
    const rootEl = doc.documentElement;
    const walker = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT);
    const kill = []; while (walker.nextNode()) kill.push(walker.currentNode);
    kill.forEach((n) => n.remove());
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      if (el === rootEl) continue;
      if ((el.namespaceURI === SVG && el.localName === 'metadata') || EDITOR_NS.test(el.namespaceURI || '')) el.remove();
    }
    const hasStyle = !!doc.querySelector('style');
    for (const el of Array.from(doc.querySelectorAll('*'))) {
      for (const a of Array.from(el.attributes)) if (a.namespaceURI && a.namespaceURI !== XMLNS && EDITOR_NS.test(a.namespaceURI)) el.removeAttributeNode(a);
      const st = el.getAttribute('style');
      if (st !== null && !/["']/.test(st)) { const s = st.split(';').map((x) => x.trim().replace(/\s*:\s*/, ':')).filter((x) => x && !/^-inkscape/.test(x)).join(';'); if (s) el.setAttribute('style', s); else el.removeAttribute('style'); }
      if (el.localName === 'style' && !/["'][^"'\n]*\s{2}/.test(el.textContent)) el.textContent = el.textContent.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim();
    }
    // Whitespace between shapes is not drawn. Whitespace inside text is, so it stays.
    const tw = doc.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT), ws = [];
    while (tw.nextNode()) if (!/\S/.test(tw.currentNode.data)) ws.push(tw.currentNode);
    ws.forEach((n) => { if (!n.parentElement.closest('text, foreignObject, title, desc, style')) n.remove(); });
    if (!hasStyle) {
      for (const g of Array.from(doc.querySelectorAll('g, defs')).reverse()) {
        if (g.attributes.length || g.namespaceURI !== SVG) continue;
        if (!g.childNodes.length) g.remove();
        else if (g.localName === 'g' && g.parentElement && g.parentElement.localName !== 'switch' && !Array.from(g.children).some((c) => /^(title|desc|animate|set)/.test(c.localName))) g.replaceWith(...g.childNodes);
      }
    }
    if (digits != null) shorten(doc, digits, hasStyle);
    const used = new Set();
    for (const el of doc.querySelectorAll('*')) { if (el.prefix) used.add(el.prefix); for (const a of el.attributes) if (a.prefix && a.namespaceURI !== XMLNS) used.add(a.prefix); }
    for (const el of doc.querySelectorAll('*')) for (const a of Array.from(el.attributes)) if (a.namespaceURI === XMLNS && a.prefix === 'xmlns' && !used.has(a.localName)) el.removeAttributeNode(a);
  }
  const serialize = (doc) => new XMLSerializer().serializeToString(doc.documentElement);

  /* ---------- drawing and comparing ---------- */
  function sizeOf(doc) {
    const r = doc.documentElement, vb = (r.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const num = (v) => (/^\s*[\d.]+(px)?\s*$/.test(v || '') ? parseFloat(v) : 0);
    const w = num(r.getAttribute('width')) || vb[2] || 300, h = num(r.getAttribute('height')) || vb[3] || 150;
    return { w, h };
  }
  // SVG shown through <img> can never run scripts or load outside files.
  function draw(text, max) {
    const doc = parse(text), { w, h } = sizeOf(doc), s = max / Math.max(w, h);
    const W = Math.max(1, Math.round(w * s)), H = Math.max(1, Math.round(h * s)), r = doc.documentElement;
    if (!r.getAttribute('viewBox')) r.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    r.setAttribute('width', W); r.setAttribute('height', H);
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(new Blob([serialize(doc)], { type: 'image/svg+xml' })), img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, W, H); URL.revokeObjectURL(url); res(c); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('This SVG could not be drawn.')); };
      img.src = url;
    });
  }
  // Share of pixels (0..1) that look different.
  function difference(a, b) {
    if (a.width !== b.width || a.height !== b.height) return 1;
    const x = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, y = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    let n = 0;
    for (let i = 0; i < x.length; i += 4) {
      const p = x[i + 3] / 255, q = y[i + 3] / 255;
      if (Math.abs(x[i + 3] - y[i + 3]) > 20 || Math.abs(x[i] * p - y[i] * q) > 20 || Math.abs(x[i + 1] * p - y[i + 1] * q) > 20 || Math.abs(x[i + 2] * p - y[i + 2] * q) > 20) n++;
    }
    return n / (x.length / 4);
  }

  async function optimize(text, opts) {
    if (text.length > 20e6) throw new Error('This SVG is over 20 MB, which is too large to clean safely.');
    const base = parse(text), removed = sanitize(base), safe = serialize(base);
    const unsafe = removed.scripts + removed.external > 0;
    const { w, h } = sizeOf(base), m = Math.max(w, h);
    const digits = (opts && opts.digits != null ? opts.digits : 3) + (m < 10 ? 2 : m < 100 ? 1 : 0);
    const before = await draw(safe, 512);
    let best = safe, diff = 0, level = 'safe';
    for (const d of [digits, digits + 2, null]) { // shorter numbers first, exact numbers as the fallback
      const doc = parse(safe); clean(doc, d);
      const out = serialize(doc);
      let x = 1; try { x = difference(before, await draw(out, 512)); } catch (e) { x = 1; }
      if (x <= 0.001) { best = out; diff = x; level = d === null ? 'exact' : 'short'; break; }
    }
    const original = bytes(text);
    if (bytes(best) >= original && !unsafe) best = text;
    return { text: best, safe, removed, diff, level, before: original, after: bytes(best), saved: Math.max(0, 1 - bytes(best) / original), unchanged: best === text };
  }

  window.CPSvg = { optimize, sanitize: (t) => { const d = parse(t), removed = sanitize(d); return { text: serialize(d), removed }; }, shortPath, draw, difference };
})();
