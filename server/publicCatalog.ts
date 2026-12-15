import { readFileSync } from 'node:fs';
import { prisma } from './db.js';
import { catalogPages, matchesGift, slugify, type CatalogPage } from './catalogSeo.js';
import { matchesListingCategory } from './listingCategories.js';
import { readingPages } from './knowledge.js';
import { hasStudioContent } from './studioContent.js';
import { absoluteImage } from './productSeo.js';

function aliases(file: string) {
  const values: Record<string,string> = JSON.parse(readFileSync('src/lib/' + file + '.json','utf8'));
  const paths = new Map(Object.entries(values));
  const ids = new Map([...paths].map(([id,path]) => [path,id]));
  return {
    path: (id:string) => paths.get(id),
    id: (slug:string) => ids.get(slug) || slug.match(/^[a-z0-9-]+?--([A-Za-z0-9_-]+)$/)?.[1],
  };
}
export const products = aliases('productSlugs');
export const studios = aliases('studioSlugs');
export function listingPath(id: string, title: string) {
  return '/produkt/' + (products.path(id) || (slugify(title) || 'oferta') + '--' + encodeURIComponent(id)) + '/';
}
type Identity = { id:string; legacyId:string | null };
export function productUrl(item: Identity & {title:string}) {
  return listingPath(item.legacyId ?? item.id, item.title);
}
export function maker(seller: Identity & {fullName:string | null}) {
  const id = seller.legacyId ?? seller.id;
  const name = seller.fullName?.trim() && !seller.fullName.includes('@') ? seller.fullName.trim() : 'Twórca';
  return { name, path:'/pracownia/' + (studios.path(id) || (slugify(name,70) || 'tworca') + '--' + encodeURIComponent(id)) + '/' };
}
export const publicListing = {
  status:'AVAILABLE', type:'LISTING', quantity:{gt:0}, seller:{status:'ACTIVE'},
} as const;
export const cardSelect = {
  id:true, legacyId:true, title:true, images:true, price:true, category:true, subcategory:true,
  sizeVariants:true, updatedAt:true, sellerId:true,
} as const;
export function getCatalog() {
  return prisma.item.findMany({where:publicListing, select:cardSelect, orderBy:[{createdAt:'desc'}, {id:'asc'}]});
}
export type Card = Awaited<ReturnType<typeof getCatalog>>[number];

export function inPage(item:Card, page:CatalogPage) {
  return page.group ? matchesListingCategory(item,page.id) : matchesGift(item,page.id);
}

export async function similarListings(item:{id:string;title:string;category:string|null;subcategory:string|null}) {
  const sub = item.subcategory;
  if (!sub) return [];
  return prisma.item.findMany({where:{...publicListing,id:{not:item.id},subcategory:sub},
    select:cardSelect,orderBy:[{createdAt:'desc'},{id:'asc'}],take:4});
}

export async function publishedStudios() {
  const sellers = await prisma.user.findMany({
    where:{status:'ACTIVE', portfolio:{isNot:null}},
    select:{id:true, legacyId:true, fullName:true, portfolio:{select:{bio:true, images:true}}},
    orderBy:{id:'asc'},
  });
  return sellers.filter(seller => hasStudioContent(seller.portfolio)).map(maker);
}

export function escapeHtml(text: string) {
  return text.replace(/[<>&'"]/g, char => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', "'":'&apos;', '"':'&quot;' })[char]!);
}

export async function sitemap(origin: string) {
  const [items, sellers, auctions] = await Promise.all([
    getCatalog(), publishedStudios(),
    prisma.item.findMany({
      where:{status:'AVAILABLE',type:'AUCTION',seller:{status:'ACTIVE'},auction:{status:'ACTIVE',endTime:{gt:new Date()}}},
      select:cardSelect,
    }),
  ]);
  const paths = [...readingPages.map(p=>p.path),'/', '/About', '/ForCreators', '/Help', '/ShippingPayments', '/ReturnsComplaints', '/pracownie/',
    ...catalogPages.filter(page => items.some(item => inPage(item,page))).map(page => page.path),
    ...sellers.map(seller => seller.path)];
  const loc = (path:string) => '<loc>' + escapeHtml(origin + path) + '</loc>';
  const entries = paths.map(path => '<url>' + loc(path) + '</url>');
  for (const item of [...items,...auctions]) {
    const images = item.images.map(path => absoluteImage(path,origin)).flatMap(src => src
      ? ['<image:image><image:loc>' + escapeHtml(src) + '</image:loc></image:image>'] : []);
    entries.push('<url>' + loc(productUrl(item)) + '<lastmod>' + item.updatedAt.toISOString() + '</lastmod>' + images.join('') + '</url>');
  }
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    entries.join('\n') + '</urlset>';
}
