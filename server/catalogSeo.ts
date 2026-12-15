import { listingCategories, listingCategoryId, listingGroup } from './listingCategories.js';

export function slugify(text: string, length = 78) {
  return text.toLowerCase().replace(/ł/g, 'l').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, length).replace(/^-+|-+$/g, '');
}

const intros: Record<string, string> = {
  handmade_ceramics: 'Porównaj kształty naczyń, kolory szkliw i pojemności. Przy ceramice użytkowej sprawdź w opisie, jak ją myć i do czego przeznaczył ją twórca.',
  handmade_ceramics_mug: 'Wybierając kubek lub filiżankę, zwróć uwagę na pojemność, kształt ucha i wykończenie brzegu. Sprawdź też, czy cena obejmuje spodek.',
  handmade_paintings: 'Zobacz, jak artyści pracują z kolorem i fakturą. Przed zakupem sprawdź format pracy, technikę i sposób oprawy.',
  handmade_paintings_poster: 'Szukasz plakatu do konkretnej ramy? Porównaj dostępne formaty i sprawdź, czy wymiary obejmują biały margines.',
  handmade_jewelry: 'Porównaj biżuterię od niezależnych twórców. Przy wyborze sprawdź wymiary, rodzaj zapięcia i skład elementów stykających się ze skórą.',
  handmade_home_pets: 'Ręcznie wykonane akcesoria dla zwierząt. Przy wyborze legowiska, miski, obroży lub zawieszki sprawdź wymiary, materiały i możliwości personalizacji.',
  handmade_home: 'Odkryj ręcznie wykonane dekoracje do domu. Porównaj ich wymiary, faktury i kolory w świetle dziennym.',
  handmade_kitchen: 'Przejrzyj przedmioty do kuchni i na stół. W opisie sprawdź sposób pielęgnacji oraz przeznaczenie do kontaktu z żywnością.',
  handmade_lighting: 'Porównaj lampy i dekoracje świetlne. Zwróć uwagę na wymiary, rodzaj zasilania i to, czy twórca dołącza źródło światła.',
  handmade_furniture: 'Sprawdź wymiary mebli i skład tkanin. Przy większych pracach zajrzyj do informacji o dostawie i odbiorze osobistym.',
  handmade_fashion: 'Zobacz dodatki z polskich pracowni. Przed zamówieniem porównaj wymiary, skład materiału i zalecenia dotyczące prania.',
  handmade_paper: 'Wybierz pamiątkę na konkretną okazję. Sprawdź format, rodzaj papieru i czas potrzebny na personalizację.',
  handmade_children: 'Przy wyborze sprawdź zalecany wiek, materiały i sposób pielęgnacji podany przez twórcę.',
};

export type CatalogPage = {
  path: string; name: string; title: string; description: string;
  group?: string; section?: string; id: string;
};

export const categoryPages: CatalogPage[] = listingCategories.flatMap(group => {
  const path = '/' + slugify(group.label) + '/';
  const base = { group: group.label, id: group.id, name: group.label, path,
    title: group.id === 'handmade_jewelry' ? 'Polska biżuteria artystyczna – rękodzieło' : group.id === 'handmade_home' ? 'Unikatowe dekoracje do domu – rękodzieło' : group.label + ' – polskie rękodzieło', description: intros[group.id] };
  return [base, ...group.subcategories.map(sub => ({
    group: group.label, section: sub.label, id: sub.id,
    name: sub.label === 'Pozostałe' ? group.label + ' – pozostałe' : sub.label,
    title: sub.id === 'handmade_ceramics_mug' ? 'Ręcznie robione kubki ceramiczne i filiżanki' : sub.label + ' – ' + group.label + ' od polskich twórców',
    description: intros[sub.id] || sub.label + ' z kategorii „' + group.label + '”. Porównaj prace, ceny i terminy wysyłki bezpośrednio u twórców.',
    path: path + slugify(sub.label) + '/',
  }))];
});

