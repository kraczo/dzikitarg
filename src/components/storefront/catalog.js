import { giftPages, matchesGift } from '../../../server/catalogSeo';
import { listingCategories, matchesListingCategory } from '../../../server/listingCategories';
import { wallDecorCategory } from '../../../server/wallDecor';

export const categories = listingCategories.map(group => ({
  id: group.id, name: group.label, sections: group.subcategories.map(sub => [sub.label, sub.id]),
}));

const previousCategories = [
  {
    "id": "legacy-handmade_ceramics",
    "name": "Ceramika",
    "legacyIds": [
      "handmade_ceramics",
      "handmade_ceramics_mug",
      "handmade_ceramics_bowl",
      "handmade_ceramics_plate",
      "handmade_ceramics_platter",
      "handmade_ceramics_deco"
    ],
    "sections": [
      [
        "Kubki i filiżanki",
        "handmade_ceramics_mug"
      ],
      [
        "Miski",
        "handmade_ceramics_bowl"
      ],
      [
        "Talerze",
        "handmade_ceramics_plate"
      ],
      [
        "Patery",
        "handmade_ceramics_platter"
      ],
      [
        "Dekoracje ceramiczne",
        "handmade_ceramics_deco"
      ]
    ]
  },
  {
    "id": "legacy-handmade_lighting",
    "name": "Oświetlenie",
    "legacyIds": [
      "handmade_lighting",
      "handmade_lighting_table",
      "handmade_lighting_floor",
      "handmade_lighting_wall",
      "handmade_lighting_chandelier",
      "handmade_lighting_desk"
    ],
    "sections": [
      [
        "Lampy stołowe",
        "handmade_lighting_table"
      ],
      [
        "Lampy stojące",
        "handmade_lighting_floor"
      ],
      [
        "Kinkiety",
        "handmade_lighting_wall"
      ],
      [
        "Żyrandole",
        "handmade_lighting_chandelier"
      ],
      [
        "Lampki biurkowe",
        "handmade_lighting_desk"
      ]
    ]
  },
  {
    "id": "legacy-handmade_jewelry",
    "name": "Biżuteria",
    "legacyIds": [
      "handmade_jewelry",
      "handmade_jewelry_necklace",
      "handmade_jewelry_chain",
      "handmade_jewelry_bracelet",
      "handmade_jewelry_ring",
      "handmade_jewelry_earring",
      "handmade_jewelry_brooch"
    ],
    "sections": [
      [
        "Naszyjniki",
        "handmade_jewelry_necklace"
      ],
      [
        "Łańcuszki",
        "handmade_jewelry_chain"
      ],
      [
        "Bransoletki",
        "handmade_jewelry_bracelet"
      ],
      [
        "Pierścionki",
        "handmade_jewelry_ring"
      ],
      [
        "Kolczyki",
        "handmade_jewelry_earring"
      ],
      [
        "Broszki",
        "handmade_jewelry_brooch"
      ]
    ]
  },
  {
    "id": "legacy-handmade_home",
    "name": "Do domu",
    "legacyIds": [
      "handmade_home",
      "handmade_home_kitchen",
      "handmade_home_textiles",
      "handmade_home_vases",
      "handmade_home_planters",
      "handmade_home_candles",
      "handmade_home_wreaths",
      "handmade_home_furniture",
      "handmade_home_clocks"
    ],
    "sections": [
      [
        "Do kuchni",
        "handmade_home_kitchen"
      ],
      [
        "Tekstylia",
        "handmade_home_textiles"
      ],
      [
        "Wazony",
        "handmade_home_vases"
      ],
      [
        "Doniczki",
        "handmade_home_planters"
      ],
      [
        "Świece",
        "handmade_home_candles"
      ],
      [
        "Wianki",
        "handmade_home_wreaths"
      ],
      [
        "Meble",
        "handmade_home_furniture"
      ],
      [
        "Zegary",
        "handmade_home_clocks"
      ]
    ]
  },
  {
    "id": "legacy-handmade_other",
    "name": "Pozostałe",
    "legacyIds": [
      "handmade_other",
      "handmade_other_cosmetics",
      "handmade_other_fashion",
      "handmade_other_cards",
      "handmade_other_stickers",
      "handmade_other_pins",
      "handmade_other_calendars",
      "handmade_other_metalwork",
      "handmade_other_toys"
    ],
    "sections": [
      [
        "Kosmetyki",
        "handmade_other_cosmetics"
      ],
      [
        "Moda",
        "handmade_other_fashion"
      ],
      [
        "Kartki",
        "handmade_other_cards"
      ],
      [
        "Naklejki",
        "handmade_other_stickers"
      ],
      [
        "Przypinki",
        "handmade_other_pins"
      ],
      [
        "Kalendarze",
        "handmade_other_calendars"
      ],
      [
        "Metaloplastyka",
        "handmade_other_metalwork"
      ],
      [
        "Zabawki",
        "handmade_other_toys"
      ]
    ]
  },
  {
    "id": "legacy-handmade_paintings",
    "name": "Dekoracje ścienne",
    "legacyIds": [
      "handmade_paintings",
      "handmade_paintings_poster",
      "handmade_paintings_painting",
      "handmade_paintings_graphics",
      "handmade_paintings_sculpture",
      "handmade_paintings_photo",
      "handmade_paintings_drawing",
      "handmade_paintings_print",
      "handmade_paintings_other"
    ],
    "sections": [
      [
        "Plakat",
        "handmade_paintings_poster"
      ],
      [
        "Malarstwo",
        "handmade_paintings_painting"
      ],
      [
        "Grafiki",
        "handmade_paintings_graphics"
      ],
      [
        "Rzeźba",
        "handmade_paintings_sculpture"
      ],
      [
        "Fotografia",
        "handmade_paintings_photo"
      ],
      [
        "Rysunek",
        "handmade_paintings_drawing"
      ],
      [
        "Druk",
        "handmade_paintings_print"
      ],
      [
        "Inne",
        "handmade_paintings_other"
      ]
    ]
  }
];

