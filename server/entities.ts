import { displayReview, publicReviewSelect, studioTrust, writeReview } from './reviewTrust.js';
import { basketLines, parcelCount, extrasSchema, personalizationSchema, matchesBasket, orderLabel, quoteBasket } from './basket.js';
import { publicationFee, feesApply, platformFee, proBps } from './tariff.js';
import { createSaleCheckout } from './stripeSales.js';
import { Prisma } from '@prisma/client';
import { listingPrices, type SizeVariant } from './sizeVariants.js';
import { listingCategories, matchesListingCategory, canonicalCategoryId } from './listingCategories.js';
import { hasStudioContent } from './studioContent.js';
import { registerTrackingRetries, trackingLinks } from './shipmentTracking.js';
import { effectiveSize, tariffs } from './shipping.js';
import { availablePaymentMethods, deliverGuestInstructions, orderDetails, recordCheckoutInstructions, receiptInstructions, OrderFlowError, updateOrder } from './orderPayments.js';
import { workshopDetails } from './workshopFields.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { prisma } from './db.js';
import { currentUser, sendMail } from './auth.js';
import { canCreatePortfolio, getConfig } from './config.js';
import { acceptsUpload, transformUpload } from './imageTransform.js';

const names = ['User', 'Item', 'Auction', 'Bid', 'LiveAuction', 'ChatMessage', 'Message', 'Order', 'Portfolio', 'PromoCode', 'PromotePayment', 'SiteBanner', 'Favorite', 'UserFollow', 'UserReview'] as const;
type EntityName = typeof names[number];
const entityName = z.enum(names);
const publicId = (row: any) => row.legacyId ?? row.id;
const num = (value: any) => value == null ? null : Number(value);
const date = (value: any) => value instanceof Date ? value.toISOString() : value;
const lower = (value: any) => typeof value === 'string' ? value.toLowerCase() : value;

const portfolioDesignSchema = z.object({
  theme: z.enum(['studio', 'gallery', 'journal']).optional(),
  palette: z.enum(['clay', 'olive', 'indigo']).optional(),
});

function requireStudioContent(input: unknown) {
  const content = z.object({bio:z.string().nullish(), images:z.array(z.string()).nullish()}).safeParse(input);
  if (!content.success || !hasStudioContent(content.data)) {
    throw Object.assign(new Error('studio_content_required'), {statusCode:400});
  }
}

function portfolioDesign(input: unknown) {
  const result = portfolioDesignSchema.safeParse(input);
  if (!result.success) throw Object.assign(new Error('invalid_portfolio_design'), {statusCode: 400});
  return result.data;
}

export const saleOrders = {
  where: { status: { not: 'CANCELLED' as const } },
  select: { status: true, paymentStatus: true },
};

export function saleStage(item: { status: string; orders?: { status: string; paymentStatus: string }[] }) {
  if (item.status !== 'SOLD' || !item.orders?.length) return null;
  if (item.orders.some(order => order.status === 'PENDING')) return 'reserved';
  if (item.orders.some(order => order.paymentStatus === 'PENDING')) return 'awaiting_payment';
  return item.orders.every(order => order.paymentStatus === 'PAID') ? 'paid' : null;
}

// Older clients join records by *_email. For private profiles use a stable,
// non-deliverable public reference, including on related records and writes.
type Viewer = { id:string; role:string } | null;
function reference(person:any, viewer:Viewer) {
  if (!person) return undefined;
  if (viewer?.id===person.id || viewer?.role==='ADMIN' || person.showEmail) return person.email;
  return 'u_' + publicId(person);
}
export function serializeItem(row: any, viewer:Viewer=null) {
  return { id: publicId(row), created_date: date(row.createdAt), updated_date: date(row.updatedAt), sale_stage: saleStage(row), shipping_size: effectiveSize(row.workshop?.shipping_size, row.seller?.shippingSize), billing_group:row.seller?.proEnabled ? 0 : row.commissionBps, available_payment_methods: availablePaymentMethods(row.seller ?? {}, row.commissionBps), workshop: row.workshop, seller_id: row.seller && publicId(row.seller), created_by_id:row.seller && publicId(row.seller), created_by: reference(row.seller,viewer), title: row.title, description: row.description, size_variants: row.sizeVariants ?? [], price: num(row.price), category: row.category, subcategory: row.subcategory, tags: row.tags, era: row.era, style: row.style, condition: row.condition, status: lower(row.status), images: row.images, negotiable: row.negotiable, type: lower(row.type), promoted: row.promoted || Boolean(row.promotedUntil && row.promotedUntil > new Date()), featured: row.featured, city: row.city, province: row.province, lat: num(row.lat), lng: num(row.lng), ai_used: row.aiUsed, quantity: row.quantity };
}

