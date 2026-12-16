import { cardImage } from '@/lib/compressImage';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { productPath } from '@/lib/productPath';
import { searchTest, gifts, shippingFrom } from '@/lib/discovery';
import { formatGrosz } from '../../../server/shipping';
import './discovery.css';

export function SmallOffers({ items, delivery = false, onPick }) {
  return (
    <div className="dt-picks">
      {items.map((i) => (
        <Link key={i.id} to={productPath(i)} onClick={onPick}>
          <img alt="" src={cardImage(i.images?.[0])} loading="lazy" />
          <span>{i.title}</span>
          <strong>{formatGrosz(Math.round(i.price * 100) + (delivery ? shippingFrom(i) : 0))}</strong>
        </Link>
      ))}
    </div>
  );
}

export function Suggestions({ text, catalog, close }) {
  if (!catalog || text.trim().length < 2) return null;
  const list = catalog.filter(searchTest(text)).slice(0, 4);
  return list.length ? (
    <div className="dt-results">
      <SmallOffers items={list} onPick={close} />
    </div>
  ) : null;
}

export function GiftFinder({ items }) {
  const [values, set] = useState({ who: '', occasion: '', style: '', days: '', budget: 100, delivery: true });
  const [open, toggle] = useState(false);
  const list = open ? gifts(items, values) : [];
  const pick = (key, label, options) => (
    <label>
      {label}
      <select value={values[key]} onChange={(e) => set({ ...values, [key]: e.target.value })}>
        {Object.entries(options).map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <details className="dt-finder" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Znajdź idealny prezent</summary>
      {open && (
        <>
          <div className="dt-fields">
            {pick('who', 'Dla kogo?', {
              '': 'Dla każdego',
              'dla-mamy': 'Dla mamy',
              'tata|taty|drew|kaw|kubek': 'Dla taty',
              'serc|bizuter|naszyj|kolczy': 'Dla bliskiej osoby',
              'dziec|children|maskot|zabawk': 'Dla dziecka',
            })}
            {pick('occasion', 'Okazja', {
              '': 'Dowolna',
              urodzin: 'Urodziny',
              slub: 'Ślub',
              'na-walentynki': 'Walentynki',
              'na-parapetowke': 'Parapetówka',
            })}
            {pick('style', 'Styl', {
              '': 'Dowolny',
              'minimal|prosty|skandyn': 'Minimalistyczny',
              'rustyk|wiejsk': 'Rustykalny',
              'natur|drew|len |lnian': 'Naturalny',
              'kolor|barwn': 'Kolorowy',
            })}
            {pick('days', 'Termin nadania', { '': 'Bez ograniczeń', 2: 'Do 2 dni roboczych', 5: 'Do 5 dni roboczych' })}
            <label>
              Budżet w zł
              <input
                min="1"
                type="number"
                value={values.budget}
                onChange={(e) => set({ ...values, budget: e.target.value })}
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={values.delivery}
              onChange={(e) => set({ ...values, delivery: e.target.checked })}
            />{' '}
            Wlicz najtańszą wysyłkę do budżetu
          </label>
          <p role="status">
            {list.length
              ? 'Liczba pasujących ofert · ' +
                list.length +
                '. Najpierw pokazujemy najlepiej dopasowane. Cena zależy od wariantu.'
              : 'Brak ofert. Zmień budżet lub termin nadania.'}
          </p>
          <SmallOffers items={list.slice(0, 6)} delivery={values.delivery} />
        </>
      )}
    </details>
  );
}
