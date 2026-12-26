// Builds every HTML page, the sitemap and llms.txt into /public.
// Usage: node build/build.mjs   (needs `npm install` once for the icon set)
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import '../public/assets/js/calc.js';
import '../public/assets/js/presets.js';
import { SITE, CATS, TOOLS, PAGES, SECURITY_PAGE, ANSWERS, BUSINESS, SOURCES } from './site-data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- icons: inline SVG sprite from lucide-static (ISC licence) ---------- */
const { CPCalc, CPPresets } = globalThis;
const ICONS = [...new Set([...TOOLS.map((t) => t.icon), ...CATS.map((c) => c.icon), 'undo-2', 'redo-2', 'history', 'refresh-cw', 'copy', 'info', 'globe', 'printer', 'ruler', 'calculator', 'folder-open', 'link', 'scan-search', 'search', 'chevron-down', 'menu', 'crop', 'shield-off', 'upload', 'shield-check', 'plus', 'trash-2', 'zap', 'download', 'x', 'arrow-up', 'arrow-down',
  'rotate-ccw', 'rotate-cw', 'flip-horizontal-2', 'flip-vertical-2', 'check', 'arrow-right', 'map-pin', 'moon', 'sun', 'share-2', 'wifi-off',
  'infinity', 'smartphone', 'lock', 'sparkles', 'layers', 'gauge', 'monitor-down', 'heart', 'mail', 'phone', 'message-circle', 'file-text', 'repeat', 'rocket', 'crown', 'badge-check', 'clock', 'trending-up', 'languages'])];
