# Marketing kit — Cartel Planet Image Tools

## Positioning (one line)
**Every image tool you need. Free, no sign-up, and your photos never leave your device.**

Why it wins against TinyPNG, iLoveIMG, Compress2Go and similar sites:
- **Private**: nothing is uploaded. Strong for ID photos, documents, client work and kids' photos.
- **No limits, no watermark, no paywall.** Many competitors cap file count or size on free plans.
- **13 tools in one workspace**: resize → watermark → compress without re-uploading.
- **Built for India's real tasks**: exam/government form KB limits, passport photo, signature size.
- **Works offline and installs like an app.**

## Target audiences and the page to send each one to
| Audience | Pain | Landing page |
| --- | --- | --- |
| Students and job seekers (SSC, UPSC, banking, state exams) | Photo/signature must be under 20KB or 50KB | /compress/image-to-20kb/ , /compress/image-to-50kb/ , /resize/passport-photo/ |
| iPhone users | HEIC photos won't open on Windows or upload to sites | /convert/heic-to-jpg/ |
| Small online sellers (Shopify, Meesho, Amazon, Instagram shops) | Product photos must be square, light, branded | /resize/ (Product 2000×2000), /watermark/ , /compress/ |
| Bloggers, web developers, agencies | Slow pages, need WEBP, favicons | /convert/jpg-to-webp/ , /favicon-generator/ , /image-to-base64/ |
| Privacy-conscious users, parents | Photos reveal home location | /remove-exif/ |
| Office/admin staff | Combine scans into one PDF | /image-to-pdf/ |

## SEO: keywords each page targets
- compress image to 20kb, photo size reducer in kb, reduce image size to 50kb, compress jpeg to 100kb
- heic to jpg, convert iphone photo to jpg, png to jpg, webp to jpg, jpg to webp
- passport size photo maker online, resize image to 35x45 mm
- remove exif data online, remove location from photo
- image to pdf, jpg to pdf without upload
- favicon generator, image colour picker, image to base64

Next pages worth adding in `build/site-data.mjs` (copy an existing entry and change the preset):
`/compress/image-to-10kb/`, `/compress/image-to-200kb/`, `/resize/signature/` (preset `signature`), `/resize/instagram/` (preset `ig-post`), `/resize/youtube-thumbnail/` (preset `yt-thumb`).

## Launch checklist
1. Deploy `public/`, then submit the sitemap in Google Search Console and Bing Webmaster Tools.
2. Add your GA4 ID in `build/site-data.mjs` → `SITE.gaId`, rebuild. The site already sends these events: `images_added`, `tool_view`, `tool_run`, `download`, `share_click`, `pwa_install`.
3. Fill in real LinkedIn / Instagram / X profile URLs in `SITE.social` (helps Google connect the brand).
4. Link to the tools from cartelplanet.in (header menu "Free tools" and footer). Internal links from your main domain are the fastest ranking boost.
5. List the tool on: Product Hunt, AlternativeTo (as an alternative to TinyPNG, iLoveIMG, Squoosh), SaaSHub, Indie Hackers, and free-tools directories.
6. Answer questions on Quora and Reddit (r/IndiaJobs, r/Indian_Academia, r/photography, r/webdev) where people ask how to reduce photo size or convert HEIC, and link the exact landing page.
7. Make 3 short screen recordings (15–30 s) for Reels/Shorts: "Photo to 20KB in 5 seconds", "iPhone HEIC to JPG on Windows", "Remove location from your photos".

## Ready-to-post copy

**LinkedIn / Facebook**
> We built a free image toolkit that never uploads your photos. Compress to 20KB for exam forms, convert iPhone HEIC to JPG, resize for Instagram, watermark product photos, remove hidden GPS data, and turn images into a PDF. 13 tools, no sign-up, no limits, works offline.
> Try it: https://image.cartelplanet.in

**Instagram / Reels caption**
> Form says "photo must be under 20KB"? 😩 Do it in 5 seconds, free, on your phone. Nothing gets uploaded. 🔒
> Link in bio → image.cartelplanet.in
> #photoresize #20kb #sscexam #govtjobs #iphonetips #heic #smallbusinessindia

**WhatsApp share**
> Free tool to reduce photo size to 20KB / 50KB, make passport photos and convert iPhone photos to JPG. Works on phone, no app needed, nothing uploaded: https://image.cartelplanet.in/compress/image-to-20kb/

**X (Twitter)**
> Free image tools that run 100% in your browser. No uploads, no limits, no watermark. Compress to any KB, HEIC→JPG, resize, crop, watermark, strip EXIF, image→PDF, favicons. https://image.cartelplanet.in

**Product Hunt tagline**
> 13 free image tools that never upload your photos

## Lead generation for the agency
Every page ends with a "Talk to Cartel Planet" block linking to cartelplanet.in with UTM tags (`utm_source=imagetools&utm_medium=referral&utm_campaign=footer_cta`), so agency leads from the tools show up in your analytics.

## Things to avoid
Don't add invented testimonials, star ratings or "happy users" counters. The old page had stock-photo reviews with mismatched names and counters that went up on a timer; Google's spam policies and India's consumer protection rules on fake reviews both penalise this. Once real users leave feedback (with permission), add those instead.

## December 2026 marketing update

