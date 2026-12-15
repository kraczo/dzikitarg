import React from 'react';

export function PersonalizationSettings({ rule, onChange }) {
  const update = patch => onChange({ ...rule, ...patch });
  return <div className="space-y-3">
    <label className="offer-check">
      <input type="checkbox" checked={!!rule}
        onChange={e => onChange(e.target.checked ? {prompt:'', limit:100, required:false} : undefined)}/>
      Oferuję personalizację w cenie pracy
    </label>
    {rule && <>
      <label className="offer-field">Instrukcja dla kupującego
        <textarea rows={2} maxLength={240} placeholder="Np. Podaj imię do wygrawerowania. Zachowam podaną pisownię."
          value={rule.prompt} onChange={e => update({prompt:e.target.value})}/>
      </label>
      <label className="offer-field">Limit znaków odpowiedzi
        <select value={rule.limit} onChange={e => update({limit:Number(e.target.value)})}>
          {[10,15,20,30,50,100,200,500].map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="offer-check"><input type="checkbox" checked={rule.required}
        onChange={e => update({required:e.target.checked})}/>Wymagaj odpowiedzi przy zamówieniu</label>
      <p className="offer-note">Kupujący zobaczy instrukcję w ofercie i wpisze treść przy składaniu zamówienia. Odpowiedź znajdziesz w swoich zamówieniach sprzedaży.</p>
    </>}
  </div>;
}

export function PersonalizationField({ item, value, onChange, quantity }) {
  const rule = item.workshop.personalization;
  const id = 'personalization-' + item.id;
  const invalid = (rule.required && value.length > 0 && !value.trim()) || value.length > rule.limit;
  return <section className="checkout-personalization">
    <label htmlFor={id} className="font-semibold">Personalizacja · {item.title}
      <span className="block text-sm font-normal">{rule.required ? 'Pole wymagane' : 'Opcjonalnie'}</span>
    </label>
    <p id={id+'-hint'} className="text-sm whitespace-pre-wrap">{rule.prompt || 'Wpisz tekst lub szczegóły dla twórcy.'}</p>
    <textarea id={id} rows={3} value={value} required={rule.required} maxLength={rule.limit}
      placeholder="Twoja treść dla twórcy" aria-describedby={id+'-hint '+id+'-counter'} aria-invalid={invalid}
      onChange={event => onChange(event.target.value)} />
    <p className="text-sm text-right" id={id+'-counter'}>{value.length} / {rule.limit} znaków</p>
    {invalid && <p role="alert">Wpisz treść zgodną z limitem znaków.</p>}
    {quantity > 1 && <p className="text-sm">Ta sama treść dotyczy wszystkich sztuk tej pracy.</p>}
  </section>;
}

export function PersonalizationText({ text, prompt }) {
  if (!text) return null;
  return <div className="my-2 border-l-2 border-current pl-3 text-left text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
    <strong>Personalizacja</strong>
    {prompt && <div>{prompt}</div>}
    <div className="font-medium select-text">{text}</div>
  </div>;
}

export function OrderLines({ lines }) {
  return lines?.map(line => <div key={line.item_id} className="text-sm">
    {lines.length > 1 && <p>{line.title} {line.size} · {Number(line.price).toLocaleString('pl-PL')} zł</p>}
    <PersonalizationText text={line.personalization} prompt={line.prompt}/>
  </div>);
}