// Previous category URLs are still usable from bookmarks and shared links.
const oldFilters = [
  { id: 'ceramika', name: 'Ceramika', prefix: 'handmade_ceramics', sections: [
    ['Kubki i filiżanki', /kubek|kubki|filiżank|czark|mugs?|cups?/i], ['Miski', /misk|miseczk|bowl/i],
    ['Talerze i patery', /talerz|pater|patrer|plate|platter/i], ['Wazony', /wazon|vase/i], ['Dekoracje ceramiczne', /deco|figurk|domek|kopert/i]] },
  { id: 'meble', name: 'Meble', prefix: 'handmade_home_furniture', sections: [['Taborety', /taboret/i], ['Stołki', /stołek|stołki/i], ['Stoły', /stół|stolik/i]] },
  { id: 'oswietlenie', name: 'Oświetlenie', prefix: 'handmade_lighting', sections: [['Lampy stołowe', /table|desk|stołow|nocn|biurk/i], ['Lampy wiszące', /wisząc|chandelier|żyrandol/i], ['Lampy stojące', /floor|stojąc/i], ['Kinkiety', /wall|kinkiet/i]] },
  { id: 'dekoracje', name: 'Dekoracje', sections: [['Świeczniki', /świecznik|kominek|candles/i], ['Wianki', /wianek|wiank|wreath/i], ['Figurki', /figurk|rzeźb|sculpture/i], ['Lustra', /lustra|lustro/i]] },
];

// Older shared links may include one of the former poster themes.
const legacyPosters = { id: 'plakaty', name: 'Plakaty', sections: [['Botaniczne', /botanicz|kwiat/i], ['Ludowe', /folk|ludow|kury/i], ['Abstrakcyjne', /abstrakc/i], ['Zwierzęta', /kot|ptak|króli|łoś|kogut/i]] };

export function sectionLabel(categoryName, section) {
  return categoryName === 'Ceramika' && section === 'Kubki' ? 'Kubki i filiżanki' : section;
}

export function catalogCategory(name, section) {
  const current = categories.find(category => category.name === name);
  if (current && (!section || current.sections.some(([label]) => label === sectionLabel(name, section)))) return current;
  return previousCategories.find(category => category.name === name && (!section || category.sections.some(([label]) => label === sectionLabel(name, section)))) || oldFilters.find(category => category.name === name) || (name === legacyPosters.name ? legacyPosters : current);
}

export function inCategory(item, category, section) {
  if (category.legacyIds) {
    const sub = section && category.sections.find(([label]) => label === sectionLabel(category.name, section));
    return section ? !!sub && matchesListingCategory(item, sub[1]) : category.legacyIds.some(id => matchesListingCategory(item, id));
  }
  if (categories.includes(category)) {
    const sub = section && category.sections.find(([label]) => label === sectionLabel(category.name, section));
    return (!section || !!sub) && matchesListingCategory(item, category.id, sub?.[1]);
  }
  const text = item.title + ' ' + (item.subcategory || '');
  const wall = wallDecorCategory(item);
  if (category === legacyPosters) {
    return wall?.id === 'handmade_paintings_poster' && (!section || category.sections.find(([label]) => label === section)?.[1].test(text));
  }
  if (wall) return false;
  let belongs;
  if (category.prefix) belongs = matchesListingCategory(item, category.prefix) || item.subcategory?.startsWith(category.prefix);
  else belongs = /deco|decor|wreath|figurk|rzeźb|świecznik|kominek|wianek|lustro|lustra/i.test(text);
  return belongs && (!section || category.sections.find(([label]) => label === section)?.[1].test(text));
}

const legacyCeramics = oldFilters.find(category => category.id === 'ceramika');

export const collections = [
  { id: 'nowosci', name: 'Nowo dodane', matches: () => true },
  { id: 'galeria-na-sciane', name: 'Galeria na ścianę', intro: 'Fotografie, plakaty i obrazy do domowej galerii.', label: 'Sztuka do domu', matches: i => /plakat|fotografi|obraz|painting|poster|_photo/i.test(i.title + ' ' + i.subcategory) && !/sculpture|rzeźba/i.test(i.title + ' ' + i.subcategory) },
  ...giftPages.map(page=>({...page,matches:i=>matchesGift(i,page.id)})),
  { id: 'poranna-kawa', name: 'Rytuał porannej kawy', label: 'Kubki i filiżanki', matches: i => (matchesListingCategory(i, 'handmade_ceramics', 'handmade_ceramics_mug') || inCategory(i, legacyCeramics, 'Kubki i filiżanki')) },
  { id: 'po-zmroku', name: 'Światło po zmroku', intro: 'Lampy i świeczniki do wnętrz po zachodzie słońca.', label: 'Lampy i świeczniki', matches: i => matchesListingCategory(i, 'handmade_lighting') || /świecznik|kominek/i.test(i.title) },
];

export function availableListings(items) {
  return items.filter(i => i.title && i.quantity !== 0 && (!i.type || i.type === 'listing') && (!i.status || i.status === 'available') &&
    (['handmade','art'].includes(i.category) || /^(handmade|art)_/.test(i.subcategory || '')));
}

export const followedCollection = { id:'z-obserwowanych', name:'Nowe z Twoich pracowni' };
export const browseCollections = [followedCollection, ...collections];
