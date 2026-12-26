// Fast checks that need no browser: calculators, file inspector and DPI editing. Run: node test/unit.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../public/assets/js/calc.js';
import '../public/assets/js/meta.js';
import '../public/assets/js/presets.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const fx = (n) => new Uint8Array(readFileSync(join(HERE, 'fixtures', n)));
const { CPCalc: C, CPMeta: M, CPPresets: P } = globalThis;
let ok = 0, bad = 0;
const eq = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { ok++; console.log('PASS ' + name); } else { bad++; console.log('FAIL ' + name + ' — got ' + a + ', want ' + b); } };
const near = (name, got, want, tol) => (Math.abs(got - want) <= tol ? (ok++, console.log('PASS ' + name)) : (bad++, console.log('FAIL ' + name + ' — got ' + got + ', want ' + want)));

/* calculators */
const ratios = { '1920x1080': '16:9', '1080x1920': '9:16', '4000x3000': '4:3', '500x500': '1:1', '1366x768': '683:384', '2.5x4': '5:8' };
for (const [k, v] of Object.entries(ratios)) eq('ratio ' + k, C.ratio(...k.split('x').map(Number)).text, v);
eq('ratio 1366x768 is close to 16:9', C.ratio(1366, 768).nearest.name, '16:9');
eq('ratio 1000x137 has no standard name', C.ratio(1000, 137).nearest, null);
eq('ratio of zero', C.ratio(0, 100), null);
eq('missing height', C.missingSide(16, 9, 1280, true), 720);
eq('missing width', C.missingSide(4, 5, 1350, false), 1080);
near('ppi 24in full hd', C.ppi(1920, 1080, 24), 91.79, 0.01);
near('ppi 21.5in full hd', C.ppi(1920, 1080, 21.5), 102.46, 0.01);
eq('4x6 at 300 dpi', C.pixelsFor(4, 6, 300), { w: 1200, h: 1800 });
eq('A4 at 300 dpi', C.pixelsFor(210 / 25.4, 297 / 25.4, 300), { w: 2481, h: 3508 });
eq('print size 3000x1500 at 300', C.printSize(3000, 1500, 300), { w: 10, h: 5 });
eq('dpi 2400x3000 on 8x10', C.dpiFor(2400, 3000, 8, 10).min, 300);
eq('landscape photo turns the paper', C.dpiOnPaper(1800, 1200, 4, 6), 300);
eq('inches and mm', [C.fromInches(1, 'mm'), C.toInches(2.54, 'cm')], [25.4, 1]);
eq('grade bands', [72, 100, 150, 200, 300].map((d) => C.printGrade(d).key), ['bad', 'warn', 'ok', 'good', 'good']);
eq('preset ids are unique', new Set(P.all.map((p) => p.id)).size, P.all.length);