const iconDir = join(ROOT, 'node_modules/lucide-static/icons');
const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + ICONS.map((n) => {
  const f = join(iconDir, n + '.svg');
  if (!existsSync(f)) throw new Error('Missing icon ' + n);
  const inner = readFileSync(f, 'utf8').replace(/<!--.*?-->/s, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
  return '<symbol id="i-' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</symbol>';
}).join('') + '</svg>';
const ic = (n, cls) => `<svg class="i ${cls || ''}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;

/* ---------- cache-busting ---------- */
// Each CSS/JS file is copied to name.<hash>.ext so browsers and old offline caches can never serve a stale copy.
const hash = (p) => createHash('sha1').update(readFileSync(join(OUT, p))).digest('hex').slice(0, 8);
const hashed = {};
const asset = (p) => {
  if (!hashed[p]) {
    const dir = dirname(join(OUT, p)), base = p.split('/').pop(), dot = base.lastIndexOf('.');
    const name = base.slice(0, dot), extn = base.slice(dot);
    for (const f of readdirSync(dir)) if (new RegExp('^' + name + '\\.[0-9a-f]{8}\\' + extn + '$').test(f)) unlinkSync(join(dir, f));
    const out = name + '.' + hash(p) + extn;
    copyFileSync(join(OUT, p), join(dir, out));
    hashed[p] = '/' + p.slice(0, p.length - base.length) + out;
  }
  return hashed[p];
};

/* ---------- scripts, and the offline cache that matches them ---------- */
const SCRIPTS = ['lib', 'meta', 'calc', 'svg', 'pixels', 'presets', 'tools', 'app'].map((n) => asset(`assets/js/${n}.js`));
const scriptTags = SCRIPTS.map((u) => `<script src="${u}" defer></script>`).join('\n');
const CORE = ['/', asset('assets/css/app.css'), ...SCRIPTS, '/assets/img/logo.webp', '/favicon.ico', '/site.webmanifest', '/icon-192.png'];
const CACHE = 'cp-image-tools-' + createHash('sha1').update(CORE.join() + SITE.updated + readFileSync(join(ROOT, 'build/sw.js'))).digest('hex').slice(0, 8);
writeFileSync(join(OUT, 'sw.js'), readFileSync(join(ROOT, 'build/sw.js'), 'utf8').replace('build/sw.js, not public/sw.js', 'build/sw.js, not this file').replace("'__CACHE__'", `'${CACHE}'`).replace('__CORE__', JSON.stringify(CORE)));

/* ---------- shared fragments ---------- */
const toolPage = Object.fromEntries(TOOLS.map((t) => [t.id, PAGES.find((p) => p.tool === t.id && !p.preset && !p.hub)]));
const META = Object.fromEntries(TOOLS.map((t) => {
  const p = toolPage[t.id];
  return [t.id, { name: t.name, path: p.path, title: p.title, h1: p.h1, sub: p.sub, cta: t.cta }];
}));

const inCat = (id) => TOOLS.filter((t) => t.cat === id);
const find = (t) => esc((t.name + ' ' + t.desc + ' ' + (t.find || '')).toLowerCase());
const tabs = (active) => {
  const open = TOOLS.find((t) => t.id === active).cat;
  return `<nav class="tool-tabs" aria-label="Image tools">${CATS.map((c) => `
    <button type="button" class="tt-cat" data-cat="${c.id}" aria-expanded="${c.id === open}" aria-controls="tt-${c.id}">${ic(c.icon)}<span>${esc(c.name)}</span>${ic('chevron-down', 'chev')}</button>
    <div class="tt-list" id="tt-${c.id}" data-list="${c.id}"${c.id === open ? '' : ' hidden'}>${inCat(c.id).map((t) =>
    `<a href="${toolPage[t.id].path}" data-tool="${t.id}"${t.id === active ? ' aria-current="page"' : ''}>${ic(t.icon)}<span>${esc(t.name)}</span></a>`).join('')}</div>`).join('')}</nav>`;
};

const POPULAR_GROUPS = [
  ['Exam, job & government forms', 'file-text', [
    ['/compress/image-to-10kb/', 'Signature under 10KB'], ['/compress/image-to-20kb/', 'Photo under 20KB'], ['/compress/image-to-30kb/', 'Photo under 30KB'],
    ['/compress/image-to-50kb/', 'Photo under 50KB'], ['/compress/image-to-100kb/', 'Image under 100KB'], ['/compress/image-to-200kb/', 'Image under 200KB'],
    ['/resize/signature/', 'Signature 140×60'], ['/resize/passport-photo/', 'Passport size photo'], ['/hi/compress-image-to-20kb/', 'फोटो 20KB करें (हिंदी)'], ['/hi/passport-size-photo/', 'पासपोर्ट फोटो (हिंदी)']]],
  ['Social media & YouTube', 'share-2', [
    ['/resize/instagram/', 'Instagram post & story sizes'], ['/resize/youtube-thumbnail/', 'YouTube thumbnail HD & 4K'], ['/social-media-image-sizes/', 'Every social size at once'], ['/watermark/', 'Add your logo or handle'],
    ['/combine-images/', 'Before & after collage'], ['/remove-exif/', 'Remove location before posting']]],
  ['Convert & documents', 'repeat', [
    ['/convert/heic-to-jpg/', 'iPhone HEIC to JPG'], ['/convert/png-to-jpg/', 'PNG to JPG'], ['/convert/jpg-to-png/', 'JPG to PNG'],
    ['/convert/webp-to-jpg/', 'WEBP to JPG'], ['/convert/jpg-to-webp/', 'JPG to WEBP for websites'], ['/convert/jpg-to-pdf/', 'JPG to PDF']]],
];
const popularSection = () => `
<section class="popular" aria-labelledby="pop-h">
  <h2 id="pop-h">Related tools for common tasks</h2>
  <p class="muted">One click to the exact size or format you need. Your settings are filled in for you.</p>
  <div class="pop-grid">${POPULAR_GROUPS.map(([h, icn, links]) => `<div class="pop-col"><h3>${ic(icn)} ${esc(h)}</h3><ul>${links.map(([u, l]) => `<li><a href="${u}">${esc(l)} ${ic('arrow-right')}</a></li>`).join('')}</ul></div>`).join('')}</div>
</section>`;

const toolCard = (t) => `<a class="tool-card" href="${toolPage[t.id].path}" data-tool="${t.id}" data-find="${find(t)}">${ic(t.icon)}<strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></a>`;
const toolGrid = (list) => `<div class="tool-grid">${(list || TOOLS).map(toolCard).join('')}</div>`;
const pick = (...ids) => ids.map((id) => TOOLS.find((t) => t.id === id));
const popularTools = () => `
<section class="dir-sec" aria-labelledby="popt-h"><h2 id="popt-h">Popular image tools</h2>${toolGrid(pick('compress', 'resize', 'convert', 'dpiconvert', 'imagesize', 'crop', 'pfp', 'pdf'))}</section>`;
// Searchable list of every tool, one section per category.
const directory = () => `
<section class="directory" id="tools" aria-labelledby="dir-h">
  <div class="dir-head"><h2 id="dir-h">All ${TOOLS.length} image tools</h2>
  <label class="search">${ic('search')}<input type="search" data-tool-search="#tools" placeholder="Search tools, for example DPI or crop" aria-label="Search all image tools"></label></div>
  ${CATS.map((c) => `<section class="dir-cat" id="${c.id}" data-find-group aria-labelledby="h-${c.id}"><h3 id="h-${c.id}">${ic(c.icon)} ${esc({ optimize: 'Image optimization', edit: 'Image editing', analyze: 'Image analysis', print: 'DPI and print calculators', privacy: 'Privacy and document tools' }[c.id])}</h3><p class="muted">${esc(c.desc)}</p>${toolGrid(inCat(c.id))}</section>`).join('\n  ')}
  <p class="muted" data-none hidden>No tool matches that. Try a shorter word, or <a href="/contact/">ask us to add it</a>.</p>
</section>`;
const socialSection = () => `
<section class="dir-sec band" aria-labelledby="soc-h"><h2 id="soc-h">Social media and profile tools</h2><p class="muted">Get the size right the first time, on every platform.</p>
  ${toolGrid(pick('social', 'pfp', 'split', 'watermark'))}
  <p class="quick">${[['/resize/instagram/', 'Instagram sizes'], ['/resize/youtube-thumbnail/', 'YouTube thumbnail'], ['/combine-images/', 'Before and after collage'], ['/remove-exif/', 'Remove location before posting']].map(([u, l]) => `<a href="${u}">${esc(l)}</a>`).join('')}</p></section>`;

const popular = [
  ['/compress/image-to-20kb/', 'Compress to 20KB'], ['/compress/image-to-50kb/', 'Compress to 50KB'], ['/compress/image-to-100kb/', 'Compress to 100KB'],
  ['/convert/heic-to-jpg/', 'HEIC to JPG'], ['/convert/png-to-jpg/', 'PNG to JPG'], ['/convert/jpg-to-png/', 'JPG to PNG'],
  ['/convert/webp-to-jpg/', 'WEBP to JPG'], ['/convert/jpg-to-webp/', 'JPG to WEBP'], ['/resize/passport-photo/', 'Passport photo maker'],
];

const header = () => `
<header class="site-head">
  <a class="brand" href="/" aria-label="Cartel Planet Image Tools home">
    <img src="/assets/img/logo.webp" width="132" height="80" alt="Cartel Planet">
    <span class="brand-tag">Image Tools</span>
  </a>
  <details class="mega"><summary>${ic('menu')} <span>All tools</span></summary>
    <div class="mega-panel" id="mega">
      <label class="search">${ic('search')}<input type="search" data-tool-search="#mega" placeholder="Search tools" aria-label="Search tools"></label>
      <div class="mega-grid">${CATS.map((c) => `<div data-find-group><p class="mega-h">${ic(c.icon)} ${esc(c.name)}</p>${inCat(c.id).map((t) => `<a href="${toolPage[t.id].path}" data-tool="${t.id}" data-find="${find(t)}">${esc(t.name)}</a>`).join('')}</div>`).join('')}</div>
      <p class="muted" data-none hidden>No tool matches that.</p>
    </div>
  </details>
  <nav class="head-nav" aria-label="Main">
    <a href="/business/">For business</a>
    <a href="/contact/">Contact</a>
  </nav>
  <div class="head-actions">
    <button type="button" class="btn ghost sm" data-install hidden>${ic('monitor-down')} Install app</button>
    <button type="button" class="btn ghost sm hide-md" data-share-site>${ic('share-2')} Share</button>
    <a class="btn primary sm" href="/business/#register" data-cta="header_pro" aria-label="Get Image Tools Pro free">${ic('crown')} <span>Get Pro free</span></a>
    <button type="button" class="ic-btn" data-theme-toggle aria-label="Switch light or dark theme">${ic('moon', 'moon')}${ic('sun', 'sun')}</button>
  </div>
</header>`;

const trustRow = `<ul class="trust">
  <li>${ic('lock')} No upload</li><li>${ic('infinity')} No limits</li><li>${ic('sparkles')} No watermark</li><li>${ic('wifi-off')} Works offline</li></ul>`;

const why = `
<section class="why" aria-labelledby="why-h">
  <h2 id="why-h">Why people switch to Cartel Planet Image Tools</h2>
  <div class="why-grid">
    <div>${ic('lock')}<h3>Private by design</h3><p>Your photos are processed on your own device. They are never uploaded, so there is nothing to leak, sell or delete later.</p></div>
    <div>${ic('gauge')}<h3>Faster than upload sites</h3><p>No waiting for uploads and downloads. Even large batches finish in seconds because your own processor does the work.</p></div>
    <div>${ic('layers')}<h3>${TOOLS.length} tools, one workspace</h3><p>Resize, then watermark, then compress, without adding your images again. Undo any step, or go back to the original.</p></div>
    <div>${ic('infinity')}<h3>Free, really</h3><p>No account, no daily cap, no watermark on your images, no "pro" paywall halfway through.</p></div>
    <div>${ic('smartphone')}<h3>Works on any device</h3><p>Phone, tablet or computer. Install it to your home screen and it works offline too.</p></div>
    <div>${ic('sparkles')}<h3>Made for real tasks</h3><p>Exam-form KB limits, passport sizes, Instagram and YouTube sizes, product photos and favicons are built in.</p></div>
  </div>
</section>`;

const steps = `
<section class="steps" aria-labelledby="steps-h">
  <h2 id="steps-h">How it works</h2>
  <ol>
    <li><strong>Add your images</strong><span>Drag them in, tap to choose, or paste with Ctrl+V. Phone photos, screenshots and HEIC files all work.</span></li>
    <li><strong>Pick a tool and settings</strong><span>Live previews show the result before you save. Switch tools any time and your images stay loaded, with undo at every step.</span></li>
    <li><strong>Download</strong><span>Save one file or everything as a ZIP. Your originals are never changed.</span></li>
  </ol>
</section>`;

const phoneHref = 'tel:' + SITE.phone.replace(/\s/g, '');
const waHref = (t) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(t)}`;
const cta = `
<section class="agency" aria-labelledby="agency-h">
  <div>
    <p class="eyebrow">${ic('rocket')} For businesses</p>
    <h2 id="agency-h">Your images are sorted. Is your website bringing customers?</h2>
    <p>These free tools are made by <strong>Cartel Planet Technologies</strong>, a digital agency in Haryana, India, since 2016. We build fast websites and online stores, and run SEO, Google and Meta ads that turn visitors into enquiries.</p>
    <ul class="ticks"><li>${ic('check')} Free website speed and SEO check</li><li>${ic('check')} Reply on WhatsApp within one working day</li><li>${ic('check')} No obligation, no spam</li></ul>
  </div>
  <div class="agency-actions">
    <a class="btn primary" href="/business/#register" data-cta="agency_register">Get a free growth check ${ic('arrow-right')}</a>
    <a class="btn wa" href="${waHref('Hi Cartel Planet, I found you through your image tools. I want to grow my business online.')}" target="_blank" rel="noopener" data-cta="agency_whatsapp">${ic('message-circle')} WhatsApp us</a>
  </div>
</section>`;

const footer = () => `
<footer class="site-foot">
  <div class="foot-tools">${CATS.map((c) => `<nav aria-label="${esc(c.name)} tools"><h3>${esc(c.name)}</h3>${inCat(c.id).map((t) => `<a href="${toolPage[t.id].path}">${esc(t.name)}</a>`).join('')}</nav>`).join('')}</div>
  <div class="foot-grid">
    <div>
      <img src="/assets/img/logo.webp" width="120" height="73" alt="Cartel Planet" loading="lazy">
      <p>Free image tools that run in your browser. <strong>Powered by Cartel Planet Technologies</strong>, a website, SEO and performance marketing agency in Haryana, India, since 2016.</p>
      <p class="foot-privacy">${ic('shield-check')} Images are processed on your device and never uploaded. <a href="/security/">How it works</a></p>
    </div>
    <nav aria-label="Popular"><h3>Popular</h3>${popular.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join('')}</nav>
    <nav aria-label="Company"><h3>Company</h3><a href="/business/">For business &amp; Pro</a><a href="/about/">About us</a><a href="/contact/">Contact us</a><a href="/privacy-policy/">Privacy policy</a><a href="/terms/">Terms of use</a><a href="/security/">How your privacy is protected</a><a href="${SITE.agencyUrl}" target="_blank" rel="noopener">cartelplanet.in</a>
      <h3 class="mt">Follow</h3><span class="socials">${SITE.social.filter(Boolean).map((u) => `<a href="${u}" target="_blank" rel="noopener">${/linkedin/.test(u) ? 'LinkedIn' : /instagram/.test(u) ? 'Instagram' : /facebook/.test(u) ? 'Facebook' : 'X'}</a>`).join(' · ')}</span></nav>
  </div>
  <div class="foot-bottom"><span>© ${SITE.updated.slice(0, 4)} Cartel Planet Technologies · ${esc(SITE.address)}</span><span><a href="mailto:${SITE.email}">${SITE.email}</a> · <a href="tel:${SITE.phone.replace(/\s/g, '')}">${SITE.phone}</a></span></div>
</footer>
<a class="wa-float" href="${waHref('Hi Cartel Planet, I am using your image tools and have a question.')}" target="_blank" rel="noopener" aria-label="Chat with Cartel Planet on WhatsApp" data-cta="wa_float">${ic('message-circle')}<span>Chat with us</span></a>`;

const analytics = SITE.gaId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${SITE.gaId}');</script>` : '';

const ogFor = (p) => (existsSync(join(OUT, 'og', slug(p.path) + '.png')) ? `${SITE.origin}/og/${slug(p.path)}.png` : `${SITE.origin}/og-image.png`);
function slug(path) { return path.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home'; }
function alternates(p) {
  if (!p.alt) return '';
  const en = p.lang === 'hi' ? p.alt : p.path, hi = p.lang === 'hi' ? p.path : p.alt;
  return `<link rel="alternate" hreflang="en-IN" href="${SITE.origin}${en}">
<link rel="alternate" hreflang="hi-IN" href="${SITE.origin}${hi}">
<link rel="alternate" hreflang="x-default" href="${SITE.origin}${en}">`;
}
function head(p, ld) {
  const url = SITE.origin + p.path;
  return `<!DOCTYPE html>
<html lang="${p.lang === 'hi' ? 'hi-IN' : 'en-IN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="author" content="Cartel Planet Technologies">
${alternates(p)}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cartel Planet Image Tools">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogFor(p)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Cartel Planet Image Tools: compress, resize, convert and edit images free, with no upload">
<meta property="og:locale" content="${p.lang === 'hi' ? 'hi_IN' : 'en_IN'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${ogFor(p)}">
<meta name="twitter:site" content="@cartelplanet46">
<meta name="google-site-verification" content="GmnGJil30RB_IhRmEOTWLd09nC2gh0M-Hbqn3_QRAnY">${SITE.bingVerify ? `
<meta name="msvalidate.01" content="${SITE.bingVerify}">` : ''}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#fb6200">
<script>(function(){var t=localStorage.getItem('cp-theme');if(t)document.documentElement.dataset.theme=t;
if('caches' in window&&'serviceWorker' in navigator){caches.keys().then(function(k){var o=k.filter(function(x){return x.indexOf('cp-image-tools')===0&&x!=='${CACHE}'});if(o.length){Promise.all(o.map(function(x){return caches.delete(x)})).then(function(){return navigator.serviceWorker.getRegistrations()}).then(function(r){r.forEach(function(x){x.update().catch(function(){})})})}}).catch(function(){})}})();</script>
<link rel="stylesheet" href="${asset('assets/css/app.css')}">
${analytics}
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>`;
}

function jsonLd(p, toolName) {
  const graph = [
    {
      '@type': 'WebApplication', '@id': SITE.origin + p.path + '#app', name: toolName ? `${toolName} — Cartel Planet Image Tools` : 'Cartel Planet Image Tools',
      url: SITE.origin + p.path, applicationCategory: 'MultimediaApplication', operatingSystem: 'Any (web browser)',
      browserRequirements: 'Requires JavaScript and a modern browser', description: p.desc, inLanguage: p.lang === 'hi' ? 'hi-IN' : 'en-IN', isAccessibleForFree: true,
      image: ogFor(p), provider: { '@id': 'https://cartelplanet.in/#org' },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      featureList: toolName ? (p.points && p.points.length ? p.points : [TOOLS.find((t) => t.id === p.tool).desc]) : TOOLS.map((t) => t.name + ': ' + t.desc), publisher: { '@id': 'https://cartelplanet.in/#org' },
    },
    {
      '@type': 'Organization', '@id': 'https://cartelplanet.in/#org', name: 'Cartel Planet Technologies', url: SITE.agencyUrl,
      logo: SITE.origin + '/assets/img/logo.png', foundingDate: '2016', description: 'Digital agency in Ambala Cantt, Haryana, India, building websites and web apps and running SEO and performance marketing since 2016.',
      knowsAbout: ['Image optimisation', 'Website performance', 'Search engine optimisation', 'Performance marketing', 'Web development'], email: SITE.email, telephone: SITE.phone.replace(/\s/g, ''),
      address: { '@type': 'PostalAddress', streetAddress: '#41-A, Gobind Nagar', addressLocality: 'Ambala Cantt', postalCode: '133001', addressRegion: 'Haryana', addressCountry: 'IN' },
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: SITE.email, telephone: SITE.phone.replace(/\s/g, ''), areaServed: 'IN', availableLanguage: ['en', 'hi'] },
      ...(SITE.social.filter(Boolean).length ? { sameAs: SITE.social.filter(Boolean) } : {}),
    },
    {
      '@type': p.path === '/about/' ? 'AboutPage' : 'WebPage', '@id': SITE.origin + p.path + '#webpage', url: SITE.origin + p.path, name: p.title, description: p.desc,
      inLanguage: p.lang === 'hi' ? 'hi-IN' : 'en-IN', isPartOf: { '@id': SITE.origin + '/#website' }, datePublished: '2026-12-19', dateModified: SITE.updated,
      author: { '@id': 'https://cartelplanet.in/#org' }, publisher: { '@id': 'https://cartelplanet.in/#org' }, reviewedBy: { '@id': 'https://cartelplanet.in/#org' }, lastReviewed: SITE.updated,
      ...(SOURCES[p.path] ? { citation: SOURCES[p.path].map(([n, u]) => ({ '@type': 'CreativeWork', name: n, url: u })) } : {}),
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer p'] },
    },
    { '@type': 'WebSite', '@id': SITE.origin + '/#website', url: SITE.origin + '/', name: 'Cartel Planet Image Tools', publisher: { '@id': 'https://cartelplanet.in/#org' }, inLanguage: 'en-IN' },
  ];
  const tool = TOOLS.find((t) => t.id === p.tool);
  if (tool && tool.how) graph.push({
    '@type': 'HowTo', name: p.h1, description: answerFor(p), totalTime: 'PT1M', tool: [{ '@type': 'HowToTool', name: 'Cartel Planet Image Tools (web browser)' }],
    step: [
      ...(p.steps ? p.steps.map((t, i) => ({ '@type': 'HowToStep', position: i + 1, text: t, url: SITE.origin + p.path + '#app' })) : [
        { '@type': 'HowToStep', position: 1, name: 'Open the tool', text: 'Open ' + SITE.origin + p.path + ' in any browser on your phone or computer.', url: SITE.origin + p.path + '#app' },
        { '@type': 'HowToStep', position: 2, name: 'Add images and choose settings', text: tool.how, url: SITE.origin + p.path + '#app' },
        { '@type': 'HowToStep', position: 3, name: 'Download', text: 'Download the result, or all results as a ZIP. Nothing is uploaded.', url: SITE.origin + p.path + '#app' },
      ]),
    ],
  });
  // No FAQPage markup: Google stopped showing FAQ results for all sites in May 2026. The questions stay on the page for readers.
  if (p.path !== '/') {
    const crumbs = [{ name: 'Image Tools', item: SITE.origin + '/' }];
    const parent = p.path.split('/').filter(Boolean);
    if (parent.length > 1) { const pp = PAGES.find((x) => x.path === '/' + parent[0] + '/'); if (pp) crumbs.push({ name: pp.h1, item: SITE.origin + pp.path }); }
    crumbs.push({ name: p.h1, item: SITE.origin + p.path });
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

const updatedHumanShort = () => new Date(SITE.updated + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const byline = (p) => `<p class="byline">${ic('badge-check')} ${p.lang === 'hi' ? 'Cartel Planet टीम द्वारा लिखा और टेस्ट किया गया' : 'Written and tested by the <a href="/about/">Cartel Planet team</a>'} · ${p.lang === 'hi' ? 'अपडेट' : 'Last reviewed'} <time datetime="${SITE.updated}">${updatedHumanShort()}</time></p>`;
const sourcesBlock = (p) => SOURCES[p.path] ? `<div class="sources"><h2>${p.lang === 'hi' ? 'स्रोत' : 'Sources'}</h2><ul>${SOURCES[p.path].map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul><p class="muted">${p.lang === 'hi' ? 'नियम बदल सकते हैं। जमा करने से पहले हमेशा आधिकारिक साइट पर जांच करें।' : 'Rules change. Always check the official requirement before you submit.'}</p></div>` : '';
const crumbsNav = (p) => {
  if (p.path === '/') return '<div data-crumbs></div>';
  const parts = p.path.split('/').filter(Boolean);
  const parent = parts.length > 1 ? PAGES.find((x) => x.path === '/' + parts[0] + '/') : null;
  return `<nav class="crumbs" aria-label="Breadcrumb" data-crumbs><a href="/">Image Tools</a>${parent ? ` / <a href="${parent.path}">${esc(parent.h1)}</a>` : ''} / <span aria-current="page">${esc(p.h1)}</span></nav>`;
};
function answerFor(p) {
  const tool = TOOLS.find((t) => t.id === p.tool);
  return p.answer || ANSWERS[p.path] || (tool ? tool.how + ' Your images are processed on your own device and are never uploaded.' : p.desc);
}
// Reference tables, built from the same data the tools use so they can never disagree.
const table = (caption, headRow, rows) => `<div class="tbl-wrap"><table class="tbl"><caption>${esc(caption)}</caption><thead><tr>${headRow.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const pxAt = (w, h, d) => { const q = CPCalc.pixelsFor(w, h, d); return `${q.w} × ${q.h}`; };
const TABLES = {
  social: () => `<h2>Social media image sizes in 2026</h2>` + table('Width × height in pixels', ['Platform', 'Image', 'Size', 'Ratio'], CPPresets.SOCIAL.flatMap(([g, l]) => l.map(([, n, w, h]) => { const r = CPCalc.ratio(w, h); return [g, n, `${w} × ${h}`, r.nearest ? r.nearest.name : r.decimal.toFixed(2) + ':1']; }))),
  print: () => `<h2>Pixels needed for common print sizes</h2>` + table('Rounded up to whole pixels', ['Print size', '150 DPI', '300 DPI', '600 DPI'], CPCalc.PAPER.map(([, n, w, h]) => [n, pxAt(w, h, 150), pxAt(w, h, 300), pxAt(w, h, 600)])),
  ratios: () => `<h2>Common aspect ratios</h2>` + table('Where each shape is used', ['Ratio', 'Decimal', 'Used for'], CPCalc.COMMON_RATIOS.map(([n, v, u]) => [n, v.toFixed(3), u])),
  dpi: () => `<h2>Which DPI should I choose?</h2>` + table('Typical uses', ['DPI', 'Typical use'], [['72', 'Older screen and design files. Browsers ignore this value.'], ['96', 'Windows and web standard, where one inch is 96 pixels'], ['150', 'Posters and prints seen from a little distance'], ['300', 'Photo prints, brochures, books, and most journals and forms'], ['600', 'Line art, small text and scanned documents'], ['1200', 'Fine line art, when a publisher asks for it']]),
};
function contentSec(p, related) {
  const hi = p.lang === 'hi';
  return `  <section class="content">
    ${byline(p)}
    <div class="answer" id="quick-answer"><strong>${hi ? 'छोटा जवाब' : 'Quick answer'}</strong><p>${esc(answerFor(p))}</p></div>
    ${p.alt ? `<p class="lang-switch">${ic('languages')} <a href="${p.alt}" hreflang="${hi ? 'en' : 'hi'}">${hi ? 'Read this page in English' : 'यह पेज हिंदी में पढ़ें'}</a></p>` : ''}
    ${p.steps ? `<h2>How to use the ${esc(p.h1.replace(/^Add a grid to a photo$/, 'photo grid tool').replace(/^([A-Z])(?=[a-z])/, (c) => c.toLowerCase()))}</h2><ol class="how">${p.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    ${p.intro.map(([h, t]) => `<article><h2>${esc(h)}</h2><p>${esc(t)}</p></article>`).join('\n    ')}
    ${p.points && p.points.length ? `<h2>What you get</h2><ul class="points">${p.points.map((t) => `<li>${ic('check')} <span>${esc(t)}</span></li>`).join('')}</ul>` : ''}
    ${p.table ? TABLES[p.table]() : ''}
    ${sourcesBlock(p)}
    ${related.length ? `<p class="related">Related: ${related.map((r) => `<a href="${r.path}">${esc(r.h1)}</a>`).join(' · ')}</p>` : ''}
  </section>
`;
}
function page(p) {
  const tool = TOOLS.find((t) => t.id === p.tool);
  const hi = p.lang === 'hi';
  const cat = tool.cat;
  const related = PAGES.filter((x) => x.tool === p.tool && x.path !== p.path && (x.lang || 'en') === (p.lang || 'en')).slice(0, 6);
  const siblings = [...inCat(cat).filter((t) => t.id !== p.tool), ...pick('compress', 'resize', 'crop', 'imagesize').filter((t) => t.cat !== cat)].slice(0, 9);
  const faqSec = `<section class="faq" aria-labelledby="faq-h">
    <h2 id="faq-h">${hi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}</h2>
    ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>`;
  return `${head(p, jsonLd(p, p.hub ? null : tool.name))}
<body>
${sprite}
<a class="skip" href="#app">Skip to the tool</a>
${header()}
<main>
  <section class="hero">
    ${crumbsNav(p)}
    <h1 data-hero-h1>${esc(p.h1)}</h1>
    <p class="lead" data-hero-sub>${esc(p.sub)}</p>
    ${trustRow}
  </section>
  <section class="tool-shell" aria-label="Image tool">
    ${tabs(p.tool)}
    <div id="app" class="app" data-tool="${p.tool}" data-preset='${esc(JSON.stringify(p.preset || {}))}'>
      <noscript><p class="noscript">These tools run in your browser and need JavaScript. Please turn it on and reload.</p></noscript>
    </div>
  </section>
  <p class="powered">${ic('badge-check')} ${hi ? 'Cartel Planet द्वारा' : 'Powered by'} <a href="${SITE.agencyUrl}?utm_source=imagetools&utm_medium=referral&utm_campaign=powered_by" target="_blank" rel="noopener">Cartel Planet Technologies</a> · ${hi ? 'वेबसाइट, SEO और मार्केटिंग' : 'websites, SEO and growth marketing'} · <a href="/business/">${hi ? 'बिज़नेस के लिए' : 'For business'} ${ic('arrow-right')}</a></p>
  <div data-page-body>
  ${p.hub ? popularTools() + directory() + socialSection() + steps + why + contentSec(p, []) + faqSec + popularSection()
    : contentSec(p, related) + `<section class="all-tools" aria-labelledby="all-h"><h2 id="all-h">Related image tools</h2>${toolGrid(siblings)}<p class="see-all"><a class="btn ghost" href="/#tools">See all ${TOOLS.length} tools ${ic('arrow-right')}</a></p></section>` + (p.steps ? '' : steps) + faqSec}
  </div>
  ${cta}
</main>
${footer()}
<script type="application/json" id="cp-tools">${JSON.stringify(META)}</script>
<script type="application/json" id="cp-site">${JSON.stringify({ whatsapp: SITE.whatsapp, worker: asset('assets/js/pixels.js'), presets: PAGES.filter((x) => x.preset || (x.tool && x.path !== toolPage[x.tool].path)).map((x) => x.path) })}</script>
${scriptTags}
</body>
</html>
`;
}

function securityPage() {
  const p = { ...SECURITY_PAGE, faq: null };
  return `${head(p, jsonLd(p, null))}
<body>
${sprite}
${header()}
<main class="prose">
  <h1>${esc(p.h1)}</h1>
  <p class="lead">Every Cartel Planet image tool runs entirely inside your web browser. Here is what that means in plain language.</p>
  <h2>Nothing is uploaded</h2>
  <p>When you add a photo, your browser reads it from your device into memory. Compressing, resizing, converting and every other tool use your own device's processor. The image data is never sent over the internet. You can check this yourself: load the page, switch off Wi-Fi or mobile data, and the tools keep working.</p>
  <h2>Nothing is stored</h2>
  <p>Your images exist only in the browser tab while you work. Close or refresh the tab and they are gone. We have no server that could keep a copy. The one tool that contacts other sites is the link checker in the <a href="/website-image-audit/">Website image audit</a>, which loads the pictures you list directly from their own website, only when you press the button.</p>
  <h2>What we do collect</h2>
  <p>The website may use privacy-friendly analytics to count page visits and which tools are used, so we know what to improve. Analytics never receive your images, file names or image contents.</p>
  <h2>Hidden data in your photos</h2>
  <p>Photos from phones usually include the GPS location where they were taken, plus the date and the device model. Use the <a href="/remove-exif/">Remove EXIF tool</a> to see and remove this before sharing photos online.</p>
  <h2>Open formats, open code</h2>
  <p>HEIC and TIFF decoding use the open-source heic2any, UTIF and pako libraries, served from this website. Icons are from Lucide. There are no third-party trackers inside the tools.</p>
  <p><a class="btn primary" href="/">${ic('arrow-right')} Back to the image tools</a></p>
</main>
${footer()}
${scriptTags}
</body>
</html>
`;
}

function prosePage(p, body) {
  return `${head({ ...p, faq: null }, jsonLd({ ...p, faq: null }, null))}
<body>
${sprite}
${header()}
<main class="prose">
  <p class="crumbs"><a href="/">Image Tools</a> / ${esc(p.h1)}</p>
  <h1>${esc(p.h1)}</h1>
${body}
</main>
${footer()}
${scriptTags}
</body>
</html>
`;
}

const updatedHuman = new Date(SITE.updated + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function leadForm(source, heading) {
  return `
<form class="lead-form" id="register" data-lead action="/api/lead.php" method="post" novalidate>
  <h2>${esc(heading)}</h2>
  <p class="muted">Free, takes 30 seconds. We reply on WhatsApp or email within one working day.</p>
  <div class="lf-grid">
    <label>Your name<input name="name" required maxlength="80" autocomplete="name"></label>
    <label>WhatsApp / phone<input name="phone" type="tel" required maxlength="20" autocomplete="tel" inputmode="tel" placeholder="+91"></label>
    <label>Email<input name="email" type="email" maxlength="120" autocomplete="email"></label>
    <label>Website or Instagram (optional)<input name="website" maxlength="200" placeholder="yourbusiness.com"></label>
    <label class="full">I'm interested in<select name="interest">${BUSINESS.interests.map((i) => `<option>${esc(i)}</option>`).join('')}</select></label>
    <label class="full">Anything we should know? (optional)<textarea name="message" rows="3" maxlength="1000" placeholder="For example: we sell sarees online and the site is slow on mobile"></textarea></label>
  </div>
  <label class="hp" aria-hidden="true">Leave this empty<input name="company_url" tabindex="-1" autocomplete="off"></label>
  <input type="hidden" name="source" value="${esc(source)}">
  <label class="consent"><input type="checkbox" name="consent" value="yes" required> <span>I agree that Cartel Planet may contact me about my request by WhatsApp, phone or email. See the <a href="/privacy-policy/">privacy policy</a>.</span></label>
  <button class="btn primary lg" type="submit">${ic('rocket')} Register free</button>
  <p class="lf-status" role="status" aria-live="polite"></p>
</form>`
}

const ABOUT = { path: '/about/', title: 'About Cartel Planet Image Tools — Who Builds and Tests These Tools', desc: 'Cartel Planet Image Tools is built and tested by Cartel Planet Technologies, a web and marketing agency in Ambala Cantt, Haryana, since 2016. How we build, test and source our guidance.', h1: 'About Cartel Planet Image Tools' };
const aboutBody = () => `
  <p class="lead">Free image tools that respect your privacy, built and maintained by the team at Cartel Planet Technologies.</p>
  <h2>Who we are</h2>
  <p>Cartel Planet Technologies is a digital agency based at ${esc(SITE.address)}. Since 2016 we have built websites, online stores and web apps and run SEO and performance marketing for businesses across India. Slow, heavy images are one of the most common problems we fix on client websites, so we built the tools we wanted to use ourselves and made them free for everyone.</p>
  <h2>How the tools work</h2>
  <p>Every tool runs inside your browser. Your images are processed on your own device and are never uploaded. <a href="/security/">Read the privacy details</a>.</p>
  <h2>How we test</h2>
  <ul>
    <li>Each release runs an automated test suite of ${SITE.checks} checks across all ${TOOLS.length} tools, using real JPG, PNG, WEBP, HEIC and TIFF files, including exact-KB targets such as 20KB and 50KB.</li>
    <li>Every page is checked at 12 screen widths, from 320 pixel phones to 1920 pixel desktops.</li>
    <li>We re-test the tools on the live site in Chrome after each update.</li>
  </ul>
  <h2>Where our guidance comes from</h2>
  <p>Sizes and limits for passports, forms and social platforms come from the official source wherever one exists (for example Indian mission passport photo guidelines and YouTube Help), and each guide page lists its sources. Requirements change, so pages show the date they were last reviewed, and we recommend checking the official site before you submit an application.</p>
  <h2>Corrections and feedback</h2>
  <p>If a size, limit or instruction is out of date, please tell us at <a href="mailto:${SITE.email}">${SITE.email}</a> or on WhatsApp at ${SITE.phone}. We review reports within one working day.</p>
  <h2>Find us elsewhere</h2>
  <p>${SITE.social.filter(Boolean).map((u) => `<a href="${u}" target="_blank" rel="noopener me">${/linkedin/.test(u) ? 'LinkedIn' : /instagram/.test(u) ? 'Instagram' : /facebook/.test(u) ? 'Facebook' : 'X'}</a>`).join(' · ')} · <a href="${SITE.agencyUrl}" target="_blank" rel="noopener">cartelplanet.in</a></p>
  <p class="muted">Last reviewed <time datetime="${SITE.updated}">${updatedHumanShort()}</time>.</p>`;

const CONTACT = { path: '/contact/', title: 'Contact Cartel Planet — Image Tools Support & Business Enquiries', desc: 'Questions, feedback or a feature request for Cartel Planet Image Tools? Email, call or WhatsApp us. We usually reply within one working day.', h1: 'Contact us' };
const contactBody = `
  <p class="lead">Found a bug, want a new tool, or need help with a website or marketing project? We'd love to hear from you.</p>
  <div class="contact-grid">
    <a class="contact-card" href="mailto:${SITE.email}?subject=${encodeURIComponent('Image Tools: ')}">${ic('mail')}<strong>Email</strong><span>${SITE.email}</span></a>
    <a class="contact-card" href="${waHref('Hi Cartel Planet, I have a question about the image tools.')}" target="_blank" rel="noopener">${ic('message-circle')}<strong>WhatsApp</strong><span>${SITE.phone}</span></a>
    <a class="contact-card" href="${phoneHref}">${ic('phone')}<strong>Call</strong><span>${SITE.phone}</span></a>
    <div class="contact-card">${ic('map-pin')}<strong>Office</strong><span>${esc(SITE.address)}</span></div>
  </div>
  ${leadForm('contact_page', 'Send us a message')}
  <h2>Reporting a problem with a tool</h2>
  <p>Please tell us which tool you used, your browser and device (for example "Chrome on Android"), and what happened. Don't send the photo itself unless you're comfortable sharing it. Remember that the tools never upload your images, so we can't see them unless you send them to us.</p>
  <h2>Feature requests</h2>
  <p>Need a size preset for a specific exam portal, marketplace or social network? Send us the exact size and file limit and we'll add it.</p>
  <h2>Business enquiries</h2>
  <p>Cartel Planet Technologies builds websites, web apps and runs SEO and performance marketing for businesses across India. <a href="${SITE.agencyUrl}?utm_source=imagetools&utm_medium=referral&utm_campaign=contact_page" target="_blank" rel="noopener">Visit cartelplanet.in</a> to see our work.</p>`;

const PRIVACY = { path: '/privacy-policy/', title: 'Privacy Policy — Cartel Planet Image Tools', desc: 'How Cartel Planet Image Tools handles your data: images are processed on your device and never uploaded. Read what we collect, why, and your rights.', h1: 'Privacy policy' };
const privacyBody = `
  <p class="muted">Last updated: ${updatedHuman}</p>
  <p>This policy explains how Cartel Planet Technologies ("we", "us") handles information when you use the image tools at ${SITE.origin} (the "Service"). We wrote it in plain language. If anything is unclear, email <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>
  <h2>1. Your images are never uploaded</h2>
  <p>All image processing (compressing, resizing, converting, editing, removing metadata, creating PDFs and every other tool) happens inside your web browser on your own device. Your images, their file names and their contents are not sent to our servers or to any third party, and we cannot see them. When you close or refresh the page, they are gone from memory.</p>
  <p>One feature connects to other websites, and only when you ask it to: if you paste links or HTML into "Check images from a web page or links" in the Website image audit, your browser loads those images directly from the websites that host them, as it does when you visit a page. We do not receive the links or the images.</p>
  <h2>2. Information we collect</h2>
  <p><strong>Usage analytics.</strong> We may use Google Analytics to understand how the Service is used, for example which pages are visited, which tools are opened, how many images were processed and how long it took, and general device, browser and approximate location (city level) information. Analytics never receive your images or file names. Google may use cookies for this; see <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">how Google uses information from sites that use its services</a>.</p>
  <p><strong>Server logs.</strong> Like every website, our hosting provider automatically records technical request data such as IP address, browser type, pages requested and time, to keep the site secure and working. These logs do not contain your images.</p>
  <p><strong>Information you send us.</strong> If you fill in our registration or enquiry form, or email, call or WhatsApp us, we receive the details you choose to share, such as your name, phone number, email address, website and message, plus the page you sent it from and the time. Form submissions are emailed to our team and stored securely on our web host. We use them only to reply to you and, if you registered for early access, to tell you when Image Tools Pro is available. You can ask us to delete them at any time.</p>
  <h2>3. Storage on your device</h2>
  <p>The site saves your light or dark theme choice in your browser's local storage, and a service worker caches the site's own files so it loads fast and works offline. You can clear both at any time in your browser settings. Neither contains personal information or images.</p>
  <h2>4. How we use information</h2>
  <p>To run, secure and improve the Service; to understand which tools are useful; and to reply to messages. We do not sell personal data, and we do not use your data for automated decisions about you.</p>
  <h2>5. Sharing</h2>
  <p>We share information only with service providers that help us run the Service (web hosting and, where enabled, Google Analytics), when required by law, or to protect our rights and users' safety.</p>
  <h2>6. Retention</h2>
  <p>Analytics data is kept in aggregated form for up to 14 months. Messages and form submissions are kept for up to 24 months, or deleted sooner on request.</p>
  <h2>7. Your rights</h2>
  <p>Under India's Digital Personal Data Protection Act, 2023 and other applicable laws, you may ask to access, correct or delete personal data we hold about you, or withdraw consent, by emailing <a href="mailto:${SITE.email}">${SITE.email}</a>. You can also block analytics cookies in your browser or with the <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener">Google Analytics opt-out add-on</a>.</p>
  <h2>8. Children</h2>
  <p>The Service is not directed at children under 13, and we do not knowingly collect their personal data.</p>
  <h2>9. Changes</h2>
  <p>We may update this policy. The "Last updated" date above shows when it last changed.</p>
  <h2>10. Contact and grievance officer</h2>
  <p>Cartel Planet Technologies, ${esc(SITE.address)}. Email <a href="mailto:${SITE.email}">${SITE.email}</a>, phone <a href="${phoneHref}">${SITE.phone}</a>. We aim to respond to privacy requests within 30 days.</p>`;

const TERMS = { path: '/terms/', title: 'Terms of Use — Cartel Planet Image Tools', desc: 'Terms for using the free Cartel Planet Image Tools: free use, your content, acceptable use and limits of liability.', h1: 'Terms of use' };
const termsBody = `
  <p class="muted">Last updated: ${updatedHuman}</p>
  <p>By using the image tools at ${SITE.origin} (the "Service"), provided by Cartel Planet Technologies, you agree to these terms.</p>
  <h2>1. Free service</h2>
  <p>The Service is free for personal and commercial use. We may add, change or remove tools at any time.</p>
  <h2>2. Your content</h2>
  <p>Your images stay on your device and remain yours. We claim no rights over them. You are responsible for making sure you have the right to edit and use any image you process, and for how you use the results.</p>
  <h2>3. Acceptable use</h2>
  <p>Don't use the Service for anything unlawful, including infringing copyright, removing watermarks or credits from other people's work without permission, or creating content that harms others. Don't attempt to disrupt, overload or copy the website itself.</p>
  <h2>4. No warranty</h2>
  <p>The Service is provided "as is". We work hard to make the tools accurate, but we don't guarantee that results will meet every requirement (for example, a particular government portal's photo rules). Always check the output before you submit it, and keep your original files.</p>
  <h2>5. Limitation of liability</h2>
  <p>To the extent allowed by law, Cartel Planet Technologies is not liable for any indirect or consequential loss, or loss of data, arising from use of the Service.</p>
  <h2>6. Third-party components</h2>
  <p>The Service uses open-source software including heic2any, UTIF, pako and Lucide icons, under their own licences.</p>
  <h2>7. Governing law</h2>
  <p>These terms are governed by the laws of India. Courts at Ambala, Haryana have jurisdiction.</p>
  <h2>8. Contact</h2>
  <p>Questions about these terms? Email <a href="mailto:${SITE.email}">${SITE.email}</a> or visit the <a href="/contact/">contact page</a>.</p>`;

/* ---------- business page + lead form ---------- */


function businessPage() {
  const p = { ...BUSINESS, faq: [
    ['Are the image tools still free?', 'Yes. Every tool on this site stays free, with no sign-up, no limits and no watermark. Pro is for businesses that need extra features and support.'],
    ['When will Pro be available?', 'We are building it now. Register and you will be among the first to get access, with early-member pricing.'],
    ['What does the free growth check include?', 'We look at your website speed on mobile, basic SEO and how easy it is for a visitor to contact you, and send you the top fixes on WhatsApp or email.'],
    ['Do you work with small businesses?', 'Yes. Most of our clients are small and growing businesses, shops, clinics, coaching institutes and D2C brands across India.'],
  ] };
  const ld = jsonLd(p, null);
  ld['@graph'].push({ '@type': 'Service', name: 'Website, SEO and performance marketing', provider: { '@id': 'https://cartelplanet.in/#org' }, areaServed: 'IN', url: SITE.origin + p.path,
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Cartel Planet services', itemListElement: BUSINESS.services.map(([, n, d]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n, description: d } })) } });
  const utm = (u, c) => `${u}?utm_source=imagetools&utm_medium=referral&utm_campaign=${c}`;
  return `${head(p, ld)}
<body>
${sprite}
${header()}
<main class="biz">
  <section class="hero biz-hero">
    <p class="eyebrow">${ic('crown')} Image Tools Pro · early access</p>
    <h1>${esc(p.h1)}</h1>
    <p class="lead">${esc(p.sub)}</p>
    <div class="hero-actions"><a class="btn primary lg" href="#register" data-cta="biz_hero_register">${ic('rocket')} Register free</a>
    <a class="btn wa lg" href="${waHref('Hi Cartel Planet, I want to know more about Image Tools Pro and your services.')}" target="_blank" rel="noopener" data-cta="biz_hero_whatsapp">${ic('message-circle')} WhatsApp ${SITE.phone}</a></div>
  </section>
  <section class="stat-band" aria-label="Why speed matters">
    <div><strong>53%</strong><span>of mobile visits are likely to be abandoned when a page takes longer than 3 seconds to load (<a href="https://blog.google/products/admanager/the-need-for-mobile-speed/" target="_blank" rel="noopener">Google, 2016</a>).</span></div>
    <div><strong>Images</strong><span>are usually the heaviest part of a web page, so optimising them is the quickest speed win.</span></div>
    <div><strong>Since 2016</strong><span>Cartel Planet has built websites and run marketing for businesses across India.</span></div>
  </section>
  <section class="pro" aria-labelledby="pro-h">
    <h2 id="pro-h">Coming soon in Image Tools Pro</h2>
    <p class="muted">Planned features. Register to get early access and early-member pricing, and tell us what you need most.</p>
    <div class="pro-grid">${BUSINESS.pro.map(([h, t]) => `<div>${ic('badge-check')}<h3>${esc(h)}</h3><p>${esc(t)}</p></div>`).join('')}</div>
  </section>
  <section class="services" aria-labelledby="svc-h">
    <h2 id="svc-h">Done for you by the Cartel Planet team</h2>
    <div class="svc-grid">${BUSINESS.services.map(([icn, n, d, u]) => `<a class="svc" href="${utm(u, 'business_page')}" target="_blank" rel="noopener">${ic(icn)}<h3>${esc(n)}</h3><p>${esc(d)}</p><span>See plans ${ic('arrow-right')}</span></a>`).join('')}</div>
  </section>
  <section class="register-wrap">
    ${leadForm('business_page', 'Register for Pro early access or a free growth check')}
    <aside class="reg-side">
      <h3>Prefer to talk?</h3>
      <a class="contact-card" href="${waHref('Hi Cartel Planet, I want a free growth check for my business.')}" target="_blank" rel="noopener">${ic('message-circle')}<strong>WhatsApp</strong><span>${SITE.phone}</span></a>
      <a class="contact-card" href="${phoneHref}">${ic('phone')}<strong>Call</strong><span>${SITE.phone}</span></a>
      <a class="contact-card" href="mailto:${SITE.email}?subject=${encodeURIComponent('Business enquiry from Image Tools')}">${ic('mail')}<strong>Email</strong><span>${SITE.email}</span></a>
      <div class="contact-card">${ic('map-pin')}<strong>Office</strong><span>${esc(SITE.address)}</span></div>
    </aside>
  </section>
  <section class="faq" aria-labelledby="faq-h">
    <h2 id="faq-h">Questions</h2>
    ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>
</main>
${footer()}
${scriptTags}
</body>
</html>
`;
}

/* ---------- write pages ---------- */
function write(path, html) {
  // Every URL ends in "/" and is served from folder/index.html, which works on any static host.
  const file = join(OUT, path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}
for (const p of PAGES) write(p.path, page(p));
write(SECURITY_PAGE.path, securityPage());
write(CONTACT.path, prosePage(CONTACT, contactBody));
write(PRIVACY.path, prosePage(PRIVACY, privacyBody));
write(TERMS.path, prosePage(TERMS, termsBody));
write(BUSINESS.path, businessPage());
write(ABOUT.path, prosePage(ABOUT, aboutBody()));
writeFileSync(join(OUT, '404.html'), prosePage({ path: '/404', title: 'Page not found — Cartel Planet Image Tools', desc: 'This page does not exist.', h1: 'Page not found' },
  `<p class="lead">This page doesn't exist or has moved. All the image tools are on the home page.</p>${toolGrid()}<p><a class="btn primary" href="/">${ic('arrow-right')} Go to all image tools</a></p>`).replace('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">', '<meta name="robots" content="noindex">'));
// Old links without a trailing slash (/contact, /privacy-policy) are redirected by the host to the folder.

/* ---------- sitemap, robots, llms.txt ---------- */
const all = [...PAGES.map((p) => p.path), BUSINESS.path, ABOUT.path, SECURITY_PAGE.path, CONTACT.path, PRIVACY.path, TERMS.path];
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${all.map((u) => { const pg = PAGES.find((x) => x.path === u); const alt = pg && pg.alt ? [[pg.lang === 'hi' ? 'hi-IN' : 'en-IN', u], [pg.lang === 'hi' ? 'en-IN' : 'hi-IN', pg.alt]].map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE.origin}${h}"/>`).join('') : '';
  return `  <url><loc>${SITE.origin}${u}</loc>${alt}<lastmod>${SITE.updated}</lastmod><priority>${u === '/' ? '1.0' : u.split('/').filter(Boolean).length > 1 ? '0.8' : '0.9'}</priority></url>`; }).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /*?utm_
Disallow: /*?ref=
Disallow: /api/

# AI assistants and answer engines are welcome to read and cite these pages.
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /

Sitemap: ${SITE.origin}/sitemap.xml
`);
writeFileSync(join(OUT, 'llms.txt'), `# Cartel Planet Image Tools

> Free, browser-based image toolkit at ${SITE.origin}. All processing happens locally on the user's device. Images are never uploaded to a server. No sign-up, no limits, no watermark.

## Tools
${TOOLS.map((t) => `- [${t.name}](${SITE.origin}${toolPage[t.id].path}): ${t.desc}`).join('\n')}

## Popular pages
${popular.map(([h, l]) => `- [${l}](${SITE.origin}${h})`).join('\n')}

## Facts
- Opens: JPG, PNG, WEBP, AVIF, GIF, SVG, BMP, ICO, TIFF, HEIC/HEIF, camera RAW (embedded preview)
- Saves: JPG, PNG, WEBP, BMP, ICO, AVIF (where the browser supports it), PDF, ZIP
- Compress to an exact size in KB (for example 20KB for Indian exam and government forms)
- Works offline once loaded; installable as an app
- Publisher: Cartel Planet Technologies, a digital agency in Haryana, India, founded 2016 (${SITE.agencyUrl})
- Privacy details: ${SITE.origin}/security/
- Business services and Image Tools Pro early access: ${SITE.origin}/business/
- Contact: ${SITE.email}, ${SITE.phone} (WhatsApp), ${SITE.address}
- Full text for AI assistants: ${SITE.origin}/llms-full.txt
`);
const strip = (h) => h.replace(/<[^>]+>/g, '');
writeFileSync(join(OUT, 'llms-full.txt'), `# Cartel Planet Image Tools — full reference

> ${ANSWERS['/']}

Website: ${SITE.origin}/
Publisher: Cartel Planet Technologies, ${SITE.address}. Email ${SITE.email}. Phone and WhatsApp ${SITE.phone}. Agency website ${SITE.agencyUrl}
Last updated: ${SITE.updated}

${PAGES.map((pg) => `## ${pg.h1}
URL: ${SITE.origin}${pg.path}${pg.lang === 'hi' ? ' (Hindi)' : ''}

${strip(answerFor(pg))}

${pg.intro.map(([h, t]) => `### ${h}\n${t}`).join('\n\n')}

${pg.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join('\n\n')}
`).join('\n')}
## For business
${BUSINESS.desc}
Planned Pro features: ${BUSINESS.pro.map(([h]) => h).join(', ')}.
Services: ${BUSINESS.services.map(([, n, d]) => `${n} (${d})`).join(' ')}
`);
mkdirSync(join(OUT, '.well-known'), { recursive: true });
const expires = new Date(Date.UTC(+SITE.updated.slice(0, 4) + 1, +SITE.updated.slice(5, 7) - 1, +SITE.updated.slice(8, 10))).toISOString().replace('.000', '');
writeFileSync(join(OUT, '.well-known/security.txt'), `Contact: mailto:${SITE.email}
Contact: tel:${SITE.phone.replace(/\s/g, '')}
Expires: ${expires}
Preferred-Languages: en, hi
Canonical: ${SITE.origin}/.well-known/security.txt
Policy: ${SITE.origin}/security/
`);
writeFileSync(join(OUT, 'humans.txt'), `/* TEAM */
Made by: Cartel Planet Technologies
Site: ${SITE.agencyUrl}
Contact: ${SITE.email}
From: Ambala Cantt, Haryana, India

/* SITE */
Last update: ${SITE.updated}
Standards: HTML5, CSS3, ES2020, PWA
Components: heic2any, UTIF, pako, Lucide icons
`);
if (SITE.indexNowKey) writeFileSync(join(OUT, SITE.indexNowKey + '.txt'), SITE.indexNowKey);

console.log('Built', all.length, 'pages into', OUT);
