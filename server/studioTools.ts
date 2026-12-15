import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from './db.js';
import { currentUser } from './auth.js';
import { parse } from './workshopFields.js';

const dayMs = 86400000;
const day = (d: Date) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }).format(d);
const metric = z
  .object({
    kind: z.enum(['view_item', 'view_studio', 'begin_checkout', 'add_to_cart']),
    id: z.string().min(1).max(128),
  })
  .strict();
const preferences = z
  .object({
    followed: z.boolean(),
    price: z.boolean(),
    similar: z.boolean(),
    searches: z.array(z.string().trim().min(1).max(80)).max(8),
  })
  .strict();
const defaults = { followed: false, price: false, similar: false, searches: [] };
export function registerStudioTools(app: FastifyInstance) {
  app.post(
    '/api/studio-metrics',
    { onRequest: app.csrfProtection, config: { rateLimit: { max: 60, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { id, kind } = parse(metric, req.body);
      const actor = await currentUser(req);
      const studio = kind === 'view_studio';
      const target = studio
        ? await prisma.user.findFirst({
            where: { OR: [{ id }, { legacyId: id }], status: 'ACTIVE' },
            select: { id: true },
          })
        : await prisma.item.findFirst({
            where: { OR: [{ id }, { legacyId: id }], status: { not: 'ARCHIVED' } },
            select: { id: true, sellerId: true },
          });
      if (!target) return reply.code(204).send();
      const sellerId = 'sellerId' in target ? String(target.sellerId) : target.id;
      if (actor?.id === sellerId) return reply.code(204).send();
      const entry = { day: new Date(day(new Date())), sellerId, itemId: studio ? '' : target.id, kind };
      await prisma.studioMetric.upsert({
        where: { sellerId_day_itemId_kind: entry },
        create: entry,
        update: { hits: { increment: 1 } },
      });
      return reply.code(204).send();
    },
  );
  app.get('/api/workshop/performance', async (req, reply) => {
    const user = await currentUser(req);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const { days } = parse(z.object({ days: z.coerce.number().refine((n) => [7, 30, 90].includes(n)) }), req.query);
    const today = Date.parse(day(new Date()));
    const since = new Date(today - days * 2 * dayMs);
    const sellerId = user.id;
    const [counts, orders, saved, items, invites] = await Promise.all([
      prisma.studioMetric.findMany({ where: { sellerId, day: { gte: since } } }),
      prisma.order.findMany({
        where: { item: { sellerId }, createdAt: { gte: since }, status: { not: 'CANCELLED' } },
        select: { createdAt: true, paymentStatus: true, amount: true },
      }),
      prisma.favorite.findMany({
        where: { item: { sellerId }, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
      prisma.item.findMany({ where: { sellerId }, select: { id: true, title: true } }),
      prisma.user.count({ where: { invitedBy: sellerId, emailVerifiedAt: { not: null }, status: 'ACTIVE' } }),
    ]);
    const series = Array.from({ length: 2 * days }, (_, index) => ({
      day: new Date(today + (index + 1 - days * 2) * dayMs).toISOString().slice(0, 10),
      view_item: 0,
      view_studio: 0,
      begin_checkout: 0,
      add_to_cart: 0,
      favorites: 0,
      orders: 0,
      paid: 0,
      goods: 0,
    }));
    const byDay = new Map(series.map((d) => [d.day, d]));
    const hits = new Map<string, number>();
    for (const c of counts) {
      const label = c.day.toISOString().slice(0, 10);
      const slot = byDay.get(label);
      if (!slot) continue;
      slot[metric.shape.kind.parse(c.kind)] += c.hits;
      if (c.kind === 'view_item' && label >= series[days].day) hits.set(c.itemId, (hits.get(c.itemId) ?? 0) + c.hits);
    }
    for (const o of orders) {
      const slot = byDay.get(day(o.createdAt));
      if (slot) {
        slot.orders++;
        if (o.paymentStatus === 'PAID') {
          slot.paid++;
          slot.goods += o.amount.times(100).toNumber();
        }
      }
    }
    for (const f of saved) {
      const slot = byDay.get(day(f.createdAt));
      if (slot) slot.favorites++;
    }
    const top = items
      .map((i) => ({ title: i.title, views: hits.get(i.id) || 0 }))
      .filter((i) => i.views)
      .sort((a, b) => b.views - a.views)
      .slice(0, 3);
    return { series, top, invites, publicId: user.legacyId ?? user.id };
  });
  app.get('/api/workshop/watch', async (req, reply) => {
    const user = await currentUser(req);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    return user.watchSettings ?? { ...defaults, prices: {}, since: null };
  });
  app.post('/api/workshop/watch', { onRequest: app.csrfProtection }, async (req, reply) => {
    const user = await currentUser(req);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const options = parse(preferences, req.body);
    const saved = options.price
      ? await prisma.favorite.findMany({
          where: { userId: user.id },
          select: { item: { select: { legacyId: true, id: true, price: true } } },
        })
      : [];
    const prices = Object.fromEntries(saved.map(({ item }) => [item.legacyId ?? item.id, Number(item.price)]));
    const watchSettings = { ...options, prices, since: new Date().toISOString() };
    await prisma.user.update({ where: { id: user.id }, data: { watchSettings } });
    return watchSettings;
  });
}
