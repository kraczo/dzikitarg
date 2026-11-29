import { isPrototype } from './siteBrand.js';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { studioCategory } from './studioCategory.js';

export function registerStudioDirectory(app: FastifyInstance) {
  app.get('/api/studios', async (request, reply) => {
    if (!isPrototype(request)) return reply.code(404).send({error:'not_found'});

    const sellers = await prisma.user.findMany({
      where: { OR: [
        {items:{some:{status:{in:['AVAILABLE','RESERVED','SOLD']}}}},
        {status:'ACTIVE',portfolio:{isNot:null}},
      ] },
      select: {
        id:true, legacyId:true, fullName:true, status:true, city:true,
        portfolio:{select:{bio:true,styles:true,images:true}},
        items:{
          where:{status:{in:['AVAILABLE','RESERVED','SOLD']}},
          orderBy:[{createdAt:'desc'},{id:'asc'}],
          select:{id:true,legacyId:true,title:true,city:true,images:true,category:true,subcategory:true,quantity:true,status:true,type:true},
        },
      },
    });
    const studios = sellers.map(seller => {
      const publicAccount = seller.status === 'ACTIVE';
      const portfolio = publicAccount ? seller.portfolio : null;
      const oldest = seller.items.at(-1);
      const available = seller.items.filter(i => i.status === 'AVAILABLE' && (i.type === 'AUCTION' || i.quantity !== 0));
      const counts = new Map<string,number>();
      for (const item of available) {
        const key = studioCategory(item);
        counts.set(key,(counts.get(key) || 0)+1);
      }
      const fields = Array.from(counts.keys()).sort((a,b) => counts.get(b)! - counts.get(a)!);
      const photos = available.map(i=>i.images[0]).filter(Boolean);
      return {
        seller:publicAccount ? {id:seller.legacyId ?? seller.id, full_name:seller.fullName} : null,
        sourceId:oldest?.legacyId ?? oldest?.id,
        sourceTitle:!publicAccount ? oldest?.title : undefined,
        signature:portfolio?.bio?.split(/\s+[–—-]\s+/)[0]?.slice(0,100),
        city:(publicAccount && seller.city) || available.find(i=>i.city)?.city || '',
        count:available.length, fields:fields.length ? fields : portfolio?.styles || [],
        portfolio:Boolean(portfolio), cover:portfolio?.images.at(-1),
        photos:Array.from(new Set(photos.length ? photos : portfolio?.images)).slice(0,2),
      };
    });
    return reply.header('Cache-Control','public, max-age=30').send(studios);
  });
}
