type Listing = { title: string; category: string; subcategory?: string | null };

const labels: Record<string, string> = {
  art:'Sztuka', handmade:'Rękodzieło', jewelry:'Biżuteria', antiques:'Antyki',
  clothing:'Odzież', vehicles:'Pojazdy', furniture:'Meble', collectibles:'Kolekcje',
  numismatics:'Numizmatyka', electronics:'Elektronika', diy:'DIY',
};

export function studioCategory(item: Listing): string {
  const sub = item.subcategory || '';
  const text = sub + ' ' + item.title;
  if (sub.startsWith('handmade_ceramics') || (sub === 'handmade_home_kitchen' && /cerami/i.test(item.title))) return 'Ceramika';
  if (/poster|plakat/i.test(text)) return 'Plakaty';
  if (/painting|photography|obrazy|sculpture/i.test(sub)) return 'Sztuka';
  if (sub.startsWith('handmade_home_furniture')) return 'Meble';
  if (sub.startsWith('handmade_lighting')) return 'Oświetlenie';
  if (/deco|decor|wreath|figurk|rzeźb|świecznik|kominek|wianek|lustro|lustra/i.test(text)) return 'Dekoracje';
  if (sub.startsWith('handmade_jewelry')) return 'Biżuteria';
  return labels[item.category] || 'Inne';
}
