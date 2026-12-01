import type { FastifyInstance, FastifyBaseLogger } from 'fastify';
import { sendMail } from './auth.js';
import { prisma } from './db.js';

export const inpostNumber = /^\d{24}$/;

export function trackingLinks(order: { trackingNumber: string | null; additionalTrackingNumbers: string[] }) {
  return [order.trackingNumber, ...order.additionalTrackingNumbers].flatMap(number =>
    number && inpostNumber.test(number) ? [{ number, url: 'https://inpost.pl/sledzenie-przesylek?number=' + number }] : []);
}

// The shipping transaction queues the email. A lease also lets another process
// recover an interrupted SMTP attempt after a Passenger restart.
export async function sendTrackingEmail(id: string, log: FastifyBaseLogger) {
  const now = new Date();
  const lease = new Date(now.getTime() + 10 * 60_000);
  const claimed = await prisma.order.updateMany({
    where: { id, trackingEmailDueAt: { lte: now } }, data: { trackingEmailDueAt: lease },
  });
  if (!claimed.count) return;
  const order = await prisma.order.findUniqueOrThrow({ where: { id }, include: { buyer: true, item: true } });
  const recipient = order.guestEmail ?? order.buyer?.email;
  const number = (order.legacyId ?? id).slice(-8).toUpperCase();
  try {
    if (!recipient) throw new Error('Shipment recipient email is missing');
    const links = trackingLinks(order).map(link => link.number + '\n' + link.url);
    await sendMail(recipient, `Zamówienie ${number} wysłane — Dziki Targ`, [
      `Sprzedawca nadał przesyłkę do zamówienia ${number} („${order.item.title}”).`,
      'Śledź przesyłkę w InPost', ...links,
    ].join('\n\n'));
    await prisma.order.updateMany({ where: { id, trackingEmailDueAt: lease }, data: { trackingEmailDueAt: null } });
  } catch (error) {
    log.error({ err: error, orderId: id }, 'Shipment notification will be retried');
  }
}

export function registerTrackingRetries(app: FastifyInstance) {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const queued = await prisma.order.findMany({ where: { trackingEmailDueAt: { lte: new Date() } },
        orderBy: { trackingEmailDueAt: 'asc' }, take: 20, select: { id: true } });
      for (const { id } of queued) await sendTrackingEmail(id, app.log);
    } catch (error) {
      app.log.error(error, 'Could not process shipment notifications');
    } finally { running = false; }
  }, 60_000);
  timer.unref();
  app.addHook('onClose', async () => { clearInterval(timer); });
}