**Domain decision:** keep `image.cartelplanet.in`. A new domain starts with zero authority and splits the brand. Fix the overlap with `cartelplanet.in/tools/compress-image-to-20kb` and `/tools/passport-photo-resizer`: either 301-redirect those two pages to the matching pages here, or add a canonical tag pointing here, and link the main site's /tools hub to this subdomain.

**Lead capture**
- `/business/` page: Image Tools Pro early-access list (planned features, edit `BUSINESS.pro` in `build/site-data.mjs`) and done-for-you services.
- Registration form on `/business/` and `/contact/` posts to `/api/lead.php`, which emails `contact@cartelplanet.in` and keeps a CSV in `private-leads/` one level above `public_html`. If the server fails, the form opens WhatsApp with the details filled in.
- Every tool shows a matching offer after the result (for example "Is your website slow because of heavy images?") with Register and WhatsApp buttons.
- Floating WhatsApp button on every page, "Get Pro free" in the header, "Powered by Cartel Planet" under every tool.

**GA4 events** (once `gaId` is set): `cta_click`, `whatsapp_click`, `form_start`, `generate_lead`, plus the tool events. Mark `generate_lead` and `whatsapp_click` as key events (conversions) in GA4 and import them into Google Ads.

**SEO / AEO / GEO**
- "Quick answer" box on every tool page, HowTo + FAQ + Breadcrumb + Organization schema.
- New pages: compress to 10KB, 30KB, 200KB; signature resize; Instagram; YouTube thumbnail; JPG to PDF; Hindi 20KB and passport pages with hreflang.
- `llms.txt`, `llms-full.txt`, AI crawlers allowed in robots.txt, `/.well-known/security.txt`, `humans.txt`, IndexNow key file.

**After upload:** flush the Hostinger CDN cache, submit the sitemap in Google Search Console and Bing Webmaster Tools, and send one test form to check the email arrives (check spam the first time).

## One search system: SEO + AEO + GEO + XEO (added 23 Dec 2026)

These are not separate tricks. One set of pages has to be trusted, well structured, readable by AI crawlers and worth citing.

| Layer | What it means | What the site now does |
|---|---|---|
| SEO | Rank in Google/Bing | Unique title, description and H1 per page; clean trailing-slash URLs; sitemap with hreflang; visible breadcrumbs plus BreadcrumbList; fast static pages |
| AEO | Be the quoted answer (featured snippets, voice, AI Overviews) | "Quick answer" box at the top of each page; FAQPage and HowTo schema; `speakable` markup on the H1 and answer |
| GEO | Get cited by ChatGPT, Perplexity, Gemini, Claude | AI crawlers allowed in robots.txt; `llms.txt` and `llms-full.txt`; factual, dated answers with official sources |
| E-E-A-T (trust, under all of them) | Show who made it and why it's reliable | `/about/` page (who, how we test, where the rules come from, corrections); "Written and tested by the Cartel Planet team · Last reviewed" byline; `Sources` section with official links (Indian mission ICAO guideline, YouTube Help, Google); WebPage schema with author, reviewedBy, dateModified and citation; Organization with address, phone, socials |
| XEO (cross-platform search) | Be found inside YouTube, Instagram, Pinterest and similar apps, not only Google | On-site: social presets kept current (YouTube 4K, Instagram 3:4). Off-site: the content kit below |

**Facts corrected after checking official sources:**
- YouTube now recommends 3840×2160 thumbnails, up to 50 MB. A 4K preset was added and the page was updated.
- Indian missions ask for ICAO-compliant passport photos at 630×810 px on a white background. This is now the default passport preset; the print size 413×531 is kept.

**Check in Hostinger:** if hPanel has any bot-protection or "block AI crawlers" setting switched on for this domain, turn it off for this site, or AI engines cannot read it.

### XEO content kit (post weekly)
Short screen-recordings (15–30 s) of a tool doing one job. Use the keyword at the start of the title, say it out loud in the video, and put it in the caption and on-screen text.

1. **"Photo ko 20KB kaise kare | SSC / UPSC form photo in 10 seconds"**. Caption: "Exam form photo 20KB se kam karna hai? Free tool, no app, no upload 👉 image.cartelplanet.in/compress/image-to-20kb/". Hashtags: #20kbphoto #sscform #govtjobs #photoresize
2. **"Passport size photo online free (630×810, white background)"**, linking to /resize/passport-photo/.
3. **"iPhone HEIC to JPG on Windows, free"**, linking to /convert/heic-to-jpg/.
4. **"Remove location from photos before posting"**, linking to /remove-exif/. Privacy angle, good for Reels.
5. **"Website slow? Your images are the problem"**: a before/after of a client's page weight, ending with "Free check: image.cartelplanet.in/business/". This one sells the agency.

Rules: write titles like search queries; set alt text on every Instagram post; pin a comment with the link; reply to every comment, since engagement helps in-app search; reuse the same video on YouTube Shorts, Instagram Reels and Facebook, plus a Pinterest pin of the thumbnail. When videos exist, embed each one on its tool page and add VideoObject schema.

### Off-site trust (helps every layer)
- Fill in the Google Business Profile for Cartel Planet and link it to image.cartelplanet.in.
- Get listed in "free image tools" roundups, Product Hunt and AlternativeTo, and on Indian job/exam blogs that explain photo size rules. Being mentioned is what AI answers cite.
- Main site: 301 or canonical its duplicate /tools image pages to this subdomain, and link to it from the /tools hub and the footer.
