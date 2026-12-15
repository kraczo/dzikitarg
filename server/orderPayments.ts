import { parcelCount, releaseStock,orderLabel,basketLines } from './basket.js';
import { inpostNumber, sendTrackingEmail, trackingLinks } from './shipmentTracking.js';
import { Prisma } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import { z } from 'zod';
import { sendMail } from './auth.js';
import { prisma } from './db.js';
import { decryptProfileValue, encryptProfileValue } from './privateProfile.js';

import { OrderFlowError } from './orderError.js';
export { OrderFlowError } from './orderError.js';

type PaymentProfile = { proEnabled?: boolean; blikNumberCiphertext?: string | null; bankAccountCiphertext?: string | null };
function destinations(seller: PaymentProfile) {
  return { blik: seller.blikNumberCiphertext, transfer: seller.bankAccountCiphertext };
}

export function availablePaymentMethods(seller: PaymentProfile, commissionBps = 0) {
  if (seller.proEnabled || commissionBps > 0) return ['stripe'];
  return Object.entries(destinations(seller)).filter(([, value]) => Boolean(value)).map(([method]) => method);
}

export const orderDetails = { item: { include: { seller: true } }, buyer: true } as const;
type Order = Prisma.OrderGetPayload<{ include: typeof orderDetails }>;
const orderNumber = (order: Order) => (order.legacyId ?? order.id).slice(-8).toUpperCase();
const money = (value: Prisma.Decimal) => value.toFixed(2).replace('.', ',') + ' zł';
const shippingPrice = z.union([z.number().finite(), z.string()]).transform(String)
  .refine(value => /^\d{1,10}([.,]\d{1,2})?$/.test(value))
  .transform(value => new Prisma.Decimal(value.replace(',', '.')));

const paymentMethod = z.enum(['blik', 'transfer']);
const confirmationDetails = z.object({
  method: paymentMethod,
  destination: z.string().trim().min(1).max(64).optional(),
}).strict();
type ConfirmationDetails = z.infer<typeof confirmationDetails>;

function resolvePayment(order: Order, details?: ConfirmationDetails) {
  const method = paymentMethod.safeParse(details?.method ?? order.paymentMethod);
  if (!method.success || (order.paymentMethod !== 'arrange' && order.paymentMethod !== method.data)) {
    throw new OrderFlowError(409, 'payment_method_unavailable');
  }
  const supplied = details?.destination?.replace(/\s/g, '');
  if (supplied) {
    const valid = method.data === 'blik' ? /^\+?\d{7,15}$/.test(supplied)
      : /^(?:\d{26}|[A-Z]{2}\d{2}[A-Z0-9]{11,30})$/i.test(supplied);
    if (!valid) throw new OrderFlowError(400, 'invalid_payment_destination');
  }
  const destination = supplied ?? decryptProfileValue(destinations(order.item.seller)[method.data]);
  if (!destination) throw new OrderFlowError(409, 'payment_method_unavailable');
  return { method: method.data, destination };
}

function instructions(order: Order, shipping: Prisma.Decimal, total: Prisma.Decimal, payment: ReturnType<typeof resolvePayment>) {
  const { seller } = order.item;
  const recipient = seller.shippingName || seller.fullName || seller.email;
  return [
    `Zamówienie ${orderNumber(order)} na „${orderLabel(order)}”.`,
    `Wartość produktów (${basketLines(order).length || order.quantity} szt.): ${money(order.amount)}`,
    `Dostawa: ${money(shipping)}`,
    `Razem do zapłaty: ${money(total)}`,
    `Odbiorca: ${recipient}`,
    payment.method === 'blik' ? `Przelew BLIK na telefon: ${payment.destination}` : `Numer konta do przelewu: ${payment.destination}`,
    `Tytuł przelewu: Zamówienie ${orderNumber(order)}`,
  ].join('\n');
}

