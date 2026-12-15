import { registerStudioTools } from './studioTools.js';
import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { prisma } from './db.js';
import { currentUser } from './auth.js';
import { saleOrders, saleStage, serializeItem } from './entities.js';

import { templateFields, hasTime, named, fail, parse } from './workshopFields.js';

async function account(req: FastifyRequest) {
  const user = await currentUser(req);
  if (!user) throw fail(401);
  return user.id;
}
const listItems = {
  where: { item: { status: { not: 'ARCHIVED' as const } } },
  orderBy: [{ addedAt: 'asc' as const }, { itemId: 'asc' as const }],
  include: { item: { include: { orders: saleOrders } } },
};
function card(row: any) {
  return { id: row.legacyId ?? row.id, title: row.title, images: row.images.slice(0,1), price: Number(row.price), status: row.status.toLowerCase(), sale_stage: saleStage(row), workshop: row.workshop };
}

export function registerWorkshopRoutes(app: FastifyInstance) {
  app.addHook('onSend', async (_req, reply) => { reply.header('Cache-Control', 'private, no-store'); });
  registerStudioTools(app);
  const write = { onRequest: app.csrfProtection };
  app.get('/api/workshop/templates', async req => prisma.offerTemplate.findMany({
    where: { ownerId: await account(req) }, select: { id:true, name:true, values:true }, orderBy:{name:'asc'},
  }));
  app.post('/api/workshop/templates', write, async req => {
    const ownerId = await account(req);
    const {name, values} = parse(named.extend({ values: templateFields.refine(hasTime) }), req.body);
    return prisma.offerTemplate.upsert({where:{ownerId_name:{ownerId,name}}, create:{ownerId,name,values}, update:{values}, select:{id:true}});
  });
  app.delete<{Params:{id:string}}>('/api/workshop/templates/:id', write, async req => {
    await prisma.offerTemplate.deleteMany({ where: { id:req.params.id, ownerId:await account(req) } });
    return {ok:true};
  });
  app.get('/api/workshop/followed', async req => {
    const followerId = await account(req);
    const rows = await prisma.item.findMany({ where:{status:'AVAILABLE',seller:{followers:{some:{followerId}}}},
      include:{seller:true}, orderBy:[{createdAt:'desc'},{id:'desc'}] });
    const viewer=await currentUser(req); return rows.map(row=>serializeItem(row,viewer));
  });
  app.get('/api/workshop/saved', async req => {
    const rows = await prisma.favorite.findMany({where:{userId:await account(req),item:{status:{not:'ARCHIVED'}}},
      orderBy:{createdAt:'desc'},include:{item:{include:{orders:saleOrders}}}});
    return rows.map(row=>card(row.item));
  });
  app.get('/api/workshop/lists', async req => {
    const lists = await prisma.inspirationList.findMany({where:{ownerId:await account(req)},include:{entries:listItems},orderBy:{name:'asc'}});
    return lists.map(l => ({id:l.id,name:l.name,shareToken:l.shareToken,items:l.entries.map(e=>card(e.item))}));
  });
  app.post('/api/workshop/lists', write, async req => {
    const ownerId = await account(req);
    const {name, firstItem} = parse(named.extend({
      firstItem: z.object({itemId:z.string().min(1).max(160), requestId:z.string().uuid()}).optional(),
    }), req.body);
    if (!firstItem) return prisma.inspirationList.create({data:{ownerId,name},select:{id:true}});

    const {itemId, requestId} = firstItem;
    const item = await prisma.item.findFirst({
      where:{OR:[{id:itemId},{legacyId:itemId}],status:{not:'ARCHIVED'}},select:{id:true},
    });
    if (!item) throw fail(404);
    try {
      return await prisma.inspirationList.create({
        data:{id:requestId,ownerId,name,entries:{create:{itemId:item.id}}},select:{id:true},
      });
    } catch (error) {
      if ((error as {code?:string}).code !== 'P2002') throw error;
      const existing = await prisma.inspirationList.findFirst({
        where:{id:requestId,ownerId,name,entries:{some:{itemId:item.id}}},select:{id:true},
      });
      if (!existing) throw fail(409);
      return existing;
    }
  });
  app.get<{Params:{token:string}}>('/api/workshop/shared/:token', async req => {
    const list = await prisma.inspirationList.findUnique({where:{shareToken:req.params.token},include:{entries:listItems}});
    if (!list) throw fail(404);
    return {name:list.name,items:list.entries.map(e=>card(e.item))};
  });
  app.put<{Params:{id:string}}>('/api/workshop/lists/:id/share', write, async req => {
    const ownerId = await account(req), id = req.params.id;
    const {enabled} = parse(z.object({enabled:z.boolean()}), req.body);
    await prisma.inspirationList.updateMany({where:{ownerId,id,...(enabled ? {shareToken:null} : {})},data:{shareToken:enabled ? randomUUID() : null}});
    const list = await prisma.inspirationList.findFirst({where:{ownerId,id},select:{shareToken:true}});
    if (!list) throw fail(404);
    return list;
  });
  app.put<{Params:{id:string,item:string}}>('/api/workshop/lists/:id/items/:item', write, async req => {
    const ownerId = await account(req);
    const listId = req.params.id, source = req.params.item;
    const {included} = parse(z.object({included:z.boolean()}), req.body);
    if (!await prisma.inspirationList.findFirst({where:{id:listId,ownerId},select:{id:true}})) throw fail(404);
    const item = await prisma.item.findFirst({where:{OR:[{id:source},{legacyId:source}],status:{not:'ARCHIVED'}},select:{id:true}});
    if (!item) throw fail(404);
    const itemId = item.id;
    if (included) await prisma.inspirationEntry.upsert({where:{listId_itemId:{listId,itemId}},create:{listId,itemId},update:{}});
    else await prisma.inspirationEntry.deleteMany({where:{listId,itemId}});
    return {ok:true};
  });
}
