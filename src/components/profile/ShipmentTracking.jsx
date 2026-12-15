import React, { useState } from 'react';
import { Button } from '@/components/ui/button';

export function TrackingLinks({ order }) {
  if (!['shipped', 'delivered'].includes(order.status)) return null;
  return order.tracking_links?.map(({ number, url }) => (
    <a key={number} href={url} target="_blank" rel="noopener noreferrer"
      className="block break-all text-sm underline">Śledź paczkę · {number}</a>
  ));
}

export function ShipmentForm({ order, busy, onSave }) {
  const [input, setInput] = useState(order.tracking_number || '');
  const [open, setOpen] = useState(false);
  const shipped = order.status === 'shipped';
  if (!open) return <Button onClick={() => setOpen(true)}>{shipped ? 'Dodaj numer przesyłki' : 'Oznacz jako wysłane'}</Button>;

  const numbers = input.trim().split(/[\s,;]+/).filter(Boolean);
  const legacyCourier = order.shipping_method === 'courier' && !order.shipping_size && !shipped;
  const valid = numbers.length ? numbers.length <= (order.parcels ?? order.quantity) &&
    new Set(numbers).size === numbers.length && numbers.every(number => /^\d{24}$/.test(number)) : legacyCourier;

  return <form className="space-y-2" onSubmit={event => {
    event.preventDefault();
    if (valid && !busy) onSave({ status: 'shipped', ...(numbers.length ? { tracking_numbers: numbers } : {}) });
  }}>
    <label className="block text-sm">Numer przesyłki InPost
      <textarea className="mt-1 block w-full rounded border p-2" rows={(order.parcels ?? order.quantity) > 1 ? 3 : 1}
        required={!legacyCourier} value={input} onChange={event => setInput(event.target.value)}
        placeholder="24 cyfry z potwierdzenia nadania" />
    </label>
    {(order.parcels ?? order.quantity) > 1 && <p className="text-sm">Wpisz każdy numer w osobnym wierszu.</p>}
    {legacyCourier && <p className="text-sm">Przy nadaniu innym kurierem możesz pominąć numer InPost.</p>}
    {input && !valid && <p role="alert" className="text-sm">Sprawdź numery. Każda paczka ma osobny 24-cyfrowy numer.</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={!valid || busy}>{numbers.length ? 'Zapisz i wyślij śledzenie' : 'Potwierdź nadanie'}</Button>
      <Button type="button" variant="outline" onClick={() => setOpen(false)}>Wróć</Button>
    </div>
  </form>;
}
