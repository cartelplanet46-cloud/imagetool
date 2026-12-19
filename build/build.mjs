// Builds every HTML page, the sitemap and llms.txt into /public.
// Usage: node build/build.mjs   (needs `npm install` once for the icon set)
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SITE, TOOLS, PAGES, SECURITY_PAGE } from './site-data.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- icons: inline SVG sprite from lucide-static (ISC licence) ---------- */
const ICONS = [...new Set([...TOOLS.map((t) => t.icon), 'upload', 'shield-check', 'plus', 'trash-2', 'zap', 'download', 'x', 'arrow-up', 'arrow-down',
  'rotate-ccw', 'rotate-cw', 'flip-horizontal-2', 'flip-vertical-2', 'check', 'arrow-right', 'map-pin', 'moon', 'sun', 'share-2', 'wifi-off',
  'infinity', 'smartphone', 'lock', 'sparkles', 'layers', 'gauge', 'monitor-down', 'heart'])];
const iconDir = join(ROOT, 'node_modules/lucide-static/icons');
const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' + ICONS.map((n) => {
  const f = join(iconDir, n + '.svg');
  if (!existsSync(f)) throw new Error('Missing icon ' + n);
  const inner = readFileSync(f, 'utf8').replace(/<!--.*?-->/s, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
  return '<symbol id="i-' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + '</symbol>';
}).join('') + '</svg>';
const ic = (n, cls) => `<svg class="i ${cls || ''}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;

/* ---------- cache-busting ---------- */
const hash = (p) => createHash('sha1').update(readFileSync(join(OUT, p))).digest('hex').slice(0, 8);
const asset = (p) => `/${p}?v=${hash(p)}`;

/* ---------- shared fragments ---------- */
const toolPage = Object.fromEntries(TOOLS.map((t) => [t.id, PAGES.find((p) => p.tool === t.id && !p.preset && !p.hub)]));
const META = Object.fromEntries(TOOLS.map((t) => {
  const p = toolPage[t.id];
  return [t.id, { path: p.path, title: p.title, h1: p.h1, sub: p.sub }];
}));

const tabs = (active) => `<nav class="tool-tabs" aria-label="Image tools">${TOOLS.map((t) =>
  `<a href="${toolPage[t.id].path}" data-tool="${t.id}"${t.id === active ? ' aria-current="page"' : ''}>${ic(t.icon)}<span>${esc(t.name)}</span></a>`).join('')}</nav>`;

const toolGrid = () => `<div class="tool-grid">${TOOLS.map((t) =>
  `<a class="tool-card" href="${toolPage[t.id].path}" data-tool="${t.id}">${ic(t.icon)}<strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></a>`).join('')}</div>`;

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
  <div class="head-actions">
    <button type="button" class="btn ghost sm" data-install hidden>${ic('monitor-down')} Install app</button>
    <button type="button" class="btn ghost sm hide-sm" data-share-site>${ic('share-2')} Share</button>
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
    <div>${ic('layers')}<h3>13 tools, one workspace</h3><p>Resize, then watermark, then compress, without uploading again. Your images move with you between tools.</p></div>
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
    <li><strong>Pick a tool and settings</strong><span>Live previews show the result before you save. Switch tools any time and your images stay loaded.</span></li>
    <li><strong>Download</strong><span>Save one file or everything as a ZIP. Your originals are never changed.</span></li>
  </ol>
</section>`;

const cta = `
<section class="agency" aria-labelledby="agency-h">
  <div>
    <h2 id="agency-h">Need more than image tools?</h2>
    <p>These tools are built by <strong>Cartel Planet Technologies</strong>, a digital agency in Haryana, India, since 2016. We design fast websites, run SEO and performance marketing, and build custom web apps for growing brands.</p>
  </div>
  <a class="btn primary" href="${SITE.agencyUrl}?utm_source=imagetools&utm_medium=referral&utm_campaign=footer_cta" target="_blank" rel="noopener">Talk to Cartel Planet ${ic('arrow-right')}</a>
</section>`;

const footer = () => `
<footer class="site-foot">
  <div class="foot-grid">
    <div>
      <img src="/assets/img/logo.webp" width="120" height="73" alt="Cartel Planet" loading="lazy">
      <p>Free image tools that run in your browser. Built by Cartel Planet Technologies, Haryana, India, since 2016.</p>
      <p class="foot-privacy">${ic('shield-check')} Images are processed on your device and never uploaded. <a href="/security/">How it works</a></p>
    </div>
    <nav aria-label="Tools"><h3>Tools</h3>${TOOLS.map((t) => `<a href="${toolPage[t.id].path}">${esc(t.name)}</a>`).join('')}</nav>
    <nav aria-label="Popular"><h3>Popular</h3>${popular.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join('')}</nav>
  </div>
  <div class="foot-bottom"><span>© ${SITE.updated.slice(0, 4)} Cartel Planet Technologies</span><span><a href="/security/">Privacy &amp; security</a> · <a href="${SITE.agencyUrl}" target="_blank" rel="noopener">cartelplanet.in</a></span></div>
</footer>`;

