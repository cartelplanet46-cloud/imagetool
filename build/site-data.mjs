// Content for every page of image.cartelplanet.in.
// Edit copy here, then run `node build/build.mjs` to regenerate /public.

import { NEW_TOOLS, NEW_PAGES, NEW_ANSWERS, NEW_SOURCES } from './new-tools.mjs';

export const SITE = {
  origin: 'https://image.cartelplanet.in',
  brand: 'Cartel Planet',
  agencyUrl: 'https://cartelplanet.in/',
  updated: '2026-12-26',
  // Number of checks in the test suite (npm test prints it). Shown on the About page.
  checks: 251,
  // Bing Webmaster Tools verification code (content of msvalidate.01). Leave empty if not used.
  bingVerify: '',
  // IndexNow key: the file /<key>.txt is generated automatically. Change only if you rotate the key.
  indexNowKey: 'c7f3a91e5b2d4e8f9a6c1b0d3e2f4a5b',
  // Paste your GA4 Measurement ID (G-XXXXXXX) to turn on analytics. Leave empty to disable.
  gaId: '',
  // Fill in real profile URLs to strengthen brand signals in search. Empty entries are skipped.
  social: ['https://www.linkedin.com/company/cartelplanet-technologies', 'https://www.instagram.com/cartelplanettechnologies/', 'https://x.com/cartelplanet46', 'https://www.facebook.com/profile.php?id=61592321501925'],
  email: 'contact@cartelplanet.in',
  phone: '+91 90537 91515',
  whatsapp: '919053791515',
  address: '#41-A, Gobind Nagar, Ambala Cantt-133001, Haryana, India',
};

// Menu categories, in display order. The id is also the anchor of the section on the home page.
export const CATS = [
  { id: 'optimize', name: 'Optimize', icon: 'zap', desc: 'Make images smaller, the right size and the right format.' },
  { id: 'edit', name: 'Edit', icon: 'crop', desc: 'Crop, rotate, colour, watermark, split and combine.' },
  { id: 'analyze', name: 'Analyze', icon: 'scan-search', desc: 'See the size, resolution, ratio, DPI, metadata and quality of any image.' },
  { id: 'print', name: 'DPI & Print', icon: 'printer', desc: 'Change DPI and work out print sizes, pixels and screen density.' },
  { id: 'privacy', name: 'Privacy & Documents', icon: 'shield-check', desc: 'Remove hidden data, make PDFs, and create codes, colours and icons.' },
];

// Tools, in display order. id must match a tool in assets/js/app.js or tools.js, cat a category above.
// find: extra words for the tool search. Tools without a cta show no business card after results.
const BASE_TOOLS = [
  { cat: 'optimize', id: 'compress', name: 'Compress', icon: 'image-down', desc: 'Shrink to any KB size',
    cta: { title: 'Is your website slow because of heavy images?', text: 'Cartel Planet can optimise every image on your website and speed it up, so you rank higher on Google and lose fewer visitors.', button: 'Get a free website speed check', interest: 'Website speed & image optimisation' }, how: 'Add your images, set the target size in KB or a quality level, then press Compress.' },
  { cat: 'optimize', id: 'resize', name: 'Resize', icon: 'scaling', desc: 'Pixels, %, social sizes',
    cta: { title: 'Posting for your business every day?', text: 'Let Cartel Planet run your social media: on-brand creatives in the right size for every platform, every week.', button: 'Talk about social media marketing', interest: 'Social media & ads' }, how: 'Add your images, pick percent, exact pixels or a preset like Instagram or passport, then press Resize.' },
  { cat: 'optimize', id: 'convert', name: 'Convert', icon: 'repeat', desc: 'JPG, PNG, WEBP, HEIC…',
    cta: { title: 'Selling online?', text: 'We build fast e-commerce stores with product images that load instantly in WEBP, on Shopify or custom.', button: 'Get an e-commerce quote', interest: 'New website / online store' }, how: 'Add your images, choose the format to convert to, then press Convert.' },
  { cat: 'edit', id: 'crop', name: 'Crop', icon: 'crop', desc: 'Free or fixed ratio',
    cta: { title: 'Selling products online?', text: 'We build e-commerce stores and catalogues where every product image is clean, consistent and fast.', button: 'Talk about your online store', interest: 'New website / online store' }, how: 'Add your image, drag the crop box or pick a ratio, then press Crop.' },
  { cat: 'edit', id: 'rotate', name: 'Rotate & flip', icon: 'rotate-cw', desc: 'Turn and straighten',
    cta: { title: 'Want a website that looks right on every phone?', text: 'We design and build fast, mobile-first business websites.', button: 'Get a website quote', interest: 'New website / online store' }, how: 'Add your images, rotate or flip them, straighten if needed, then press Rotate.' },
  { cat: 'edit', id: 'edit', name: 'Filters', icon: 'sliders-horizontal', desc: 'Brightness, colour, effects',
    cta: { title: 'Want your brand to look premium everywhere?', text: 'From logo to social creatives, Cartel Planet builds a consistent brand look that customers trust.', button: 'Talk about branding', interest: 'Branding & creatives' }, how: 'Add your images, choose a filter or move the sliders, then press Apply edits.' },
  { cat: 'edit', id: 'watermark', name: 'Watermark', icon: 'stamp', desc: 'Text or logo',
    cta: { title: 'Protecting your brand online?', text: 'We grow brands with SEO, social media and Google/Meta ads that bring paying customers, not just likes.', button: 'Get a growth plan', interest: 'SEO & Google/Meta ads' }, how: 'Add your images, type your text or upload your logo, choose the position, then press Add watermark.' },
  { cat: 'privacy', id: 'exif', name: 'Remove EXIF', icon: 'shield-off', desc: 'Strip location & data',
    cta: { title: "Care about your customers' privacy?", text: "We build secure websites and apps with privacy designed in from day one.", button: 'Talk to our developers', interest: 'Custom tool or software' }, how: 'Add your photos, see what hidden data they contain, then press Remove metadata.' },
  { cat: 'privacy', id: 'pdf', name: 'Image to PDF', icon: 'file-text', desc: 'Many images, one PDF',
    cta: { title: 'Still sharing documents as photos?', text: 'We build simple business software for billing, documents, CRM and automation that saves your team hours every week.', button: 'Automate my business', interest: 'Custom tool or software' }, how: 'Add your images, put them in order, choose the page size, then press Create PDF.' },
  { cat: 'edit', id: 'combine', name: 'Combine', icon: 'layout-grid', desc: 'Join side by side or grid',
    cta: { title: 'Need ads that convert?', text: 'Before-and-after and comparison creatives are our speciality in Meta and Google ad campaigns.', button: 'Get an ads plan', interest: 'SEO & Google/Meta ads' }, how: 'Add two or more images, choose side by side, stacked or grid, then press Combine images.' },
  { cat: 'privacy', id: 'favicon', name: 'Favicon', icon: 'app-window', desc: 'Every icon size + ICO',
    cta: { title: 'Building a new website?', text: 'Cartel Planet designs and builds fast, SEO-ready websites, favicons included.', button: 'Get a website quote', interest: 'New website / online store' }, how: 'Add your logo, choose the shape and padding, then press Generate favicons.' },
  { cat: 'privacy', id: 'palette', name: 'Colour palette', icon: 'palette', desc: 'Pick and extract colours',
    cta: { title: 'Matching your brand colours?', text: 'Our designers create complete brand kits: logo, colours, fonts and templates.', button: 'Talk about branding', interest: 'Branding & creatives' }, how: 'Add an image to see its main colours, or click anywhere on it to pick an exact colour.' },
  { cat: 'privacy', id: 'base64', name: 'Base64', icon: 'code', desc: 'Image to data URI',
    cta: { title: 'Want a faster website?', text: "We tune websites for Google's Core Web Vitals: images, code and hosting.", button: 'Get a free speed check', interest: 'Website speed & image optimisation' }, how: 'Add an image and copy the data URI, HTML tag or CSS from the output box.' },
];

