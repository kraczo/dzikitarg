export const wallDecor = {
  id: 'handmade_paintings',
  label: 'Dekoracje ścienne',
  subcategories: [
    { id: 'handmade_paintings_poster', label: 'Plakat' },
    { id: 'handmade_paintings_painting', label: 'Malarstwo' },
    { id: 'handmade_paintings_graphics', label: 'Grafiki' },
    { id: 'handmade_paintings_sculpture', label: 'Rzeźba' },
    { id: 'handmade_paintings_photo', label: 'Fotografia' },
    { id: 'handmade_paintings_drawing', label: 'Rysunek' },
    { id: 'handmade_paintings_print', label: 'Druk' },
    { id: 'handmade_paintings_other', label: 'Inne' },
  ],
};

const byId = new Map(wallDecor.subcategories.map(section => [section.id, section]));
const aliases: Record<string, string> = { posters: 'poster', photography: 'photo' };

export function wallDecorCategory(item: { title?: string; subcategory?: string | null }) {
  const sub = item.subcategory || '';
  const match = /^(?:handmade|art)_paintings(?:_(.+))?$/.exec(sub);
  if (match) {
    const suffix = match[1];
    const section = byId.get(wallDecor.id + '_' + (aliases[suffix] || suffix));
    if (section) return section;
  }
  // Old listings can have just a general category and the product type in the title.
  if ((!sub || match || /_(?:other|decor)$/.test(sub)) && /plakat|poster/i.test(item.title || '')) {
    return byId.get('handmade_paintings_poster');
  }
  return match ? wallDecor : undefined;
}

export function currentCategoryName(name: string | null) {
  if (name === 'Plakaty' || name === 'Sztuka') return wallDecor.label;
  if (name === 'Meble' || name === 'Dekoracje') return 'Do domu';
  return name;
}
