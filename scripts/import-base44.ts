import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { prisma } from '../server/db.js';

type Row = Record<string, string>;
const source = process.env.IMPORT_SOURCE_DIR ?? path.resolve('kopia_base44_csv');
const report = { source, imported: {} as Record<string, number>, skipped: [] as string[], errors: [] as string[] };

const bool = (value?: string) => ['true', '1', 'yes'].includes((value ?? '').toLowerCase());
const number = (value?: string) => value && Number.isFinite(Number(value)) ? Number(value) : undefined;
const date = (value?: string) => value ? new Date(value) : undefined;
const jsonArray = (value?: string) => {
  if (!value) return [];
  try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed.map(String) : []; }
  catch { return value.split(',').map(item => item.trim()).filter(Boolean); }
};
const legacy = (row: Row) => row.id || undefined;

async function rows(file: string): Promise<Row[]> {
  const filePath = path.join(source, file);
  try {
    const content = await fs.readFile(filePath, 'utf8');
    if (!content.trim()) { report.skipped.push(`${file}: empty`); return []; }
    return parse(content, { columns: true, skip_empty_lines: true, relax_column_count: true, bom: true, trim: false });
  } catch (error: any) {
    if (error.code === 'ENOENT') { report.skipped.push(`${file}: missing`); return []; }
    throw error;
  }
}
function mark(name: string, count: number) { report.imported[name] = count; }