function serialize(name: EntityName, row: any, viewer:Viewer=null): Record<string, any> {
  const base = { id: publicId(row), created_date: date(row.createdAt), updated_date: date(row.updatedAt) };
  switch (name) {
    case 'User': return { ...base, has_public_studio: hasStudioContent(row.portfolio), email: reference(row,viewer), full_name: row.fullName, role: lower(row.role), status: lower(row.status), phone: row.phone, bio: row.bio, avatar_url: row.avatarUrl, address: row.address, city: row.city, province: row.province, postal_code: row.postalCode, notifications_enabled: row.notificationsEnabled, newsletter_enabled: row.newsletterEnabled, show_phone: row.showPhone, show_email: row.showEmail, portfolio_active: row.portfolioActive, user_type: row.userType, terms_accepted: row.termsAccepted, onboarding_done: row.onboardingDone };
    case 'Item': return serializeItem(row,viewer);
    case 'Auction': return { ...base, item_id: publicId(row.item), starting_price: num(row.startingPrice), current_bid: num(row.currentBid), bid_increment: num(row.bidIncrement), end_time: date(row.endTime), status: lower(row.status), winner_email: reference(row.winner,viewer) ?? null, bid_count: row.bidCount, description: row.description };
    case 'Bid': return { ...base, auction_id: row.auction ? publicId(row.auction) : null, live_auction_id: row.liveAuction ? publicId(row.liveAuction) : row.liveAuctionId, item_id: row.item ? publicId(row.item) : null, bidder_email: reference(row.bidder,viewer), amount: num(row.amount), type: lower(row.type), description: row.description };
    case 'LiveAuction': return { ...base, title: row.title, description: row.description, thumbnail: row.thumbnail, scheduled_time: date(row.scheduledTime), status: lower(row.status), stream_url: row.streamUrl, viewer_count: row.viewerCount, current_item_id: row.currentItem?.legacyId ?? row.currentItemId, items: row.itemIds };
    case 'ChatMessage': return { ...base, live_auction_id: publicId(row.liveAuction), sender_name: row.senderName, sender_email: reference(row.sender,viewer), message: row.message, type: lower(row.type) };
    case 'Message': return { ...base, item_id: publicId(row.item), sender_email: reference(row.sender,viewer), receiver_email: reference(row.receiver,viewer), message: row.message, image_url: row.imageUrl, file_url: row.fileUrl, file_name: row.fileName, proposed_price: num(row.proposedPrice), type: lower(row.type), read: Boolean(row.readAt) };
    case 'Order': return { ...base, parcels:parcelCount(row), basket:row.basket?.map(({item_id,title,size,price,quantity,personalization,prompt}:any)=>({item_id,title,size,price,quantity,personalization,prompt})), reservation_due_at:date(row.reservationDueAt),reminder_at:date(row.reminderAt), checkout_url: row.stripeUrl, platform_fee_grosz: row.platformFeeGrosz, variant_size: row.variantSize, variant_unit_price: num(row.variantUnitPrice), shipping_size: row.shippingSize, payment_email_pending: Boolean(row.guestEmail && row.paymentInstructionsCiphertext && !row.paymentEmailSentAt && row.paymentStatus === 'PENDING' && row.status === 'CONFIRMED'), item_id: publicId(row.item), buyer_email: row.buyer?.email ?? row.guestEmail, guest: !row.buyerId, seller_email: reference(row.item?.seller,viewer), buyer_name: row.buyerName, buyer_phone: row.buyerPhone, quantity: row.quantity, amount: num(row.amount), shipping_cost: num(row.shippingCost), total_amount: num(row.totalAmount), payment_method: row.paymentMethod, payment_status: lower(row.paymentStatus), status: lower(row.status), shipping_method: lower(row.shippingMethod), shipping_address: row.shippingAddress, shipping_city: row.shippingCity, shipping_postal: row.shippingPostal, paczkomat_id: row.paczkomatId, pickup_point_address: row.pickupPointAddress, tracking_number: row.trackingNumber, tracking_links: trackingLinks(row), tracking_email_pending: Boolean(row.trackingEmailDueAt), payment_confirmed_at: date(row.paymentConfirmedAt), notes: row.notes };
    case 'Portfolio': return { ...base, artist_email: reference(row.artist,viewer), bio: row.bio, images: row.images, instagram: row.instagram, website: row.website, styles: row.styles, theme: row.theme, palette: row.palette };
    case 'PromoCode': return { ...base, code: row.code, description: row.description, active: row.active, uses_left: row.usesLeft, total_uses: row.totalUses };
    case 'PromotePayment': return { ...base, item_id: row.item ? publicId(row.item) : null, user_email: row.user?.email, item_title: row.itemTitle, stripe_session_id: row.stripeSessionId, amount: num(row.amount), type: lower(row.type), status: lower(row.status) };
    case 'SiteBanner': return { ...base, name: row.name, image_url: row.imageUrl, link_url: row.linkUrl, position: row.position, active: row.active, sort_order: row.sortOrder, description: row.description };
    case 'Favorite': return { ...base, user_email: row.user?.email, item_id: publicId(row.item) };
    case 'UserFollow': return { ...base, follower_email: row.follower?.email, followed_email: reference(row.followed,viewer) };
    case 'UserReview': return { ...base, order_id: row.order ? publicId(row.order) : null, seller_email: reference(row.seller,viewer), buyer_email: row.buyer?.email, reviewer_email: reference(row.reviewer,viewer), role: row.role, rating: row.rating, comment: row.comment };
  }
}

async function findPublic(name: EntityName, viewer:Viewer) {
  switch (name) {
    case 'User': return prisma.user.findMany({ where: { status: 'ACTIVE' }, include: { portfolio: { select: { bio:true, images:true } } } });
    case 'Item': return prisma.item.findMany({ where: { status: { not: 'ARCHIVED' } }, include: { seller: true, orders: saleOrders } });
    case 'Auction': return prisma.auction.findMany({ include: { item: true } });
    case 'Bid': return prisma.bid.findMany({ include: { auction: true, item: true, bidder: true } });
    case 'LiveAuction': return prisma.liveAuction.findMany({ include: { currentItem: true } });
    case 'ChatMessage': return prisma.chatMessage.findMany({ include: { liveAuction: true } });
    case 'Portfolio': return prisma.portfolio.findMany({ include: { artist: true } });
    case 'PromoCode': return prisma.promoCode.findMany();
    case 'PromotePayment': return prisma.promotePayment.findMany({ include: { item: true, user: true } });
    case 'SiteBanner': return prisma.siteBanner.findMany();
    case 'Favorite': case 'UserFollow': return []; // handled with owner-only queries above
    case 'UserReview': return []; // handled separately to keep order and account data private
    case 'Message': return !viewer?[]:prisma.message.findMany({ where:{OR:[{senderId:viewer.id},{receiverId:viewer.id}]},include: { item: true, sender: true, receiver: true } });
    case 'Order': return !viewer?[]:prisma.order.findMany({where:viewer.role==='ADMIN'?{}:{OR:[{buyerId:viewer.id},{item:{sellerId:viewer.id}}]},include: { item: { include: { seller: true } }, buyer: true } });
  }
}

function matches(row: Record<string, any>, filter: Record<string, any>) {
  return Object.entries(filter).every(([key, expected]) => {
    const actual = row[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if ('$in' in expected) return (expected.$in as any[]).map(String).includes(String(actual));
      if ('$ne' in expected) return String(actual) !== String(expected.$ne);
    }
    return String(actual ?? '') === String(expected ?? '');
  });
}

function sortRows(rows: Record<string, any>[], sort?: string) {
  if (!sort) return rows;
  const desc = sort.startsWith('-');
  const key = desc ? sort.slice(1) : sort;
  return rows.sort((a, b) => String(a[key] ?? '').localeCompare(String(b[key] ?? ''), 'pl', {numeric: true, sensitivity: 'base'}) * (desc ? -1 : 1) || String(a.id).localeCompare(String(b.id)));
}

