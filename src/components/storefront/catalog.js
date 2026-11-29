export const categories = [
  { id: 'ceramika', name: 'Ceramika', prefix: 'handmade_ceramics', sections: [
    ['Kubki i filiżanki', /kubek|kubki|filiżank|czark|mugs?|cups?/i], ['Miski', /misk|miseczk|bowl/i],
    ['Talerze i patery', /talerz|pater|patrer|plate|platter/i], ['Wazony', /wazon|vase/i], ['Dekoracje ceramiczne', /deco|figurk|domek|kopert/i]] },
  { id: 'meble', name: 'Meble', prefix: 'handmade_home_furniture', sections: [['Taborety', /taboret/i], ['Stołki', /stołek|stołki/i], ['Stoły', /stół|stolik/i]] },
  { id: 'oswietlenie', name: 'Oświetlenie', prefix: 'handmade_lighting', sections: [['Lampy stołowe', /table|desk|stołow|nocn|biurk/i], ['Lampy wiszące', /wisząc|chandelier|żyrandol/i], ['Lampy stojące', /floor|stojąc/i], ['Kinkiety', /wall|kinkiet/i]] },
  { id: 'dekoracje', name: 'Dekoracje', sections: [['Świeczniki', /świecznik|kominek|candles/i], ['Wianki', /wianek|wiank|wreath/i], ['Figurki', /figurk|rzeźb|sculpture/i], ['Lustra', /lustra|lustro/i]] },
  { id: 'plakaty', name: 'Plakaty', sections: [['Botaniczne', /botanicz|kwiat/i], ['Ludowe', /folk|ludow|kury/i], ['Abstrakcyjne', /abstrakc/i], ['Zwierzęta', /kot|ptak|króli|łoś|kogut/i]] },
];

export function inCategory(item, category, section) {
  const text = item.title + ' ' + (item.subcategory || '');
  let belongs;
  if (category.prefix) belongs = item.subcategory?.startsWith(category.prefix);
  else if (category.name === 'Plakaty') belongs = /poster|plakat/i.test(text);
  else belongs = /deco|decor|wreath|figurk|rzeźb|świecznik|kominek|wianek|lustro|lustra/i.test(text);
  return belongs && (!section || category.sections.find(([label]) => label === section)?.[1].test(text));
}

export const collections = [
  { id: 'nowosci', name: 'Nowo dodane', matches: () => true },
  { id: 'galeria-na-sciane', name: 'Galeria na ścianę', intro: 'Fotografie, plakaty i obrazy do domowej galerii.', label: 'Sztuka do domu', matches: i => /plakat|fotografi|obraz|painting|poster|_photo/i.test(i.title + ' ' + i.subcategory) && !/sculpture|rzeźba/i.test(i.title + ' ' + i.subcategory) },
  { id: 'prezenty', name: 'Prezenty do 100 zł', matches: i => i.price > 0 && i.price <= 100 },
  { id: 'poranna-kawa', name: 'Rytuał porannej kawy', label: 'Kubki i filiżanki', matches: i => inCategory(i, categories[0], 'Kubki i filiżanki') },
  { id: 'po-zmroku', name: 'Światło po zmroku', intro: 'Lampy i świeczniki do wnętrz po zachodzie słońca.', label: 'Lampy i świeczniki', matches: i => inCategory(i, categories[2]) || /świecznik|kominek/i.test(i.title) },
];

export function availableListings(items) {
  return items.filter(i => i.title && (!i.type || i.type === 'listing') && (!i.status || i.status === 'available') &&
    (['handmade','art'].includes(i.category) || /^(handmade|art)_/.test(i.subcategory || '')));
}

export const followedCollection = { id:'z-obserwowanych', name:'Nowe z Twoich pracowni' };
export const browseCollections = [followedCollection, ...collections];