async function main() {
  const users = await rows('zreki-users.csv');
  for (const row of users) {
    const email = row.email?.trim().toLowerCase(); if (!email) continue;
    await prisma.user.upsert({ where: { email }, update: {
      fullName: row.full_name || null, role: row.role === 'admin' ? 'ADMIN' : 'USER', status: row.status === 'active' ? 'ACTIVE' : 'SUSPENDED',
      phone: row.phone || null, bio: row.bio || null, avatarUrl: row.avatar_url || null, address: row.address || null,
      city: row.city || null, province: row.province || null, postalCode: row.postal_code || null,
      notificationsEnabled: bool(row.notifications_enabled), newsletterEnabled: bool(row.newsletter_enabled), showPhone: bool(row.show_phone),
      showEmail: bool(row.show_email), portfolioActive: bool(row.portfolio_active), userType: row.user_type || null,
      termsAccepted: bool(row.terms_accepted), onboardingDone: bool(row.onboarding_done), passwordResetRequired: true,
      emailVerifiedAt: date(row.created_date) ?? new Date(),
    }, create: {
      email, fullName: row.full_name || null, role: row.role === 'admin' ? 'ADMIN' : 'USER', status: row.status === 'active' ? 'ACTIVE' : 'SUSPENDED',
      phone: row.phone || null, bio: row.bio || null, avatarUrl: row.avatar_url || null, address: row.address || null,
      city: row.city || null, province: row.province || null, postalCode: row.postal_code || null,
      notificationsEnabled: bool(row.notifications_enabled), newsletterEnabled: bool(row.newsletter_enabled), showPhone: bool(row.show_phone),
      showEmail: bool(row.show_email), portfolioActive: bool(row.portfolio_active), userType: row.user_type || null,
      termsAccepted: bool(row.terms_accepted), onboardingDone: bool(row.onboarding_done), passwordResetRequired: true,
      emailVerifiedAt: date(row.created_date) ?? new Date(),
      createdAt: date(row.created_date), updatedAt: date(row.updated_date),
    }});
  }
  mark('User', users.length);
  const userByEmail = new Map((await prisma.user.findMany({ select: { id: true, email: true } })).map(user => [user.email, user.id]));
  async function ensureUser(email?: string) {
    const normalized = email?.trim().toLowerCase(); if (!normalized) return undefined;
    const known = userByEmail.get(normalized); if (known) return known;
    const user = await prisma.user.upsert({ where: { email: normalized }, update: {}, create: { email: normalized, status: 'SUSPENDED', passwordResetRequired: true, fullName: 'Konto z archiwum Base44' } });
    userByEmail.set(normalized, user.id); report.skipped.push(`Created suspended placeholder user: ${normalized}`); return user.id;
  }
  const archiveUserId = await ensureUser('migration-archive@invalid');

  const items = await rows('Item_export.csv'); let itemCount = 0;
  for (const row of items) {
    const sellerId = await ensureUser(row.created_by); if (!sellerId || !legacy(row)) { report.errors.push(`Item ${row.id}: missing seller`); continue; }
    const data = { sellerId, title: row.title || '(bez tytułu)', description: row.description || null, price: number(row.price) ?? 0,
      category: row.category || 'collectibles', subcategory: row.subcategory || null, tags: jsonArray(row.tags), era: row.era || null, style: row.style || null,
      condition: row.condition || null, status: row.status === 'sold' ? 'SOLD' as const : row.status === 'reserved' ? 'RESERVED' as const : 'AVAILABLE' as const,
      images: jsonArray(row.images), negotiable: bool(row.negotiable), type: row.type === 'auction' ? 'AUCTION' as const : 'LISTING' as const,
      promoted: bool(row.promoted), featured: bool(row.featured), city: row.city || null, province: row.province || null,
      lat: number(row.lat), lng: number(row.lng), aiUsed: bool(row.ai_used), quantity: Math.max(1, number(row.quantity) ?? 1) };
    await prisma.item.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date), updatedAt: date(row.updated_date) } }); itemCount++;
  }
  mark('Item', itemCount);
  const itemByLegacy = new Map((await prisma.item.findMany({ where: { legacyId: { not: null } }, select: { id: true, legacyId: true } })).map(item => [item.legacyId!, item.id]));
  async function ensureItem(legacyId?: string) {
    if (!legacyId) return undefined; const known = itemByLegacy.get(legacyId); if (known) return known;
    const item = await prisma.item.upsert({ where: { legacyId }, update: {}, create: { legacyId, sellerId: archiveUserId!, title: `Zarchiwizowane ogłoszenie ${legacyId}`, price: 0, category: 'collectibles', status: 'ARCHIVED', quantity: 0 } });
    itemByLegacy.set(legacyId, item.id); report.skipped.push(`Created archived placeholder item: ${legacyId}`); return item.id;
  }

  const auctions = await rows('Auction_export.csv'); let auctionCount = 0;
  for (const row of auctions) { const itemId = itemByLegacy.get(row.item_id); if (!itemId || !legacy(row)) { report.errors.push(`Auction ${row.id}: missing item`); continue; }
    const winnerId = userByEmail.get(row.winner_email?.toLowerCase()); const data = { itemId, startingPrice: number(row.starting_price) ?? 0, currentBid: number(row.current_bid), bidIncrement: number(row.bid_increment) ?? 10,
      endTime: date(row.end_time)!, status: ['upcoming','active','ended','sold'].includes(row.status) ? row.status.toUpperCase() as any : 'UPCOMING', winnerId, bidCount: number(row.bid_count) ?? 0 };
    await prisma.auction.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date), updatedAt: date(row.updated_date) } }); auctionCount++;
  } mark('Auction', auctionCount);
  const auctionByLegacy = new Map((await prisma.auction.findMany({ where: { legacyId: { not: null } }, select: { id: true, legacyId: true } })).map(row => [row.legacyId!, row.id]));
  async function ensureAuction(legacyId?: string, itemLegacyId?: string) {
    if (!legacyId) return undefined; const known = auctionByLegacy.get(legacyId); if (known) return known;
    const itemId = await ensureItem(itemLegacyId); if (!itemId) return undefined;
    const auction = await prisma.auction.upsert({ where: { legacyId }, update: {}, create: { legacyId, itemId, startingPrice: 0, bidIncrement: 1, endTime: new Date(0), status: 'ENDED' } });
    auctionByLegacy.set(legacyId, auction.id); report.skipped.push(`Created archived placeholder auction: ${legacyId}`); return auction.id;
  }

  const liveAuctions = await rows('LiveAuction_export.csv'); let liveCount = 0;
  for (const row of liveAuctions) { if (!legacy(row)) continue; const data = { title: row.title || '(bez tytułu)', description: row.description || null, thumbnail: row.thumbnail || null, scheduledTime: date(row.scheduled_time)!, status: ['scheduled','live','ended'].includes(row.status) ? row.status.toUpperCase() as any : 'SCHEDULED', streamUrl: row.stream_url || null, viewerCount: number(row.viewer_count) ?? 0, currentItemId: itemByLegacy.get(row.current_item_id), itemIds: jsonArray(row.items).map(id => itemByLegacy.get(id) ?? id) };
    await prisma.liveAuction.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date), updatedAt: date(row.updated_date) } }); liveCount++;
  } mark('LiveAuction', liveCount);

  const bids = await rows('Bid_export.csv'); let bidCount = 0;
  for (const row of bids) { const auctionId = await ensureAuction(row.auction_id, row.item_id), bidderId = await ensureUser(row.bidder_email); if (!auctionId || !bidderId || !legacy(row)) { report.errors.push(`Bid ${row.id}: unresolved relation`); continue; }
    await prisma.bid.upsert({ where: { legacyId: row.id }, update: { auctionId, bidderId, itemId: itemByLegacy.get(row.item_id), amount: number(row.amount) ?? 0, type: row.type === 'live' ? 'LIVE' : 'AUCTION' }, create: { legacyId: row.id, auctionId, bidderId, itemId: itemByLegacy.get(row.item_id), amount: number(row.amount) ?? 0, type: row.type === 'live' ? 'LIVE' : 'AUCTION', createdAt: date(row.created_date) } }); bidCount++;
  } mark('Bid', bidCount);

  const favorites = await rows('Favorite_export.csv'); let favoriteCount = 0;
  for (const row of favorites) { const userId = userByEmail.get(row.user_email?.toLowerCase()), itemId = itemByLegacy.get(row.item_id); if (!userId || !itemId) continue; await prisma.favorite.upsert({ where: { userId_itemId: { userId, itemId } }, update: { legacyId: legacy(row) }, create: { legacyId: legacy(row), userId, itemId, createdAt: date(row.created_date) } }); favoriteCount++; } mark('Favorite', favoriteCount);
  const follows = await rows('UserFollow_export.csv'); let followCount = 0;
  for (const row of follows) { const followerId = userByEmail.get(row.follower_email?.toLowerCase()), followedId = userByEmail.get(row.followed_email?.toLowerCase()); if (!followerId || !followedId || followerId === followedId) continue; await prisma.userFollow.upsert({ where: { followerId_followedId: { followerId, followedId } }, update: { legacyId: legacy(row) }, create: { legacyId: legacy(row), followerId, followedId, createdAt: date(row.created_date) } }); followCount++; } mark('UserFollow', followCount);
  const portfolios = await rows('Portfolio_export.csv'); let portfolioCount = 0;
  for (const row of portfolios) { const artistId = userByEmail.get(row.artist_email?.toLowerCase()); if (!artistId) { report.errors.push(`Portfolio ${row.id}: missing artist`); continue; }
    const data = { bio: row.bio || null, images: jsonArray(row.images), instagram: row.instagram || null, website: row.website || null, styles: jsonArray(row.styles) };
    await prisma.portfolio.upsert({ where: { artistId }, update: { legacyId: legacy(row), ...data }, create: { legacyId: legacy(row), artistId, ...data, createdAt: date(row.created_date), updatedAt: date(row.updated_date) } }); portfolioCount++;
  } mark('Portfolio', portfolioCount);
  const orders = await rows('Order_export.csv'); let orderCount = 0;
  for (const row of orders) { const itemId = await ensureItem(row.item_id), buyerId = await ensureUser(row.buyer_email); if (!itemId || !buyerId || !legacy(row)) { report.errors.push(`Order ${row.id}: unresolved relation`); continue; }
    const data = { itemId, buyerId, buyerName: row.buyer_name || null, buyerPhone: row.buyer_phone || null, amount: number(row.amount) ?? 0, shippingCost: number(row.shipping_cost) ?? 0, totalAmount: number(row.total_amount) ?? number(row.amount) ?? 0,
      paymentMethod: row.payment_method || 'blik', paymentStatus: ['pending','paid','failed','refunded'].includes(row.payment_status) ? row.payment_status.toUpperCase() as any : 'PENDING', status: ['pending','confirmed','shipped','delivered','cancelled'].includes(row.status) ? row.status.toUpperCase() as any : 'PENDING',
      shippingMethod: ['paczkomat','courier','pickup'].includes(row.shipping_method) ? row.shipping_method.toUpperCase() as any : 'PACZKOMAT', shippingAddress: row.shipping_address || null, shippingCity: row.shipping_city || null, shippingPostal: row.shipping_postal || null, paczkomatId: row.paczkomat_id || null, trackingNumber: row.tracking_number || null, notes: row.notes || null };
    await prisma.order.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date), updatedAt: date(row.updated_date) } }); orderCount++;
  } mark('Order', orderCount);
  const orderRecords = await prisma.order.findMany({ where: { legacyId: { not: null } }, select: { id: true, legacyId: true, buyerId: true, item: { select: { sellerId: true } } } });
  const orderByLegacy = new Map(orderRecords.map(row => [row.legacyId!, row.id]));
  const orderRelations = new Map(orderRecords.map(row => [row.legacyId!, { buyerId: row.buyerId, sellerId: row.item.sellerId }]));
  const messages = await rows('Message_export.csv'); let messageCount = 0;
  for (const row of messages) { const itemId = await ensureItem(row.item_id), senderId = await ensureUser(row.sender_email), receiverId = await ensureUser(row.receiver_email); if (!itemId || !senderId || !receiverId || !legacy(row)) { report.errors.push(`Message ${row.id}: unresolved relation`); continue; }
    const data = { itemId, senderId, receiverId, message: row.message || '', imageUrl: row.image_url || null, fileUrl: row.file_url || null, fileName: row.file_name || null, proposedPrice: number(row.proposed_price), type: row.type === 'price_offer' ? 'PRICE_OFFER' as const : 'MESSAGE' as const, readAt: bool(row.read) ? date(row.updated_date) ?? date(row.created_date) : null };
    await prisma.message.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date) } }); messageCount++;
  } mark('Message', messageCount);
  const reviews = await rows('UserReview_export.csv'); let reviewCount = 0;
  for (const row of reviews) { const orderRelation = orderRelations.get(row.order_id); const reviewerId = await ensureUser(row.reviewer_email) ?? archiveUserId, sellerId = await ensureUser(row.seller_email) ?? orderRelation?.sellerId, buyerId = await ensureUser(row.buyer_email) ?? orderRelation?.buyerId; const subjectId = row.role === 'buyer_reviews_seller' ? sellerId : buyerId; if (!reviewerId || !subjectId || !legacy(row)) { report.errors.push(`UserReview ${row.id}: unresolved relation`); continue; }
    const data = { orderId: orderByLegacy.get(row.order_id), sellerId, buyerId, reviewerId, subjectId, role: row.role || 'buyer_reviews_seller', rating: Math.min(5, Math.max(1, number(row.rating) ?? 5)), comment: row.comment || null };
    await prisma.userReview.upsert({ where: { legacyId: row.id }, update: data, create: { legacyId: row.id, ...data, createdAt: date(row.created_date) } }); reviewCount++;
  } mark('UserReview', reviewCount);
  await fs.mkdir(path.resolve('reports'), { recursive: true }); await fs.writeFile(path.resolve('reports/import-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