export const giftPage: CatalogPage = {
  id: 'prezenty', path: '/prezenty/', name: 'Prezenty do 100 zł',
  title: 'Prezenty handmade do 100 zł',
  description: 'Szukasz prezentu do 100 zł? Porównaj ręcznie wykonane upominki i sprawdź czas realizacji. Limit dotyczy ceny przedmiotu bez kosztów wysyłki.',
};
export const occasions: CatalogPage[] = [
  { id:'do-50', path:'/prezenty/do-50-zl/', name:'Prezenty do 50 zł', title:'Drobne prezenty handmade do 50 zł',
    description:'Wybierz drobiazg za maksymalnie 50 zł przed doliczeniem dostawy. Przy grafikach sprawdź format w tej cenie i czy w komplecie jest rama.' },
  { id:'na-walentynki', path:'/prezenty/na-walentynki/', name:'Na walentynki', title:'Prezent na walentynki – rękodzieło z motywem serca',
    description:'Serce na kubku, plakacie lub zawieszce może przypominać o wspólnym śniadaniu albo ważnym miejscu. Znajdziesz tu prace, których autor wymienia serce lub miłość w nazwie.' },
  { id:'filizanki', path:'/prezenty/filizanki-ceramiczne/', name:'Filiżanki na prezent', title:'Ręcznie robione filiżanki ceramiczne na prezent',
    description:'Do espresso sprawdź pojemność filiżanki i kształt brzegu. Do kawy z mlekiem przyda się zapas miejsca na piankę. Jeśli zależy Ci na spodku, sprawdź zawartość zestawu.' },
  { id:'dla-mamy', path:'/prezenty/dla-mamy/', name:'Prezenty dla mamy', title:'Prezent dla mamy – rękodzieło od twórców',
    description:'Wybierz prezent pod codzienny rytuał mamy. Do porannej kawy dobierz naczynie o ulubionej pojemności, a do noszonej na co dzień biżuterii dopasuj kolor i rodzaj zapięcia.' },
  { id:'na-parapetowke', path:'/prezenty/na-parapetowke/', name:'Prezenty na parapetówkę', title:'Prezenty na parapetówkę – do kuchni i salonu',
    description:'Do pierwszego mieszkania przyda się ceramika na wspólny stół. Jeśli gospodarze mają już zastawę, rozważ wazon lub świecznik. Przed zakupem sprawdź średnicę podstawy i miejsce na półce.' },
  { id:'od-100-do-150', path:'/prezenty/od-100-do-150-zl/', name:'Prezenty powyżej 100 do 150 zł', title:'Ręcznie robione prezenty za 100–150 zł',
    description:'Prace w cenie powyżej 100 zł do 150 zł za najtańszy wariant. Do ceny dolicz dostawę i sprawdź termin realizacji, szczególnie przy zamówieniu na konkretną datę.' },
];
export const giftPages = [giftPage,...occasions];
type GiftCandidate = {title:string; category?:string|null; subcategory?:string|null; price:unknown};
export function matchesGift(item:GiftCandidate, id:string) {
  const price = Number(item.price);
  if (!(price > 0) || !(['handmade','art'].includes(item.category || '') || /^(handmade|art)_/.test(item.subcategory || ''))) return false;
  const sub = listingCategoryId(item);
  if (id === 'do-50') return price<=50;
  if (id === 'na-walentynki') return /(?:^|[^a-ząćęłńóśźż])(?:serc(?:e|a|u|em|ami|ach|uszko|uszka)|miłość)(?![a-ząćęłńóśźż])/iu.test(item.title);
  if (id === 'filizanki') return sub==='handmade_ceramics_mug' && /filiżank/iu.test(item.title);
  if (id === 'prezenty') return price <= 100;
  if (id === 'od-100-do-150') return price > 100 && price <= 150;
  if (id === 'dla-mamy') return sub === 'handmade_ceramics_mug' || listingGroup(item).id === 'handmade_jewelry'
    || /(?:^|\s)(?:szal|apaszka|broszka|naszyjnik|wisiorek|kolczyki)(?:\s|$)/i.test(item.title);
  if (id === 'na-parapetowke') return ['handmade_home_vases','handmade_home_candleholders'].includes(sub)
    || listingGroup(item).id === 'handmade_kitchen' || /^(?:patera|miska|salaterka|dzbanek|wazon|świecznik|zestaw ceramiczny)\b/i.test(item.title);
  return false;
}
export const guides: Record<string, { heading:string; text:string }[]> = {
  'do-50': [{heading:'Ile zostaje na upominek z wysyłką?',text:'Jeśli 50 zł to cały budżet, sprawdź cenę dostawy przed wyborem wariantu. Przy koszcie 15 zł na przedmiot zostaje 35 zł.'}],
  'na-walentynki': [{heading:'Jak sprawdzić, czy prezent zdąży na 14 lutego?',text:'Ustal z twórcą datę nadania. Czas na wykonanie pracy i przewóz to dwa osobne etapy. Zapytaj też, kiedy trzeba przekazać treść dedykacji.'}],
  'filizanki': [{heading:'Jak dobrać spodek do filiżanki?',text:'Zmierz średnicę stopki filiżanki i porównaj ją z zagłębieniem spodka. Zewnętrzna średnica talerzyka nie mówi, czy filiżanka będzie stała stabilnie.'}],
  handmade_home_wreaths: [{heading:'Jak dopasować wieniec do drzwi?',text:'Zmierz wolne miejsce między klamką a krawędzią skrzydła. Poproś o szerokość razem z wystającymi gałązkami oraz zdjęcie zawieszki z tyłu.'}],
  'dla-mamy': [{heading:'Jak wybrać prezent, jeśli nie znasz rozmiaru?',text:'Zamiast pierścionka wybierz wiszący naszyjnik z podaną długością łańcuszka albo filiżankę. Jeśli to prezent wysyłany bezpośrednio do mamy, zapytaj o pakowanie przed złożeniem zamówienia.'}],
  'na-parapetowke': [{heading:'Co kupić do małej kuchni?',text:'Wybierz naczynie, które da się schować w szafce lub ustawić na stole obok innych talerzy. Przy zestawach poproś o wymiary po złożeniu i sprawdź, czy podana cena dotyczy całego kompletu.'}],
  handmade_jewelry: [{heading:'Co sprawdzić przy biżuterii artystycznej?',text:'Porównaj długość łańcuszka z własnym naszyjnikiem. W kolczykach osobno sprawdź materiał sztyftu i ozdoby. Jeśli nie ma tych danych, zapytaj autora przed zakupem.'}],
  handmade_home_pets: [{heading:'Jak zamówić zawieszkę z imieniem?',text:'Sprawdź, czy twórca oferuje personalizację. W formularzu zamówienia wpisz imię dokładnie tak, jak ma się pojawić na zawieszce. Przed zakupem sprawdź pisownię i wielkość liter.'}],
  handmade_home: [{heading:'Jak ocenić skalę dekoracji ze zdjęcia?',text:'Zaznacz jej obrys taśmą papierową na fragmencie kartonu. Ustaw go w docelowym miejscu i sprawdź z kilku kroków, czy ozdoba nie zasłoni innych przedmiotów.'}],
  handmade_ceramics_mug: [
    { heading:'Jak dobrać wielkość kubka?', text:'Napełnij swój ulubiony kubek do zwykłego poziomu, a następnie przelej napój do miarki. Porównaj wynik z pojemnością w ofercie. Jeśli jest podana do samego brzegu, zostaw zapas na mleko lub piankę.' },
    { heading:'Co sprawdzić przed wyborem filiżanki?', text:'Jeśli używasz ekspresu, zmierz odległość od tacki do dyszy. Porównaj ją z wysokością filiżanki. Gdy na zdjęciu widać kilka naczyń, sprawdź w opisie, ile sztuk obejmuje cena.' },
  ],
  handmade_paintings_poster: [
    { heading:'Jak dobrać plakat do ramy?', text:'Zmierz miejsce na wydruk wewnątrz ramy. Format A4 ma 21 × 29,7 cm, a A3 ma 29,7 × 42 cm. Przy passe-partout porównaj także rozmiar widocznego okna z obszarem grafiki.' },
  ],
  prezenty: [
    { heading:'Jak zmieścić prezent z dostawą w 100 zł?', text:'Odejmij koszt wybranej dostawy od budżetu. Przy wysyłce za 14,49 zł na przedmiot zostaje 85,51 zł. Sprawdź koszt dla konkretnej pracy i dolicz czas przewozu do terminu wysyłki.' },
  ],
};

