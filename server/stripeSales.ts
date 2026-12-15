import Stripe from 'stripe';
import { OrderFlowError } from './orderError.js';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Prisma } from '@prisma/client';
import { currentUser, sendMail } from './auth.js';
import { prisma } from './db.js';
import { serviceOrigin } from './siteBrand.js';
import { z } from 'zod';
import { listingLimit, listingPrices, publishedThisMonth, tariffVersion } from './tariff.js';

export function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !process.env.STRIPE_WEBHOOK_SECRET) throw new OrderFlowError(503, 'stripe_unavailable');
  return new Stripe(key, { timeout: 8000, maxNetworkRetries: 0 });
}

const isReady = (a: Stripe.Account) =>
  a.details_submitted &&
  a.charges_enabled &&
  a.payouts_enabled &&
  ['card_payments', 'transfers', 'blik_payments'].every(
    (key) => a.capabilities?.[key as keyof Stripe.Account.Capabilities] === 'active',
  );

export function registerSellerBilling(app: FastifyInstance) {
  app.get('/api/payments/seller', async (request, reply) => {
    const user = await currentUser(request);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    return {
      pro: user.proEnabled,
      connected: user.stripeReady,
      credits: user.listingCredits,
      remaining: Math.max(0, listingLimit - (await publishedThisMonth(prisma, user.id))),
      ...listingPrices,
    };
  });
  app.post('/api/payments/connect', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const { plan, version } = z
      .object({ plan: z.enum(['pro', 'basic']), version: z.literal(tariffVersion) })
      .parse(request.body);
    const stripe = stripeClient();
    const account = user.stripeAccountId
      ? await stripe.accounts.retrieve(user.stripeAccountId)
      : await stripe.accounts.create(
          {
            type: 'express',
            country: 'PL',
            email: user.email,
            capabilities: {
              card_payments: { requested: true },
              transfers: { requested: true },
              blik_payments: { requested: true },
            },
          },
          { idempotencyKey: 'seller-' + user.id },
        );
    await prisma.user.update({ where: { id: user.id }, data: { stripeAccountId: account.id } });
    if (isReady(account)) {
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeReady: true, proEnabled: plan === 'pro' },
      });
      return { ready: true, version };
    }
    const back = serviceOrigin(request) + '/Cennik';
    const link = await stripe.accountLinks.create({
      account: account.id,
      type: 'account_onboarding',
      return_url: back,
      refresh_url: back,
    });
    return { url: link.url };
  });
}

type Sale = Prisma.OrderGetPayload<{ include: { item: { include: { seller: true } }; buyer: true } }>;
export async function createSaleCheckout(order: Sale, fee: number, request: FastifyRequest) {
  const stripe = stripeClient();
  const destination = order.item.seller.stripeAccountId;
  if (!destination || !isReady(await stripe.accounts.retrieve(destination)))
    throw new OrderFlowError(409, 'seller_stripe_unavailable');
  const base = serviceOrigin(request);
  return stripe.checkout.sessions.create({
    mode: 'payment',
    allowed_payment_method_types: ['card', 'blik'],
    customer_email: order.buyer?.email ?? order.guestEmail ?? undefined,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'pln',
          unit_amount: order.totalAmount.times(100).toNumber(),
          product_data: {
            name: order.item.title,
            description: `${order.quantity} szt. • dostawa ${order.shippingCost.toFixed(2)} zł`,
          },
        },
      },
    ],
    payment_intent_data: { application_fee_amount: fee, transfer_data: { destination } },
    metadata: { kind: 'marketplace_sale', order_id: order.id },
    success_url: base + (order.buyerId ? '/MyOrders' : '/?zamowienie=przyjete'),
    cancel_url: base + (order.buyerId ? '/MyOrders' : '/?zamowienie=oczekuje'),
  });
}

export async function settleSale(event: Stripe.Event, session: Stripe.Checkout.Session) {
  const order = await prisma.order.findUnique({
    where: { stripeSessionId: session.id },
    include: { item: { include: { seller: true } } },
  });
  if (!order && event.type === 'checkout.session.expired') return;
  if (!order) throw new Error('sale_not_recorded');
  const pending = { id: order.id, status: 'CONFIRMED', paymentStatus: 'PENDING' } as const;
  if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    await prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({
        where: pending,
        data: { status: 'CANCELLED', stripeUrl: null },
      });
      if (result.count) {
        await tx.item.update({
          where: { id: order.itemId },
          data: { quantity: { increment: order.quantity } },
        });
        await tx.item.updateMany({
          where: { id: order.itemId, status: 'SOLD' },
          data: { status: 'AVAILABLE' },
        });
      }
    });
  } else if (session.payment_status === 'paid') {
    if (session.currency !== 'pln' || session.amount_total !== order.totalAmount.times(100).toNumber())
      throw new Error('sale_amount_mismatch');
    const changed = await prisma.order.updateMany({
      where: pending,
      data: { paymentStatus: 'PAID', paymentConfirmedAt: new Date(), stripeUrl: null },
    });
    if (changed.count)
      await sendMail(
        order.item.seller.email,
        'Opłacono zamówienie',
        'Wpłata za ' + order.item.title + ' została potwierdzona. Szczegóły w panelu sprzedaży.',
      ).catch((requestError) => console.error('Seller notification failed', requestError));
  }
}
