import { serviceLogo, serviceOrigin } from './siteBrand.js';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { readFileSync } from 'node:fs';
import { effectiveSize, tariffs } from './shipping.js';

const slugs = JSON.parse(readFileSync('src/lib/productSlugs.json', 'utf8')) as Record<string, string>;
function listingPath(id: string, title: string) {
  const name = title.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 78).replace(/^-+|-+$/g, '') || 'oferta';
  return '/produkt/' + (slugs[id] || name + '--' + encodeURIComponent(id)) + '/';
}

const xml = (value: string) => value.replace(/[<>&'\"]/g, char => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', "'":'&apos;', '"':'&quot;' })[char]!);

const cleanText = (value: string, limit: number) => xml(Array.from(value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').trim()).slice(0, limit).join(''));

export async function registerSeoRoutes(app: FastifyInstance) {
  app.get('/google/produkty.xml', async (_request, reply) => {
    const origin = 'https://dzikitarg.pl';
    const items = await prisma.item.findMany({
      where: { status: 'AVAILABLE', type: 'LISTING', quantity: { gt: 0 }, price: { gt: 0 }, seller: { status: 'ACTIVE' } },
      select: {
        id: true, legacyId: true, title: true, description: true, price: true, images: true,
        condition: true, workshop: true, sizeVariants: true,
        seller: { select: { id: true, legacyId: true, shippingSize: true } },
      },
      orderBy: { id: 'asc' },
    });
    const offers: string[] = [];
    for (const item of items) {
      const details = item.workshop as { shipping_size?: string } | null;
      const shipping = tariffs[effectiveSize(details?.shipping_size, item.seller.shippingSize)];
      const title = cleanText(item.title, 150);
      const description = cleanText(item.description || '', 5000);
      // The product page currently requires a manual size choice and has no variant-specific URL.
      if (!title || !description || !item.images.length || shipping.courier === null || (Array.isArray(item.sizeVariants) && item.sizeVariants.length)) continue;
      const images: string[] = [];
      for (const path of item.images) {
        if (!path || !/^(?:https?:\/\/|\/(?!\/))/i.test(path)) continue;
        try { images.push(xml(new URL(path, origin).href)); } catch { continue; }
      }
      if (!images.length) continue;
      const id = item.legacyId ?? item.id;
      const sellerId = item.seller.legacyId ?? item.seller.id;
      const condition = item.condition === 'mint' ? 'new' : ['excellent', 'good', 'fair', 'restoration_needed'].includes(item.condition || '') ? 'used' : '';
      offers.push([
        '<item>', '<g:id>' + xml(id) + '</g:id>', '<g:external_seller_id>' + xml(sellerId) + '</g:external_seller_id>',
        '<g:title>' + title + '</g:title>', '<g:description>' + description + '</g:description>',
        '<g:link>' + xml(origin + listingPath(id, item.title)) + '</g:link>',
        '<g:image_link>' + images[0] + '</g:image_link>',
        ...images.slice(1,11).map(image => '<g:additional_image_link>' + image + '</g:additional_image_link>'),
        '<g:price>' + item.price.toFixed(2) + ' PLN</g:price>', '<g:availability>in_stock</g:availability>',
        condition && '<g:condition>' + condition + '</g:condition>',
        '<g:shipping><g:country>PL</g:country><g:service>Kurier InPost</g:service><g:price>' + (shipping.courier / 100).toFixed(2) + ' PLN</g:price></g:shipping>',
        '</item>',
      ].filter(Boolean).join('\n'));
    }
    return reply.type('application/xml; charset=utf-8').send(
      '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>' +
      '<title>Dziki Targ</title><link>https://dzikitarg.pl/</link><description>Oferty sprzedawców Dzikiego Targu</description>\n' +
      offers.join('\n') + '</channel></rss>'
    );
  });
  app.get('/robots.txt', async (request, reply) => {
    const base = serviceOrigin(request);
    const staging = request.hostname !== 'dzikitarg.pl';
    return reply.type('text/plain').send(staging ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', async (request, reply) => {
    const base = serviceOrigin(request).replace(/\/$/, '');
    const items = await prisma.item.findMany({ where: { status: 'AVAILABLE' }, select: { id: true, legacyId: true, title: true, updatedAt: true }, orderBy: { updatedAt: 'desc' }, take: 10_000 });
    const staticPages = ['', '/Search', '/Polecane', '/ForCreators', '/Archive', '/pracownie/'];
    const urls = [
      ...staticPages.map(path => `<url><loc>${xml(base + path)}</loc></url>`),
      ...items.map(item => `<url><loc>${xml(base + (request.hostname === 'dzikitarg.pl' ? listingPath(item.legacyId ?? item.id, item.title) : '/ItemDetail?id=' + encodeURIComponent(item.legacyId ?? item.id)))}</loc><lastmod>${item.updatedAt.toISOString()}</lastmod></url>`),
    ];
    return reply.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
  });
  app.get('/api/og/item/:id', async (request, reply) => {
    const id = z.string().min(1).parse((request.params as any).id);
    const item = await prisma.item.findFirst({ where: { OR: [{ id }, { legacyId: id }] }, select: { images: true } });
    return reply.redirect(item?.images[0] || serviceLogo);
  });
  app.get('/api/og/category/:category', async (request, reply) => reply.redirect(serviceLogo));
}
