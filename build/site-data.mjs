// Content for every page of image.cartelplanet.in.
// Edit copy here, then run `node build/build.mjs` to regenerate /public.

export const SITE = {
  origin: 'https://image.cartelplanet.in',
  brand: 'Cartel Planet',
  agencyUrl: 'https://cartelplanet.in/',
  updated: '2026-12-19',
  // Paste your GA4 Measurement ID (G-XXXXXXX) to turn on analytics. Leave empty to disable.
  gaId: '',
  // Fill in real profile URLs to strengthen brand signals in search. Empty entries are skipped.
  social: ['https://www.linkedin.com/company/cartelplanet-technologies', 'https://www.instagram.com/cartelplanettechnologies/', 'https://x.com/cartelplanet46', 'https://www.facebook.com/profile.php?id=61592321501925'],
  email: 'contact@cartelplanet.in',
  phone: '+91 90537 91515',
  whatsapp: '919053791515',
  address: '#41-A, Gobind Nagar, Ambala Cantt-133001, Haryana, India',
};

// Tool tabs, in display order. id must match a tool in assets/js/app.js.
export const TOOLS = [
  { group: 'Optimise', id: 'compress', name: 'Compress', icon: 'image-down', desc: 'Shrink to any KB size' },
  { id: 'resize', name: 'Resize', icon: 'scaling', desc: 'Pixels, %, social sizes' },
  { id: 'convert', name: 'Convert', icon: 'repeat', desc: 'JPG, PNG, WEBP, HEIC…' },
  { group: 'Edit', id: 'crop', name: 'Crop', icon: 'crop', desc: 'Free or fixed ratio' },
  { id: 'rotate', name: 'Rotate & flip', icon: 'rotate-cw', desc: 'Turn and straighten' },
  { id: 'edit', name: 'Filters', icon: 'sliders-horizontal', desc: 'Brightness, colour, effects' },
  { id: 'watermark', name: 'Watermark', icon: 'stamp', desc: 'Text or logo' },
  { group: 'Documents & privacy', id: 'exif', name: 'Remove EXIF', icon: 'shield-off', desc: 'Strip location & data' },
  { id: 'pdf', name: 'Image to PDF', icon: 'file-text', desc: 'Many images, one PDF' },
  { id: 'combine', name: 'Combine', icon: 'layout-grid', desc: 'Join side by side or grid' },
  { group: 'Web & design', id: 'favicon', name: 'Favicon', icon: 'app-window', desc: 'Every icon size + ICO' },
  { id: 'palette', name: 'Colour palette', icon: 'palette', desc: 'Pick and extract colours' },
  { id: 'base64', name: 'Base64', icon: 'code', desc: 'Image to data URI' },
];

const commonFaq = [
  ['Are my images uploaded to a server?', 'No. Every tool on this site runs inside your browser using your own device. Your photos are never sent to Cartel Planet or anyone else, and nothing is kept after you close the tab. You can even switch off your internet once the page has loaded and the tools still work.'],
  ['Is it really free?', 'Yes. There is no sign-up, no watermark added to your images, no daily limit and no paid tier.'],
  ['Does it work on my phone?', 'Yes. It works in any modern browser on Android, iPhone, iPad, Windows, Mac and Linux. On a phone you can also add it to your home screen and use it like an app.'],
];

// Each page: path, tool, optional preset, SEO fields, intro copy and FAQ.
export const PAGES = [
  {
    path: '/', tool: 'compress', hub: true,
    title: 'Free Image Tools Online — Compress, Resize, Convert, Crop | No Upload',
    desc: 'All-in-one free image toolkit: compress to 20KB, resize, convert HEIC to JPG, crop, watermark, remove EXIF, image to PDF and more. Runs in your browser. Nothing is uploaded.',
    h1: 'Every image tool you need, in one place',
    sub: 'Compress, resize, convert, crop, watermark and more. Free, no sign-up, and your photos never leave your device.',
    intro: [
      ['13 image tools. One page. Zero uploads.', 'Most "free" image websites upload your photos to their servers, show you ads while you wait, and then limit how many files you can process. This toolkit works differently. Every tool runs right inside your browser, so your images stay on your own phone or computer. That makes it faster, private by design and free without limits.'],
      ['Built for the jobs people actually do', 'Shrink a photo to 20KB for a government or exam form. Turn iPhone HEIC photos into JPG. Resize a batch of product photos to 2000×2000 for your store. Crop a perfect Instagram post, add your logo as a watermark, or remove the hidden GPS location before you share a picture. Each tool is one click away, and your images carry over when you switch tools.'],
    ],
    faq: [
      ['Which image formats can I open?', 'JPG, JPEG, PNG, WEBP, AVIF, GIF, SVG, BMP, ICO, TIFF and HEIC/HEIF from iPhones. For camera RAW files (CR2, NEF, ARW, DNG and others) the tool uses the full-size preview built into the file.'],
      ['Which formats can I save to?', 'JPG, PNG, WEBP, BMP and ICO in every browser, plus AVIF where your browser supports it. You can also export to PDF, a favicon package, a Base64 data URI or a CSS colour palette.'],
      ['Can I use several tools on the same images?', 'Yes. After a tool finishes, click "Keep editing these results" and then pick another tool, for example resize, then watermark, then compress.'],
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
    path: `/compress/image-to-${kb}kb/`, tool: 'compress', preset: { target: kb },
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
    path: '/resize/passport-photo/', tool: 'resize', preset: { preset: 'passport' },
    title: 'Passport Size Photo Maker Online Free — 35×45 mm | No Upload',
    desc: 'Make a passport size photo (35×45 mm, 413×531 px at 300 DPI) from any picture. Free, private, works on phone. Also US visa 2×2 inch.',
    h1: 'Passport size photo maker',
    sub: 'Turn any photo into a 35×45 mm passport picture. Crop to your face first for the best result.',
    intro: [
      ['The right size, every time', 'Indian, UK, EU and most other passports use a 35×45 mm photo. At 300 DPI that is 413×531 pixels, which is what this preset produces. The US visa preset makes a 2×2 inch (600×600 px) photo.'],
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
];

export const SECURITY_PAGE = {
  path: '/security/',
  title: 'How Cartel Planet Image Tools Keep Your Photos Private',
  desc: 'All image processing happens in your browser. No uploads, no storage, no tracking of your files. Here is exactly how it works.',
  h1: 'Your images never leave your device',
};
