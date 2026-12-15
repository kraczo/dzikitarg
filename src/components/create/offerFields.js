import { base44 } from '@/api/base44Client';
import { compressImage } from '@/lib/compressImage';
import { listingCategories, listingCategoryId } from '../../../server/listingCategories';

// Build a flat lookup of main categories (with parent) and their subcategories
export const mainCategories = listingCategories
  .map(c => ({ id: c.id, label: c.label, parent: 'handmade', subcategories: c.subcategories || [] }));

export function formVariants(data) {
  return (data.size_variants || []).map(({size, price}) => ({size:size.trim(), price:Number(price)}));
}

const photoTypes = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', avif: 'image/avif',
};

export async function uploadPhoto(file) {
  // Some mobile file providers omit the MIME type for camera photos.
  if (!file.type || file.type === 'application/octet-stream') {
    const extension = file.name.split('.').pop().toLowerCase();
    if (Object.hasOwn(photoTypes, extension)) {
      file = new File([file], file.name, {type: photoTypes[extension], lastModified: file.lastModified});
    }
  }
  const compressed = await compressImage(file);
  if (!compressed.type.startsWith('image/')) throw new Error('unsupported_file_type');
  const {file_url} = await base44.integrations.Core.UploadFile({file:compressed});
  if (!file_url) throw new Error('Brak adresu zdjęcia');
  return file_url;
}

export const conditions = [
  { id: 'new', label: 'Nowy' },
  { id: 'used', label: 'Używany' },
  { id: 'mint', label: 'Idealny' },
  { id: 'excellent', label: 'Bardzo dobry' },
  { id: 'good', label: 'Dobry' },
  { id: 'fair', label: 'Zadowalający' },
  { id: 'restoration_needed', label: 'Do renowacji' },
];

export function categoryFields(item) {
  const sub = listingCategoryId(item);
  const group = mainCategories.find(c => c.id === sub || c.subcategories.some(s => s.id === sub));
  return { category: group?.id || sub || item.category || '', subcategory: group && sub !== group.id ? sub : '' };
}

export function categoriesWithOriginal(id) {
  return id && !mainCategories.some(c => c.id === id)
    ? [...mainCategories, { id, label: id.replaceAll('_', ' '), subcategories: [] }]
    : mainCategories;
}