const analytics = SITE.gaId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${SITE.gaId}');</script>` : '';

function head(p, ld) {
  const url = SITE.origin + p.path;
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cartel Planet Image Tools">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.origin}/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Cartel Planet Image Tools: compress, resize, convert and edit images free, with no upload">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${SITE.origin}/og-image.png">
<meta name="google-site-verification" content="GmnGJil30RB_IhRmEOTWLd09nC2gh0M-Hbqn3_QRAnY">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#fb6200">
<script>(function(){var t=localStorage.getItem('cp-theme');if(t)document.documentElement.dataset.theme=t;})();</script>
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
      browserRequirements: 'Requires JavaScript and a modern browser', description: p.desc, inLanguage: 'en-IN', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      featureList: TOOLS.map((t) => t.name + ': ' + t.desc), publisher: { '@id': 'https://cartelplanet.in/#org' },
    },
    {
      '@type': 'Organization', '@id': 'https://cartelplanet.in/#org', name: 'Cartel Planet Technologies', url: SITE.agencyUrl,
      logo: SITE.origin + '/assets/img/logo.png', foundingDate: '2016', address: { '@type': 'PostalAddress', addressRegion: 'Haryana', addressCountry: 'IN' },
      ...(SITE.social.filter(Boolean).length ? { sameAs: SITE.social.filter(Boolean) } : {}),
    },
    { '@type': 'WebSite', '@id': SITE.origin + '/#website', url: SITE.origin + '/', name: 'Cartel Planet Image Tools', publisher: { '@id': 'https://cartelplanet.in/#org' }, inLanguage: 'en-IN' },
  ];
  if (p.faq) graph.push({ '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (p.path !== '/') {
    const crumbs = [{ name: 'Image Tools', item: SITE.origin + '/' }];
    const parent = p.path.split('/').filter(Boolean);
    if (parent.length > 1) { const pp = PAGES.find((x) => x.path === '/' + parent[0] + '/'); if (pp) crumbs.push({ name: pp.h1, item: SITE.origin + pp.path }); }
    crumbs.push({ name: p.h1, item: SITE.origin + p.path });
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function page(p) {
  const tool = TOOLS.find((t) => t.id === p.tool);
  const related = PAGES.filter((x) => x.tool === p.tool && x.path !== p.path).slice(0, 6);
  return `${head(p, jsonLd(p, p.hub ? null : tool.name))}
<body>
${sprite}
<a class="skip" href="#app">Skip to the tool</a>
${header()}
<main>
  <section class="hero">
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
  <section class="content">
    ${p.intro.map(([h, t]) => `<article><h2>${esc(h)}</h2><p>${esc(t)}</p></article>`).join('\n    ')}
    ${related.length ? `<p class="related">Related: ${related.map((r) => `<a href="${r.path}">${esc(r.h1)}</a>`).join(' · ')}</p>` : ''}
  </section>
  <section class="all-tools" aria-labelledby="all-h"><h2 id="all-h">${p.hub ? 'All image tools' : 'More free image tools'}</h2>${toolGrid()}</section>
  ${steps}
  ${why}
  <section class="faq" aria-labelledby="faq-h">
    <h2 id="faq-h">Frequently asked questions</h2>
    ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>
  ${cta}
</main>
${footer()}
<script type="application/json" id="cp-tools">${JSON.stringify(META)}</script>
<script src="${asset('assets/js/lib.js')}" defer></script>
<script src="${asset('assets/js/app.js')}" defer></script>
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
  <p>Your images exist only in the browser tab while you work. Close or refresh the tab and they are gone. We have no server that could keep a copy.</p>
  <h2>What we do collect</h2>
  <p>The website may use privacy-friendly analytics to count page visits and which tools are used, so we know what to improve. Analytics never receive your images, file names or image contents.</p>
  <h2>Hidden data in your photos</h2>
  <p>Photos from phones usually include the GPS location where they were taken, plus the date and the device model. Use the <a href="/remove-exif/">Remove EXIF tool</a> to see and remove this before sharing photos online.</p>
  <h2>Open formats, open code</h2>
  <p>HEIC and TIFF decoding use the open-source heic2any, UTIF and pako libraries, served from this website. Icons are from Lucide. There are no third-party trackers inside the tools.</p>
  <p><a class="btn primary" href="/">${ic('arrow-right')} Back to the image tools</a></p>
</main>
${footer()}
<script src="${asset('assets/js/lib.js')}" defer></script>
<script src="${asset('assets/js/app.js')}" defer></script>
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

/* ---------- sitemap, robots, llms.txt ---------- */
const all = [...PAGES.map((p) => p.path), SECURITY_PAGE.path];
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${all.map((u) => `  <url><loc>${SITE.origin}${u}</loc><lastmod>${SITE.updated}</lastmod><priority>${u === '/' ? '1.0' : u.split('/').filter(Boolean).length > 1 ? '0.8' : '0.9'}</priority></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /*?utm_
Disallow: /*?ref=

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
`);

console.log('Built', all.length, 'pages into', OUT);
