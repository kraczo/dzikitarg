import { listingCategoryId } from './listingCategories.js';

export const maxSizeVariants = 50;
export const maxSizeLength = 60;
export type SizeVariant = { size: string; price: number };

export function supportsSizes(subcategory: string) {
  return ['handmade_paintings_print', 'handmade_paintings_photo', 'handmade_paintings_poster'].includes(subcategory);
}

export function sizeKey(size: string) {
  return size.normalize('NFC').trim().toLocaleLowerCase('pl');
}

export function listingPrices(variants: unknown, listing: {type: string; title?: string; category?: string; subcategory?: string}) {
  const invalid = () => Object.assign(new Error('invalid_size_variants'), {statusCode:400});
  if (!Array.isArray(variants) || variants.length > maxSizeVariants) throw invalid();
  if (!variants.length) return {sizeVariants: []};
  if (listing.type === 'auction' || listing.type === 'AUCTION' || !supportsSizes(listingCategoryId(listing))) throw invalid();

  const seen = new Set<string>();
  const sizes: SizeVariant[] = variants.map(row => {
    const size = typeof row?.size === 'string' ? row.size.normalize('NFC').trim() : '';
    if (!size || size.length > maxSizeLength || seen.has(sizeKey(size))) throw invalid();
    const price = row.price;
    if (typeof price !== 'number' || price <= 0 || !/^\d{1,10}(\.\d{1,2})?$/.test(String(price))) throw invalid();
    seen.add(sizeKey(size));
    return {size, price};
  });
  return {sizeVariants: sizes, price: Math.min(...sizes.map(v => v.price))};
}
