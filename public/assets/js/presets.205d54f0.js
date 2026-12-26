/* Cartel Planet Image Tools — ready-made sizes, used by the tools and by the page builder.
 * [id, label, width, height]. Social sizes were checked on 2026-12-26 against Buffer and Sprout Social's
 * 2026 guides and YouTube Help. Update them here and run `npm run build`.
 */
(function (root) {
  'use strict';
  const SOCIAL = [
    ['Instagram', [['ig-post', 'Square post', 1080, 1080], ['ig-portrait', 'Portrait post 4:5', 1080, 1350], ['ig-34', 'Portrait post 3:4', 1080, 1440], ['ig-land', 'Landscape post', 1080, 566], ['ig-story', 'Story / Reel cover', 1080, 1920], ['ig-dp', 'Profile picture', 320, 320]]],
    ['Facebook', [['fb-post', 'Landscape post / link image', 1200, 630], ['fb-square', 'Square post', 1080, 1080], ['fb-portrait', 'Portrait post 4:5', 1080, 1350], ['fb-cover', 'Page cover', 851, 315], ['fb-event', 'Event cover', 1920, 1005], ['fb-group', 'Group cover', 1640, 856], ['fb-story', 'Story', 1080, 1920], ['fb-dp', 'Profile picture', 320, 320]]],
    ['LinkedIn', [['li-post', 'Landscape post / link image', 1200, 627], ['li-square', 'Square post', 1080, 1080], ['li-portrait', 'Portrait post 4:5', 1080, 1350], ['li-banner', 'Personal banner', 1584, 396], ['li-company', 'Company page cover', 1128, 191], ['li-dp', 'Profile picture / logo', 400, 400]]],
    ['YouTube', [['yt-thumb', 'Thumbnail HD', 1280, 720], ['yt-thumb-4k', 'Thumbnail 4K (recommended)', 3840, 2160], ['yt-shorts', 'Shorts thumbnail', 2160, 3840], ['yt-banner', 'Channel banner', 2560, 1440], ['yt-dp', 'Channel picture', 800, 800]]],
    ['Pinterest', [['pin', 'Standard pin 2:3', 1000, 1500], ['pin-square', 'Square pin', 1000, 1000], ['pin-cover', 'Profile cover', 800, 450]]],
    ['X (Twitter)', [['x-post', 'Landscape post', 1600, 900], ['x-square', 'Square post', 1080, 1080], ['x-header', 'Header', 1500, 500], ['x-dp', 'Profile picture', 400, 400]]],
    ['WhatsApp & Threads', [['wa-status', 'WhatsApp status', 1080, 1920], ['dp', 'Profile picture', 500, 500], ['th-post', 'Threads portrait post', 1080, 1350]]],
    ['TikTok', [['tt-photo', 'Photo post / cover', 1080, 1920], ['tt-dp', 'Profile picture', 200, 200]]],
  ];
  // A fifth value sets the print DPI stored in the saved file.
  const OTHER = [
    ['Documents & forms', [['passport-in', 'India passport online, ICAO 630×810', 630, 810], ['passport', 'Passport photo print 35×45 mm (413×531)', 413, 531, 300], ['visa-us', 'US visa photo 2×2 in (600×600)', 600, 600, 300], ['form-photo', 'Exam form photo 200×230', 200, 230], ['signature', 'Signature 140×60', 140, 60]]],
    ['Web & e-commerce', [['product', 'Product image 2000×2000', 2000, 2000], ['og', 'Website share image 1200×630', 1200, 630], ['hd', 'Full HD 1920×1080', 1920, 1080], ['blog', 'Blog image 1200×800', 1200, 800]]],
  ];
  const all = [...SOCIAL, ...OTHER].flatMap((g) => g[1].map((p) => ({ id: p[0], label: p[1], w: p[2], h: p[3], dpi: p[4] || null, group: g[0] })));
  root.CPPresets = { SOCIAL, OTHER, all, byId: (id) => all.find((p) => p.id === id) || null, profile: all.filter((p) => p.w === p.h && /-dp$|^dp$/.test(p.id)) };
})(typeof window !== 'undefined' ? window : globalThis);