async function requireUser(request: FastifyRequest) {
  const user = await currentUser(request);
  if (!user) throw Object.assign(new Error('unauthorized'), { statusCode: 401 });
  return user;
}
const requireAdmin = (user: any) => { if (user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); };
async function byPublicId(delegate: any, id: string, include?: any) {
  return delegate.findFirst({ where: { OR: [{ id }, { legacyId: id }] }, ...(include ? { include } : {}) });
}
async function userByEmail(email?: string) {
  if (!email || typeof email !== 'string') return null;
  if (email.startsWith('u_') && !email.includes('@')) return byPublicId(prisma.user,email.slice(2));
  return prisma.user.findFirst({where:{email:email.toLowerCase(),showEmail:true}});
}

async function placeOrder(input: any, buyer: any | null, request: FastifyRequest, guestEmail?: string) {
  const key = z.string().uuid().safeParse(input.checkout_key);
  if (!key.success || !Number.isSafeInteger(input.total_grosz)) throw new OrderFlowError(409, 'checkout_quote_changed');
  const extras=extrasSchema.parse(input.extras??[]);
  const personalization = personalizationSchema.parse(input.personalization);
  const itemId = z.string().min(1).parse(input.item_id);
  const { order, created } = await prisma.$transaction(async tx => {
    const item = await byPublicId(tx.item, itemId, { seller: true });
    if (!item) throw Object.assign(new Error('not_found'), { statusCode: 404 });
    const prior = await tx.order.findUnique({ where: { checkoutKey: key.data }, include: orderDetails });
    if (prior) {
      if (!matchesBasket(prior,extras,personalization) || prior.variantSize !== (input.variant_size ?? null) || prior.itemId !== item.id || prior.buyerId !== (buyer?.id ?? null) || prior.guestEmail !== (guestEmail ?? null)) throw new OrderFlowError(409, 'checkout_conflict');
      return { order: prior, created: false };
    }
    if (item.type !== 'LISTING' || item.status !== 'AVAILABLE') throw Object.assign(new Error('item_unavailable'), { statusCode: 409 });
    if (buyer && item.sellerId === buyer.id) throw Object.assign(new Error('self_purchase_not_allowed'), { statusCode: 409 });
    const quantity = Number(input.quantity ?? 1);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) throw Object.assign(new Error('invalid_quantity'), { statusCode: 400 });
    if (item.quantity < quantity) throw Object.assign(new Error('item_unavailable'), { statusCode: 409 });
    const method = z.enum(['courier','paczkomat','pickup']).safeParse(input.shipping_method);
    if (!method.success) throw new OrderFlowError(400, 'invalid_shipping_method');
    const size = effectiveSize(item.workshop?.shipping_size, item.seller.shippingSize);
    const fee = method.data === 'pickup' ? 0 : tariffs[size][method.data];
    if (fee === null) throw new OrderFlowError(409, 'checkout_quote_changed');
    if (method.data === 'courier' && ![input.shipping_address,input.shipping_city,input.shipping_postal].every(v => typeof v === 'string' && v.trim())) throw new OrderFlowError(400, 'shipping_address_required');
    if (method.data === 'paczkomat' && !input.paczkomat_id?.trim()) throw new OrderFlowError(400, 'pickup_point_required');
    const shippingMethod = method.data.toUpperCase() as 'PACZKOMAT' | 'COURIER' | 'PICKUP';
    const pointAddress = z.string().trim().min(1).max(400).optional().safeParse(input.pickup_point_address);
    if (method.data === 'paczkomat' && !pointAddress.success) throw new OrderFlowError(400, 'invalid_pickup_point_address');
    const methods = availablePaymentMethods(item.seller, item.commissionBps);
    const allowed = methods.length ? methods : ['arrange'];
    if (!allowed.includes(input.payment_method)) throw new OrderFlowError(409, 'payment_method_unavailable');
    const variants: SizeVariant[] = item.sizeVariants ?? [];
    const variant = variants.find(option => option.size === input.variant_size);
    if (!variant && (variants.length || input.variant_size != null)) throw new OrderFlowError(409, 'checkout_quote_changed');
    const unitPrice = variant ? new Prisma.Decimal(variant.price) : item.price;
    const {amount,basket,parcels}=await quoteBasket(tx,item,variant?.size,unitPrice,quantity,extras,personalization);
    const shippingCost = fee * parcels / 100;
    const total = amount.plus(shippingCost);
    if (!total.times(100).equals(input.total_grosz) || total.gte('10000000000')) throw new OrderFlowError(409, 'checkout_quote_changed');
    const reserved = await tx.item.updateMany({ where: { id: item.id, status: 'AVAILABLE', quantity: { gte: quantity } }, data: { quantity: { decrement: quantity }, ...(item.quantity === quantity ? { status: 'SOLD' } : {}) } });
    if (reserved.count !== 1) throw Object.assign(new Error('item_unavailable'), { statusCode: 409 });
    const row = await tx.order.create({ data: { basket, checkoutKey: key.data, promisedLead: typeof item.workshop?.time==='string' ? item.workshop.time : null, variantSize: variant?.size, variantUnitPrice: variant ? unitPrice : null, shippingSize: size, status: 'CONFIRMED', itemId: item.id, buyerId: buyer?.id ?? null, guestEmail: guestEmail ?? null, buyerName: input.buyer_name || buyer?.fullName, buyerPhone: input.buyer_phone || buyer?.phone, quantity, amount, shippingCost, totalAmount: total, paymentMethod: input.payment_method, shippingMethod, shippingAddress: input.shipping_address || null, shippingCity: input.shipping_city || null, shippingPostal: input.shipping_postal || null, paczkomatId: method.data === 'paczkomat' ? input.paczkomat_id.trim() : null, pickupPointAddress: method.data === 'paczkomat' ? pointAddress.data ?? null : null, notes: input.notes || null }, include: { item: { include: { seller: true } }, buyer: true } });
    if (row.paymentMethod === 'stripe') {
      const rate = feesApply() ? (item.seller.proEnabled ? proBps : item.commissionBps) : 0;
      const fee = platformFee(amount.times(100).toNumber(), rate);
      const session = await createSaleCheckout(row, fee, request);
      const order = await tx.order.update({ where: {id:row.id}, data: {stripeSessionId:session.id, stripeUrl:session.url, platformFeeGrosz:fee}, include:orderDetails });
      return {order, created:true};
    }
    return {order: row.paymentMethod === 'arrange' ? row : await recordCheckoutInstructions(tx, row), created: true};
  }, { isolationLevel: 'Serializable', timeout: 30000 }).catch(async error => {
    if (error?.code !== 'P2034' && error?.code !== 'P2002') throw error;
    const prior = await prisma.order.findUnique({ where: { checkoutKey: key.data }, include: orderDetails });
    if (prior && matchesBasket(prior,extras,personalization) && (prior.itemId === itemId || prior.item.legacyId === itemId) &&
        prior.variantSize === (input.variant_size ?? null) && prior.buyerId === (buyer?.id ?? null) && prior.guestEmail === (guestEmail ?? null)) {
      return { order: prior, created: false };
    }
    throw new OrderFlowError(409, 'item_unavailable');
  });
  if (order.status==='CANCELLED') throw new OrderFlowError(409,'checkout_conflict');
  const instructions = receiptInstructions(order);
  const number = (order.legacyId ?? order.id).slice(-8).toUpperCase();
  const summary = orderLabel(order) + ' · ' + order.totalAmount.toFixed(2).replace('.', ',') + ' zł';
  let emailSent = Boolean(order.paymentEmailSentAt);
  if (created && order.paymentMethod !== 'stripe') {
    const note = basketLines(order).some(line => line.personalization)
      ? ' Szczegóły personalizacji znajdziesz w zamówieniu w panelu sprzedaży.' : '';
    await sendMail(order.item.seller.email, 'Sprzedano: ' + order.item.title,
      'Nowe zamówienie ' + number + '. ' + summary + '. ' + (instructions ? 'Po otrzymaniu przelewu potwierdź wpłatę w panelu sprzedaży.' : 'Podaj w panelu dane do zapłaty za to zamówienie.') + note + ' https://dzikitarg.pl/MySales')
      .catch(error => request.log.error(error, 'Seller order notification failed'));
  }
  if (guestEmail && instructions) {
    const delivered = await deliverGuestInstructions(order, request.log);
    emailSent = Boolean(delivered.paymentEmailSentAt);
  } else if (guestEmail && created) {
    emailSent = await sendMail(guestEmail, 'Zamówienie ' + number + ' — dzikitarg.pl',
      summary + (order.stripeUrl ? '. Dokończ płatność w Stripe: ' + order.stripeUrl : '. Zamówienie zostało złożone. Sprzedawca prześle dane do wpłaty e-mailem.')).then(() => true, error => { request.log.error(error, 'Guest order notification failed'); return false; });
  }
  return { ...serialize('Order', order,buyer), checkout_url: order.paymentStatus === 'PENDING' && order.status === 'CONFIRMED' ? order.stripeUrl : null, payment_instructions: instructions, email_sent: emailSent };

}

