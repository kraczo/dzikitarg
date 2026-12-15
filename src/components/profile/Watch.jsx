import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { SmallOffers } from '../storefront/Discovery';
import { searchTest } from '@/lib/discovery';

function Preferences({ settings, save, busy }) {
  const [values, set] = useState(settings);
  const [query, type] = useState('');
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const { followed, price, similar, searches } = values;
        save({ followed, price, similar, searches: [...new Set([...searches, query.trim()].filter(Boolean))] });
      }}
    >
      <p>Wybierz powiadomienia widoczne na tej stronie. Zapis oznaczy bieżące zmiany jako przeczytane.</p>
      {Object.entries({
        followed: 'Nowości z obserwowanych pracowni i podsumowanie tygodnia',
        price: 'Obniżki cen w ulubionych',
        similar: 'Podobne nowości zamiast wyprzedanych prac',
      }).map(([k, label]) => (
        <label key={k} className="block">
          <input type="checkbox" checked={values[k]} onChange={(e) => set({ ...values, [k]: e.target.checked })} />{' '}
          {label}
        </label>
      ))}
      {values.searches.map((s) => (
        <button
          type="button"
          className="mr-3 underline"
          key={s}
          onClick={() => set({ ...values, searches: values.searches.filter((w) => s !== w) })}
        >
          Usuń „{s}”
        </button>
      ))}
      <div>
        {values.searches.length < 8 && (
          <input
            className="p-2 border rounded bg-transparent"
            type="search"
            maxLength="80"
            placeholder="np. kubki do 100 zł"
            aria-label="Obserwuj nowe wyniki"
            value={query}
            onChange={(e) => type(e.target.value)}
          />
        )}
        <button className="p-2 underline" disabled={busy}>
          Zapisz ustawienia
        </button>
      </div>
    </form>
  );
}

export default function Watch({ user, items, ids }) {
  const client = useQueryClient();
  const key = ['watch', user.id];
  const { data: s, isError } = useQuery({ queryKey: key, queryFn: base44.watch });
  const save = useMutation({ mutationFn: base44.saveWatch, onSuccess: (v) => client.setQueryData(key, v) });
  const feed = useQuery({
    queryKey: ['followedOffers', user.id],
    queryFn: base44.workshop.followed,
    enabled: !!s?.followed,
  });
  if (!s) return isError ? <p role="alert">Nie udało się pobrać powiadomień.</p> : null;
  const active = items.filter((i) => i.status === 'available' && i.quantity > 0 && i.type === 'listing');
  const recent = (i) => i.created_date > s.since;
  const unavailable = items
    .filter((i) => ids.includes(i.id) && i.status === 'sold')
    .map((i) => i.subcategory)
    .filter(Boolean);
  const rules = s.searches.map(searchTest);
  const sections = [
    ['Tańsze od ostatniego zapisu', s.price && active.filter((i) => ids.includes(i.id) && s.prices[i.id] > i.price)],
    ['Nowe wyniki wyszukiwania', active.filter((i) => recent(i) && rules.some((rule) => rule(i)))],
    ['Podobne do wyprzedanych', s.similar && active.filter((i) => recent(i) && unavailable.includes(i.subcategory))],
    [
      'Obserwowane pracownie · ostatnie 7 dni',
      s.followed && (feed.data || []).filter((i) => Date.parse(i.created_date) > Date.now() - 604800000),
    ],
  ].filter(([, results]) => results?.length);
  return (
    <details className="dt-finder">
      <summary>
        Powiadomienia i zapisane wyszukiwania ({new Set(sections.flatMap(([, a]) => a.map((i) => i.id))).size})
      </summary>
      {sections.map(([title, list]) => (
        <section key={title}>
          <h3>{title}</h3>
          <SmallOffers items={list} />
        </section>
      ))}
      {save.isError && <p role="alert">Nie udało się zapisać ustawień.</p>}
      {save.isSuccess && <p role="status">Ustawienia zapisane.</p>}
      <Preferences key={s.since} settings={s} save={save.mutate} busy={save.isPending} />
    </details>
  );
}
