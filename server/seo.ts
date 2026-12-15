import { readingPages } from './knowledge.js';
import { listingGroup } from './listingCategories.js';
import { serviceLogo, serviceOrigin } from './siteBrand.js';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { createHash } from 'node:crypto';
import { similarListings, productUrl, listingPath, sitemap, escapeHtml as xml } from './publicCatalog.js';
import { categoryPages, giftPage, occasions } from './catalogSeo.js';
import { merchantCondition } from './productSeo.js';
import type { SizeVariant } from './sizeVariants.js';
import { effectiveSize, tariffs } from './shipping.js';

const cleanText = (value: string, limit: number) => xml(Array.from(value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').trim()).slice(0, limit).join(''));

export async function registerSeoRoutes(app: FastifyInstance) {
  app.get<{Params:{id:string}}>('/api/catalog/similar/:id', async (request,reply)=>{
    const id = request.params.id;
    const item = await prisma.item.findFirst({where:{OR:[{id},{legacyId:id}],status:{in:['AVAILABLE','RESERVED','SOLD']},seller:{status:'ACTIVE'}},
      select:{id:true,title:true,category:true,subcategory:true}});
    if (!item) return reply.code(404).send({error:'not_found'});
    return (await similarListings(item)).map(row=>({id:row.legacyId ?? row.id, path:productUrl(row),title:row.title,
      images:row.images.slice(0,1),price:Number(row.price), variants:Array.isArray(row.sizeVariants) && row.sizeVariants.length>0}));
  });
  const feeds=['google/produkty','pinterest/produkty','pinterest/ceramika','pinterest/sztuka','pinterest/bizuteria','pinterest/dom'];
  for(const feed of feeds) app.get('/'+feed+'.xml', async (_request, reply) => {
    const pinterest=feed.startsWith('pinterest/');
    const board=pinterest && feed!=='pinterest/produkty';
    const groups:Record<string,string[]>={'pinterest/ceramika':['handmade_ceramics'],'pinterest/sztuka':['handmade_paintings'],
      'pinterest/bizuteria':['handmade_jewelry'],'pinterest/dom':['handmade_home','handmade_lighting','handmade_furniture']};
    const origin = 'https://dzikitarg.pl';
    const items = await prisma.item.findMany({
      where: { status: 'AVAILABLE', type: 'LISTING', quantity: { gt: 0 }, price: { gt: 0 }, seller: { status: 'ACTIVE' } },
      select: {
        id: true, legacyId: true, title: true, description: true, price: true, images: true,
        condition: true, workshop: true, sizeVariants: true, category:true, subcategory:true, createdAt:true,
        seller: { select: { id: true, legacyId: true, shippingSize: true } },
      },
      orderBy: board ? [{createdAt:'desc'},{id:'desc'}] : { id: 'asc' },
    });
    const offers: string[] = [];
    for (const item of items) {
      if (pinterest && (!['handmade','art'].includes(item.category || '') || (board && !groups[feed].includes(listingGroup(item).id)))) continue;
      const details = item.workshop as { shipping_size?: string } | null;
      const shipping = tariffs[effectiveSize(details?.shipping_size, item.seller.shippingSize)];
      const title = cleanText(item.title, 150);
      const description = cleanText(item.description || '', 5000);
      if (!title || !description || !item.images.length || shipping.courier === null) continue;
      const images: string[] = [];
      for (const path of item.images) {
        if (!path || !/^(?:https?:\/\/|\/(?!\/))/i.test(path)) continue;
        try { images.push(xml(new URL(path, origin).href)); } catch { continue; }
      }
      if (!images.length) continue;
      const id = item.legacyId ?? item.id;
      const sellerId = item.seller.legacyId ?? item.seller.id;
      const condition = merchantCondition(item.condition);
      if (board) {
        const url=origin+listingPath(id,item.title)+'?utm_source=pinterest&utm_medium=social&utm_campaign=tablice';
        offers.push('<item><title>'+title+'</title><link>'+xml(url)+'</link><guid isPermaLink="false">'+xml(id)+'</guid>'+
          '<pubDate>'+item.createdAt.toUTCString()+'</pubDate><description>'+cleanText(item.description||'',500)+'</description>'+
          '<media:content medium="image" url="'+images[0]+'"/></item>');
        continue;
      }
      const sizes = Array.isArray(item.sizeVariants) ? item.sizeVariants as SizeVariant[] : [];
      for (const option of sizes.length ? sizes : [null]) {
        const suffix = option ? '-' + createHash('sha256').update(option.size).digest('hex').slice(0,12) : '';
        const url = origin + listingPath(id,item.title) + (option ? '?rozmiar=' + encodeURIComponent(option.size) : '');
        const target=pinterest ? url+(option?'&':'?')+'utm_source=pinterest&utm_medium=social&utm_campaign=katalog' : url;
        offers.push([
          '<item>', '<g:id>' + xml(id + suffix) + '</g:id>', !pinterest && '<g:external_seller_id>' + xml(sellerId) + '</g:external_seller_id>',
          option && '<g:item_group_id>' + xml(id) + '</g:item_group_id>',
          option && '<g:size>' + xml(option.size) + '</g:size>',
          '<g:title>' + (option ? cleanText(item.title + ' – ' + option.size,150) : title) + '</g:title>', '<g:description>' + description + '</g:description>',
          '<g:link>' + xml(target) + '</g:link>',
          '<g:image_link>' + images[0] + '</g:image_link>',
          ...images.slice(1,11).map(image => '<g:additional_image_link>' + image + '</g:additional_image_link>'),
          '<g:price>' + (option?.price ?? item.price).toFixed(2) + ' PLN</g:price>', '<g:availability>in_stock</g:availability>',
          condition && '<g:condition>' + condition + '</g:condition>',
          !pinterest && '<g:shipping><g:country>PL</g:country><g:service>Kurier InPost</g:service><g:price>' + (shipping.courier / 100).toFixed(2) + ' PLN</g:price></g:shipping>',
          '</item>',
        ].filter(Boolean).join('\n'));
      }
    }
    return reply.type('application/xml; charset=utf-8').send(
      '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"'+(board?' xmlns:media="http://search.yahoo.com/mrss/"':'')+'><channel>' +
      '<title>Dziki Targ</title><link>https://dzikitarg.pl/</link><description>Oferty sprzedawców Dzikiego Targu</description>\n' +
      offers.join('\n') + '</channel></rss>'
    );
  });
  app.get('/llms.txt', async (request, reply) => {
    if (request.hostname !== 'dzikitarg.pl') return reply.code(404).send();
    const base = serviceOrigin(request);
    const pages = [...categoryPages.filter(page => !page.section), giftPage, ...occasions, ...readingPages,
      {name:'Pracownie twórców',path:'/pracownie/'}, {name:'Jak sprzedawać',path:'/ForCreators'},
      {name:'Dostawa i płatności',path:'/ShippingPayments'}, {name:'Zwroty i reklamacje',path:'/ReturnsComplaints'},
      {name:'Mapa aktualnych ofert',path:'/sitemap.xml'}];
    return reply.type('text/plain; charset=utf-8').send([
      '# Dziki Targ', '', '> Polskie rękodzieło i sztuka od niezależnych twórców. Ceny podane są w PLN. Aktualną dostępność i dostawę sprawdzisz na stronie przedmiotu.',
      '', '## Katalog i informacje', '', ...pages.map(page => '- [' + page.name + '](' + base + page.path + ')'), '',
    ].join('\n'));
  });
  app.get('/robots.txt', async (request, reply) => {
    const base = serviceOrigin(request);
    const staging = request.hostname !== 'dzikitarg.pl';
    return reply.type('text/plain').send(staging ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', async (request, reply) => {
    const base = serviceOrigin(request).replace(/\/$/, '');
    if (request.hostname === 'dzikitarg.pl') return reply.type('application/xml').send(await sitemap(base));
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
