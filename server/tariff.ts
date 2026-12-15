import { OrderFlowError } from './orderError.js';
import type { Prisma } from '@prisma/client';

export const tariffVersion = '2027-01-01';
export const tariffDue = (at = new Date()) => at.getTime() >= Date.parse('2027-01-01T00:00:00+01:00');
export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY?.trim() && process.env.STRIPE_WEBHOOK_SECRET?.trim());
export const feesApply = (at = new Date()) => tariffDue(at) && stripeConfigured() && process.env.MARKETPLACE_FEES_READY==='true';
export const listingLimit = 20;
export const proBps = 600;
export const platformFee = (goodsGrosz: number, bps: number) => Math.round((goodsGrosz * bps) / 10000);

export const listingPrices = {
  single: { amount: 390, credits: 1 },
  pack: { amount: 2900, credits: 10 },
  commissionBps: 900,
} as const;

export async function publishedThisMonth(tx: Prisma.TransactionClient, seller: string, at = new Date()) {
  // Prisma stores timestamps in UTC. Convert Warsaw local midnight back to UTC.
  const [row] = await tx.$queryRaw<{ count: number }[]>`
    SELECT count(*)::int AS count FROM items WHERE seller_id = ${seller}
    AND created_at >= (date_trunc('month', ${at.toISOString()}::timestamptz AT TIME ZONE 'Europe/Warsaw')
                        AT TIME ZONE 'Europe/Warsaw' AT TIME ZONE 'UTC')`;
  return row.count;
}

export async function publicationFee(
  tx: Prisma.TransactionClient,
  userId: string,
  choice: unknown,
  auction: boolean,
) {
  if (!feesApply()) return 0;
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
  const seller = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  if (seller.proEnabled && !auction) return proBps;
  if ((await publishedThisMonth(tx, userId)) < listingLimit) return 0;
  const rate = listingPrices.commissionBps;
  if (!auction && choice === rate && seller.stripeReady) return rate;
  if (choice === 'credit' && seller.listingCredits > 0) {
    await tx.user.update({ where: { id: userId }, data: { listingCredits: { decrement: 1 } } });
    return 0;
  }
  throw new OrderFlowError(409, 'listing_limit_reached');
}