async function createEntity(name: EntityName, input: any, request: FastifyRequest) {
  const user = await requireUser(request);
  if (name === 'Item') return prisma.$transaction(async tx => {
    const batch=z.array(z.object({title:z.string().trim().min(2).max(180),price:z.number().positive().max(9999999),image:z.string().max(2048)})).min(2).max(10).optional().parse(input.series);
    if(batch && (feesApply() || input.type!=='listing' || input.size_variants?.length ||
      !Array.isArray(input.images) || input.images.length!==batch.length ||
      batch.some((r,i)=>input.images[i]!==r.image) || new Set(batch.map(r=>r.title.toLowerCase())).size!==batch.length))
      throw new OrderFlowError(409,'invalid_series');
    const create=async(input:any)=>{
      const commissionBps = await publicationFee(tx, user.id, input.billing_choice, input.type === 'auction');
      return tx.item.create({ data: { createdAt:new Date(), commissionBps, aiUsed:input.ai_used===true, ...(input.workshop ? {workshop:workshopDetails(input.workshop)} : {}), sellerId: user.id, title: String(input.title ?? '').trim(), description: input.description || null, price: Number(input.price ?? 0), ...('size_variants' in input ? listingPrices(input.size_variants, {...input, type:input.type}) : {}), category: input.category || 'collectibles', subcategory: input.subcategory || null, tags: input.tags ?? [], era: input.era || null, style: input.style || null, condition: input.condition || null, status: 'AVAILABLE', images: input.images ?? [], negotiable: input.negotiable !== false, type: input.type === 'auction' ? 'AUCTION' : 'LISTING', city: input.city || null, province: input.province || null, lat: input.lat, lng: input.lng, quantity: z.coerce.number().int().min(1).max(10000).parse(input.quantity ?? 1) }, include: { seller: true } });
    };
    if(!batch)return create(input);
    const saved=[];
    for (const entry of batch) {
      const photos=input.workshop?.photos?.filter((photo:any)=>photo.src===entry.image);
      saved.push(await create({...input,title:entry.title,price:entry.price,images:[entry.image],workshop:{...input.workshop,photos}}));
    }
    return saved[0];
  });
  if (name === 'Favorite') {
    const item = await byPublicId(prisma.item,z.string().min(1).parse(input.item_id));
    if (!item) throw Object.assign(new Error('not_found'), { statusCode: 404 });
    // Preserve the price at the time a new favorite is saved, for opted-in users.
    const watch=user.watchSettings as {price?:boolean}|null;
    if(watch?.price) {
      const key=publicId(item);
      await prisma.$executeRaw`UPDATE users SET watch_settings=jsonb_set(watch_settings,ARRAY['prices',${key}::text],to_jsonb(${Number(item.price)}::numeric))
        WHERE id=${user.id} AND watch_settings->>'price'='true' AND NOT EXISTS
        (SELECT 1 FROM favorites WHERE item_id=${item.id} AND user_id=${user.id})`;
    }
    return prisma.favorite.upsert({ where: { userId_itemId: { userId: user.id, itemId: item.id } }, update: {}, create: { userId: user.id, itemId: item.id }, include: { user: true, item: true } }); }
  if (name === 'UserFollow') { const followed = await userByEmail(input.followed_email); if (!followed || followed.id === user.id) throw Object.assign(new Error('invalid_follow'), { statusCode: 400 }); return prisma.userFollow.upsert({ where: { followerId_followedId: { followerId: user.id, followedId: followed.id } }, update: {}, create: { followerId: user.id, followedId: followed.id }, include: { follower: true, followed: true } }); }
  if (name === 'Portfolio') { if (!canCreatePortfolio(user)) throw Object.assign(new Error('portfolio_payment_required'), { statusCode: 403 }); requireStudioContent(input); return prisma.portfolio.create({ data: { ...portfolioDesign(input), artistId: user.id, bio: input.bio || null, images: input.images ?? [], instagram: input.instagram || null, website: input.website || null, styles: input.styles ?? [] }, include: { artist: true } }); }
  if (name === 'Auction') { const item = await byPublicId(prisma.item, input.item_id); if (!item || (item.sellerId !== user.id && user.role !== 'ADMIN')) throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.auction.create({ data: { itemId: item.id, startingPrice: Number(input.starting_price ?? item.price), currentBid: input.current_bid == null ? null : Number(input.current_bid), bidIncrement: Number(input.bid_increment ?? 10), endTime: new Date(input.end_time), status: input.status === 'active' ? 'ACTIVE' : 'UPCOMING', description: input.description || null }, include: { item: true } }); }
  if (name === 'Bid') return createBid(input, user);
  if (name === 'ChatMessage') { const live = await byPublicId(prisma.liveAuction, input.live_auction_id); if (!live) throw Object.assign(new Error('not_found'), { statusCode: 404 }); return prisma.chatMessage.create({ data: { liveAuctionId: live.id, senderId: user.id, senderName: user.fullName, senderEmail: user.email, message: String(input.message ?? '').slice(0, 2000), type: input.type === 'price_offer' ? 'PRICE_OFFER' : 'MESSAGE' }, include: { liveAuction: true } }); }
  if (name === 'Message') { const item = await byPublicId(prisma.item, input.item_id); const receiver = await userByEmail(input.receiver_email); if (!item || !receiver) throw Object.assign(new Error('not_found'), { statusCode: 404 }); if (input.similar_request && (item.status !== 'SOLD' || !item.workshop?.repeat || item.sellerId !== receiver.id || item.sellerId === user.id)) throw Object.assign(new Error('similar_request_unavailable'), {statusCode:409}); return prisma.message.create({ data: { itemId: item.id, senderId: user.id, receiverId: receiver.id, message: String(input.message ?? '').slice(0, 5000), imageUrl: input.image_url || null, fileUrl: input.file_url || null, fileName: input.file_name || null, proposedPrice: input.proposed_price == null ? null : Number(input.proposed_price), type: input.type === 'price_offer' ? 'PRICE_OFFER' : 'MESSAGE' }, include: { item: true, sender: true, receiver: true } }); }
  if (name === 'Order') {
    return placeOrder(input, user, request);
  }
  if (name === 'UserReview') return writeReview(user.id,input);
  if (['PromoCode','SiteBanner','LiveAuction','PromotePayment'].includes(name)) requireAdmin(user);
  if (name === 'PromoCode') return prisma.promoCode.create({ data: { code: String(input.code).toUpperCase(), description: input.description || null, active: input.active !== false, usesLeft: input.uses_left == null ? null : Number(input.uses_left) } });
  if (name === 'SiteBanner') return prisma.siteBanner.create({ data: { name: input.name, imageUrl: input.image_url, linkUrl: input.link_url || null, position: input.position || 'home_top', active: input.active !== false, sortOrder: Number(input.sort_order ?? 0), description: input.description || null } });
  throw Object.assign(new Error('unsupported_operation'), { statusCode: 400 });
}

