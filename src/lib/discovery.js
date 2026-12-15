import { matchesGift, productCategory } from '../../server/catalogSeo';
import { tariffs, effectiveSize } from '../../server/shipping';

export const fold = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const forms = [
  'kubek kubki kubka kubkow kubkiem kubeczek',
  'filizanka filizanki filizanek filizanke',
  'plakat plakaty plakatow poster postery',
  'swieca swiece swieczka swieczki swiec',
  'lampa lampy lampka lampki',
  'naszyjnik naszyjniki',
  'kolczyk kolczyki',
  'pierscionek pierscionki',
  'wazon wazony wazonik',
  'obraz obrazy',
  'miska miski miseczka miseczki',
  'drewno drewniany drewniana drewniane drewna',
  'ceramika ceramiczny ceramiczne ceramiczna ceramiki',
  'bransoletka bransoletki',
  'prezent upominek prezenty podarunek',
];
const dictionary = new Map(forms.flatMap((group) => group.split(' ').map((w) => [w, group.split(' ')[0]])));
const base = (w) => dictionary.get(w) || w;
function typo(a, b) {
  if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return (
      a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    );
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
export function searchTest(query) {
  let min = 0,
    max = Infinity,
    occasion;
  const words = fold(query)
    .replace(/\b(od|do) (\d+)(?: ?zl)?\b/g, (_, kind, n) => {
      if (kind === 'do') max = Number(n);
      else min = Number(n);
      return '';
    })
    .replace(/\b(dla mamy|na walentynki|na parapetowke)\b/g, (s) => {
      occasion = s.replace(' ', '-');
      return '';
    })
    .split(/ +/)
    .filter(Boolean)
    .map(base)
    .filter((w) => w !== 'prezent');
  return (item) => {
    if (item.price < min || item.price > max || (occasion && !matchesGift(item, occasion))) return false;
    if (!words.length) return true;
    const tokens = fold(
      [
        item.title,
        item.description,
        item.workshop?.material,
        ...(item.tags || []),
        ...productCategory(item)
          .filter((c) => !c.section)
          .map((c) => c.name),
      ].join(' '),
    )
      .split(' ')
      .map(base);
    return words.every((w) => tokens.some((t) => t === w || (w.length >= 3 && t.startsWith(w)) || typo(w, t)));
  };
}
import { roundRobin } from '../../server/roundRobin';
export const rotateStudios = (items, visit = 0) => roundRobin(items, (i) => i.seller_id || i.created_by_id || i.created_by || i.id, visit);
export function shippingFrom(item) {
  const fee = tariffs[effectiveSize(item.shipping_size)];
  return fee.paczkomat ?? fee.courier;
}
export function gifts(items, { who, occasion, style, days, budget, delivery }) {
  const leads = { '1d': 1, '2d': 2, '3d': 3, '5d': 5, '1w': 7, '1-2w': 14, '2-3w': 21, '4-6w': 42 };
  return items
    .filter(
      (i) =>
        i.type === 'listing' &&
        i.price > 0 &&
        (!delivery || shippingFrom(i) != null) &&
        Number(i.price) + (delivery ? shippingFrom(i) / 100 : 0) <= budget &&
        (!days || (i.workshop?.mode === 'ready' && leads[i.workshop.time] <= days)),
    )
    .map((i) => {
      const text = fold([i.title, i.description, i.style, i.workshop?.material].join(' '));
      const score = (who === 'dla-mamy' ? matchesGift(i, who) : who && new RegExp(who).test(text + ' ' + i.subcategory))
        ? 2
        : 0;
      const event = occasion && (matchesGift(i, occasion) || text.includes(occasion)) ? 2 : 0;
      return { i, rank: score + event + (style && new RegExp(style).test(text) ? 3 : 0) };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((x) => x.i);
}
