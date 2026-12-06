export const wallDecor = {
  "id": "handmade_paintings",
  "label": "Sztuka i dekoracje ścienne",
  "subcategories": [
    {
      "id": "handmade_paintings_painting",
      "label": "Obrazy"
    },
    {
      "id": "handmade_paintings_drawing",
      "label": "Rysunki i ilustracje"
    },
    {
      "id": "handmade_paintings_graphics",
      "label": "Grafika warsztatowa"
    },
    {
      "id": "handmade_paintings_poster",
      "label": "Plakaty"
    },
    {
      "id": "handmade_paintings_print",
      "label": "Reprodukcje i wydruki artystyczne"
    },
    {
      "id": "handmade_paintings_photo",
      "label": "Fotografia artystyczna"
    },
    {
      "id": "handmade_paintings_sculpture",
      "label": "Rzeźby"
    },
    {
      "id": "handmade_paintings_relief",
      "label": "Płaskorzeźby"
    },
    {
      "id": "handmade_paintings_textile",
      "label": "Makramy i tkaniny ścienne"
    },
    {
      "id": "handmade_paintings_mosaic",
      "label": "Mozaiki i witraże"
    },
    {
      "id": "handmade_paintings_other",
      "label": "Pozostałe"
    }
  ]
};

const byId = new Map(wallDecor.subcategories.map(section => [section.id, section]));
const aliases: Record<string, string> = { posters: 'poster', photography: 'photo', art: 'painting' };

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
  const aliases: Record<string,string> = {
    Plakaty: wallDecor.label, Sztuka: wallDecor.label, 'Dekoracje ścienne': wallDecor.label,
    'Do domu': 'Dom i dekoracje', Dekoracje: 'Dom i dekoracje', Meble: 'Meble i tekstylia',
    Pozostałe: 'Moda, torby i dodatki',
  };
  return name ? aliases[name] || name : name;
}
