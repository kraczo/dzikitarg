import { productCategory } from './catalogSeo.js';
import { effectiveSize, tariffs } from './shipping.js';
import type { SizeVariant } from './sizeVariants.js';

export function merchantCondition(condition?: string | null) {
  if (condition === 'new') return 'new';
  if (['used', 'excellent', 'good', 'fair', 'restoration_needed'].includes(condition || '')) return 'used';
  // Older "mint" means excellent physical condition, not necessarily unused.
  return undefined;
}

export function absoluteImage(path: string, origin: string) {
  if (!/^(?:https?:\/\/|\/(?!\/))/i.test(path)) return;
  try {
    const url = new URL(path, origin);
    if (['http:', 'https:'].includes(url.protocol)) return url.href;
  } catch { return; }
}

export function breadcrumbs(origin: string, trail: {path:string; name:string}[]) {
  return {
    '@context':'https://schema.org', '@type':'BreadcrumbList',
    itemListElement:[{path:'/', name:'Dziki Targ'}, ...trail].map((page, i) => ({
      '@type':'ListItem', position:i + 1, name:page.name, item:origin + page.path,
    })),
  };
}

type Details = {material?:string; dimensions?:string; technique?:string; story?:string;
  question?:string; answer?:string; photos?:{src:string;alt:string;process?:boolean}[]};
export function detailsOf(item:{workshop?:unknown}):Details {
  return (item.workshop || {}) as Details;
}
export function craftFacts(item:{workshop?:unknown}) {
  const d = detailsOf(item);
  return [['Materiał',d.material],['Wymiary lub pojemność',d.dimensions],['Technika',d.technique]]
    .filter((pair):pair is string[]=>Boolean(pair[1]));
}
export function productTitle(item:{title:string;description?:string|null;workshop?:unknown}) {
  const title = item.title.trim().replace(/\s+/g,' ');
  const d = detailsOf(item);
  // Use only explicit maker labels from legacy descriptions, never infer from a photo.
  const text = item.description || '';
  const design = text.match(/(?:^|\s)nowy wzór\s*[:–-]\s*([\p{L} -]{3,28})(?=[.!?;\n#]|$)/iu)?.[1]?.trim();
  const diameter = text.match(/(?:^|[\s.])średnica\s*[:–-]?\s*(?:ok\.?\s*)?(\d{1,3}(?:[.,]\d+)?\s*(?:cm|mm))\b/iu);
  const label = design || (diameter ? diameter[0].replace(/^[.\s]+/,'') : '');
  const pattern = text.match(/(?:chusta|wzorem)\s*[„“"]\s*([\p{L}\d -]{2,25})\s*[”"]/iu)?.[1]?.trim();
  const shade = /^lampa\b/i.test(title) && text.match(/(?:^|\n)(abażur (?:w tkaninie [\p{L}]+|bambusowy|szklany|lniany|papierowy))\b/iu)?.[1];
  const capacity = /kubek|filiżanka/iu.test(title) && text.match(/(?:^|[\s,])(\d{2,4})\s*ml\b/iu)?.[1];
  const attribute = label || pattern || shade || (capacity ? capacity+' ml' : '');
  const extra = [d.dimensions,d.material,attribute].find(s=>s && s.length<=28 && !title.toLowerCase().includes(s.toLowerCase()));
  return extra && title.length + extra.length < 84 ? title+' – '+extra : title;
}
export function photoAlt(item:{title:string;workshop?:unknown},src:string,index:number) {
  return detailsOf(item).photos?.find(photo=>photo.src===src)?.alt || item.title + (index ? ' – zdjęcie '+(index+1) : '');
}
type Product = {
  workshop?:unknown;
  title: string; description?: string | null; images: string[]; condition?: string | null;
  price: number; status: string; quantity: number; type: string; shipping_size?: string;
  size_variants?: SizeVariant[]; category?: string | null; subcategory?: string | null;
};
export function productDescription(item: Product) {
  const name = productTitle(item);
  const description = (item.description || '').replace(/\s+/g,' ').trim();
  const price = item.type === 'listing' && item.price > 0
    ? (item.size_variants?.length ? 'od ' : '') + item.price.toLocaleString('pl-PL') + ' zł' : '';
  const lead = craftFacts(item).map(([,value])=>value).join(', ');
  const text = [name, price, lead, description || detailsOf(item).story].filter(Boolean).join(' – ');
  return text.length <= 160 ? text : text.slice(0,157).replace(/\s+\S*$/,'')+'…';
}

export function productSchema(item: Product, origin: string, path: string, seller?: { name:string; url?:string }) {
  const url = origin + path;
  const trail = productCategory(item);
  const fees = tariffs[effectiveSize(item.shipping_size)];
  const shippingDetails = [fees.paczkomat, fees.courier].flatMap(rate => rate === null ? [] : [{
    '@type': 'OfferShippingDetails',
    shippingDestination: { '@type': 'DefinedRegion', addressCountry:'PL' },
    shippingRate: { '@type': 'MonetaryAmount', value: rate / 100, currency:'PLN' },
  }]);
  const condition = merchantCondition(item.condition);
  const inStock = item.status === 'available' && item.quantity > 0;
  const offer = {
    '@type':'Offer', url, price:item.price, priceCurrency:'PLN',
    itemCondition: condition ? 'https://schema.org/' + (condition === 'new' ? 'NewCondition' : 'UsedCondition') : undefined,
    availability:'https://schema.org/' + (inStock ? 'InStock' : item.status === 'sold' ? 'SoldOut' : 'OutOfStock'),
    shippingDetails:shippingDetails.length ? shippingDetails : undefined,
    seller:seller ? { '@type':'Person', ...seller } : undefined,
  };
  const fields = {
    material:detailsOf(item).material || undefined,
    additionalProperty:craftFacts(item).length ? craftFacts(item).map(([name,value])=>({'@type':'PropertyValue',name,value})) : undefined,
    name:item.title, url, description:item.description || item.title,
    category:trail.map(page => page.name).join(' > '),
    image:item.images.map(image => absoluteImage(image,origin)).filter(Boolean),
  };
  const graph: object[] = [breadcrumbs(origin, [...trail, {name:item.title,path}])];
  if (item.type === 'listing' && item.price > 0 && fields.image.length) {
    const sizes = item.size_variants || [];
    const offers = sizes.length ? sizes.map(({size,price}) => ({
      ...offer, price, url:url + '?rozmiar=' + encodeURIComponent(size), name:size,
    })) : offer;
    graph.push({ '@context':'https://schema.org', '@type':'Product', ...fields, offers });
  }
  return graph;
}
