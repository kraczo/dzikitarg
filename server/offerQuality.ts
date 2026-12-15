import { detailsOf, productTitle } from './productSeo.js';
export function scoreOffer(item: {
  title: string;
  description: string | null;
  workshop: unknown;
  images: string[];
  subcategory: string | null;
}) {
  const d = detailsOf(item);
  const title = productTitle(item);
  const text = item.description?.trim() || '';
  const checks: [number, boolean, string][] = [
    [
      15,
      title.length >= 20 && title.length <= 85,
      title.length < 20 ? 'Dopisz do nazwy wyróżnik, np. pojemność.' : 'Skróć nazwę i zachowaj najważniejszą cechę.',
    ],
    [15, text.length >= 130, 'Opisz przeznaczenie i zawartość zestawu.'],
    [10, !!item.subcategory, 'Wybierz dokładną podkategorię.'],
    [15, item.images.length >= 3, 'Pokaż detal i skalę przedmiotu na co najmniej trzech zdjęciach.'],
    [
      10,
      !!item.images.length && item.images.every((src) => d.photos?.some((p) => p.src === src && p.alt?.trim())),
      'Uzupełnij opisy zdjęć.',
    ],
    [10, !!d.material, 'Wypełnij pole materiału.'],
    [10, !!d.dimensions, 'Wpisz wymiary, rozmiar lub pojemność w osobnym polu.'],
    [5, !!d.technique, 'Podaj technikę wykonania.'],
    [10, !!(item.workshop as { time?: string } | null)?.time, 'Określ termin realizacji.'],
  ];
  return {
    score: checks.reduce((n, [w, ok]) => (ok ? n + w : n), 0),
    tips: checks.filter((c) => !c[1]).map(([w, , tip]) => tip + ' (+' + w + ')'),
  };
}