async function saveInstructions(tx: Prisma.TransactionClient, row: Order, shipping: Prisma.Decimal, total: Prisma.Decimal, details?: ConfirmationDetails) {
  const payment = resolvePayment(row, details);
  // The clock starts when the seller provides transfer details, including deferred orders.
  const reservationDueAt=new Date(Date.now()+72*3600000);
  const deadline=reservationDueAt.toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'});
  const message = instructions(row, shipping, total, payment)+'\nTermin rezerwacji do '+deadline+' (czas polski). Po tym czasie sprzedawca sprawdzi wpłatę przed ewentualnym anulowaniem.';
  const changed = await tx.order.updateMany({
    where: { id: row.id, status: row.status, paymentStatus: 'PENDING', paymentInstructionsCiphertext: null },
    data: { reservationDueAt, status: 'CONFIRMED', paymentMethod: payment.method, shippingCost: shipping, totalAmount: total, paymentInstructionsCiphertext: encryptProfileValue(message) },
  });
  if (!changed.count) throw new OrderFlowError(409, 'order_state_changed');
  if (row.buyerId) await tx.message.create({ data: {
    itemId: row.itemId, senderId: row.item.sellerId, receiverId: row.buyerId, message,
  } });
  return tx.order.findUniqueOrThrow({ where: { id: row.id }, include: orderDetails });
}

export function recordCheckoutInstructions(tx: Prisma.TransactionClient, order: Order) {
  return saveInstructions(tx, order, order.shippingCost, order.totalAmount);
}

export const receiptInstructions = (order: Order) => decryptProfileValue(order.paymentInstructionsCiphertext);

// Persist the exact instructions before contacting SMTP. A seller can retry a failed
// delivery, even if their profile or the item changes. A lease also covers lost requests.
export async function deliverGuestInstructions(order: Order, log: FastifyBaseLogger) {
  if (!order.guestEmail || !order.paymentInstructionsCiphertext || order.paymentEmailSentAt) return order;
  const attempt = new Date();
  const claim = await prisma.order.updateMany({
    where: { id: order.id, status: 'CONFIRMED', paymentStatus: 'PENDING', paymentEmailSentAt: null,
      OR: [{ paymentEmailAttemptAt: null }, { paymentEmailAttemptAt: { lt: new Date(attempt.getTime() - 300_000) } }] },
    data: { paymentEmailAttemptAt: attempt },
  });
  if (!claim.count) return prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderDetails });
  let sentAt: Date | null = null;
  try {
    await sendMail(order.guestEmail, `Dane do płatności za zamówienie ${orderNumber(order)} — dzikitarg.pl`,
      decryptProfileValue(order.paymentInstructionsCiphertext)!);
    sentAt = new Date();
  } catch (error) {
    log.error(error, 'Guest payment instructions could not be sent');
  }
  await prisma.order.updateMany({ where: { id: order.id, paymentEmailAttemptAt: attempt },
    data: { paymentEmailSentAt: sentAt, paymentEmailAttemptAt: null } });
  return prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderDetails });
}

const actions = z.union([
  z.object({ payment: confirmationDetails }).strict(),
  z.object({ status: z.literal('confirmed'), shipping_cost: shippingPrice, payment: confirmationDetails.optional() }).strict(),
  z.object({ payment_status: z.literal('paid') }).strict(),
  z.object({ remind:z.literal(true) }).strict(),
  z.object({ resend_payment_email: z.literal(true) }).strict(),
  z.object({ status: z.literal('shipped'), tracking_numbers: z.array(z.string().trim().regex(inpostNumber)).min(1).max(100) }).strict(),
  z.object({ status: z.enum(['cancelled', 'shipped', 'delivered']).optional(), tracking_number: z.string().max(80).nullable().optional() }).strict()
    .refine(input => input.status || 'tracking_number' in input),
]);