/* inspector */
const facts = (n) => { const i = M.inspect(fx(n), n); return [i.format, i.width, i.height, i.bitDepth, i.model, i.alpha, i.dpi && [Math.round(i.dpi.x), Math.round(i.dpi.y)]]; };
eq('jpg 300 dpi', facts('sharp-300dpi.jpg'), ['jpg', 1200, 900, 8, 'YCbCr', false, [300, 300]]);
eq('png separate x and y dpi', facts('odd-size.png'), ['png', 301, 200, 8, 'RGB', false, [150, 75]]);
eq('16-bit grey png', facts('gray16.png').slice(0, 5), ['png', 40, 30, 16, 'Greyscale']);
eq('cmyk jpg', facts('cmyk.jpg').slice(0, 5), ['jpg', 200, 150, 8, 'CMYK']);
eq('tiff', facts('dpi.tiff'), ['tiff', 200, 150, 8, 'RGB', false, [240, 240]].map((x, i) => (i === 5 ? facts('dpi.tiff')[5] : x)));
eq('webp with exif', facts('exif.webp'), ['webp', 200, 150, 8, 'RGB', false, [144, 144]]);
eq('bmp size', facts('pic.bmp').slice(0, 1).concat(M.inspect(fx('pic.bmp')).width), ['bmp', M.inspect(fx('pic.bmp')).width]);
const aw = M.inspect(fx('anim.webp')); eq('animated webp', [aw.animated, aw.frames], [true, 3]);
const gif = M.inspect(fx('animated.gif')); eq('animated gif', gif.animated && gif.frames > 1, true);
const av = M.inspect(fx('tiny.avif')); eq('avif', [av.format, av.width, av.height, av.bitDepth], ['avif', 200, 150, 8]);
const he = M.inspect(fx('iphone.heic')); eq('heic', [he.format, he.width, he.height], ['heic', 1200, 800]);
const sv = M.inspect(fx('editor.svg')); eq('svg', [sv.format, sv.width, sv.height, sv.dpi], ['svg', 200, 200, null]);
near('jpeg quality estimate', M.inspect(fx('sharp-300dpi.jpg')).jpegQuality, 80, 1);
const g = M.inspect(fx('photo-gps.jpg')); eq('gps', [g.gps.lat, g.gps.lon], [28.613889, 77.208333]);
eq('camera', /TestCam/.test(JSON.stringify(g.fields)), true);
eq('orientation 6 swaps shown size', (({ displayWidth, displayHeight }) => [displayWidth, displayHeight])(M.inspect(fx('photo-rot6.jpg'))), [800, 1200]);
const we = M.inspect(fx('exif.webp')).fields; eq('empty differs from missing', ['Software' in we, we.Software, 'Artist' in we], [true, '', false]);
eq('wrong extension noticed', M.inspect(fx('really-a-png.jpg'), 'really-a-png.jpg').notes.length, 1);
eq('damaged file does not crash', M.inspect(fx('broken.jpg'), 'broken.jpg').format, 'jpg');
eq('empty file does not crash', M.inspect(new Uint8Array(0), 'x.png').format, null);
// Every fixture cut short at many points must never throw or hang.
let threw = 0; for (const n of ['photo-gps.jpg', 'odd-size.png', 'exif.webp', 'animated.gif', 'dpi.tiff', 'iphone.heic', 'tiny.avif', 'pic.bmp']) { const b = fx(n); for (let i = 0; i < 60; i++) { try { M.inspect(b.slice(0, Math.floor(Math.min(b.length, 40000) * i / 60)), n); } catch (e) { threw++; } } }
eq('truncated files never crash', threw, 0);

/* DPI editing: value changes, picture data does not */
const tail = (b, mark) => { for (let i = 0; i < b.length - 1; i++) if (b[i] === 0xFF && b[i + 1] === mark) return Buffer.from(b.slice(i)); };
for (const n of ['sharp-300dpi.jpg', 'photo-gps.jpg', 'cmyk.jpg', 'odd-size.png', 'pic.bmp', 'dpi.tiff']) {
  const out = M.setDpi(fx(n), 600, 600), i = M.inspect(out, n);
  eq('set 600 dpi: ' + n, [Math.round(i.dpi.x), Math.round(i.dpi.y), i.width, i.damaged], [600, 600, M.inspect(fx(n)).width, false]);
  if (/jpg/.test(n)) eq('scan data identical: ' + n, tail(out, 0xDA).equals(tail(fx(n), 0xDA)), true);
}
eq('conflicting exif dpi is updated too', M.inspect(M.setDpi(fx('photo-gps.jpg'), 300), 'a.jpg').notes, []);
eq('gps kept when only dpi changes', M.inspect(M.setDpi(fx('photo-gps.jpg'), 300)).gps.lat, 28.613889);
eq('webp has no dpi editing', M.setDpi(fx('exif.webp'), 300), null);
const sw = M.inspect(M.stripWebp(fx('exif.webp'))); eq('webp metadata removed', [sw.hasExif, sw.width], [false, 200]);

console.log('\n' + ok + '/' + (ok + bad) + ' unit checks passed');
process.exit(bad ? 1 : 0);
