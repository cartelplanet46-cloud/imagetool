# Feature gap analysis

Date: 26 December 2026. ImageGauge was used only to see which features people expect. No text, design, graphics or code was taken from it.

## Before the upgrade

A static site: 13 tools, 38 pages, all processing in the browser, an installable offline app, English and Hindi pages, and an automated test with 47 checks. There was no image analysis, no DPI or print help, no SVG tool and no undo. Moving to another tool kept the files, but an unsaved result was lost.

## Feature by feature

| Feature | ImageGauge | Before | Now | Page |
| --- | --- | --- | --- | --- |
| Image size checker | Yes | No | New | /image-size-checker/ |
| Resolution checker | Yes | No | New | /image-resolution-checker/ |
| Aspect ratio finder | Yes | No | New | /aspect-ratio-finder/ |
| Aspect ratio calculator | Yes | No | New | /aspect-ratio-calculator/ |
| DPI checker | Yes | No | New | /dpi-checker/ |
| DPI converter | Yes | No | New, without touching pixels | /dpi-converter/ |
| DPI calculator | Yes | No | New | /dpi-calculator/ |
| PPI calculator | Yes | No | New | /ppi-calculator/ |
| Pixels to inches | Yes | No | New, both directions | /pixels-to-inches/ |
| Print size calculator | Yes | No | New | /print-size-calculator/ |
| Metadata viewer | Yes | Part of Remove EXIF | New full viewer, GPS hidden until asked for | /image-metadata-viewer/ |
| Metadata remover | Yes | Yes | Kept, now also lossless for WEBP | /remove-exif/ |
| SVG compressor | Yes | No | New, removes scripts and trackers, compares the pixels | /svg-compressor/ |
| Image splitter | Yes | No | New | /image-splitter/ |
| Add grid | Yes | No | New | /add-grid-to-photo/ |
| Profile picture cropper | Yes | No | New | /profile-picture-cropper/ |
| Rotator | Yes | Yes | Upgraded, 180° added | /rotate/ |
| Website image audit | No | No | New | /website-image-audit/ |
| Image quality analyzer | No | No | New | /image-quality-analyzer/ |
| Social media sizes | No | A few resize presets | New, every size in one go | /social-media-image-sizes/ |
| Compress, resize, convert, crop, filters, watermark, PDF, combine, favicon, palette, Base64 | No | Yes | Kept | Unchanged addresses |

## Workspace

| Need | Before | Now |
| --- | --- | --- |
| Upload once, use every tool | Files carried over, results did not | Files, results and history carry over |
| Undo, redo, back to original | No | Yes. The original file is never changed |
| Tool menu | 13 in a list | 5 categories, search in the menu and on the home page |
| Reports | No | Copy, CSV and JSON for every checker |
| Heavy filters | Froze the page | Run in a background worker |
| Offline | Pages already visited | Every tool after the first visit |

## Deliberate choices

- **No FAQPage markup.** Google stopped showing FAQ rich results on 7 May 2026. The questions are still on the pages. `WebApplication`, breadcrumb and how-to information stay.
- **The website audit works on images, not on a live address.** Browsers do not let one site read another, and a crawler would need a server. The page also takes pasted links or HTML. That loads the pictures from their own website, only when the button is pressed.
- **Quality results are estimates**, and the page says so. Sharpness is measured from fine detail, so fog or a plain background can score low.
- **DPI on WEBP.** WEBP files rarely carry a DPI that programs read, so the converter saves those as JPG.
- **No visitor data is stored.** Images, metadata and history stay in memory and go when the tab closes.

## Known limits

- Automated tests run in Chromium. Safari's missing WEBP and AVIF export and older browsers without workers are simulated, but the site has not been run in real Safari or Firefox for this release.
- GIF, TIFF, HEIC and RAW can be opened but not saved, because browsers cannot write them. Animated GIF opens as its first frame.
- Social networks change their recommended sizes. The list is in `public/assets/js/presets.js`, and the sources are linked on the page.
