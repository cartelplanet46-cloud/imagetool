# Cartel Planet Image Tools

Free, private image tools for **https://image.cartelplanet.in**. Every tool runs in the visitor's browser, so images are never uploaded.

## What's inside

31 tools in one workspace. Add images once, then move between tools: files, results and history carry over, with undo, redo and back to original. The original file is never changed. See [docs/GAP-ANALYSIS.md](docs/GAP-ANALYSIS.md) for what changed in December 2026 and why.

| Tool | What it does |
| --- | --- |
| Compress | Target size in KB (20KB, 50KB…) or quality %, optional max width, WEBP/JPG/PNG |
| Resize | Percent, exact pixels, or presets (Instagram, YouTube, passport 35×45 mm, product 2000×2000…) |
| Convert | To JPG, PNG, WEBP, BMP, ICO, AVIF (when the browser supports it). Opens HEIC, TIFF, SVG, GIF, BMP, camera RAW |
| Crop | Drag box, fixed ratios, exact pixels, same crop for a batch |
| Rotate & flip | 90° steps, mirror, straighten ±45° |
| Filters | 10 presets + brightness, contrast, saturation, warmth, hue, vignette, sharpen, blur |
| Watermark | Text or logo, 9 positions or tiled, size/opacity |
| Remove EXIF | Shows GPS location, camera and date; strips them (JPG/PNG losslessly) |
| Image to PDF | Many images to one PDF, A4/Letter/Legal/fit, margins, page order |
| Combine | Side by side, stacked or grid collage |
| Favicon | favicon.ico + all PNG sizes + manifest + HTML snippet, as a ZIP |
| Colour palette | Dominant colours + click-to-pick, HEX/RGB/HSL, CSS variables |
| Base64 | Image to data URI (copy as `<img>` or CSS) and back |
| SVG compressor | Smaller SVG, scripts and outside links removed, before and after compared pixel by pixel |
| Social media sizes | One picture to every ticked size, with the subject kept in view |
| Image splitter | Rows and columns or exact piece size, numbered, ZIP |
| Add grid | Lines, square cells, diagonals, cell numbers |
| Profile picture cropper | Circle, square, rounded or custom ratio, with small previews |
| Size, resolution, aspect ratio and DPI checkers | Read from the file itself, with copy, CSV and JSON |
| Metadata viewer | EXIF, IPTC, XMP and ICC. GPS stays covered until asked for |
| Image quality analyzer | Sharpness, exposure and compression, judged for web, social and print |
| Website image audit | Finds heavy or unsuitable images and makes optimised copies. Also checks pasted links or HTML |
| DPI converter | Changes DPI without touching pixels, or resizes for a print size |
| DPI, PPI, pixels to inches, print size and aspect ratio calculators | With the formula shown |

Also: Contact, Privacy Policy and Terms pages, batch processing with ZIP download, paste from clipboard, drag anywhere, live before/after preview, dark mode, installable app (PWA) that works offline, 56 pages. Layout: a sidebar with five categories on desktop, a tool grid and a fixed action button on phones (tested 320 px to 1920 px).

## Folder layout

```
public/            ← upload the CONTENTS of this folder to the web root of image.cartelplanet.in
  index.html       hub page (all tools)
  compress/…       one folder per landing page (compress/image-to-20kb/, convert/heic-to-jpg/, …)
  assets/css/app.css
  assets/js/lib.js     image engine (decode, encode, resize, ZIP, PDF, EXIF)
  assets/js/app.js     user interface, workspace and the original tools
  assets/js/tools.js   the 18 tools added in December 2026
  assets/js/meta.js    reads file headers and metadata, writes DPI
  assets/js/calc.js, svg.js, pixels.js (worker), presets.js (social and print sizes)
  assets/js/vendor/    heic2any (HEIC), UTIF + pako (TIFF) — loaded only when needed
  sw.js, site.webmanifest, icons, og-image.png, sitemap.xml, robots.txt, llms.txt
build/             page content (site-data.mjs, new-tools.mjs), the generator (build.mjs) and the service worker (sw.js)
docs/              feature gap analysis
test/              tests (251 checks) and sample images
```

## Deploy

Upload everything inside `public/` to the site root (cPanel File Manager, FTP, Netlify, Vercel, Cloudflare Pages or GitHub Pages all work). The site must be served at the domain root because paths start with `/`. No server code or database is needed.

After deploying:
1. In Google Search Console, submit `https://image.cartelplanet.in/sitemap.xml`.
2. Test a share preview at https://www.opengraph.xyz/ with the home page URL.

## Edit content or add a landing page

1. Edit `build/site-data.mjs` (titles, descriptions, FAQ, new pages, your GA4 ID in `SITE.gaId`, social profile links in `SITE.social`).
2. Run:
   ```
   npm install
   npm run build
   ```
3. Upload `public/` again.

## Test

```
npm run serve          # serves public/ on http://localhost:8080
npm test               # in a second terminal; needs Playwright with Chromium
node test/tools.mjs http://localhost:8080 svg,split   # only some groups
```

`unit.mjs` tests the maths and file parsers, `e2e.mjs` the original tools, `tools.mjs` the workspace and new tools, `pages.mjs` every page at 12 widths plus links and SEO tags. If the number of checks changes, update `SITE.checks` in `build/site-data.mjs`.

Screenshots and output files land in `test/output/`.

## Browser support

Built for current Chrome, Edge, Firefox and Safari. Automated tests run in Chromium only, with Safari's export limits simulated. WEBP export is not available in Safari, and the tools choose JPG or PNG there instead. AVIF export appears only where the browser can encode it. GIF and TIFF cannot be created by browsers, so they are input-only.
