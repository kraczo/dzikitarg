import { feeTerms, operator, withdrawalTerms } from './marketplaceTerms.js';
import Stripe from 'stripe';
import { OrderFlowError } from './orderError.js';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { prisma } from './db.js';
import { currentUser, sendMail } from './auth.js';
import { serviceOrigin } from './siteBrand.js';
import { stripeConfigured, tariffDue, feesApply, listingPrices, tariffVersion } from './tariff.js';
import { registerSellerBilling, settleSale, stripeClient } from './stripeSales.js';

export async function registerPaymentRoutes(app: FastifyInstance) {
  registerSellerBilling(app);
  app.get('/api/payments/config', async () => {
    const enabled = stripeConfigured();
    const paid = feesApply();
    return {
      enabled,
      freeExtension: tariffDue() && !paid,
      promotion: !paid || enabled,
      promotionPricePln: paid ? 27 : 0,
      portfolioFeeWaived: !paid,
      portfolio: paid && enabled,
      portfolioPricePln: paid ? 29 : 0,
      ...listingPrices,
    };
  });

  app.post('/api/payments/checkout', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const input = z
      .object({
        kind: z.enum(['portfolio', 'promote', 'single', 'pack']),
        item_id: z.string().optional(),
        expected_grosz: z.number().int().nonnegative(),
        expected_credits: z.number().int().optional(),
        immediate: z.boolean().default(false),
      })
      .parse(request.body);
    const paid = feesApply();
    const offer = input.kind === 'single' || input.kind === 'pack' ? listingPrices[input.kind] : null;
    const credits = offer?.credits ?? 0;
    const amount = input.kind === 'portfolio' ? 2900 : input.kind === 'promote' ? 2700 : offer?.amount;
    if (!amount || (credits > 0 && (!paid || input.expected_credits !== credits)))
      return reply.code(409).send({ error: 'offer_unavailable' });
    if (input.expected_grosz !== (paid ? amount : 0) || (paid && !input.immediate))
      return reply.code(409).send({ error: 'quote_changed' });
    const item =
      input.kind === 'promote' && input.item_id
        ? await prisma.item.findFirst({
            where: {
              sellerId: user.id,
              status: 'AVAILABLE',
              type: 'LISTING',
              OR: [{ id: input.item_id }, { legacyId: input.item_id }],
            },
          })
        : null;
    if (input.kind === 'promote' && !item) return reply.code(404).send({ error: 'item_not_found' });
    if (!paid) {
      if (item)
        await prisma.item.update({
          where: { id: item.id },
          data: { promotedUntil: new Date(Date.now() + 5 * 86400000) },
        });
      return { free: true };
    }
    if (
      input.kind === 'portfolio' &&
      (user.portfolioActive || (await prisma.portfolio.findUnique({ where: { artistId: user.id } })))
    )
      return reply.code(409).send({ error: 'already_active' });
    const stripe = stripeClient();
    const title = item
      ? 'Promowanie przez 5 dni — ' + item.title
      : credits
        ? 'Publikacje ogłoszeń — ' + credits + ' szt.'
        : 'Jednorazowa aktywacja portfolio';
    const target = item ? 'Profile' : credits ? 'CreateItem' : 'ArtistPortfolio';
    const base = serviceOrigin(request);
    const type = item ? 'PROMOTE' : credits ? 'LISTING_CREDITS' : 'PORTFOLIO';
    return prisma.$transaction(
      async (tx) => {
        // Reuse the open checkout on retries and in concurrent browser tabs.
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
        if (
          type === 'PORTFOLIO' &&
          (await tx.user.findUniqueOrThrow({ where: { id: user.id } })).portfolioActive
        ) {
          throw new OrderFlowError(409, 'portfolio_already_active');
        }
        const previous = await tx.promotePayment.findFirst({
          where: {
            userId: user.id,
            itemId: item?.id ?? null,
            type,
            credits,
            amount: amount / 100,
            termsVersion: tariffVersion,
            status: 'PENDING',
          },
          orderBy: { createdAt: 'desc' },
        });
        if (previous) {
          const session = await stripe.checkout.sessions.retrieve(previous.stripeSessionId);
          if (session.status === 'open' && session.url) return { url: session.url };
          if (session.status !== 'expired') throw new OrderFlowError(409, 'payment_processing');
          await tx.promotePayment.update({ where: { id: previous.id }, data: { status: 'REJECTED' } });
        }
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          customer_email: user.email,
          allowed_payment_method_types: ['card', 'blik'],
          line_items: [
            {
              quantity: 1,
              price_data: { currency: 'pln', unit_amount: amount, product_data: { name: title } },
            },
          ],
          metadata: { kind: 'portal_service' },
          success_url: `${base}/${target}?payment=success`,
          cancel_url: `${base}/${target}?payment=cancelled`,
        });
        await tx.promotePayment.create({
          data: {
            stripeSessionId: session.id,
            amount: amount / 100,
            itemTitle: title,
            type,
            credits,
            termsVersion: tariffVersion,
            itemId: item?.id,
            userId: user.id,
          },
        });
        return { url: session.url };
      },
      { timeout: 30000 },
    );
  });

  app.post('/api/payments/webhook', { config: { rawBody: true } }, async (request, reply) => {
    const stripe = stripeClient();
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        (request as any).rawBody,
        request.headers['stripe-signature']!,
        process.env.STRIPE_WEBHOOK_SECRET!,
      );
    } catch {
      return reply.code(400).send({ error: 'stripe_signature_invalid' });
    }
    if (
      ![
        'checkout.session.completed',
        'checkout.session.async_payment_succeeded',
        'checkout.session.expired',
        'checkout.session.async_payment_failed',
      ].includes(event.type)
    )
      return { received: true };
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.metadata?.kind === 'marketplace_sale') {
      await settleSale(event, session);
      return { received: true };
    }
    if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
      await prisma.promotePayment.updateMany({
        where: { stripeSessionId: session.id, status: 'PENDING' },
        data: { status: 'REJECTED' },
      });
      return { received: true };
    }
    if (session.payment_status !== 'paid') return { received: true };
    const payment = await prisma.promotePayment.findUnique({ where: { stripeSessionId: session.id } });
    if (!payment && session.metadata?.kind === 'portal_service') throw new Error('checkout_not_recorded');
    if (!payment || !payment.userId) return { received: true };
    if (payment.amount.times(100).toNumber() !== session.amount_total || session.currency !== 'pln')
      throw new Error('checkout_amount_mismatch');
    const activated = await prisma.$transaction(async (tx) => {
      const claim = await tx.promotePayment.updateMany({
        where: { id: payment.id, status: 'PENDING', stripeEventId: null },
        data: { stripeEventId: event.id, status: 'ACTIVATED' },
      });
      if (!claim.count) return false;
      if (payment.type === 'LISTING_CREDITS')
        await tx.user.update({
          where: { id: payment.userId! },
          data: { listingCredits: { increment: payment.credits } },
        });
      if (payment.type === 'PORTFOLIO')
        await tx.user.update({ where: { id: payment.userId! }, data: { portfolioActive: true } });
      if (payment.type === 'PROMOTE' && payment.itemId) {
        if (payment.termsVersion)
          await tx.$executeRaw`UPDATE items SET promoted_until = GREATEST(${new Date().toISOString()}::timestamptz AT TIME ZONE 'UTC', promoted_until) + interval '120 hours' WHERE id = ${payment.itemId}`;
        else await tx.item.update({ where: { id: payment.itemId }, data: { promoted: true } });
      }
      if (payment.type === 'FEATURE' && payment.itemId)
        await tx.item.update({ where: { id: payment.itemId }, data: { featured: true } });
      return true;
    });
    if (activated && session.customer_email)
      await sendMail(
        session.customer_email,
        'Potwierdzenie zamówienia — Dziki Targ',
        `${payment.itemTitle}, ${payment.amount.toFixed(2)} zł. Numer ${payment.id}. Rozpoczęliśmy usługę. Oświadczenie o odstąpieniu można wysłać na rouzez81@gmail.com w ciągu 14 dni. Po pełnym wykonaniu usługi za uprzednią zgodą prawo wygasa. Operator: ${operator}. Na Twoje żądanie rozpoczęliśmy usługę przed upływem terminu odstąpienia. Warunki zamówienia:\n${[...feeTerms, ...withdrawalTerms].join('\n\n')}`,
      ).catch((error) => request.log.error(error, 'Payment confirmation email failed'));
    return { received: true };
  });
}
