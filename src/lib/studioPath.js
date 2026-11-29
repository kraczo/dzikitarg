import studioSlugs from './studioSlugs.json';

const sellerSlugs = new Map(Object.entries(studioSlugs));
const sellerIds = new Map(Object.entries(studioSlugs).map(([id, slug]) => [slug, id]));
// Some imported listings have an owner but no public account record.
const listingSlugs = new Map([
  ['69bc46887fb65cb2ac4d9b4d', 'autor-oferty-rower-romet-prl'],
  ['69bdb36bfd142f2ce9992da4', 'autor-oferty-lustra'],
]);

export function studioName(seller, portfolio) {
  const name = (seller?.display_name || seller?.full_name || '').trim();
  if (!name || name.includes('@')) return 'Twórca';
  const signature = portfolio?.bio?.split(/\s+[–—-]\s+/)[0]?.trim();
  return signature && signature.localeCompare(name,'en',{sensitivity:'base'}) === 0 ? signature : name;
}

export function studioPath(seller, itemId) {
  if (seller?.id) {
    const name = studioName(seller).toLowerCase().replace(/ł/g, 'l').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0,70).replace(/^-+|-+$/g, '') || 'tworca';
    return '/pracownia/' + (sellerSlugs.get(seller.id) || name + '--' + encodeURIComponent(seller.id)) + '/';
  }
  return itemId ? '/pracownia/' + (listingSlugs.get(itemId) || 'z-oferty---' + encodeURIComponent(itemId)) + '/' : null;
}

export function studioIdentity(slug) {
  if (sellerIds.has(slug)) return { id:sellerIds.get(slug) };
  for (const [itemId, alias] of listingSlugs) if (slug === alias) return { itemId };
  const reference = /^z-oferty---([a-zA-Z0-9_-]+)$/.exec(slug);
  if (reference) return { itemId:reference[1] };
  const creator = /^[a-z0-9-]+?--([a-zA-Z0-9_-]+)$/.exec(slug);
  return creator ? { id:creator[1] } : {};
}