const byId = Object.fromEntries([...BASE_TOOLS, ...NEW_TOOLS].map((t) => [t.id, t]));
const ORDER = ['compress', 'resize', 'convert', 'svg', 'social',
  'crop', 'rotate', 'edit', 'watermark', 'split', 'grid', 'pfp', 'combine',
  'imagesize', 'resolution', 'ratio', 'ratiocalc', 'dpicheck', 'metadata', 'quality', 'audit',
  'dpiconvert', 'dpicalc', 'ppi', 'px2in', 'print',
  'exif', 'pdf', 'base64', 'palette', 'favicon'];
export const TOOLS = ORDER.map((id) => byId[id]);

const commonFaq = [
  ['Are my images uploaded to a server?', 'No. Every tool on this site runs inside your browser using your own device. Your photos are never sent to Cartel Planet or anyone else, and nothing is kept after you close the tab. You can even switch off your internet once the page has loaded and the tools still work.'],
  ['Is it really free?', 'Yes. There is no sign-up, no watermark added to your images, no daily limit and no paid tier.'],
  ['Does it work on my phone?', 'Yes. It works in any modern browser on Android, iPhone, iPad, Windows, Mac and Linux. On a phone you can also add it to your home screen and use it like an app.'],
];

// Each page: path, tool, optional preset, SEO fields, intro copy and FAQ.
export const PAGES = [
  {
    path: '/', tool: 'compress', hub: true,
    title: 'Free Online Image Tools: Optimize, Edit, Analyze & Convert Images',
    desc: `${ORDER.length} free image tools in one workspace: compress, resize, convert, crop, check size and DPI, remove EXIF, make PDFs. No upload, sign-up or watermark.`,
    h1: 'Free Online Image Tools: Optimize, Edit, Analyze & Convert Images',
    sub: 'Everything you need to optimize, edit, analyze and prepare images for web, social media and print. Fast, private and free.',
    intro: [
      ['Add your images once, use every tool', 'Most image sites do one job per page, so you upload the same photo again and again. Here your images sit in one workspace. Resize them, check the DPI, add a watermark and compress them, without choosing the files a second time. Every step is kept, so you can undo it or go back to the original.'],
      ['Your images stay on your device', 'Every tool runs inside your browser. Your photos are never sent to a server, which keeps them private and saves you the upload wait. Once the page has loaded, the tools keep working without internet.'],
    ],
    faq: [
      ['Which image formats can I open?', 'JPG, JPEG, PNG, WEBP, GIF, SVG, BMP, ICO, TIFF and HEIC/HEIF from iPhones, plus AVIF in browsers that support it. For camera RAW files (CR2, NEF, ARW, DNG and others) the tools use the preview photo stored inside the file.'],
      ['Which formats can I save to?', 'JPG, PNG, BMP and ICO in every browser, and WEBP and AVIF where your browser can create them. You can also save a PDF, an optimised SVG, a favicon package, a Base64 data URI or a CSS colour palette.'],
      ['Can I use several tools on the same images?', 'Yes. After a tool finishes, choose "Keep editing these results" and pick the next tool. Undo steps back one tool, and Originals brings back the files you started with.'],
      ['Does it change my original files?', 'No. The files on your device are never modified. Every tool makes a new copy for you to download.'],
      ['Is there a limit on file size or number of images?', 'There is no daily limit. Very large files are limited by your own device: files over 300 MB or about 268 megapixels are refused, because browsers cannot open them reliably.'],
      ...commonFaq,
    ],
  },
  // ---- Compress
  {
    path: '/compress/', tool: 'compress',
    title: 'Compress Image Online Free — Reduce Photo Size in KB | No Upload',
    desc: 'Compress JPG, PNG, WEBP and HEIC images to an exact size like 20KB, 50KB or 100KB. Batch compression, no upload, no watermark, free.',
    h1: 'Compress images to any size',
    sub: 'Set a target like 50KB or choose a quality level. The tool keeps each photo as sharp as possible under your limit.',
    intro: [
      ['Hit the exact file size a form asks for', 'Job portals, exam forms, passport and visa sites often reject photos over a set size. Type the limit in KB, add your images and the compressor searches for the highest quality that still fits. If a photo cannot fit at its current dimensions, it is scaled down just enough to get under the limit.'],
      ['Make websites load faster', 'Large images are the most common reason a website is slow. Limit the width to 1920 px and save as WEBP to cut file sizes by 60–90% with no visible difference. Faster pages rank better on Google and keep more visitors.'],
    ],
    faq: [
      ['How small can I make a photo?', 'Almost any size. A typical phone photo can go below 20KB, although very small targets need lower resolution, so faces and text will look softer.'],
      ['Will compression reduce quality?', 'Lossy compression removes detail your eyes rarely notice. At quality settings around 75–85% most people cannot see a difference. Use the hold-to-compare button in other tools to check, or compare the downloaded file.'],
      ...commonFaq,
    ],
  },
  ...[20, 50, 100].map((kb) => ({
    path: `/compress/image-to-${kb}kb/`, tool: 'compress', preset: { target: kb }, ...(kb === 20 ? { alt: '/hi/compress-image-to-20kb/' } : {}),
    title: `Compress Image to ${kb}KB Online Free — JPG, PNG, HEIC | No Upload`,
    desc: `Reduce any photo to under ${kb}KB in seconds for online forms, exams and job applications. Free, works on phone, images never leave your device.`,
    h1: `Compress image to ${kb}KB`,
    sub: `Add your photo and it is made smaller than ${kb}KB automatically, as sharp as possible.`,
    intro: [
      [`Why ${kb}KB?`, kb === 20
        ? 'Many government, exam and recruitment portals in India (SSC, UPSC, banking exams and state forms) ask for a photo or signature under 20KB. This tool gets you there in one step, without installing an app.'
        : `${kb}KB is a common limit for application forms, profile pictures and email attachments. The tool finds the best quality that fits under ${kb}KB.`],
      ['How it works', `The compressor tries different quality levels until the file is under ${kb}KB, then keeps the best-looking result. If the photo is very large, it reduces the dimensions slightly as well. You can change the target at any time, for example to 10KB or 200KB.`],
    ],
    faq: [
      [`My photo is still above ${kb}KB. What can I do?`, 'Crop the photo to just your face first (use the Crop tool), then compress again. Fewer pixels means a sharper result at the same file size.'],
      ['Which format should I choose?', 'JPG is accepted everywhere and is the safest choice for forms. WEBP gives smaller files for websites.'],
      ...commonFaq,
    ],
  })),
  // ---- Resize
  {
    path: '/resize/', tool: 'resize',
    title: 'Resize Image Online Free — Pixels, Percent, Instagram & Passport Sizes',
    desc: 'Resize photos by pixels or percent, or pick a preset: Instagram, YouTube thumbnail, passport photo, product images. Batch resize with no upload.',
    h1: 'Resize images in seconds',
    sub: 'Exact pixels, a percentage, or ready-made sizes for Instagram, YouTube, passports and online stores.',
    intro: [
      ['Ready-made sizes for every platform', 'Choose Instagram post, story, YouTube thumbnail, LinkedIn banner, passport photo, product image and more. Pick "Crop to fill" for a clean edge-to-edge result or "Fit inside" to keep the whole picture with borders.'],
      ['Sharp results, even when shrinking a lot', 'The resizer scales in several high-quality steps, which avoids the jagged edges you get from one big jump. Resize a whole folder of photos at once and download them as a ZIP.'],
    ],
    faq: [
      ['Can I resize without stretching my photo?', 'Yes. Keep "Keep aspect ratio" ticked in Pixels mode, or use "Crop to fill" or "Fit inside" with presets.'],
      ['Does resizing make my image bigger in KB?', 'Making the dimensions smaller almost always makes the file smaller. To hit an exact KB limit, use the Compress tool afterwards.'],
      ...commonFaq,
    ],
  },
  {
    path: '/resize/passport-photo/', tool: 'resize', preset: { preset: 'passport-in' }, alt: '/hi/passport-size-photo/',
    title: 'Passport Size Photo Maker Online Free — 35×45 mm | No Upload',
    desc: 'Make a passport size photo: 630×810 px ICAO photo for Indian online applications, or 35×45 mm (413×531 px) for print. Free, private, works on phone. Also US visa 2×2 inch.',
    h1: 'Passport size photo maker',
    sub: 'Turn any photo into a 35×45 mm passport picture. Crop to your face first for the best result.',
    intro: [
      ['The right size, every time', 'Indian, UK, EU and most other passports use a 35×45 mm photo. For online Indian passport applications, Indian missions ask for an ICAO-compliant 630×810 pixel colour photo on a white background, which the default preset makes. For printing, the 413×531 preset gives 35×45 mm at 300 DPI. The US visa preset makes a 2×2 inch (600×600 px) photo.'],
      ['Tips for an accepted photo', 'Use a plain light background, face the camera, and keep your head centred. Crop around your head and shoulders with the Crop tool (choose the 35:45 ratio), then resize here. If a website has a KB limit, finish with the Compress tool.'],
    ],
    faq: [
      ['Can I print this photo?', 'Yes. Print it at 35×45 mm. Many photo shops can also print several on one sheet using the Combine tool in grid mode.'],
      ...commonFaq,
    ],
  },
  // ---- Convert
  {
    path: '/convert/', tool: 'convert',
    title: 'Image Converter Online Free — JPG, PNG, WEBP, HEIC, AVIF, ICO | No Upload',
    desc: 'Convert images between JPG, PNG, WEBP, AVIF, BMP and ICO. Opens HEIC, TIFF, SVG, GIF and RAW. Batch convert in your browser, nothing uploaded.',
    h1: 'Convert images to any format',
    sub: 'JPG, PNG, WEBP, AVIF, BMP or ICO. Open iPhone HEIC, TIFF, SVG and camera RAW files too.',
    intro: [
      ['Choose the right format', 'JPG is best for photos and works everywhere. PNG keeps transparency and sharp text. WEBP and AVIF make much smaller files for websites. ICO is for website icons.'],
      ['Convert a whole batch', 'Add as many images as you like, pick the output format once, and download everything as a single ZIP file.'],
    ],
    faq: [
      ['Can I convert to GIF or TIFF?', 'Browsers cannot create GIF or TIFF files, so those are available as inputs only. JPG or PNG are the best replacements for most uses.'],
      ...commonFaq,
    ],
  },
  ...[
    ['heic', 'jpg', 'HEIC to JPG', 'iPhone photos are saved as HEIC, which many websites and Windows apps cannot open. Convert them to JPG so they work everywhere.', 'iPhones save photos as HEIC to save space. Convert whole albums to JPG in one go, right on your phone or computer, without sending your personal photos to a server.'],
    ['png', 'jpg', 'PNG to JPG', 'PNG files are often 5–10× larger than JPG for photos. Convert to JPG to save space and upload faster.', 'Transparent areas are filled with white (or any colour you choose), because JPG does not support transparency.'],
    ['jpg', 'png', 'JPG to PNG', 'Convert JPG to PNG when you need a lossless copy for editing, or a format that design tools accept.', 'PNG keeps every pixel exactly as it is, so the file is usually larger than the JPG.'],
    ['webp', 'jpg', 'WEBP to JPG', 'Downloaded a WEBP image that will not open? Convert it to JPG so it works in every app.', 'WEBP is a modern web format. JPG is accepted by every app, printer and website form.'],
    ['jpg', 'webp', 'JPG to WEBP', 'Make your website faster. WEBP images are around 25–35% smaller than JPG at the same quality.', 'Google recommends WEBP for faster pages. Every modern browser supports it.'],
  ].map(([from, to, label, sub, para]) => ({
    path: `/convert/${from}-to-${to}/`, tool: 'convert', preset: { to },
    title: `${label} Converter Online Free — Batch, No Upload | Cartel Planet`,
    desc: `Convert ${from.toUpperCase()} to ${to.toUpperCase()} free in your browser. Batch convert, download as ZIP. Files never leave your device.`,
    h1: `Convert ${label}`,
    sub,
    intro: [
      [`About ${label}`, para],
      ['Private and fast', 'The conversion runs on your own device, so even hundreds of photos convert quickly and nothing is uploaded.'],
    ],
    faq: commonFaq,
  })),
  // ---- Other tools
  {
    path: '/crop/', tool: 'crop',
    title: 'Crop Image Online Free — Square, 16:9, Instagram, Passport | No Upload',
    desc: 'Crop photos with free or fixed aspect ratios: 1:1, 4:5, 16:9, 9:16 and passport. Crop many images the same way at once. No upload.',
    h1: 'Crop images precisely',
    sub: 'Drag to crop, or type exact pixels. Fixed ratios for Instagram, stories, YouTube and passports.',
    intro: [['Crop a batch the same way', 'Add several photos and the same area is cropped from each one, which is perfect for product shots or screenshots taken at the same size.']],
    faq: commonFaq,
  },
  {
    path: '/rotate/', tool: 'rotate',
    title: 'Rotate Image Online Free — Rotate, Flip & Straighten Photos | No Upload',
    desc: 'Rotate photos 90° or 180°, flip horizontally or vertically, and straighten tilted pictures. Batch rotate in your browser.',
    h1: 'Rotate, flip and straighten',
    sub: 'Fix sideways photos, mirror selfies and straighten tilted horizons.',
    intro: [['Fix a whole album at once', 'Rotate or flip every image you add in one click. Use the straighten slider to fix a tilted horizon by up to 45°.']],
    faq: commonFaq,
  },
  {
    path: '/edit/', tool: 'edit',
    title: 'Photo Filters & Editor Online Free — Brightness, Contrast, B&W | No Upload',
    desc: 'Adjust brightness, contrast, saturation, warmth and sharpness, or apply filters like black & white, vintage and vivid. Batch edit photos free.',
    h1: 'Photo filters and adjustments',
    sub: 'One-click filters plus fine controls for brightness, contrast, colour, warmth, sharpness and blur.',
    intro: [['Edit once, apply to all', 'Set up a look on one photo with the live preview, then apply it to every image in your batch. Great for consistent product photos or social posts.']],
    faq: commonFaq,
  },
  {
    path: '/watermark/', tool: 'watermark',
    title: 'Add Watermark to Photos Online Free — Text or Logo | No Upload',
    desc: 'Protect your photos with a text or logo watermark. Choose position, size, opacity or tile it across the image. Batch watermark, no upload.',
    h1: 'Watermark your photos',
    sub: 'Add your name, website or logo to every photo in one go. Choose any corner, the centre, or a tiled pattern.',
    intro: [['Protect your work and promote your brand', 'Photographers, sellers and creators lose credit when images get shared without a name. A subtle watermark in the corner keeps your brand on every copy. Use "Tile" for strong protection on previews.']],
    faq: commonFaq,
  },
  {
    path: '/remove-exif/', tool: 'exif',
    title: 'Remove EXIF Data & GPS Location from Photos Online Free | No Upload',
    desc: 'See and remove hidden photo metadata: GPS location, camera serial number, date and time. JPG and PNG cleaned with zero quality loss.',
    h1: 'Remove hidden data from photos',
    sub: 'See if your photo reveals where it was taken, then strip the location and other metadata before you share it.',
    intro: [['What your photos say about you', 'Phones store the exact GPS location, date, time and device details inside every photo. When you post or send the original file, anyone can read this. This tool shows what is inside and removes it. JPG and PNG files are cleaned without re-compressing, so quality stays identical.']],
    faq: commonFaq,
  },
  {
    path: '/image-to-pdf/', tool: 'pdf',
    title: 'Image to PDF Converter Online Free — JPG, PNG, HEIC to PDF | No Upload',
    desc: 'Combine JPG, PNG, HEIC and other images into one PDF. Choose A4, Letter or image size, set margins and page order. Free, no upload.',
    h1: 'Turn images into a PDF',
    sub: 'Put photos, scans and screenshots into one PDF. Choose the page size and order.',
    intro: [['Perfect for documents and applications', 'Combine photos of ID cards, certificates, receipts or notes into a single PDF that any office or website accepts. Each image becomes one page, scaled to fit.']],
    faq: commonFaq,
  },
  {
    path: '/combine-images/', tool: 'combine',
    title: 'Combine Images Online Free — Merge Photos Side by Side or Grid | No Upload',
    desc: 'Join two or more photos side by side, stacked, or in a grid collage. Set gap and background colour. Free, no upload.',
    h1: 'Combine images',
    sub: 'Put photos side by side, stack them, or make a grid collage.',
    intro: [['Before and after, comparisons and collages', 'Show a before-and-after, compare products, or make a quick collage for social media. Change the order with the arrows and preview the result live.']],
    faq: commonFaq,
  },
  {
    path: '/favicon-generator/', tool: 'favicon',
    title: 'Favicon Generator Free — favicon.ico, Apple Touch Icon, PWA Icons',
    desc: 'Create favicon.ico and every icon size for your website from one image: 16, 32, 48, 180, 192, 512 px, plus web manifest and HTML code.',
    h1: 'Favicon generator',
    sub: 'Upload your logo and get favicon.ico plus every icon size your website needs, with the HTML to paste.',
    intro: [['Everything in one ZIP', 'You get favicon.ico, PNG icons for browsers, the Apple touch icon, Android/PWA icons, a site.webmanifest file and the exact HTML tags to paste into your website head.']],
    faq: commonFaq,
  },
  {
    path: '/color-palette/', tool: 'palette',
    title: 'Image Colour Picker & Palette Generator Online Free — HEX, RGB',
    desc: 'Extract the main colours from any image and pick exact colours by clicking. Get HEX, RGB and HSL codes and CSS variables.',
    h1: 'Colour picker and palette generator',
    sub: 'Find the main colours in any image, or click to pick an exact colour. Copy HEX, RGB or HSL.',
    intro: [['Match your brand colours', 'Pull a colour scheme from a logo, a product photo or an inspiration image. Click any swatch to copy its HEX code, or download the palette as CSS variables.']],
    faq: commonFaq,
  },
  {
    path: '/image-to-base64/', tool: 'base64',
    title: 'Image to Base64 Converter Online Free — Data URI, CSS, HTML',
    desc: 'Convert images to Base64 data URIs for HTML, CSS and email. Copy as img tag or CSS background. Also decode Base64 back to an image.',
    h1: 'Image to Base64',
    sub: 'Turn an image into a data URI for HTML, CSS or JSON, or turn Base64 back into an image.',
    intro: [['When to use Base64', 'Embedding small icons and logos as Base64 saves an extra download. For larger photos, a normal image file is usually faster, so the tool warns you when the output is big.']],
    faq: commonFaq,
  },

  // ---- Long-tail landing pages (added Dec 2026)
  ...[10, 30, 200].map((kb) => ({
    path: `/compress/image-to-${kb}kb/`, tool: 'compress', preset: { target: kb },
    title: `Compress Image to ${kb}KB Online Free — Photo & Signature | No Upload`,
    desc: `Reduce a photo or signature to under ${kb}KB in seconds. Works on phone and PC, keeps it sharp, and your image never leaves your device.`,
    h1: `Compress image to ${kb}KB`,
    sub: `Add your photo or signature and it is made smaller than ${kb}KB automatically.`,
    answer: `To compress an image to ${kb}KB, open this page, add your photo, keep the target at ${kb}KB and press Compress. The tool lowers quality step by step, and if needed the size, until the file is under ${kb}KB, then you download it. Nothing is uploaded.`,
    intro: [
      [`Where a ${kb}KB limit is common`, kb === 10
        ? 'Signature uploads on many recruitment and exam portals must be between 10KB and 20KB. Scan or photograph your signature on white paper, crop it tightly, then compress it here.'
        : kb === 30 ? 'Many state government and university portals ask for photos between 20KB and 50KB. A 30KB target is a safe middle that keeps faces clear.'
        : '200KB is a common limit for job portals, scholarship forms and email attachments, and a good size for photos on most websites.'],
      ['Sharper results at small sizes', 'Crop to just the face or signature before compressing. Fewer pixels means the tool can keep more detail at the same file size.'],
    ],
    faq: [
      [`Can I compress a signature to ${kb}KB?`, 'Yes. Crop the signature first with the Crop tool so there is little empty space, then compress. JPG works best for forms.'],
      ...commonFaq,
    ],
  })),
  {
    path: '/resize/signature/', tool: 'resize', preset: { preset: 'signature' },
    title: 'Resize Signature Online — 140×60, Under 20KB for Exam Forms | Free',
    desc: 'Resize your scanned signature to 140×60 pixels and compress it under 20KB for SSC, banking and government forms. Free, works on phone, no upload.',
    h1: 'Resize signature for online forms',
    sub: 'Make your signature the right size for exam and job forms in seconds.',
    answer: 'To resize a signature for an online form, sign on white paper, photograph it, add the photo here, keep the Signature 140×60 preset and press Resize. If the form has a KB limit, open Compress next and set 10KB or 20KB. Always check the exact size your form asks for.',
    intro: [['Two steps to an accepted signature', 'First resize to the pixel size the form asks for (140×60 is common), then compress to the KB limit. Use "Keep editing these results" to move from Resize to Compress without adding the file again.']],
    faq: commonFaq,
  },
  {
    path: '/resize/instagram/', tool: 'resize', preset: { preset: 'ig-post' },
    title: 'Resize Image for Instagram — Post 1080×1080, Portrait, Story | Free',
    desc: 'Resize photos for Instagram posts (1080×1080), portrait (1080×1350) and stories/reels (1080×1920) without blurry cropping. Free, batch, no upload.',
    h1: 'Resize images for Instagram',
    sub: 'Perfect sizes for posts, portrait posts and stories, for a whole batch at once.',
    answer: 'Instagram posts look best at 1080×1080 (square) or 1080×1350 (portrait), and stories and reels at 1080×1920. Instagram\'s profile grid now previews posts at 3:4, so keep the main subject centred (a 1080×1440 preset is included). Add your photos, pick the preset, choose "Crop to fill" for edge-to-edge or "Fit inside" to keep the whole photo, then press Resize.',
    intro: [['Stop Instagram cropping your photos', 'Upload at the exact size Instagram expects and your photo appears just as you designed it. Use the Watermark tool afterwards to add your handle or logo.']],
    faq: commonFaq,
  },
  {
    path: '/resize/youtube-thumbnail/', tool: 'resize', preset: { preset: 'yt-thumb' },
    title: 'YouTube Thumbnail Resizer — 1280×720 or 4K 3840×2160, 16:9 | Free',
    desc: 'Resize any image to a 16:9 YouTube thumbnail: HD 1280×720 or 4K 3840×2160 as YouTube now recommends. JPG or PNG, free and private.',
    h1: 'Resize to a YouTube thumbnail',
    sub: 'Get a sharp 16:9 thumbnail in HD or 4K, in one click.',
    answer: 'YouTube recommends a 16:9 thumbnail, ideally 3840×2160 pixels, at least 640 pixels wide, as JPG or PNG. Add your image, choose the HD 1280×720 or 4K 3840×2160 preset, pick "Crop to fill" and press Resize. Only use 4K if your original image is that large, or it will look soft.',
    intro: [['Thumbnails decide clicks', 'A sharp, correctly sized thumbnail is one of the biggest drivers of views. YouTube updated its guidance to recommend 4K (3840×2160) thumbnails; 1280×720 still works well for most channels. Combine images side by side for before-and-after thumbnails with the Combine tool.']],
    faq: commonFaq,
  },
  {
    path: '/convert/jpg-to-pdf/', tool: 'pdf',
    title: 'JPG to PDF Converter Online Free — Combine Photos into One PDF',
    desc: 'Convert JPG, PNG or phone photos to a single PDF. A4 or Letter pages, margins and page order. Free, works on phone, nothing uploaded.',
    h1: 'Convert JPG to PDF',
    sub: 'Turn one or many photos into a single, tidy PDF.',
    answer: 'To convert JPG to PDF, add your photos, put them in the right order with the arrows, choose A4 or Letter and press Create PDF. Each photo becomes one page, and the PDF downloads straight to your device.',
    intro: [['Ideal for documents', 'Photograph certificates, ID cards or receipts with your phone and combine them into one PDF that any office or website accepts.']],
    faq: commonFaq,
  },
  // ---- Hindi pages (हिंदी)
  {
    path: '/hi/compress-image-to-20kb/', tool: 'compress', preset: { target: 20 }, lang: 'hi', alt: '/compress/image-to-20kb/',
    title: 'फोटो का साइज 20KB कैसे करें — फ्री ऑनलाइन, बिना अपलोड | Cartel Planet',
    desc: 'किसी भी फोटो या सिग्नेचर को 20KB से कम करें, SSC, UPSC, बैंक और सरकारी फॉर्म के लिए। मोबाइल पर चलता है, फोटो आपके फोन से बाहर नहीं जाती।',
    h1: 'फोटो का साइज 20KB करें',
    sub: 'फोटो जोड़ें, और यह अपने आप 20KB से छोटी हो जाएगी, जितनी हो सके उतनी साफ़।',
    answer: 'फोटो का साइज 20KB करने के लिए: इस पेज पर अपनी फोटो जोड़ें, टारगेट 20KB रहने दें और Compress दबाएं। टूल क्वालिटी को धीरे-धीरे कम करता है जब तक फाइल 20KB से छोटी न हो जाए, फिर Download दबाएं। आपकी फोटो कहीं अपलोड नहीं होती।',
    intro: [
      ['सरकारी और परीक्षा फॉर्म के लिए', 'SSC, UPSC, बैंक परीक्षा और राज्य सरकार के कई फॉर्म में फोटो या सिग्नेचर 20KB से कम मांगा जाता है। यह टूल बिना कोई ऐप इंस्टॉल किए, एक क्लिक में यह कर देता है।'],
      ['बेहतर क्वालिटी के लिए टिप', 'पहले Crop टूल से सिर्फ चेहरा या सिग्नेचर रखें, फिर Compress करें। कम पिक्सल होने से उसी साइज में फोटो ज़्यादा साफ़ आती है।'],
    ],
    faq: [
      ['क्या मेरी फोटो सर्वर पर अपलोड होती है?', 'नहीं। सारा काम आपके ब्राउज़र में, आपके अपने फोन या कंप्यूटर पर होता है। फोटो कहीं नहीं भेजी जाती।'],
      ['क्या यह मोबाइल पर चलता है?', 'हाँ। Android और iPhone के किसी भी ब्राउज़र में चलता है, कोई ऐप नहीं चाहिए।'],
      ['क्या यह फ्री है?', 'हाँ, पूरी तरह फ्री। न साइन-अप, न वॉटरमार्क, न कोई लिमिट।'],
    ],
  },
  {
    path: '/hi/passport-size-photo/', tool: 'resize', preset: { preset: 'passport-in' }, lang: 'hi', alt: '/resize/passport-photo/',
    title: 'पासपोर्ट साइज फोटो कैसे बनाएं — 35×45 mm फ्री ऑनलाइन | Cartel Planet',
    desc: 'किसी भी फोटो से पासपोर्ट साइज फोटो बनाएं: ऑनलाइन आवेदन के लिए 630×810 पिक्सल (ICAO), प्रिंट के लिए 35×45 mm। फ्री, मोबाइल पर चलता है, फोटो अपलोड नहीं होती।',
    h1: 'पासपोर्ट साइज फोटो बनाएं',
    sub: 'किसी भी फोटो को 35×45 mm की पासपोर्ट फोटो में बदलें।',
    answer: 'पासपोर्ट साइज फोटो बनाने के लिए: अपनी फोटो जोड़ें, "India passport online, ICAO 630×810" प्रीसेट चुना रहने दें और Resize दबाएं। भारतीय दूतावास ICAO नियमों के अनुसार सफेद बैकग्राउंड वाली 630×810 पिक्सल की रंगीन फोटो मांगते हैं। प्रिंट के लिए 413×531 (35×45 mm) प्रीसेट चुनें। बेहतर रिज़ल्ट के लिए पहले Crop टूल में 35:45 रेशियो से चेहरा और कंधे चुनें।',
    intro: [['सही साइज, हर बार', 'भारतीय पासपोर्ट और ज़्यादातर फॉर्म 35×45 mm फोटो मांगते हैं, जो 300 DPI पर 413×531 पिक्सल होती है। अगर वेबसाइट KB लिमिट मांगे, तो उसके बाद Compress टूल इस्तेमाल करें।']],
    faq: [
      ['क्या मैं इसे प्रिंट कर सकता हूँ?', 'हाँ। 35×45 mm पर प्रिंट करें। एक शीट पर कई फोटो के लिए Combine टूल का Grid मोड इस्तेमाल करें।'],
      ['क्या मेरी फोटो सर्वर पर जाती है?', 'नहीं। सब कुछ आपके डिवाइस पर ही होता है।'],
    ],
  },
  ...NEW_PAGES.map((p) => ({ ...p, faq: [...p.faq, commonFaq[0]] })),
];

