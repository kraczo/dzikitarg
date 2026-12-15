import { registerOfferSuggestions } from './offerSuggestions.js';
import { serviceName } from './siteBrand.js';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { currentUser, sendMail } from './auth.js';

export async function registerFunctionRoutes(app: FastifyInstance) {
  registerOfferSuggestions(app);
  app.get('/api/inpost/geowidget', async () => ({ publicToken: process.env.INPOST_GEOWIDGET_PUBLIC_TOKEN?.trim() || null }));
  app.post('/api/functions/getInpostPoints', { onRequest: app.csrfProtection, config: { rateLimit: { max: 30, timeWindow: '10 minutes' } } }, async (request, reply) => {
    const { lat, lng } = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).parse(request.body);
    const query = `[out:json][timeout:15];(node["amenity"="parcel_locker"]["brand"~"InPost",i]["ref"](around:6000,${lat},${lng});node["amenity"="parcel_locker"]["operator"~"InPost",i]["ref"](around:6000,${lat},${lng}););out center 100;`;
    const response = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'dzikitarg.pl/1.0' }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(20_000) });
    if (!response.ok) return reply.code(502).send({ error: 'points_provider_unavailable' });
    const payload = await response.json() as { elements?: Array<{ id: number, lat?: number, lon?: number, tags?: Record<string,string> }> };
    const items = (payload.elements ?? []).map(point => ({
      id: String(point.id), name: point.tags?.ref?.trim().toUpperCase(), lat: point.lat, lng: point.lon,
      address: [point.tags?.['addr:street'], point.tags?.['addr:housenumber'], point.tags?.['addr:city']].filter(Boolean).join(' '),
      operator: point.tags?.operator || point.tags?.brand || null,
    })).filter(point => point.lat != null && point.lng != null && point.name && /^[A-Z0-9-]{3,30}$/.test(point.name));
    return { data: { items } };
  });
  app.post('/api/functions/generateAltText', { onRequest: app.csrfProtection }, async (_request, reply) => reply.code(503).send({ error: 'ai_feature_disabled' }));
  app.post('/api/functions/redeemPromoCode', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request); if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const input = z.object({ code: z.string().trim().min(2).max(80).transform(value => value.toUpperCase()), item_id: z.string().min(1) }).parse(request.body);
    const item = await prisma.item.findFirst({ where: { OR: [{ id: input.item_id }, { legacyId: input.item_id }] } });
    if (!item) return reply.code(404).send({ error: 'item_not_found' });
    if (item.sellerId !== user.id) return reply.code(403).send({ error: 'forbidden' });
    const result = await prisma.$transaction(async tx => {
      const code = await tx.promoCode.findUnique({ where: { code: input.code } });
      if (!code || !code.active || code.usesLeft === 0) return false;
      const claimed = await tx.promoCode.updateMany({ where: { id: code.id, active: true, ...(code.usesLeft == null ? {} : { usesLeft: { gt: 0 } }) }, data: { totalUses: { increment: 1 }, ...(code.usesLeft == null ? {} : { usesLeft: { decrement: 1 } }) } });
      if (claimed.count !== 1) return false;
      await tx.item.update({ where: { id: item.id }, data: { promotedUntil: new Date(Date.now()+30*86400000) } }); return true;
    }, { isolationLevel: 'Serializable' });
    return { data: result ? { success: true } : { success: false, error: 'Nieprawidłowy lub wykorzystany kod.' } };
  });
  app.post('/api/functions/requestPromoCode', { onRequest: app.csrfProtection, config: { rateLimit: { max: 3, timeWindow: '1 hour' } } }, async (request, reply) => {
    const user = await currentUser(request); if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const input = z.object({ item_id: z.string().min(1), item_title: z.string().max(300) }).parse(request.body);
    const item = await prisma.item.findFirst({ where: { OR: [{ id: input.item_id }, { legacyId: input.item_id }], sellerId: user.id } });
    if (!item) return reply.code(404).send({ error: 'item_not_found' });
    const recipient = process.env.ADMIN_EMAIL || process.env.SMTP_USER;
    if (!recipient) return reply.code(503).send({ error: 'mail_unavailable' });
    await sendMail(recipient, `Prośba o kod promocyjny — ${serviceName}`, `Użytkownik: ${user.email}\nOgłoszenie: ${input.item_title}\nID: ${input.item_id}`);
    return { data: { success: true } };
  });
}
