import { serviceLogo, serviceOrigin } from './siteBrand.js';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { readFileSync } from 'node:fs';

const slugs = JSON.parse(readFileSync('src/lib/productSlugs.json', 'utf8')) as Record<string, string>;
function listingPath(id: string, title: string) {
  const name = title.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 78).replace(/^-+|-+$/g, '') || 'oferta';
  return '/produkt/' + (slugs[id] || name + '--' + encodeURIComponent(id)) + '/';
}

const xml = (value: string) => value.replace(/[<>&'\"]/g, char => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', "'":'&apos;', '"':'&quot;' })[char]!);

export async function registerSeoRoutes(app: FastifyInstance) {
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