export const SECURITY_PAGE = {
  path: '/security/',
  title: 'How Cartel Planet Image Tools Keep Your Photos Private',
  desc: 'All image processing happens in your browser. No uploads, no storage, no tracking of your files. Here is exactly how it works.',
  h1: 'Your images never leave your device',
};

// Quick answers shown at the top of the content (answer engines quote these).
export const ANSWERS = {
  ...NEW_ANSWERS,
  '/': `Cartel Planet Image Tools is a free website with ${ORDER.length} image tools that run in your browser. You can compress to an exact KB size, resize, convert HEIC to JPG, crop, split and watermark images, check their size, DPI, aspect ratio and metadata, work out print sizes, and create PDFs. Images are never uploaded, and there is no sign-up or daily limit.`,
  '/compress/': 'To compress an image, add it, set a maximum size in KB (for example 50KB) or a quality level, and press Compress. The tool keeps the best quality that fits under your limit and never makes a file bigger than the original. Everything runs on your device.',
  '/compress/image-to-20kb/': 'To compress an image to 20KB, add your photo on this page, keep the target at 20KB and press Compress. The tool lowers quality step by step, and if needed the dimensions, until the file is under 20KB. Then press Download. Nothing is uploaded.',
  '/compress/image-to-50kb/': 'To compress an image to 50KB, add your photo, keep the target at 50KB and press Compress, then Download. The tool finds the sharpest version that is under 50KB, right on your device.',
  '/compress/image-to-100kb/': 'To compress an image to 100KB, add your photo, keep the target at 100KB and press Compress, then Download. Most phone photos fit under 100KB at full width with no visible loss.',
  '/resize/': 'To resize an image, add it, choose Percent, exact Pixels or a Preset such as Instagram 1080×1080 or passport 35×45 mm, then press Resize. Keep "Keep aspect ratio" on to avoid stretching.',
  '/resize/passport-photo/': 'Indian missions now ask for ICAO-compliant passport photos of 630×810 pixels in colour on a plain white background (35:45 ratio). Add your photo, keep the "India passport online, ICAO 630×810" preset and press Resize. For a printed 35×45 mm photo, pick the 413×531 print preset instead. For best results, crop to head and shoulders first with the 35:45 ratio.',
  '/convert/': 'To convert an image, add it, choose JPG, PNG, WEBP, AVIF, BMP or ICO and press Convert. The tool opens iPhone HEIC, TIFF, SVG, GIF and camera RAW files as well.',
  '/convert/heic-to-jpg/': 'To convert HEIC to JPG, add your iPhone photos, keep JPG selected and press Convert, then download them one by one or as a ZIP. Whole albums convert in one go and nothing is uploaded.',
  '/remove-exif/': 'To remove EXIF data and GPS location from a photo, add it, check the hidden data the tool shows, and press Remove metadata. JPG and PNG files are cleaned without re-compressing, so quality stays the same.',
  '/image-to-pdf/': 'To turn images into a PDF, add them, arrange the order, choose A4, Letter or image size and press Create PDF. Each image becomes one page.',
};

