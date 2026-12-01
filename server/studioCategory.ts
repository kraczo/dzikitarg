import { listingGroup } from './listingCategories.js';

export function studioCategory(item: { title: string; category: string; subcategory?: string | null }) {
  return listingGroup(item).label;
}
