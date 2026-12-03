import { hasStudioContent } from './studioContent.js';
import { isPrototype } from './siteBrand.js';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { studioCategory } from './studioCategory.js';

export function registerStudioDirectory(app: FastifyInstance) {
  app.get('/api/studios', async (request, reply) => {
    if (!isPrototype(request)) return reply.code(404).send({error:'not_found'});

    const sellers = await prisma.user.findMany({
      where: { status: 'ACTIVE', portfolio: { isNot: null } },
      select: {
        id:true, legacyId:true, fullName:true, city:true,
        portfolio:{select:{bio:true,styles:true,images:true}},
        items:{
          where:{status:'AVAILABLE', OR:[{type:'AUCTION'}, {quantity:{gt:0}}]},
          orderBy:[{createdAt:'desc'},{id:'asc'}],
          select:{title:true,city:true,category:true,subcategory:true},
        },
      },
    });
    const studios = sellers.flatMap(seller => {
      const portfolio = seller.portfolio;
      if (!portfolio || !hasStudioContent(portfolio)) return [];
      const available = seller.items;
      const counts = new Map<string,number>();
      for (const item of available) {
        const key = studioCategory(item);
        counts.set(key,(counts.get(key) || 0)+1);
      }
      const fields = Array.from(counts.keys()).sort((a,b) => counts.get(b)! - counts.get(a)!);
      const photos = Array.from(new Set(portfolio.images.filter(photo => photo.trim())));
      return [{
        seller:{id:seller.legacyId ?? seller.id, full_name:seller.fullName},
        signature:portfolio.bio?.split(/\s+[–—-]\s+/)[0]?.slice(0,100),
        city:seller.city || available.find(i=>i.city)?.city || '',
        count:available.length, fields:fields.length ? fields : portfolio.styles,
        portfolio:true, cover:photos.at(-1), photos:photos.slice(0,2),
      }];
    });
    return reply.header('Cache-Control','no-cache').send(studios);
  });
}
