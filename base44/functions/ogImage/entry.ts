import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const CATEGORY_LABELS = {
  clothing: 'Odzież',
  antiques: 'Antyki',
  numismatics: 'Numizmatyka',
  collectibles: 'Kolekcje',
  vehicles: 'Pojazdy',
  furniture: 'Meble',
  electronics: 'Elektronika',
  art: 'Sztuka',
  jewelry: 'Biżuteria',
  handmade: 'Rękodzieło',
  diy: 'DIY',
};

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(str = '', max = 60) {
  return str.length > max ? str.slice(0, max - 1) + '…' : str;
}

function buildSvg({ title, category, price, imageUrl, type = 'product' }) {
  const catLabel = CATEGORY_LABELS[category] || category || '';
  const titleSafe = escapeXml(truncate(title, 52));
  const catSafe = escapeXml(catLabel.toUpperCase());
  const priceSafe = price != null ? escapeXml(`${Number(price).toLocaleString('pl-PL')} zł`) : '';

  // For the product image we embed it as a foreignObject or use a data: URL.
  // Since SVG can reference external images via <image>, we do that.
  const productImage = imageUrl
    ? `<image href="${escapeXml(imageUrl)}" x="0" y="0" width="630" height="630" preserveAspectRatio="xMidYMid slice" clip-path="url(#imgClip)"/>`
    : '';

  const priceBlock = priceSafe
    ? `<rect x="640" y="370" width="560" height="60" rx="12" fill="#c4a77d" opacity="0.15"/>
       <text x="920" y="407" font-family="Georgia, serif" font-size="34" font-weight="700" fill="#c4a77d" text-anchor="middle">${priceSafe}</text>`
    : '';

  const typeTag = type === 'auction'
    ? `<rect x="645" y="80" width="140" height="34" rx="8" fill="#c23a3a"/>
       <text x="715" y="103" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="white" text-anchor="middle">AUKCJA</text>`
    : '';

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>
    <clipPath id="imgClip">
      <rect x="0" y="0" width="630" height="630"/>
    </clipPath>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2d2a26"/>
      <stop offset="100%" stop-color="#1a1a1a"/>
    </linearGradient>
    <linearGradient id="overlayGrad" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0%" stop-color="#1a1a1a" stop-opacity="0"/>
      <stop offset="35%" stop-color="#1a1a1a" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#1a1a1a" stop-opacity="1"/>
    </linearGradient>
    <filter id="textShadow" x="-5%" y="-5%" width="110%" height="120%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000" flood-opacity="0.5"/>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="1200" height="630" fill="url(#bgGrad)"/>

  <!-- Product image (left half) -->
  ${productImage}

  <!-- Gradient overlay from image to dark right -->
  <rect x="0" y="0" width="700" height="630" fill="url(#overlayGrad)"/>

  <!-- Right panel -->
  <rect x="630" y="0" width="570" height="630" fill="#1a1a1a"/>

  <!-- Decorative top-right accent line -->
  <rect x="630" y="0" width="570" height="4" fill="#c4a77d"/>

  <!-- Category pill -->
  <rect x="645" y="40" width="${Math.min(catSafe.length * 9 + 24, 240)}" height="30" rx="6" fill="#c4a77d" opacity="0.15"/>
  <text x="657" y="61" font-family="Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="2" fill="#c4a77d">${catSafe}</text>

  ${typeTag}

  <!-- Title -->
  <text x="645" y="160" font-family="Georgia, serif" font-size="36" font-weight="700" fill="#f5f0e8" filter="url(#textShadow)" textLength="520" lengthAdjust="spacingAndGlyphs">${titleSafe.length > 26 ? titleSafe.slice(0, 26) : titleSafe}</text>
  ${titleSafe.length > 26 ? `<text x="645" y="205" font-family="Georgia, serif" font-size="36" font-weight="700" fill="#f5f0e8" filter="url(#textShadow)" textLength="520" lengthAdjust="spacingAndGlyphs">${escapeXml(truncate(title, 52).slice(26))}</text>` : ''}

  <!-- Separator line -->
  <rect x="645" y="230" width="60" height="3" rx="2" fill="#c4a77d"/>

  <!-- Price -->
  ${priceBlock}

  <!-- Bottom branding bar -->
  <rect x="630" y="570" width="570" height="60" fill="#c4a77d" opacity="0.08"/>
  <rect x="630" y="570" width="570" height="2" fill="#c4a77d" opacity="0.3"/>

  <!-- Logo mark -->
  <circle cx="660" cy="600" r="14" fill="#c4a77d" opacity="0.15"/>
  <text x="660" y="606" font-family="Arial, sans-serif" font-size="12" font-weight="900" fill="#c4a77d" text-anchor="middle">R</text>

  <!-- Brand name -->
  <text x="685" y="606" font-family="Georgia, serif" font-size="18" font-weight="700" font-style="italic" fill="#f5f0e8" letter-spacing="3">dzikitarg.pl</text>

  <!-- Tagline -->
  <text x="1175" y="606" font-family="Arial, sans-serif" font-size="13" fill="#6b6560" text-anchor="end">Vintage &amp; Rękodzieło</text>
</svg>`;
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const { item_id, category } = body;

    let svgData;

    if (item_id) {
      // Product OG image
      const items = await base44.asServiceRole.entities.Item.filter({ id: item_id });
      const item = items[0];
      if (!item) {
        return new Response('Not found', { status: 404 });
      }
      svgData = buildSvg({
        title: item.title,
        category: item.category,
        price: item.price,
        imageUrl: item.images?.[0] || null,
        type: item.type || 'listing',
      });
    } else if (category) {
      // Category OG image
      svgData = buildSvg({
        title: CATEGORY_LABELS[category] || category,
        category,
        price: null,
        imageUrl: null,
        type: 'category',
      });
    } else {
      // Default / homepage OG image
      svgData = buildSvg({
        title: 'Największy marketplace vintage w Polsce',
        category: null,
        price: null,
        imageUrl: null,
        type: 'home',
      });
    }

    return new Response(svgData, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error) {
    console.error('OG image error:', error);
    return new Response('Error generating image', { status: 500 });
  }
});