// The "For business" page: services and the Pro early-access list.
export const BUSINESS = {
  path: '/business/',
  title: 'Image Tools Pro & Business Services — Cartel Planet | Register Free',
  desc: 'Register free for Image Tools Pro early access, or get Cartel Planet to speed up your website, build your online store and run SEO and ads. Talk to us on WhatsApp.',
  h1: 'Grow your business faster with Cartel Planet',
  sub: 'Use our image tools free. When you are ready to grow, our team builds fast websites and runs marketing that brings paying customers.',
  // Edit this list to match what you will offer in Pro.
  pro: [
    ['Bulk processing', 'Hundreds of images and whole folders at once, with saved presets.'],
    ['Background remover', 'Clean white or transparent backgrounds for product photos.'],
    ['Brand kit', 'Save your watermark, logo, sizes and colours, and apply them in one click.'],
    ['Team workspace', 'Share presets with your team so every image is on-brand.'],
    ['Tools on your website', 'White-label image tools or an API for your own site or app.'],
    ['Priority support', 'Direct WhatsApp support from the Cartel Planet team.'],
  ],
  services: [
    ['gauge', 'Website speed & image optimisation', 'We find what is slowing your site down and fix it: images, code, caching and hosting.', 'https://www.cartelplanet.in/solutions/website'],
    ['monitor-down', 'New website or online store', 'Fast, mobile-first business websites, landing pages and Shopify or custom stores.', 'https://www.cartelplanet.in/pricing/web-development'],
    ['sparkles', 'SEO & Google/Meta ads', 'Get found on Google and Maps, and run ads that pay back.', 'https://www.cartelplanet.in/solutions/seo-growth'],
    ['layers', 'Custom tools & automation', 'CRM, billing, stock and workflow tools built around how your business runs.', 'https://www.cartelplanet.in/solutions/custom-software'],
  ],
  interests: ['Image Tools Pro (early access)', 'Website speed & image optimisation', 'New website / online store', 'SEO & Google/Meta ads', 'Social media & ads', 'Branding & creatives', 'Custom tool or software', 'Something else'],
};

// Citations shown on pages and in schema (E-E-A-T). Only official or first-hand sources, checked on SITE.updated.
export const SOURCES = {
  ...NEW_SOURCES,
  '/resize/passport-photo/': [['Guidelines for ICAO compliant photographs for passport applications (Embassy of India, Manila)', 'https://eoimanila.gov.in//docs/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf']],
  '/hi/passport-size-photo/': [['Guidelines for ICAO compliant photographs for passport applications (Embassy of India, Manila)', 'https://eoimanila.gov.in//docs/Guidelines_for_ICAO_Compliant_Photographs_for_Passport_Applications.pdf']],
  '/resize/youtube-thumbnail/': [['Add custom thumbnails on YouTube (YouTube Help)', 'https://support.google.com/youtube/answer/72431?hl=en']],
  '/resize/instagram/': [['Instagram image size guide (Buffer, March 2026)', 'https://buffer.com/resources/instagram-image-size/']],
  '/business/': [['The need for mobile speed (Google, September 2016)', 'https://blog.google/products/admanager/the-need-for-mobile-speed/']],
};