async function updateEntity(name: EntityName, id: string, input: any, request: FastifyRequest) {
  const user = await requireUser(request);
  if (name === 'Item') { const row = await byPublicId(prisma.item, id); if (!row) throw Object.assign(new Error('not_found'), { statusCode: 404 }); if (row.sellerId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); const data: any = {}; const map: Record<string,string> = { title:'title', description:'description', price:'price', category:'category', subcategory:'subcategory', tags:'tags', era:'era', style:'style', condition:'condition', images:'images', negotiable:'negotiable', ...(user.role === 'ADMIN' ? {promoted:'promoted', featured:'featured'} : {}), city:'city', province:'province', lat:'lat', lng:'lng', quantity:'quantity' }; for (const [key, target] of Object.entries(map)) if (key in input) data[target] = input[key]; const priceChange = ['price','category','subcategory','size_variants','title'].some(key => key in input);
    if (priceChange && ('size_variants' in input || row.sizeVariants?.length)) {
      Object.assign(data, listingPrices('size_variants' in input ? input.size_variants : row.sizeVariants, {...row, ...data}));
    }
    if ('quantity' in data) { data.quantity = z.coerce.number().int().min(0).max(10000).parse(data.quantity); if (row.type === 'LISTING' && row.status === 'SOLD' && data.quantity > 0) data.status = 'AVAILABLE'; } if ('workshop' in input) data.workshop = workshopDetails(input.workshop); if (input.status) data.status = String(input.status).toUpperCase(); return prisma.item.update({ where: { id: row.id, ...(priceChange ? {updatedAt:row.updatedAt} : {}) }, data, include: { seller: true } }).catch(error => {
      if (error.code === 'P2025') throw new OrderFlowError(409, 'listing_changed');
      throw error;
    }); }
  if (name === 'Auction') { const row = await byPublicId(prisma.auction, id, { item: true }); if (!row) throw Object.assign(new Error('not_found'), { statusCode: 404 }); if (row.item.sellerId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); const data: any = {}; if ('current_bid' in input) data.currentBid = Number(input.current_bid); if ('bid_count' in input) data.bidCount = Number(input.bid_count); if ('end_time' in input) data.endTime = new Date(input.end_time); if ('status' in input) data.status = String(input.status).toUpperCase(); if ('description' in input) data.description = input.description; return prisma.auction.update({ where: { id: row.id }, data, include: { item: true } }); }
  if (name === 'Portfolio') { const row = await byPublicId(prisma.portfolio, id); if (!row) throw Object.assign(new Error('not_found'), { statusCode: 404 }); if (row.artistId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); requireStudioContent({ ...row, ...input }); return prisma.portfolio.update({ where: { id: row.id }, data: { ...portfolioDesign(input), ...('bio' in input ? { bio: input.bio } : {}), ...('images' in input ? { images: input.images } : {}), ...('instagram' in input ? { instagram: input.instagram } : {}), ...('website' in input ? { website: input.website } : {}), ...('styles' in input ? { styles: input.styles } : {}) }, include: { artist: true } }); }
  if (name === 'Order') return updateOrder(id, user, input, request.log);
  if (name === 'User') { if (publicId(user) !== id && user.id !== id) requireAdmin(user); const row = await byPublicId(prisma.user, id); if (!row) throw Object.assign(new Error('not_found'), { statusCode: 404 }); const data: any = {}; if (user.role === 'ADMIN') { if (input.role) data.role = String(input.role).toUpperCase(); if (input.status) data.status = String(input.status).toUpperCase(); } return prisma.user.update({ where: { id: row.id }, data }); }
  if (['PromoCode','SiteBanner','PromotePayment','LiveAuction'].includes(name)) requireAdmin(user);
  if (name === 'PromoCode') { const row = await byPublicId(prisma.promoCode, id); return prisma.promoCode.update({ where: { id: row.id }, data: { ...('active' in input ? { active: input.active } : {}), ...('description' in input ? { description: input.description } : {}), ...('uses_left' in input ? { usesLeft: input.uses_left } : {}) } }); }
  if (name === 'SiteBanner') { const row = await byPublicId(prisma.siteBanner, id); const data: any = {}; const map: Record<string,string> = { name:'name', image_url:'imageUrl', link_url:'linkUrl', position:'position', active:'active', sort_order:'sortOrder', description:'description' }; for (const [key,target] of Object.entries(map)) if (key in input) data[target] = input[key]; return prisma.siteBanner.update({ where: { id: row.id }, data }); }
  if (name === 'PromotePayment') { const row = await byPublicId(prisma.promotePayment, id); const status = input.status ? String(input.status).toUpperCase() as any : undefined; return prisma.promotePayment.update({ where: { id: row.id }, data: status ? { status } : {} , include: { item: true, user: true } }); }
  throw Object.assign(new Error('unsupported_operation'), { statusCode: 400 });
}

