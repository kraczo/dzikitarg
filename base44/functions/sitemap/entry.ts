import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const BASE_URL = 'https://dzikitarg.pl';

const STATIC_PAGES = [
  { url: '/', priority: '1.0', changefreq: 'daily' },
  { url: '/Search', priority: '0.9', changefreq: 'daily' },
  { url: '/Help', priority: '0.5', changefreq: 'monthly' },
  { url: '/Terms', priority: '0.4', changefreq: 'monthly' },
];

const CATEGORIES = [
  'clothing', 'antiques', 'collectibles', 'vehicles', 'handmade',
  'numismatics', 'furniture', 'electronics', 'art', 'jewelry', 'diy'
];

function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatDate(dateStr) {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  return new Date(dateStr).toISOString().split('T')[0];
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Fetch all available items
    const items = await base44.asServiceRole.entities.Item.list('-updated_date', 1000);
    const availableItems = items.filter(i => i.status !== 'sold');

    // Fetch user profiles (public sellers)
    let sellerEmails = [];
    try {
      const users = await base44.asServiceRole.entities.User.list('-created_date', 500);
      sellerEmails = users.map(u => u.email).filter(Boolean);
    } catch (_) {
      // silently skip if users can't be fetched
    }

    const urlEntries = [];

    // Static pages
    for (const page of STATIC_PAGES) {
      urlEntries.push(`
  <url>
    <loc>${BASE_URL}${page.url}</loc>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
    <lastmod>${formatDate(null)}</lastmod>
  </url>`);
    }

    // Category pages
    for (const cat of CATEGORIES) {
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${BASE_URL}/Search?category=${cat}`)}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
    <lastmod>${formatDate(null)}</lastmod>
  </url>`);
    }

    // Item / product pages (with image sitemap)
    for (const item of availableItems) {
      const itemUrl = `${BASE_URL}/ItemDetail?id=${item.id}`;
      const images = (item.images || []).slice(0, 10); // max 10 images per item per Google spec
      const lastmod = formatDate(item.updated_date || item.created_date);

      let imageXml = '';
      for (const imgUrl of images) {
        if (imgUrl) {
          imageXml += `
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(item.title)}</image:title>
    </image:image>`;
        }
      }

      urlEntries.push(`
  <url>
    <loc>${escapeXml(itemUrl)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>${imageXml}
  </url>`);
    }

    // Seller profile pages
    for (const email of sellerEmails) {
      urlEntries.push(`
  <url>
    <loc>${escapeXml(`${BASE_URL}/SellerProfile?email=${email}`)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>`);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
>${urlEntries.join('')}
</urlset>`;

    return new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'X-Robots-Tag': 'noindex',
      },
    });

  } catch (error) {
    console.error('Sitemap generation error:', error.message);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`, {
      status: 200,
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    });
  }
});