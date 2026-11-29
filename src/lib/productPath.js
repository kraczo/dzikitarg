import productSlugs from './productSlugs.json';

export const prototypeSite = ['dzikitarg.pl', 'prototype.kraczo.2ap.pl'].includes(window.location.hostname);
const slugsById = new Map(Object.entries(productSlugs));
const idsBySlug = new Map(Object.entries(productSlugs).map(([id, slug]) => [slug, id]));

export function productPath(item) {
  if (!prototypeSite) return '/ItemDetail?id=' + encodeURIComponent(item.id);
  const name = String(item.title || '').toLowerCase().replace(/ł/g, 'l')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
    .slice(0, 78).replace(/^-+|-+$/g, '') || 'oferta';
  const slug = slugsById.get(item.id) || name + '--' + encodeURIComponent(item.id);
  return '/produkt/' + slug + '/';
}

export function idFromSlug(slug) {
  return idsBySlug.get(slug) || slug?.match(/^[a-z0-9-]+?--([A-Za-z0-9_-]+)$/)?.[1] || null;
}
