/* Cartel Planet Image Tools — file inspector.
 * Reads image headers and metadata straight from the bytes (no decoding), and edits DPI without touching pixels.
 * Works in the browser (window.CPMeta) and in Node for unit tests.
 */
(function (root) {
  'use strict';

  const str = (b, o, n) => { let s = ''; for (let i = 0; i < n && o + i < b.length; i++) s += String.fromCharCode(b[o + i]); return s; };
  const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
  const utf8 = (b) => new TextDecoder('utf-8').decode(b);
  const round = (n, d) => { const f = Math.pow(10, d == null ? 2 : d); return Math.round(n * f) / f; };

  /* ---------- format detection from the first bytes, never from the file name ---------- */
  function sniff(b) {
    if (b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
    if (b[0] === 0x89 && str(b, 1, 3) === 'PNG') return 'png';
    if (str(b, 0, 3) === 'GIF') return 'gif';
    if (str(b, 0, 4) === 'RIFF' && str(b, 8, 4) === 'WEBP') return 'webp';
    if (str(b, 0, 2) === 'BM') return 'bmp';
    if (b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0) return 'ico';
    if ((str(b, 0, 2) === 'II' && b[2] === 42) || (str(b, 0, 2) === 'MM' && b[3] === 42)) return 'tiff';
    if (str(b, 4, 4) === 'ftyp') {
      const brands = str(b, 8, Math.min(60, view(b).getUint32(0) - 8));
      if (/avif|avis/.test(brands)) return 'avif';
      if (/heic|heix|hevc|heim|heis|mif1|msf1/.test(brands)) return 'heic';
      return null;
    }
    if (/<svg[\s>]/i.test(utf8(b.subarray(0, 4096))) || (/^\s*(\uFEFF)?<(\?xml|!--|!DOCTYPE)/i.test(utf8(b.subarray(0, 200))) && /<svg[\s>]/i.test(utf8(b.subarray(0, 200000))))) return 'svg';
    return null;
  }
  const LABEL = { jpg: 'JPEG', png: 'PNG', gif: 'GIF', webp: 'WebP', bmp: 'BMP', ico: 'ICO', tiff: 'TIFF', avif: 'AVIF', heic: 'HEIC', svg: 'SVG' };
  const EXT_OK = { jpg: ['jpg', 'jpeg', 'jfif', 'jpe'], tiff: ['tif', 'tiff', 'dng', 'nef', 'cr2', 'arw', 'pef', 'srw', 'orf', 'rw2'], heic: ['heic', 'heif', 'hif'], ico: ['ico', 'cur'] };

  /* ---------- TIFF/EXIF tag reader ---------- */
  const TAGS = {
    ifd0: { 0x010E: 'Description', 0x010F: 'Camera make', 0x0110: 'Camera model', 0x0112: 'Orientation', 0x011A: 'X resolution', 0x011B: 'Y resolution', 0x0128: 'Resolution unit', 0x0131: 'Software', 0x0132: 'Modified', 0x013B: 'Artist', 0x8298: 'Copyright' },
    exif: {
      0x829A: 'Exposure time', 0x829D: 'F-number', 0x8822: 'Exposure program', 0x8827: 'ISO', 0x9003: 'Date taken', 0x9004: 'Date digitised', 0x9010: 'Time zone',
      0x9204: 'Exposure compensation', 0x9207: 'Metering mode', 0x9209: 'Flash', 0x920A: 'Focal length (mm)', 0xA001: 'Colour space', 0xA002: 'Pixel width', 0xA003: 'Pixel height',
      0xA402: 'Exposure mode', 0xA403: 'White balance', 0xA405: 'Focal length 35mm (mm)', 0xA430: 'Camera owner', 0xA431: 'Camera serial no.', 0xA433: 'Lens make', 0xA434: 'Lens', 0xA435: 'Lens serial no.',
    },
  };
  const ENUM = {
    'Orientation': { 1: 'Normal', 2: 'Mirrored', 3: 'Rotated 180°', 4: 'Flipped vertically', 5: 'Mirrored, rotated 270°', 6: 'Rotated 90° clockwise', 7: 'Mirrored, rotated 90°', 8: 'Rotated 270° clockwise' },
    'Exposure program': { 1: 'Manual', 2: 'Program', 3: 'Aperture priority', 4: 'Shutter priority', 5: 'Creative', 6: 'Action', 7: 'Portrait', 8: 'Landscape' },
    'Metering mode': { 1: 'Average', 2: 'Centre-weighted', 3: 'Spot', 4: 'Multi-spot', 5: 'Pattern', 6: 'Partial' },
    'Colour space': { 1: 'sRGB', 2: 'Adobe RGB', 65535: 'Uncalibrated' },
    'Exposure mode': { 0: 'Auto', 1: 'Manual', 2: 'Auto bracket' },
    'White balance': { 0: 'Auto', 1: 'Manual' },
  };
  const SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

  // Walks a TIFF block that starts at byte t. cb(group, tag, value, entryOffset, valueOffset, type)
  function walkTiff(b, t, cb) {
    const v = view(b), le = v.getUint16(t) === 0x4949;
    const u16 = (o) => v.getUint16(t + o, le), u32 = (o) => v.getUint32(t + o, le), i32 = (o) => v.getInt32(t + o, le);
    const value = (e) => {
      const type = u16(e + 2), cnt = u32(e + 4), sz = (SIZES[type] || 0) * cnt;
      const off = sz > 4 ? u32(e + 8) : e + 8;
      if (!sz || t + off + sz > b.length) return { val: cnt === 0 ? '' : null, off, type };
      let val = null;
      if (type === 2) val = utf8(b.subarray(t + off, t + off + cnt)).replace(/\0[\s\S]*$/, '').trim();
      else if (type === 1 || type === 7) val = cnt === 1 ? b[t + off] : Array.from(b.subarray(t + off, t + off + Math.min(cnt, 64)));
      else {
        const n = Math.min(cnt, 64), r = [];
        for (let i = 0; i < n; i++) {
          if (type === 3) r.push(u16(off + i * 2)); else if (type === 4) r.push(u32(off + i * 4)); else if (type === 9) r.push(i32(off + i * 4));
          else if (type === 5) { const d = u32(off + i * 8 + 4); r.push(d ? u32(off + i * 8) / d : 0); }
          else if (type === 10) { const d = i32(off + i * 8 + 4); r.push(d ? i32(off + i * 8) / d : 0); }
        }
        val = n === 1 ? r[0] : r;
      }
      return { val, off, type };
    };
    const seen = new Set();
    const ifd = (o, group) => {
      if (!o || seen.has(o) || t + o + 2 > b.length) return;
      seen.add(o);
      const n = u16(o);
      for (let i = 0; i < n; i++) {
        const e = o + 2 + i * 12;
        if (t + e + 12 > b.length) return;
        const tag = u16(e), x = value(e);
        if (group === 'ifd0' && tag === 0x8769) ifd(u32(e + 8), 'exif');
        else if (group === 'ifd0' && tag === 0x8825) ifd(u32(e + 8), 'gps');
        else cb(group, tag, x.val, t + e, t + x.off, x.type, le);
      }
    };
    ifd(u32(4), 'ifd0');
  }

  function readTiffTags(b, t, out) {
    const g = {};
    try {
      walkTiff(b, t, (group, tag, val) => {
        if (group === 'gps') { g[tag] = val; return; }
        const name = TAGS[group][tag];
        if (!name) { if (group === 'ifd0') out.raw[tag] = val; return; }
        if (tag === 0x0112) out.orientation = val || 1;
        if (ENUM[name]) val = ENUM[name][val] || val;
        if (name === 'Flash' && typeof val === 'number') val = val & 1 ? 'Fired' : 'Did not fire';
        if (name === 'Exposure time' && val > 0 && val < 1) val = '1/' + Math.round(1 / val) + ' s';
        else if (name === 'Exposure time' && typeof val === 'number') val = round(val, 1) + ' s';
        if (/F-number|Focal length|compensation/.test(name) && typeof val === 'number') val = round(val, 1);
        out.fields[name] = val;
      });
    } catch (e) { out.damaged = true; }
    out.hasExif = true;
    if (Array.isArray(g[2]) && Array.isArray(g[4])) {
      const dms = (a) => a[0] + (a[1] || 0) / 60 + (a[2] || 0) / 3600;
      let lat = dms(g[2]), lon = dms(g[4]);
      if (g[1] === 'S') lat = -lat;
      if (g[3] === 'W') lon = -lon;
      if ((lat || lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        out.gps = { lat: round(lat, 6), lon: round(lon, 6) };
        if (typeof g[6] === 'number') out.gps.altitude = round(g[5] === 1 ? -g[6] : g[6], 1);
        if (g[29]) out.gps.date = g[29];
      }
    }
    const unit = out.fields['Resolution unit'], x = out.fields['X resolution'], y = out.fields['Y resolution'];
    if (x > 0) { // unit 1 means "no unit", 3 is centimetres, inches otherwise
      if (unit !== 1) out.exifDpi = { x: unit === 3 ? x * 2.54 : x, y: (unit === 3 ? 2.54 : 1) * (y > 0 ? y : x) };
      out.fields['X resolution'] = round(x); if (y > 0) out.fields['Y resolution'] = round(y);
    }
    if (unit != null) out.fields['Resolution unit'] = { 1: 'None', 2: 'Inches', 3: 'Centimetres' }[unit] || unit;
  }

  function readXmp(text, out) {
    out.hasXmp = true;
    const pick = (name, label) => {
      const m = text.match(new RegExp(name + '="([^"]*)"')) || text.match(new RegExp('<' + name + '[^>]*>(?:\\s*<rdf:(?:Alt|Seq|Bag)>\\s*<rdf:li[^>]*>)?\\s*([^<]*)'));
      if (m) out.xmp[label] = m[1].trim().slice(0, 300);
    };
    [['xmp:CreatorTool', 'Creator tool'], ['dc:creator', 'Creator'], ['dc:rights', 'Rights'], ['dc:title', 'Title'], ['dc:description', 'Description'], ['xmp:CreateDate', 'Created'], ['xmp:ModifyDate', 'Modified'], ['xmp:Rating', 'Rating'], ['photoshop:Credit', 'Credit'], ['Iptc4xmpExt:DigitalSourceType', 'Digital source type']].forEach((a) => pick(a[0], a[1]));
  }
  function readIptc(b, out) { // Photoshop resource 0x0404 inside APP13
    const names = { 5: 'Title', 25: 'Keywords', 55: 'Created', 80: 'Byline', 90: 'City', 101: 'Country', 105: 'Headline', 110: 'Credit', 116: 'Copyright', 120: 'Caption' };
    for (let p = 0; p < b.length - 5; p++) {
      if (b[p] !== 0x1C || b[p + 1] !== 2) continue;
      const len = (b[p + 3] << 8) | b[p + 4], n = names[b[p + 2]];
      if (p + 5 + len > b.length) break;
      out.hasIptc = true;
      if (n) { const s = utf8(b.subarray(p + 5, p + 5 + len)); out.iptc[n] = out.iptc[n] ? out.iptc[n] + ', ' + s : s; }
      p += 4 + len;
    }
  }
  function iccName(b) { // profile description tag
    try {
      const v = view(b), space = str(b, 16, 4).trim(), n = v.getUint32(128);
      let name = '';
      for (let i = 0; i < Math.min(n, 100); i++) {
        const e = 132 + i * 12;
        if (str(b, e, 4) !== 'desc') continue;
        const o = v.getUint32(e + 4), type = str(b, o, 4);
        if (type === 'desc') name = str(b, o + 12, Math.min(100, v.getUint32(o + 8))).replace(/\0/g, '');
        else if (type === 'mluc') { const l = v.getUint32(o + 20), q = o + v.getUint32(o + 24); for (let k = 0; k < Math.min(l, 200); k += 2) name += String.fromCharCode(v.getUint16(q + k)); }
      }
      return { name: name.trim() || space, space };
    } catch (e) { return null; }
  }

  /* ---------- per-format parsers ---------- */
  const SOF = [0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF];
  function jpegSegments(b, cb) { // cb(marker, start, payloadStart, payloadLength) for every segment before the scan
    const v = view(b);
    let p = 2;
    while (p < b.length - 3) {
      if (b[p] !== 0xFF) return p;
      const m = b[p + 1];
      if (m === 0xFF) { p++; continue; }
      if (m === 0xDA || m === 0xD9) return p;
      const l = v.getUint16(p + 2);
      if (l < 2 || p + 2 + l > b.length) return p;
      if (cb(m, p, p + 4, l - 2) === false) return p;
      p += 2 + l;
    }
    return p;
  }
  const JPEG_LUMA_SUM = 3688; // sum of the standard luminance table (Annex K), used to estimate the quality setting
  function parseJpeg(b, out) {
    const v = view(b);
    let adobe = null, comps = 0, icc = null, sum = 0;
    jpegSegments(b, (m, s, p, l) => {
      if (SOF.includes(m)) {
        out.bitDepth = b[p]; out.height = v.getUint16(p + 1); out.width = v.getUint16(p + 3); comps = b[p + 5];
        out.progressive = m === 0xC2 || m === 0xCA;
        if (comps === 3) { const h = b[p + 7] >> 4, w = b[p + 7] & 15, ch = b[p + 10] >> 4, cw = b[p + 10] & 15; out.subsampling = h === ch && w === cw ? '4:4:4' : h === 2 * ch && w === 2 * cw ? '4:2:0' : h === 2 * ch ? '4:2:2' : null; }
      } else if (m === 0xE0 && str(b, p, 4) === 'JFIF') {
        const u = b[p + 7], x = v.getUint16(p + 8), y = v.getUint16(p + 10);
        if ((u === 1 || u === 2) && x) out.jfifDpi = { x: u === 2 ? x * 2.54 : x, y: u === 2 ? y * 2.54 : y };
      } else if (m === 0xE1 && str(b, p, 4) === 'Exif') readTiffTags(b, p + 6, out);
      else if (m === 0xE1 && str(b, p, 20) === 'http://ns.adobe.com/') { out.hasXmp = true; readXmp(utf8(b.subarray(p + 29, p + l)), out); }
      else if (m === 0xE2 && str(b, p, 11) === 'ICC_PROFILE' && !icc) icc = iccName(b.subarray(p + 14, p + l));
      else if (m === 0xED) readIptc(b.subarray(p, p + l), out);
      else if (m === 0xEE && str(b, p, 5) === 'Adobe') adobe = b[p + 11];
      else if (m === 0xFE) { out.text.Comment = utf8(b.subarray(p, p + l)).replace(/\0/g, '').slice(0, 300); }
      else if (m === 0xDB) { // quantisation tables
        for (let q = p; q < p + l;) { const wide = b[q] >> 4, id = b[q] & 15; q++; for (let i = 0; i < 64; i++) { const x = wide ? v.getUint16(q) : b[q]; q += wide ? 2 : 1; if (id === 0) sum += x; } }
      }
    });
    out.model = comps === 1 ? 'Greyscale' : comps === 4 ? 'CMYK' : comps === 3 ? (adobe === 0 ? 'RGB' : 'YCbCr') : null;
    out.channels = comps || null;
    out.alpha = false;
    if (sum) {
      const s = (sum / JPEG_LUMA_SUM) * 100;
      out.jpegQuality = Math.max(1, Math.min(100, Math.round(s <= 100 ? (200 - s) / 2 : 5000 / s)));
    }
    setSpace(out, icc);
    if (out.jfifDpi) { out.dpi = out.jfifDpi; out.dpiSource = 'JFIF header'; }
    else if (out.exifDpi) { out.dpi = out.exifDpi; out.dpiSource = 'EXIF'; }
    if (out.jfifDpi && out.exifDpi && (Math.abs(out.jfifDpi.x - out.exifDpi.x) > 1 || Math.abs(out.jfifDpi.y - out.exifDpi.y) > 1)) {
      out.notes.push('The file stores two DPI values: ' + round(out.jfifDpi.x) + ' in the JFIF header and ' + round(out.exifDpi.x) + ' in EXIF. Programs may show either one.');
    }
  }
  function setSpace(out, icc) {
    if (icc) { out.colorSpace = icc.name; out.icc = icc.name; if (icc.space === 'GRAY') out.model = 'Greyscale'; }
    else if (/sRGB|Adobe RGB/.test(out.fields['Colour space'] || '')) out.colorSpace = out.fields['Colour space'];
  }

  function pngChunks(b, cb) {
    const v = view(b);
    let p = 8;
    while (p + 12 <= b.length) {
      const l = v.getUint32(p), t = str(b, p + 4, 4);
      if (p + 12 + l > b.length) return p;
      if (cb(t, p, p + 8, l) === false) return p;
      p += 12 + l;
    }
    return p;
  }
  function parsePng(b, out) {
    const v = view(b);
    pngChunks(b, (t, s, p, l) => {
      if (t === 'IHDR') {
        out.width = v.getUint32(p); out.height = v.getUint32(p + 4); out.bitDepth = b[p + 8];
        const ct = b[p + 9];
        out.model = { 0: 'Greyscale', 2: 'RGB', 3: 'Indexed colour', 4: 'Greyscale', 6: 'RGB' }[ct]; out.alpha = ct === 4 || ct === 6;
        out.channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct]; out.progressive = b[p + 12] === 1;
      } else if (t === 'tRNS') out.alpha = true;
      else if (t === 'pHYs') { if (b[p + 8] === 1 && v.getUint32(p)) { out.dpi = { x: v.getUint32(p) * 0.0254, y: v.getUint32(p + 4) * 0.0254 }; out.dpiSource = 'PNG pHYs chunk'; } }
      else if (t === 'sRGB') out.colorSpace = 'sRGB';
      else if (t === 'iCCP') { const n = str(b, p, Math.min(80, l)).split('\0')[0]; out.colorSpace = out.icc = n || 'ICC profile'; }
      else if (t === 'acTL') { out.animated = true; out.frames = v.getUint32(p); }
      else if (t === 'tEXt') { const a = new TextDecoder('latin1').decode(b.subarray(p, p + l)).split('\0'); if (a[0]) out.text[a[0]] = (a[1] || '').slice(0, 300); }
      else if (t === 'iTXt') {
        const z = b.subarray(p, p + l), i = z.indexOf(0), key = str(z, 0, i), compressed = z[i + 1];
        const j = z.indexOf(0, z.indexOf(0, i + 3) + 1), txt = compressed ? '(compressed text)' : utf8(z.subarray(j + 1));
        if (key === 'XML:com.adobe.xmp') { out.hasXmp = true; if (!compressed) readXmp(txt, out); } else out.text[key] = txt.slice(0, 300);
      } else if (t === 'zTXt') out.text[str(b, p, Math.min(80, l)).split('\0')[0]] = '(compressed text)';
      else if (t === 'tIME') out.text['Last modified'] = v.getUint16(p) + '-' + [2, 3].map((i) => String(b[p + i]).padStart(2, '0')).join('-') + ' ' + [4, 5, 6].map((i) => String(b[p + i]).padStart(2, '0')).join(':');
      else if (t === 'eXIf') readTiffTags(b, p, out);
    });
    if (!out.dpi && out.exifDpi) { out.dpi = out.exifDpi; out.dpiSource = 'EXIF'; }
  }

  function parseGif(b, out) {
    const v = view(b);
    out.width = v.getUint16(6, true); out.height = v.getUint16(8, true);
    out.model = 'Indexed colour'; out.bitDepth = 8; out.channels = 1; out.alpha = false;
    let p = 13 + (b[10] & 0x80 ? 3 * (2 << (b[10] & 7)) : 0), frames = 0;
    const skip = () => { while (p < b.length && b[p]) p += b[p] + 1; p++; };
    while (p < b.length && b[p] !== 0x3B) {
      if (b[p] === 0x21) { if (b[p + 1] === 0xF9 && (b[p + 3] & 1)) out.alpha = true; p += 2; skip(); }
      else if (b[p] === 0x2C) { frames++; const f = b[p + 9]; p += 10 + (f & 0x80 ? 3 * (2 << (f & 7)) : 0) + 1; skip(); }
      else break;
    }
    out.frames = frames; out.animated = frames > 1;
  }
  function parseBmp(b, out) {
    const v = view(b), hs = v.getUint32(14, true);
    if (hs === 12) { out.width = v.getUint16(18, true); out.height = v.getUint16(20, true); out.bpp = v.getUint16(24, true); }
    else {
      out.width = Math.abs(v.getInt32(18, true)); out.height = Math.abs(v.getInt32(22, true)); out.bpp = v.getUint16(28, true);
      const x = v.getInt32(38, true), y = v.getInt32(42, true);
      if (x > 0 && y > 0) { out.dpi = { x: x * 0.0254, y: y * 0.0254 }; out.dpiSource = 'BMP header'; }
    }
    out.model = out.bpp <= 8 ? 'Indexed colour' : 'RGB'; out.bitDepth = out.bpp <= 8 ? out.bpp : 8; out.alpha = out.bpp === 32;
  }
  function parseWebp(b, out) {
    const v = view(b);
    let p = 12;
    out.bitDepth = 8; out.model = 'RGB'; out.alpha = false;
    let frames = 0;
    while (p + 8 <= b.length) {
      const t = str(b, p, 4), l = v.getUint32(p + 4, true), q = p + 8;
      if (t === 'VP8X') { out.alpha = !!(b[q] & 0x10); out.animated = !!(b[q] & 2); out.width = 1 + (b[q + 4] | (b[q + 5] << 8) | (b[q + 6] << 16)); out.height = 1 + (b[q + 7] | (b[q + 8] << 8) | (b[q + 9] << 16)); }
      else if (t === 'VP8 ') { out.compression = 'Lossy'; if (!out.width) { out.width = v.getUint16(q + 6, true) & 0x3FFF; out.height = v.getUint16(q + 8, true) & 0x3FFF; } }
      else if (t === 'VP8L') { out.compression = 'Lossless'; const n = v.getUint32(q + 1, true); if (!out.width) { out.width = 1 + (n & 0x3FFF); out.height = 1 + ((n >> 14) & 0x3FFF); } if ((n >>> 28) & 1) out.alpha = true; }
      else if (t === 'ANMF') frames++;
      else if (t === 'ICCP') setSpace(out, iccName(b.subarray(q, q + l)));
      else if (t === 'EXIF') readTiffTags(b, str(b, q, 4) === 'Exif' ? q + 6 : q, out);
      else if (t === 'XMP ') readXmp(utf8(b.subarray(q, q + l)), out);
      p = q + l + (l & 1);
    }
    if (frames) out.frames = frames;
    if (out.exifDpi) { out.dpi = out.exifDpi; out.dpiSource = 'EXIF'; }
  }
  function parseTiffFile(b, out) {
    readTiffTags(b, 0, out);
    out.hasExif = Object.keys(out.fields).some((k) => !/resolution|Orientation|Software/i.test(k)) || !!out.gps;
    const r = out.raw, one = (x) => (Array.isArray(x) ? x[0] : x);
    out.width = one(r[0x100]); out.height = one(r[0x101]); out.bitDepth = one(r[0x102]) || 1; out.channels = one(r[0x115]) || 1;
    out.model = { 0: 'Greyscale', 1: 'Greyscale', 2: 'RGB', 3: 'Indexed colour', 5: 'CMYK', 6: 'YCbCr', 8: 'Lab' }[one(r[0x106])] || null;
    out.compression = { 1: 'None', 5: 'LZW', 7: 'JPEG', 8: 'Deflate', 32773: 'PackBits', 32946: 'Deflate' }[one(r[0x103])] || null;
    if (r[0x152] != null) out.alpha = true;
    if (out.exifDpi) { out.dpi = out.exifDpi; out.dpiSource = 'TIFF tags'; }
  }
  function parseIco(b, out) {
    const v = view(b), n = v.getUint16(4, true), sizes = [];
    for (let i = 0; i < n && 6 + i * 16 + 16 <= b.length; i++) sizes.push([b[6 + i * 16] || 256, b[7 + i * 16] || 256, v.getUint16(12 + i * 16, true)]);
    sizes.sort((x, y) => y[0] - x[0]);
    if (sizes[0]) { out.width = sizes[0][0]; out.height = sizes[0][1]; out.bpp = sizes[0][2]; }
    out.notes.push('Contains ' + n + ' icon size' + (n === 1 ? '' : 's') + ': ' + sizes.map((s) => s[0] + '×' + s[1]).join(', ') + '.');
    out.model = 'RGB'; out.bitDepth = 8; out.alpha = true;
  }
  function parseIsobmff(b, out) { // AVIF and HEIC
    const v = view(b);
    const boxes = (s, e, cb) => {
      while (s + 8 <= e) {
        let l = v.getUint32(s), h = 8;
        const t = str(b, s + 4, 4);
        if (l === 1) { l = v.getUint32(s + 8) * 4294967296 + v.getUint32(s + 12); h = 16; } else if (l === 0) l = e - s;
        if (l < h || s + l > e) return;
        cb(t, s + h, s + l);
        s += l;
      }
    };
    const items = {}, locs = {};
    const n = (o, s) => (s === 0 ? 0 : s === 2 ? v.getUint16(o) : s === 4 ? v.getUint32(o) : s === 8 ? v.getUint32(o) * 4294967296 + v.getUint32(o + 4) : 0);
    boxes(0, b.length, (t, s, e) => {
      if (t !== 'meta') return;
      boxes(s + 4, e, (t2, s2, e2) => {
        if (t2 === 'iprp') boxes(s2, e2, (t3, s3, e3) => {
          if (t3 !== 'ipco') return;
          boxes(s3, e3, (t4, s4, e4) => {
            if (t4 === 'ispe') { const w = v.getUint32(s4 + 4), h = v.getUint32(s4 + 8); if (!out.width || w * h > out.width * out.height) { out.width = w; out.height = h; } }
            else if (t4 === 'pixi' && !out.bitDepth) out.bitDepth = b[s4 + 5];
            else if (t4 === 'irot') out.irot = b[s4] & 3;
            else if (t4 === 'auxC' && /alpha/.test(str(b, s4 + 4, e4 - s4 - 4))) out.alpha = true;
            else if (t4 === 'colr') {
              const ct = str(b, s4, 4);
              if (ct === 'nclx') { if (!out.icc) out.colorSpace = { 1: 'sRGB / BT.709', 9: 'BT.2020', 12: 'Display P3' }[v.getUint16(s4 + 4)] || out.colorSpace; }
              else setSpace(out, iccName(b.subarray(s4 + 4, e4)));
            }
          });
        });
        else if (t2 === 'iinf') { const ver = b[s2]; boxes(s2 + (ver ? 8 : 6), e2, (t3, s3) => { if (t3 !== 'infe') return; const iv = b[s3]; if (iv >= 2) { const w = iv === 3; items[w ? v.getUint32(s3 + 4) : v.getUint16(s3 + 4)] = str(b, s3 + (w ? 10 : 8), 4); } }); }
        else if (t2 === 'iloc') {
          const ver = b[s2], os = b[s2 + 4] >> 4, ls = b[s2 + 4] & 15, bs = b[s2 + 5] >> 4, is = ver ? b[s2 + 5] & 15 : 0;
          let p = s2 + 6, cnt = ver < 2 ? v.getUint16(p) : v.getUint32(p); p += ver < 2 ? 2 : 4;
          while (cnt-- > 0 && p < e2) {
            const id = ver < 2 ? v.getUint16(p) : v.getUint32(p); p += ver < 2 ? 2 : 4;
            const method = ver ? v.getUint16(p) & 15 : 0; if (ver) p += 2;
            p += 2; const base = n(p, bs); p += bs;
            let ec = v.getUint16(p); p += 2;
            while (ec-- > 0) { p += is; const o = n(p, os); p += os; const l = n(p, ls); p += ls; if (!locs[id]) locs[id] = { o: base + o, l, method }; }
          }
        }
      });
    });
    for (const id of Object.keys(items)) {
      const L = locs[id];
      if (!L || L.method !== 0 || L.o + L.l > b.length) continue;
      if (items[id] === 'Exif') { const t = L.o + 4 + v.getUint32(L.o); if (t + 8 < b.length) readTiffTags(b, t, out); }
      else if (items[id] === 'mime') readXmp(utf8(b.subarray(L.o, L.o + L.l)), out);
    }
    out.model = 'YCbCr'; if (out.alpha == null) out.alpha = false;
    out.orientation = 1; // the container's own rotation box is what viewers use, not EXIF
    if (out.irot % 2 === 1) [out.width, out.height] = [out.height, out.width];
    if (out.exifDpi) { out.dpi = out.exifDpi; out.dpiSource = 'EXIF'; }
  }
  function parseSvg(b, out) {
    const s = utf8(b), tag = (s.match(/<svg[\s\S]*?>/i) || [''])[0];
    const at = (n) => (tag.match(new RegExp('\\s' + n + '\\s*=\\s*["\']([^"\']*)["\']', 'i')) || [])[1];
    const vb = (at('viewBox') || '').trim().split(/[\s,]+/).map(Number);
    const len = (x) => { const m = /^\s*([\d.]+)\s*(px|pt|pc|mm|cm|in)?\s*$/.exec(x || ''); return m ? +m[1] * ({ pt: 96 / 72, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 }[m[2]] || 1) : null; };
    out.width = Math.round(len(at('width')) || vb[2] || 0) || null; out.height = Math.round(len(at('height')) || vb[3] || 0) || null;
    out.vector = true; out.notes.push('SVG is a vector image. It has no fixed pixels, bit depth or DPI and stays sharp at any size.');
    out.alpha = true;
    out.unsafe = /<script|\son[a-z]+\s*=|javascript:|(?:href|src)\s*=\s*["']\s*(?:https?:)?\/\/|url\(\s*["']?(?:https?:)?\/\/|@import/i.test(s.replace(/<a\s[^>]*>/gi, ''));
  }

  const PARSE = { jpg: parseJpeg, png: parsePng, gif: parseGif, bmp: parseBmp, webp: parseWebp, tiff: parseTiffFile, ico: parseIco, avif: parseIsobmff, heic: parseIsobmff, svg: parseSvg };

  // Everything we can say about a file from its bytes. Unknown values stay null.
  function inspect(bytes, name) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const out = {
      name: name || '', bytes: b.length, format: sniff(b), width: null, height: null, bitDepth: null, colorSpace: null, model: null, alpha: null, channels: null,
      dpi: null, dpiSource: null, orientation: 1, animated: false, frames: 1, fields: {}, xmp: {}, iptc: {}, text: {}, gps: null, raw: {}, notes: [],
      hasExif: false, hasXmp: false, hasIptc: false, damaged: false,
    };
    if (!out.format) { out.formatLabel = 'Unknown'; return out; }
    out.formatLabel = LABEL[out.format];
    try { PARSE[out.format](b, out); } catch (e) { out.damaged = true; }
    // PNG, BMP and cm-based files store whole dots per metre or cm, so 300 comes back as 299.9994.
    const snap = (n) => (Math.abs(n - Math.round(n)) < 0.02 ? Math.round(n) : round(n));
    if (out.dpi) out.dpi = { x: snap(out.dpi.x), y: snap(out.dpi.y) };
    if (out.dpi && !(out.dpi.x > 0 && out.dpi.y > 0)) { out.dpi = null; out.dpiSource = null; }
    const e = (String(name || '').split('.').pop() || '').toLowerCase();
    if (/\./.test(name || '') && !(EXT_OK[out.format] || [out.format]).includes(e)) out.notes.push('The file name ends in .' + e + ' but the content is really ' + out.formatLabel + '.');
    if (out.damaged) out.notes.push('Part of this file is damaged or incomplete, so some details could not be read.');
    if (out.orientation >= 5 && out.orientation <= 8) { out.displayWidth = out.height; out.displayHeight = out.width; } else { out.displayWidth = out.width; out.displayHeight = out.height; }
    out.hasMeta = out.hasExif || out.hasXmp || out.hasIptc || Object.keys(out.text).length > 0;
    delete out.raw;
    return out;
  }

  /* ---------- DPI editing (bytes only, pixels are never touched) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function join(parts) { const o = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let n = 0; for (const p of parts) { o.set(p, n); n += p.length; } return o; }

  function patchTiffRes(b, t, x, y) { // overwrite existing resolution tags in place; returns true if both existed
    const v = view(b);
    let done = 0;
    walkTiff(b, t, (g, tag, val, entry, off, type, le) => {
      if (g !== 'ifd0') return;
      if ((tag === 0x011A || tag === 0x011B) && type === 5 && off + 8 <= b.length) { v.setUint32(off, Math.round((tag === 0x011A ? x : y) * 100), le); v.setUint32(off + 4, 100, le); done++; }
      if (tag === 0x0128) v.setUint16(entry + 8, 2, le);
    });
    return done === 2;
  }
  function exifWithDpi(x, y) { // smallest valid EXIF block: X/Y resolution in inches
    const u = new Uint8Array(4 + 6 + 8 + 2 + 36 + 4 + 16), v = view(u);
    v.setUint16(0, 0xFFE1); v.setUint16(2, u.length - 2); u.set([0x45, 0x78, 0x69, 0x66, 0, 0], 4);
    const t = 10; v.setUint16(t, 0x4D4D); v.setUint16(t + 2, 42); v.setUint32(t + 4, 8); v.setUint16(t + 8, 3);
    const e = (i, tag, type, val) => { const o = t + 10 + i * 12; v.setUint16(o, tag); v.setUint16(o + 2, type); v.setUint32(o + 4, 1); if (type === 3) v.setUint16(o + 8, val); else v.setUint32(o + 8, val); };
    e(0, 0x011A, 5, 50); e(1, 0x011B, 5, 58); e(2, 0x0128, 3, 2);
    v.setUint32(t + 50, Math.round(x * 100)); v.setUint32(t + 54, 100); v.setUint32(t + 58, Math.round(y * 100)); v.setUint32(t + 62, 100);
    return u;
  }

  // Returns new bytes with the DPI changed, or null when the format cannot carry it.
  function setDpi(bytes, x, y) {
    y = y || x;
    const b = new Uint8Array(bytes).slice(), v = view(b), f = sniff(b);
    if (f === 'jpg') {
      let jfif = -1, exif = -1, adobe = -1, comps = 0;
      jpegSegments(b, (m, s, p) => {
        if (m === 0xE0 && str(b, p, 4) === 'JFIF') jfif = p; else if (m === 0xE1 && str(b, p, 4) === 'Exif' && exif < 0) exif = p + 6;
        else if (m === 0xEE && str(b, p, 5) === 'Adobe') adobe = b[p + 11]; else if (SOF.includes(m)) comps = b[p + 5];
      });
      let patched = false;
      if (exif > 0) { try { patched = patchTiffRes(b, exif, x, y); } catch (e) { /* damaged EXIF: use JFIF only */ } }
      const X = Math.max(1, Math.min(65535, Math.round(x))), Y = Math.max(1, Math.min(65535, Math.round(y)));
      if (jfif > 0) { b[jfif + 7] = 1; v.setUint16(jfif + 8, X); v.setUint16(jfif + 10, Y); return b; }
      // Adding a JFIF header would make decoders ignore the Adobe colour marker, so those files get EXIF instead.
      if (adobe === 0 || comps === 4) return patched ? b : exif > 0 ? null : join([b.subarray(0, 2), exifWithDpi(x, y), b.subarray(2)]);
      return join([b.subarray(0, 2), new Uint8Array([0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 2, 1, X >> 8, X & 255, Y >> 8, Y & 255, 0, 0]), b.subarray(2)]);
    }
    if (f === 'png') {
      const c = new Uint8Array(21), cv = view(c);
      cv.setUint32(0, 9); c.set([0x70, 0x48, 0x59, 0x73], 4); cv.setUint32(8, Math.round(x / 0.0254)); cv.setUint32(12, Math.round(y / 0.0254)); c[16] = 1; cv.setUint32(17, crc32(c.subarray(4, 17)));
      const parts = [b.subarray(0, 8)];
      const end = pngChunks(b, (t, s, p, l) => {
        if (t === 'pHYs') return;
        if (t === 'eXIf') { try { patchTiffRes(b, p, x, y); v.setUint32(p + l, crc32(b.subarray(s + 4, p + l))); } catch (e) { /* leave it */ } }
        parts.push(b.subarray(s, s + 12 + l)); if (t === 'IHDR') parts.push(c);
      });
      parts.push(b.subarray(end));
      return join(parts);
    }
    if (f === 'bmp' && v.getUint32(14, true) >= 40) { v.setInt32(38, Math.round(x / 0.0254), true); v.setInt32(42, Math.round(y / 0.0254), true); return b; }
    if (f === 'tiff') { try { return patchTiffRes(b, 0, x, y) ? b : null; } catch (e) { return null; } }
    return null;
  }

  // Removes EXIF and XMP from a WebP file without re-encoding.
  function stripWebp(bytes) {
    const b = new Uint8Array(bytes), v = view(b);
    if (sniff(b) !== 'webp') return null;
    const parts = [b.slice(0, 12)];
    let p = 12;
    while (p + 8 <= b.length) {
      const t = str(b, p, 4), l = v.getUint32(p + 4, true), e = Math.min(b.length, p + 8 + l + (l & 1));
      if (t === 'VP8X') { const c = b.slice(p, e); c[8] &= ~0x0C; parts.push(c); } else if (t !== 'EXIF' && t !== 'XMP ') parts.push(b.subarray(p, e));
      p = e;
    }
    const o = join(parts); view(o).setUint32(4, o.length - 8, true);
    return o;
  }

  root.CPMeta = { inspect, sniff, setDpi, stripWebp, LABEL, round };
})(typeof window !== 'undefined' ? window : globalThis);
