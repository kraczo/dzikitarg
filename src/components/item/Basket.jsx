import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { productPath } from '@/lib/productPath';
import { readCart, writeCart, resolveCart, compatible, parcels } from '@/lib/basket';
import { shippingFrom } from '@/lib/discovery';
import { formatGrosz } from '../../../server/shipping';
import { SmallOffers } from '../storefront/Discovery';

export const cartQuery = {
  queryKey: ['cart-catalog'],
  queryFn: () => base44.entities.Item.list('-created_date', 1000),
};
function useCart() {
  const [rows, set] = useState(readCart);
  useEffect(() => {
    const sync = () => set(readCart());
    window.addEventListener('cartchange', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('cartchange', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return rows;
}
export function CartLink() {
  const rows = useCart();
  return rows.length ? (
    <div className="frame" style={{ textAlign: 'right', paddingBlock: 8 }}>
      <Link className="underline" to="/koszyk">
        Koszyk ({rows.length}) →
      </Link>
    </div>
  ) : null;
}
export function AddToCart({ item, size }) {
  const rows = useCart();
  const [error, setError] = useState('');
  const present = rows.some((r) => r.id === item.id && r.size === size);
  if (present)
    return (
      <Link className="detail-link" to="/koszyk">
        W koszyku · zobacz koszyk →
      </Link>
    );
  return (
    <>
      <button
        className="detail-link"
        disabled={!!item.size_variants?.length && !size}
        onClick={() => {
          const next = [...rows.filter((r) => r.id !== item.id), { id: item.id, size }];
          if (next.length > 60 || !writeCart(next))
            return setError('Nie można zapisać koszyka. Sprawdź pamięć przeglądarki lub usuń produkt.');
          window.dispatchEvent(
            new CustomEvent('dzikitarg:metric', { detail: { kind: 'add_to_cart', item_id: item.id } }),
          );
        }}
      >
        {rows.some((r) => r.id === item.id) ? 'Zmień wariant w koszyku' : 'Dodaj do koszyka'}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

export default function Basket() {
  const rows = useCart();
  const { data = [], isPending, isError } = useQuery({ ...cartQuery, enabled: !!rows.length });
  const groups = [];
  for (const item of resolveCart(rows, data)) {
    const group = groups.find((g) => g.length < 10 && compatible(g[0], item));
    if (group) group.push(item);
    else groups.push([item]);
  }
  return (
    <main className="py-8">
      <h1 className="text-3xl">Koszyk</h1>
      <p className="my-4">
        Prace z tej samej pracowni o zgodnym terminie, gabarycie i sposobie rozliczenia zamówisz razem. Każdą grupę
        opłacasz osobno.
      </p>
      {!rows.length ? (
        <p>Koszyk jest pusty.</p>
      ) : isPending ? (
        <p>Sprawdzamy dostępność…</p>
      ) : isError ? (
        <p role="alert">Nie udało się sprawdzić cen. Odśwież stronę.</p>
      ) : (
        groups.map((g) => {
          const first = g[0],
            count = parcels(g);
          const goods = g.reduce((n, x) => n + Math.round(x.price * 100), 0);
          const params = new URLSearchParams({
            id: first.id,
            koszyk: JSON.stringify(g.map((x) => ({ id: x.id, size: x.size }))),
          });
          if (first.size) params.set('rozmiar', first.size);
          const more = data
            .filter(
              (i) =>
                i.type === 'listing' &&
                i.status === 'available' &&
                i.quantity > 0 &&
                !rows.some((r) => r.id === i.id) &&
                compatible(first, i) &&
                parcels([...g, i]) === 1,
            )
            .slice(0, 3);
          return (
            <section className="dt-finder" key={first.id}>
              {g.map((i) => (
                <div key={i.id} className="flex flex-wrap gap-3 items-center py-3">
                  {i.missing ? (
                    <span>Oferta lub wariant niedostępny</span>
                  ) : (
                    <>
                      <img className="w-16 h-16 object-cover rounded" alt="" src={i.images?.[0]} />
                      <Link className="flex-1" to={productPath(i)}>
                        {i.title} {i.size}
                        {i.workshop?.personalization && <small className="block">Personalizacja przy zamówieniu</small>}
                      </Link>
                      <strong>{formatGrosz(i.price * 100)}</strong>
                    </>
                  )}
                  <button className="underline" onClick={() => writeCart(rows.filter((r) => r.id !== i.id))}>
                    Usuń
                  </button>
                </div>
              ))}
              {!first.missing && (
                <>
                  <p>
                    Produkty · {formatGrosz(goods)} ·{' '}
                    {shippingFrom(first) == null
                      ? 'Odbiór osobisty'
                      : 'Wysyłka od ' + formatGrosz(count * shippingFrom(first)) + ' · liczba paczek ' + count}
                  </p>
                  <Link
                    className="browse"
                    to={'/Checkout?' + params}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent('dzikitarg:begin_checkout', {
                          detail: {
                            item_id: first.id,
                            value: goods / 100,
                            items: g.map((x) => ({ item_id: x.id, price: x.price, quantity: 1 })),
                            proceed: () => {},
                          },
                        }),
                      )
                    }
                  >
                    Przejdź do zamówienia →
                  </Link>
                  {!!more.length && (
                    <>
                      <h2 className="mt-5">Dobierz do tej samej paczki</h2>
                      <SmallOffers items={more} />
                    </>
                  )}
                </>
              )}
            </section>
          );
        })
      )}
      <Link className="underline" to="/">
        Wróć do katalogu
      </Link>
    </main>
  );
}
