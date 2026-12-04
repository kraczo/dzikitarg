import { wallDecor, wallDecorCategory } from './wallDecor.js';

export const listingCategories = [
  { id: 'handmade_ceramics', label: 'Ceramika', subcategories: [
    { id: 'handmade_ceramics_mug', label: 'Kubki i filiżanki' },
    { id: 'handmade_ceramics_bowl', label: 'Miski' },
    { id: 'handmade_ceramics_plate', label: 'Talerze' },
    { id: 'handmade_ceramics_platter', label: 'Patery' },
    { id: 'handmade_ceramics_deco', label: 'Dekoracje ceramiczne' },
  ]},
  { id: 'handmade_lighting', label: 'Oświetlenie', subcategories: [
    { id: 'handmade_lighting_table', label: 'Lampy stołowe' },
    { id: 'handmade_lighting_floor', label: 'Lampy stojące' },
    { id: 'handmade_lighting_wall', label: 'Kinkiety' },
    { id: 'handmade_lighting_chandelier', label: 'Żyrandole' },
    { id: 'handmade_lighting_desk', label: 'Lampki biurkowe' },
  ]},
  wallDecor,
  { id: 'handmade_jewelry', label: 'Biżuteria', subcategories: [
    { id: 'handmade_jewelry_necklace', label: 'Naszyjniki' },
    { id: 'handmade_jewelry_chain', label: 'Łańcuszki' },
    { id: 'handmade_jewelry_bracelet', label: 'Bransoletki' },
    { id: 'handmade_jewelry_ring', label: 'Pierścionki' },
    { id: 'handmade_jewelry_earring', label: 'Kolczyki' },
    { id: 'handmade_jewelry_brooch', label: 'Broszki' },
  ]},
  { id: 'handmade_home', label: 'Do domu', subcategories: [
    { id: 'handmade_home_kitchen', label: 'Do kuchni' },
    { id: 'handmade_home_textiles', label: 'Tekstylia' },
    { id: 'handmade_home_vases', label: 'Wazony' },
    { id: 'handmade_home_planters', label: 'Doniczki' },
    { id: 'handmade_home_candles', label: 'Świece' },
    { id: 'handmade_home_wreaths', label: 'Wianki' },
    { id: 'handmade_home_furniture', label: 'Meble' },
    { id: 'handmade_home_clocks', label: 'Zegary' },
  ]},
  { id: 'handmade_other', label: 'Pozostałe', subcategories: [
    { id: 'handmade_other_cosmetics', label: 'Kosmetyki' },
    { id: 'handmade_other_fashion', label: 'Moda' },
    { id: 'handmade_other_cards', label: 'Kartki' },
    { id: 'handmade_other_stickers', label: 'Naklejki' },
    { id: 'handmade_other_pins', label: 'Przypinki' },
    { id: 'handmade_other_calendars', label: 'Kalendarze' },
    { id: 'handmade_other_metalwork', label: 'Metaloplastyka' },
    { id: 'handmade_other_toys', label: 'Zabawki' },
  ]},
];

const parentById = new Map(listingCategories.flatMap(group => [group.id, ...group.subcategories.map(sub => sub.id)]
  .map(id => [id, group.id] as const)));
const aliases = new Map(Object.entries({
  handmade_ceramics_vase: 'handmade_home_vases', handmade_ceramics_decorations: 'handmade_ceramics_deco',
  handmade_ceramics_mugs: 'handmade_ceramics_mug', handmade_home_decor: 'handmade_home',
  handmade_home_other: 'handmade_home', handmade_other_other: 'handmade_other', handmade_fashion: 'handmade_other_fashion',
  clothing: 'handmade_other_fashion', furniture: 'handmade_home_furniture', jewelry: 'handmade_jewelry', Dekoracje: 'handmade_home',
}));
type Listing = { category?: string | null; subcategory?: string | null; title?: string };
export function listingCategoryId(item: Listing) {
  const saved = item.subcategory || item.category || '';
  if (parentById.has(saved)) return saved;
  const wall = wallDecorCategory(item);
  if (wall) return wall.id;
  return aliases.get(saved) || listingCategories.find(group => saved.startsWith(group.id + '_'))?.id || 'handmade_other';
}

export function matchesListingCategory(item: Listing, categoryId: string, subcategoryId?: string) {
  const id = listingCategoryId(item);
  return subcategoryId ? id === subcategoryId && parentById.get(id) === categoryId : id === categoryId || parentById.get(id) === categoryId;
}

export function listingGroup(item: Listing) {
  return listingCategories.find(group => group.id === parentById.get(listingCategoryId(item)))!;
}
