import { portfolioFeeWaived } from './config.js';
import Stripe from 'stripe';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { currentUser } from './auth.js';
import { sendMail } from './auth.js';
import { serviceOrigin } from './siteBrand.js';

function stripeClient() {
  return process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
}

const portfolioPriceGrosz = 2900;

export async function registerPaymentRoutes(app: FastifyInstance) {
  app.get('/api/payments/config', async () => ({
    enabled: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
    promotion: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_PROMOTE_PRICE_ID),
    portfolioFeeWaived,
    portfolio: !portfolioFeeWaived && Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),
    portfolioPricePln: portfolioFeeWaived ? 0 : portfolioPriceGrosz / 100,
  }));

  app.post('/api/payments/checkout', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request); if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const input = z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('portfolio') }),
      z.object({ kind: z.literal('promote'), item_id: z.string().min(1), promote_type: z.enum(['promoted','featured']).default('promoted') }),
    ]).parse(request.body);
    if (input.kind === 'portfolio' && portfolioFeeWaived) return reply.code(409).send({error:'portfolio_fee_waived'});
    const stripe = stripeClient(); if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return reply.code(503).send({ error: 'stripe_unavailable' });
    const base = serviceOrigin(request).replace(/\/$/, '');
    let price: string | undefined, item: any = null, type: 'PORTFOLIO'|'PROMOTE'|'FEATURE', title: string;
    if (input.kind === 'portfolio') {
      if (user.portfolioActive) return reply.code(409).send({ error: 'portfolio_already_active' });
      type = 'PORTFOLIO'; title = 'Portfolio twórcy';
    }
    else {
      price = process.env.STRIPE_PROMOTE_PRICE_ID; type = input.promote_type === 'featured' ? 'FEATURE' : 'PROMOTE';
      item = await prisma.item.findFirst({ where: { OR: [{ id: input.item_id }, { legacyId: input.item_id }] } });
      if (!item) return reply.code(404).send({ error: 'item_not_found' });
      if (item.sellerId !== user.id) return reply.code(403).send({ error: 'forbidden' });
      title = item.title;
    }
    if (type !== 'PORTFOLIO' && !price) return reply.code(503).send({ error: 'stripe_price_unavailable' });
    const session = await stripe.checkout.sessions.create({
      mode: 'payment', customer_email: user.email,
      line_items: [type === 'PORTFOLIO'
        ? { price_data: { currency: 'pln', unit_amount: portfolioPriceGrosz, product_data: { name: title } }, quantity: 1 }
        : { price: price!, quantity: 1 }],
      success_url: `${base}/${type === 'PORTFOLIO' ? 'ArtistPortfolio' : 'Profile'}?payment=success`, cancel_url: `${base}/${type === 'PORTFOLIO' ? 'ArtistPortfolio' : 'Profile'}?payment=cancelled`,
      metadata: { user_id: user.id, item_id: item?.id ?? '', type },
    });
    await prisma.promotePayment.create({ data: { itemId: item?.id, userId: user.id, itemTitle: title, stripeSessionId: session.id, amount: Number(session.amount_total ?? 0) / 100, type, status: 'PENDING' } });
    return { url: session.url };
  });

  app.post('/api/payments/webhook', { config: { rawBody: true } }, async (request, reply) => {
    const stripe = stripeClient(); const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripe || !secret) return reply.code(503).send({ error: 'stripe_unavailable' });
    const signature = request.headers['stripe-signature'];
    if (!signature) return reply.code(400).send({ error: 'stripe_signature_missing' });
    let event: Stripe.Event;
    try { event = stripe.webhooks.constructEvent((request as any).rawBody, signature, secret); }
    catch { return reply.code(400).send({ error: 'stripe_signature_invalid' }); }
    if (!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)) return { received: true };
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== 'paid') return { received: true };
    const payment = await prisma.promotePayment.findUnique({ where: { stripeSessionId: session.id } });
    if (!payment || payment.stripeEventId) return { received: true };
    await prisma.$transaction(async tx => {
      await tx.promotePayment.update({ where: { id: payment.id }, data: { stripeEventId: event.id, status: 'ACTIVATED', amount: Number(session.amount_total ?? 0) / 100 } });
      if (payment.type === 'PORTFOLIO' && payment.userId) await tx.user.update({ where: { id: payment.userId }, data: { portfolioActive: true } });
      if (payment.itemId && payment.type === 'PROMOTE') await tx.item.update({ where: { id: payment.itemId }, data: { promoted: true } });
      if (payment.itemId && payment.type === 'FEATURE') await tx.item.update({ where: { id: payment.itemId }, data: { featured: true } });
    });
    if (payment.type === 'PORTFOLIO' && payment.userId) {
      const user = await prisma.user.findUnique({ where: { id: payment.userId } });
      if (user) await sendMail(user.email, 'Twoje portfolio jest aktywne — dzikitarg.pl', `Płatność została potwierdzona. Zaloguj się na dzikitarg.pl i otwórz „Moje portfolio”, aby uzupełnić swoją pracownię.`).catch(error => request.log.error(error, 'Portfolio activation email failed'));
    }
    return { received: true };
  });
}