export const catalogPages = [...categoryPages, ...giftPages];
export const homeMeta = {
  title: 'Polskie rękodzieło i sztuka od niezależnych twórców',
  description: 'Odkryj ceramikę, biżuterię, plakaty i dekoracje z polskich pracowni. Kupuj rękodzieło bezpośrednio od twórców na Dzikim Targu.',
};

export function pageForPath(path: string) {
  return catalogPages.find(page => page.path === path.toLowerCase().replace(/\/?$/, '/'));
}

export function pageForParams(params: URLSearchParams) {
  if (params.has('kolekcja')) return giftPages.find(p=>p.id === params.get('kolekcja'));
  const group = params.get('kategoria');
  const section = params.get('typ') || undefined;
  return categoryPages.find(page => page.group === group && page.section === section);
}

export function catalogParams(path: string, query: URLSearchParams) {
  const page = pageForPath(path);
  if (!page) return query;
  const params = new URLSearchParams(query);
  for (const key of ['kategoria', 'typ', 'kolekcja']) params.delete(key);
  if (page.group) params.set('kategoria', page.group);
  if (page.section) params.set('typ', page.section);
  if (giftPages.includes(page)) params.set('kolekcja', page.id);
  return params;
}

export function catalogHref(query: URLSearchParams) {
  const params = new URLSearchParams(query);
  const page = pageForParams(params);
  if (page) for (const key of ['kategoria','typ','kolekcja']) params.delete(key);
  return (page?.path || '/') + (params.size ? '?' + params : '');
}

export function productCategory(item: { title: string; category?: string | null; subcategory?: string | null }) {
  const id = listingCategoryId(item);
  const group = listingGroup(item);
  return categoryPages.filter(page => page.id === group.id || page.id === id);
}

export const pageSize = 20;
export function pageNumber(params: URLSearchParams) {
  const n = Number(params.get('strona'));
  return Number.isSafeInteger(n) && n > 1 ? n : 1;
}
export function catalogMeta(page: CatalogPage | undefined, number: number) {
  return {
    title: (page || homeMeta).title + (number > 1 ? ' – strona ' + number : ''),
    canonicalPath: (page?.path || '/') + (number > 1 ? '?strona=' + number : ''),
    description: (page || homeMeta).description,
  };
}
