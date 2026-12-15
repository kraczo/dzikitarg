import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { tariffs, effectiveSize } from './shipping.js';
import { OrderFlowError } from './orderError.js';

export const personalizationSchema = z.string().max(500).trim().optional();
export const extrasSchema = z
  .array(z.object({ id: z.string().min(1).max(150), size: z.string().min(1).max(60).optional(), personalization: personalizationSchema }).strict())
  .max(9);
type Extra = z.infer<typeof extrasSchema>[number];
type Line = { id: string; item_id: string; title: string; price: number; quantity: number; size: string | null; personalization?: string; prompt?: string };
type Stored = { basket: Prisma.JsonValue; itemId: string; quantity: number };
export function basketLines(row: { basket: Prisma.JsonValue }): Line[] {
  return Array.isArray(row.basket) ? (row.basket as unknown as Line[]) : [];
}
export function totalUnits(row: { basket: Prisma.JsonValue; quantity: number }) {
  return basketLines(row).reduce((sum, line) => sum + line.quantity, 0) || row.quantity;
}
export function parcelCount(
  row: Stored & { shippingSize: string | null; shippingMethod: string; shippingCost: Prisma.Decimal },
) {
  if (row.shippingMethod === 'PICKUP') return 0;
  if (basketLines(row).length < 2) return row.quantity;
  const fee = tariffs[effectiveSize(row.shippingSize)][row.shippingMethod === 'PACZKOMAT' ? 'paczkomat' : 'courier'];
  return fee ? Math.round(row.shippingCost.times(100).toNumber() / fee) : 1;
}
export function matchesBasket(row: Stored, extras: Extra[], personalization?: string) {
  const more = basketLines(row).slice(1);
  return (
    (basketLines(row)[0]?.personalization || '') === (personalization || '') &&
    more.length === extras.length &&
    more.every((x, i) => x.item_id === extras[i].id && x.size === (extras[i].size ?? null) &&
      (x.personalization || '') === (extras[i].personalization || ''))
  );
}
export function orderLabel(row: { basket: Prisma.JsonValue; item: { title: string } }) {
  return (
    basketLines(row)
      .map((x) => x.title + (x.size ? ' (' + x.size + ')' : ''))
      .join(', ') || row.item.title
  );
}
export async function releaseStock(tx: Prisma.TransactionClient, row: Stored) {
  const lines = basketLines(row);
  for (const { id, quantity } of lines.length ? lines : [{ id: row.itemId, quantity: row.quantity }]) {
    await tx.item.update({ where: { id }, data: { quantity: { increment: quantity } } });
    await tx.item.updateMany({ where: { id, status: 'SOLD' }, data: { status: 'AVAILABLE' } });
  }
}

type Listing = Prisma.ItemGetPayload<{ include: { seller: true } }>;
function lineFor(item: Listing, price: Prisma.Decimal, quantity: number, size?: string, text?: string): Line {
  const rule = (item.workshop as { personalization?: { prompt: string; required: boolean; limit: number } } | null)?.personalization;
  if ((rule?.required && !text) || (text && (!rule || text.length > rule.limit))) {
    throw new OrderFlowError(409, 'personalization_changed');
  }
  return {
    id: item.id, item_id: item.legacyId ?? item.id, title: item.title,
    price: price.toNumber(), quantity, size: size ?? null,
    ...(text && rule ? { personalization: text, prompt: rule.prompt } : {}),
  };
}
export async function quoteBasket(
  tx: Prisma.TransactionClient,
  first: Listing,
  variant: string | undefined,
  unit: Prisma.Decimal,
  quantity: number,
  extras: Extra[],
  personalization?: string,
) {
  const conflict = () => new OrderFlowError(409, 'checkout_quote_changed');
  const firstLine = lineFor(first, unit, quantity, variant, personalization);
  if (!extras.length) return { basket: personalization ? [firstLine] : undefined, amount: unit.times(quantity), parcels: quantity };
  if (quantity !== 1) throw conflict();
  const items = await tx.item.findMany({
    where: {
      sellerId: first.sellerId,
      status: 'AVAILABLE',
      type: 'LISTING',
      quantity: { gt: 0 },
      OR: [{ id: { in: extras.map((e) => e.id) } }, { legacyId: { in: extras.map((e) => e.id) } }],
    },
    include: { seller: true },
  });
  const details = (item: Listing) =>
    item.workshop as { bundleLimit?: number; shipping_size?: string; time?: string; mode?: string } | null;
  const parcel = (item: Listing) => effectiveSize(details(item)?.shipping_size, item.seller.shippingSize);
  const basket: Line[] = [firstLine];
  let amount = unit;
  let shared = (details(first)?.bundleLimit ?? 1) > extras.length;
  for (const entry of extras) {
    const item = items.find((i) => (i.legacyId ?? i.id) === entry.id);
    if (
      !item ||
      basket.some((l) => l.id === item.id) ||
      parcel(item) !== parcel(first) ||
      (!first.seller.proEnabled && item.commissionBps !== first.commissionBps) ||
      details(item)?.time !== details(first)?.time ||
      details(item)?.mode !== details(first)?.mode
    )
      throw conflict();
    const options = (item.sizeVariants ?? []) as { size: string; price: number }[];
    const opt = options.find((o) => o.size === entry.size);
    if (!opt && (options.length || entry.size)) throw conflict();
    const price = opt ? new Prisma.Decimal(opt.price) : item.price;
    if (price.lte(0)) throw conflict();
    shared = shared && (details(item)?.bundleLimit ?? 1) > extras.length;
    amount = amount.plus(price);
    basket.push(lineFor(item, price, 1, entry.size, entry.personalization));
    const changed = await tx.item.updateMany({
      where: { id: item.id, status: 'AVAILABLE', quantity: item.quantity },
      data: { quantity: { decrement: 1 }, ...(item.quantity === 1 ? { status: 'SOLD' } : {}) },
    });
    if (!changed.count) throw conflict();
  }
  return { basket, amount, parcels: shared ? 1 : basket.length };
}