async function deleteEntity(name: EntityName, id: string, request: FastifyRequest) {
  const user = await requireUser(request);
  if (name === 'Favorite') { const row = await byPublicId(prisma.favorite, id); if (!row) return; if (row.userId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.favorite.delete({ where: { id: row.id } }); }
  if (name === 'UserFollow') { const row = await byPublicId(prisma.userFollow, id); if (!row) return; if (row.followerId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.userFollow.delete({ where: { id: row.id } }); }
  if (name === 'Message') { const row = await byPublicId(prisma.message, id); if (!row) return; if (![row.senderId,row.receiverId].includes(user.id) && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.message.delete({ where: { id: row.id } }); }
  if (name === 'Item') { const row = await byPublicId(prisma.item, id); if (!row) return; if (row.sellerId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.item.update({ where: { id: row.id }, data: { status: 'ARCHIVED' } }); }
  if (name === 'Auction') { const row = await byPublicId(prisma.auction, id, { item: true }); if (!row) return; if (row.item.sellerId !== user.id && user.role !== 'ADMIN') throw Object.assign(new Error('forbidden'), { statusCode: 403 }); return prisma.auction.delete({ where: { id: row.id } }); }
  requireAdmin(user);
  const delegates: any = { User: prisma.user, PromoCode: prisma.promoCode, SiteBanner: prisma.siteBanner, PromotePayment: prisma.promotePayment, LiveAuction: prisma.liveAuction };
  const delegate = delegates[name]; if (!delegate) throw Object.assign(new Error('unsupported_operation'), { statusCode: 400 });
  const row = await byPublicId(delegate, id); if (row) return delegate.delete({ where: { id: row.id } });
}

async function createBid(input: any, user: any) {
  if (input.type === 'live' || input.live_auction_id) {
    const live = await byPublicId(prisma.liveAuction, input.live_auction_id, { currentItem: true });
    if (!live || live.status !== 'LIVE' || !live.currentItemId) throw Object.assign(new Error('live_bid_not_allowed'), { statusCode: 409 });
    const item = live.currentItem;
    if (!item || item.sellerId === user.id) throw Object.assign(new Error('live_bid_not_allowed'), { statusCode: 409 });
    const amount = Number(input.amount); if (!Number.isFinite(amount) || amount <= 0) throw Object.assign(new Error('bid_too_low'), { statusCode: 409 });
    return prisma.$transaction(async tx => {
      const highest = await tx.bid.findFirst({ where: { liveAuctionId: live.id, itemId: item.id }, orderBy: { amount: 'desc' } });
      if (highest && amount <= Number(highest.amount)) throw Object.assign(new Error('bid_too_low'), { statusCode: 409 });
      return tx.bid.create({ data: { liveAuctionId: live.id, itemId: item.id, bidderId: user.id, amount, type: 'LIVE', description: input.description || null }, include: { auction: true, liveAuction: true, item: true, bidder: true } });
    }, { isolationLevel: 'Serializable' });
  }
  const auction = await byPublicId(prisma.auction, input.auction_id, { item: true });
  if (!auction || auction.status !== 'ACTIVE' || auction.endTime <= new Date() || auction.item.sellerId === user.id) throw Object.assign(new Error('bid_not_allowed'), { statusCode: 409 });
  const amount = Number(input.amount);
  const minimum = Number(auction.currentBid ?? auction.startingPrice) + (auction.currentBid == null ? 0 : Number(auction.bidIncrement));
  if (!Number.isFinite(amount) || amount < minimum) throw Object.assign(new Error('bid_too_low'), { statusCode: 409 });
  return prisma.$transaction(async tx => {
    const updated = await tx.auction.updateMany({ where: { id: auction.id, version: auction.version, status: 'ACTIVE', endTime: { gt: new Date() } }, data: { currentBid: amount, bidCount: { increment: 1 }, winnerId: user.id, version: { increment: 1 } } });
    if (updated.count !== 1) throw Object.assign(new Error('bid_conflict'), { statusCode: 409 });
    return tx.bid.create({ data: { auctionId: auction.id, itemId: auction.itemId, bidderId: user.id, amount, type: input.type === 'live' ? 'LIVE' : 'AUCTION', description: input.description || null }, include: { auction: true, item: true, bidder: true } });
  }, { isolationLevel: 'Serializable' });
}

export async function registerEntityRoutes(app: FastifyInstance) {
  registerTrackingRetries(app);
  // Only serve a cached icon if the public avatar is still the exact same URL.
  const iconFile = path.resolve(getConfig().STORAGE_ROOT, '.cards/icons.json');
  const icons = new Map<string,string>();
  try {
    const entries = JSON.parse(await fs.readFile(iconFile, 'utf8'));
    for (const [url, value] of Object.entries(entries)) {
      if (typeof value === 'string' && /^data:image\/webp;base64,[A-Za-z0-9+/=]{1,24000}$/.test(value)) icons.set(url, value);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') app.log.warn('Avatar previews unavailable');
  }
  app.post('/api/orders/guest', { onRequest: app.csrfProtection, config: { rateLimit: { max: 3, timeWindow: '1 hour' } } }, async (request, reply) => {
    if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) return reply.code(503).send({ error: 'email_unavailable' });
    const parsed = z.object({
      extras:extrasSchema.optional(),
      personalization:personalizationSchema,
      variant_size: z.string().min(1).max(60).optional(),
      item_id: z.string().min(1), buyer_name: z.string().trim().min(2).max(160),
      buyer_email: z.string().trim().email().max(320), buyer_phone: z.string().trim().min(6).max(50),
      checkout_key: z.string().uuid(), total_grosz: z.number().int().nonnegative(), quantity: z.number().int().min(1).max(100), payment_method: z.enum(['blik', 'transfer', 'arrange', 'stripe']),
      shipping_method: z.enum(['paczkomat', 'courier', 'pickup']),
      shipping_address: z.string().max(300).optional(), shipping_city: z.string().max(120).optional(),
      shipping_postal: z.string().max(30).optional(), paczkomat_id: z.string().max(80).optional(), pickup_point_address: z.string().trim().max(400).optional(),
      terms_accepted: z.literal(true), website: z.string().max(0).optional(),
    }).strict().safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_guest_order' });
    const input = parsed.data;
    if (input.shipping_method === 'courier' && (!input.shipping_address || !input.shipping_city || !input.shipping_postal)) return reply.code(400).send({ error: 'shipping_address_required' });
    if (input.shipping_method === 'paczkomat' && !input.paczkomat_id) return reply.code(400).send({ error: 'pickup_point_required' });
    const receipt = await placeOrder(input, null, request, input.buyer_email.toLowerCase());
    return reply.code(201).send(receipt);
  });
  app.get('/api/catalog/categories/:id/items', async (request, reply) => {
    const { id } = request.params as { id: string };
    if (!listingCategories.some(category => category.id === canonicalCategoryId(id))) {
      return reply.code(404).send({ error: 'category_not_found' });
    }
    const available = { status: 'AVAILABLE', type: 'LISTING' } as const;
    // Imported offers can use old category IDs or only identify the section in their title.
    const candidates = await prisma.item.findMany({
      where: available, select: { id: true, category: true, subcategory: true, title: true },
    });
    const ids = candidates.filter(item => matchesListingCategory(item, id)).map(item => item.id);
    const items = await prisma.item.findMany({
      where: { ...available, id: { in: ids } },
      include: { seller: { select: { id:true, legacyId:true, showEmail:true, email: true, shippingSize: true, proEnabled:true, bankAccountCiphertext: true, blikNumberCiphertext: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    const viewer=await currentUser(request);
    return reply.header("Cache-Control","private, no-store").send(items.map(item=>serializeItem(item,viewer)));
  });
  app.get<{Params:{id:string}}>('/api/studios/:id/trust',async(request,reply)=>{
    const id=request.params.id;
    const seller=await prisma.user.findFirst({where:{OR:[{id},{legacyId:id}],status:'ACTIVE'},select:{id:true}});
    if(!seller) return reply.code(404).send({error:'not_found'});
    return studioTrust(seller.id);
  });
  app.get('/api/entities/:entity', async (request, reply) => {
    const name = entityName.parse((request.params as any).entity);
    const query = z.object({ filter: z.string().optional(), sort: z.string().optional(), offset: z.coerce.number().int().min(0).default(0), limit: z.coerce.number().int().min(1).max(1000).default(100) }).parse(request.query);
    const user = await currentUser(request);
    if (query.offset && user?.role !== 'ADMIN') return reply.code(403).send({error:'forbidden'});
    reply.header('Cache-Control','private, no-store');
    const filters = query.filter ? z.record(z.any()).parse(JSON.parse(query.filter)) : {};
    if (name==='Favorite' || name==='UserFollow') {
      const field = name==='Favorite'?'user_email':'follower_email';
      if (field in filters) {
        if (!user || filters[field]!==user.email) return [];
        const mine = name==='Favorite'
          ? await prisma.favorite.findMany({where:{userId:user.id},include:{item:true,user:true}})
          : await prisma.userFollow.findMany({where:{followerId:user.id},include:{follower:true,followed:true}});
        return sortRows(mine.map(row=>serialize(name,row,user)).filter(r=>matches(r,filters)),query.sort).slice(0,query.limit);
      }
      const totals = name==='Favorite'
        ? (await prisma.item.findMany({select:{id:true,legacyId:true,_count:{select:{favorites:true}}}}))
          .map(i=>({item_id:publicId(i),count:i._count.favorites}))
        : (await prisma.user.findMany({where:{status:'ACTIVE'},select:{id:true,legacyId:true,showEmail:true,email:true,_count:{select:{followers:true}}}}))
          .map(u=>({followed_email:reference(u,user),count:u._count.followers}));
      return totals.filter(r=>r.count && matches(r,filters)).slice(0,query.limit);
    }
    if(name==='UserReview'){
      const filter=query.filter?z.record(z.any()).parse(JSON.parse(query.filter)):{};
      const own=!!user && filter.reviewer_email===user.email;
      const reviews=await prisma.userReview.findMany({where:own?{reviewerId:user!.id}:{role:'buyer_reviews_seller',seller:{status:'ACTIVE'}},
        select:{...publicReviewSelect,seller:{select:{id:true,legacyId:true,showEmail:true,email:true}}},orderBy:{createdAt:'desc'}});
      const data=reviews.map(r=>({...displayReview(r),role:r.role,seller_email:reference(r.seller,user),
        ...(own?{reviewer_email:user!.email,order_id:r.order?publicId(r.order):null}:{})}));
      return data.filter(r=>matches(r,filter)).slice(query.offset,query.offset+query.limit);
    }
    let rows = (await findPublic(name,user)).map(row => serialize(name, row,user));
    if (name==='Item' && rows.some(i=>i.status==='sold')){
      const grouped=await prisma.order.findMany({where:{basket:{not:Prisma.DbNull},status:{not:'CANCELLED'}},
        select:{basket:true,status:true,paymentStatus:true,createdAt:true,paymentConfirmedAt:true}});
      const index=new Map(rows.map(i=>[i.id,i]));
      for(const order of grouped){
        for(const entry of basketLines(order).slice(1)){
          const item=index.get(entry.item_id);
          if(!item || item.status!=='sold')continue;
          if(order.paymentStatus==='PENDING' || !item.sale_stage)
            item.sale_stage=saleStage({status:'SOLD',orders:[order]});
        }
      }
    }
    if (name === 'Item' && user?.role === 'ADMIN') {
      const sales = await prisma.order.groupBy({by:['itemId'],where:{paymentStatus:'PAID',status:{not:'CANCELLED'}},_max:{createdAt:true,paymentConfirmedAt:true},_count:{_all:true}});
      const items = await prisma.item.findMany({select:{id:true,legacyId:true}});
      const ids = new Map(items.map(item=>[item.id,publicId(item)]));
      const byId = new Map(sales.map(sale=>[ids.get(sale.itemId),sale]));
      rows = rows.map(row=>{const sale=byId.get(row.id);return {...row,paid_orders_count:sale?._count._all??0,last_paid_order_date:date(sale?._max.createdAt)??null,last_payment_date:date(sale?._max.paymentConfirmedAt)??null};});
    }
    if (name === 'User' && user?.role === 'ADMIN') {
      const counts = await prisma.item.groupBy({by:['sellerId'],where:{status:'AVAILABLE'},_count:{_all:true}});
      const owners = await prisma.user.findMany({select:{id:true,legacyId:true}});
      const ids = new Map(owners.map(owner=>[owner.id,publicId(owner)]));
      const byId = new Map(counts.map(row=>[ids.get(row.sellerId),row._count._all]));
      rows = rows.map(row=>({...row,listing_count:byId.get(row.id)??0}));
    }
    if (name === 'User' && user?.role !== 'ADMIN') rows = rows.map(row => user && row.email === user.email ? row : ({ id: row.id, has_public_studio: row.has_public_studio, created_date: row.created_date, email: row.email, full_name: row.full_name?.includes("@") ? null : row.full_name, role: row.role, avatar_url: row.avatar_url, bio: row.bio, city: row.city, province: row.province, portfolio_active: row.portfolio_active, user_type: row.user_type, show_phone: row.show_phone, show_email: row.show_email, ...(row.show_phone ? { phone: row.phone } : {}) }));
    if (name === 'User' && icons.size) {
      rows = rows.map(row => icons.has(row.avatar_url) ? { ...row, avatar_preview: icons.get(row.avatar_url) } : row);
    }
    if (name === 'Message') rows = user ? rows.filter(row => row.sender_email === user.email || row.receiver_email === user.email) : [];
    if (name === 'Order') rows = user ? rows.filter(row => (!row.guest && row.buyer_email === user.email) || row.seller_email === user.email || user.role === 'ADMIN') : [];
    if (name === 'PromotePayment' && user?.role !== 'ADMIN') rows = rows.filter(row => row.user_email === user?.email);
    const filter = query.filter ? z.record(z.any()).parse(JSON.parse(query.filter)) : {};
    return sortRows(rows.filter(row => matches(row, filter)), query.sort).slice(query.offset, query.offset + query.limit);
  });
  app.post('/api/entities/:entity', { onRequest: app.csrfProtection }, async (request, reply) => {
    const name = entityName.parse((request.params as any).entity);
    const row = await createEntity(name, z.record(z.any()).parse(request.body), request);
    return reply.code(201).send(name === 'Order' ? row : serialize(name, row,await currentUser(request)));
  });
  app.patch('/api/entities/:entity/:id', { onRequest: app.csrfProtection }, async (request) => {
    const name = entityName.parse((request.params as any).entity); const id = z.string().min(1).parse((request.params as any).id);
    return serialize(name, await updateEntity(name, id, z.record(z.any()).parse(request.body), request),await currentUser(request));
  });
  app.delete('/api/entities/:entity/:id', { onRequest: app.csrfProtection }, async (request, reply) => {
    const name = entityName.parse((request.params as any).entity); const id = z.string().min(1).parse((request.params as any).id);
    await deleteEntity(name, id, request); return reply.code(204).send();
  });
  app.post('/api/uploads', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await requireUser(request); const part = await request.file();
    if (!part) return reply.code(400).send({ error: 'file_required' });
    if (!acceptsUpload(part.mimetype)) return reply.code(415).send({ error: 'unsupported_file_type' });
    const uploaded = await part.toBuffer();
    let transformed;
    try { transformed = await transformUpload(uploaded, part.mimetype); }
    catch { return reply.code(415).send({ error: 'invalid_image' }); }
    const { data, mimeType } = transformed;
    const ext = transformed.extension ?? path.extname(part.filename).replace(/[^.a-zA-Z0-9]/g, '').slice(0, 8);
    const key = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}${ext}`;
    await fs.mkdir(path.dirname(path.join(getConfig().STORAGE_ROOT, key)), { recursive: true });
    await fs.writeFile(path.join(getConfig().STORAGE_ROOT, key), data, { flag: 'wx' });
    const isPrivate = z.object({ private: z.enum(['0','1']).optional() }).parse(request.query).private === '1';
    const stored = await prisma.storedFile.create({ data: { storageKey: key, originalName: part.filename, mimeType, byteSize: data.length, ownerId: user.id, isPrivate } });
    return reply.code(201).send({ file_url: `/api/media/${stored.id}` });
  });
}
