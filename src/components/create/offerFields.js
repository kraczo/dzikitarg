import { base44 } from '@/api/base44Client';
import { compressImage } from '@/lib/compressImage';
import { categories as categoryConfig } from '@/components/home/CategoryIcons';

// Build a flat lookup of main categories (with parent) and their subcategories
export const mainCategories = categoryConfig
  .filter(c => c.id)
  .map(c => ({ id: c.id, label: c.label, parent: 'handmade', subcategories: c.subcategories || [] }));

export async function uploadPhoto(file) {
  const compressed = await compressImage(file);
  const {file_url} = await base44.integrations.Core.UploadFile({file:compressed});
  if (!file_url) throw new Error('Brak adresu zdjęcia');
  return file_url;
}

export const conditions = [
  { id: 'mint', label: 'Idealny' },
  { id: 'excellent', label: 'Bardzo dobry' },
  { id: 'good', label: 'Dobry' },
  { id: 'fair', label: 'Zadowalający' },
  { id: 'restoration_needed', label: 'Do renowacji' },
];

export function categoryFields(item) {
  const sub = item.subcategory;
  const group = mainCategories.find(c => c.id === sub || c.subcategories.some(s => s.id === sub));
  return { category: group?.id || sub || item.category || '', subcategory: group && sub !== group.id ? sub : '' };
}

export function categoriesWithOriginal(id) {
  return id && !mainCategories.some(c => c.id === id)
    ? [...mainCategories, { id, label: id.replaceAll('_', ' '), subcategories: [] }]
    : mainCategories;
}
