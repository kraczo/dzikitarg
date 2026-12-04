import React, { useId } from 'react';

export default function SizePicker({variants, value, onChange}) {
  const id = useId();
  return <div className="my-3"><label htmlFor={id}>Rozmiar</label>
    <select id={id} className="block w-full min-h-11 rounded border px-3 bg-inherit" value={value} onChange={event => onChange(event.target.value)} required>
      <option value="" disabled>Wybierz rozmiar</option>
      {variants.map(option => <option key={option.size} value={option.size}>
        {option.size} · {option.price.toLocaleString('pl-PL')} zł
      </option>)}
    </select>
  </div>;
}