export async function updateOrder(id: string, actor: { id: string; role: string }, input: unknown, log: FastifyBaseLogger) {
  const parsed = actions.safeParse(input);
  if (!parsed.success) throw new OrderFlowError(400, 'invalid_order_update');
  const action = parsed.data;
  const conflict = () => new OrderFlowError(409, 'order_state_changed');
  const row = await prisma.order.findFirst({ where: { OR: [{ id }, { legacyId: id }] }, include: orderDetails });
  if (!row) throw new OrderFlowError(404, 'not_found');
  if (row.item.sellerId !== actor.id && actor.role !== 'ADMIN') throw new OrderFlowError(403, 'forbidden');

  if (row.paymentMethod === 'stripe' && row.paymentStatus === 'PENDING') throw conflict();
  if ('remind' in action) {
    const now=new Date();
    const cutoff=new Date(+now-86400000);
    if (!row.paymentInstructionsCiphertext || row.paymentMethod==='arrange' || row.createdAt>cutoff || (row.reservationDueAt && +row.reservationDueAt>+now+48*3600000)) throw conflict();
    const text='Zamówienie '+orderNumber(row)+' na '+money(row.totalAmount)+' oczekuje na potwierdzenie wpłaty. Jeśli płatność została już wykonana, nie ponawiaj przelewu. W razie pytań skontaktuj się ze sprzedawcą.';
    await prisma.$transaction(async tx=>{
      const claim=await tx.order.updateMany({where:{id:row.id,status:'CONFIRMED',paymentStatus:'PENDING',
        OR:[{reminderAt:null},{reminderAt:{lte:cutoff}}]},data:{reminderAt:now}});
      if (!claim.count) throw conflict();
      if(row.buyerId) await tx.message.create({data:{itemId:row.itemId,senderId:row.item.sellerId,receiverId:row.buyerId,message:text}});
      else if(!row.guestEmail || !row.paymentEmailSentAt) throw conflict();
    });
    if(!row.buyerId && row.guestEmail) {
      try { await sendMail(row.guestEmail,'Przypomnienie o zamówieniu — Dziki Targ',text); }
      catch { await prisma.order.updateMany({where:{id:row.id,reminderAt:now},data:{reminderAt:row.reminderAt}}); throw new OrderFlowError(503,'email_unavailable'); }
    }
    return {...row,reminderAt:now};
  }
  if ('resend_payment_email' in action) {
    if (row.status !== 'CONFIRMED' || row.paymentStatus !== 'PENDING' || !row.guestEmail || !row.paymentInstructionsCiphertext) throw conflict();
    return deliverGuestInstructions(row, log);
  }
  if ('payment' in action && !('shipping_cost' in action)) {
    if (row.status !== 'CONFIRMED' || row.paymentMethod !== 'arrange' || row.paymentStatus !== 'PENDING') throw conflict();
    const updated = await prisma.$transaction(tx => saveInstructions(tx, row, row.shippingCost, row.totalAmount, action.payment));
    return deliverGuestInstructions(updated, log);
  }
  if ('shipping_cost' in action) {
    const shipping = action.shipping_cost;
    if (row.shippingMethod === 'PICKUP' && !shipping.isZero()) throw new OrderFlowError(400, 'pickup_must_be_free');
    if (row.status === 'CONFIRMED' && row.shippingCost.equals(shipping) && row.paymentInstructionsCiphertext) return row;
    if (row.status !== 'PENDING') throw conflict();
    const total = row.amount.plus(shipping);
    if (total.gte('10000000000')) throw new OrderFlowError(400, 'order_total_too_large');
    const confirmed = await prisma.$transaction(tx => saveInstructions(tx, row, shipping, total, action.payment));
    return deliverGuestInstructions(confirmed, log);
  }
  if ('payment_status' in action) {
    if (row.status === 'PENDING' || row.status === 'CANCELLED' || row.paymentMethod === 'arrange') throw conflict();
    if (row.paymentStatus === 'PAID') return row;
    const changed = await prisma.order.updateMany({ where: { id: row.id, status: { in: ['CONFIRMED', 'SHIPPED', 'DELIVERED'] }, paymentStatus: 'PENDING' },
      data: { paymentStatus: 'PAID', paymentConfirmedAt: new Date() } });
    if (!changed.count) throw conflict();
    return prisma.order.findUniqueOrThrow({ where: { id: row.id }, include: orderDetails });
  }

  const status = { cancelled: 'CANCELLED', shipped: 'SHIPPED', delivered: 'DELIVERED' } as const;
  const next = action.status && status[action.status];
  if (next && next !== 'CANCELLED' && (row.status === 'PENDING' || row.status === 'CANCELLED')) throw conflict();
  if ((next === 'SHIPPED' || next === 'DELIVERED') && row.paymentStatus !== 'PAID') throw conflict();
  if (next === 'CANCELLED' && (row.paymentStatus === 'PAID' || row.status === 'SHIPPED' || row.status === 'DELIVERED')) throw conflict();
  // Older clients may save a single number separately before marking the order shipped.
  if (!next && 'tracking_number' in action) {
    if (row.status !== 'CONFIRMED' || row.shippingMethod === 'PICKUP') throw conflict();
    if (action.tracking_number && (row.shippingSize || row.shippingMethod === 'PACZKOMAT') && !inpostNumber.test(action.tracking_number)) {
      throw new OrderFlowError(400, 'invalid_tracking_numbers');
    }
    const saved = await prisma.order.updateMany({ where: { id: row.id, status: 'CONFIRMED', trackingNumber: row.trackingNumber },
      data: { trackingNumber: action.tracking_number } });
    if (!saved.count) throw conflict();
    return prisma.order.findUniqueOrThrow({ where: { id: row.id }, include: orderDetails });
  }
  const supplied = 'tracking_number' in action ? action.tracking_number : undefined;
  const numbers = 'tracking_numbers' in action ? action.tracking_numbers :
    next === 'SHIPPED' && supplied === undefined ? trackingLinks(row).map(link => link.number) :
    supplied && inpostNumber.test(supplied) ? [supplied] : [];
  if (numbers.length) {
    if (row.shippingMethod === 'PICKUP' || row.paymentStatus !== 'PAID' ||
        !['CONFIRMED', 'SHIPPED'].includes(row.status) || (next && next !== 'SHIPPED')) throw conflict();
    if (new Set(numbers).size !== numbers.length || numbers.length > Math.max(1,parcelCount(row))) {
      throw new OrderFlowError(400, 'invalid_tracking_numbers');
    }
    const existing = trackingLinks(row).map(link => link.number);
    if (row.status === 'SHIPPED' && existing.length) {
      if (existing.join(',') !== numbers.join(',')) throw conflict();
      return row;
    }
    const changed = await prisma.order.updateMany({
      where: { id: row.id, status: row.status, paymentStatus: 'PAID', trackingNumber: row.trackingNumber },
      data: { status: 'SHIPPED', markedShippedAt: row.status==='CONFIRMED'?new Date():undefined, trackingNumber: numbers[0], additionalTrackingNumbers: numbers.slice(1), trackingEmailDueAt: new Date() },
    });
    if (!changed.count) throw conflict();
    await sendTrackingEmail(row.id, log);
    return prisma.order.findUniqueOrThrow({ where: { id: row.id }, include: orderDetails });
  }
  if (next === 'SHIPPED' && (row.status !== 'CONFIRMED' || row.shippingMethod === 'PICKUP' ||
      row.shippingSize || row.shippingMethod === 'PACZKOMAT')) throw new OrderFlowError(400, 'tracking_numbers_required');
  if ('tracking_number' in action && (row.shippingSize || row.shippingMethod !== 'COURIER' || trackingLinks(row).length)) {
    throw new OrderFlowError(400, 'invalid_tracking_numbers');
  }
  const updated = await prisma.$transaction(async tx => {
    const changed = await tx.order.updateMany({ where: { id: row.id, status: row.status, paymentStatus: row.paymentStatus },
      data: { status: next, markedShippedAt:next==='SHIPPED'?new Date():undefined, trackingNumber: 'tracking_number' in action ? action.tracking_number : undefined } });
    if (!changed.count) throw conflict();
    if (next === 'CANCELLED' && row.status !== next) {
      await releaseStock(tx,row);
    }
    return tx.order.findUniqueOrThrow({ where: { id: row.id }, include: orderDetails });
  });
  if (row.guestEmail && next && row.status !== next) {
    const label = next === 'CANCELLED' ? 'anulowane' : next === 'SHIPPED' ? 'wysłane' : 'dostarczone';
    await sendMail(row.guestEmail, `Zamówienie ${orderNumber(row)} — dzikitarg.pl`,
      `Zamówienie dotyczące „${row.item.title}” zostało ${label}. Kontakt ze sprzedawcą: ${row.item.seller.email}.`)
      .catch(error => log.error(error, 'Guest order status email failed'));
  }
  return updated;
}
