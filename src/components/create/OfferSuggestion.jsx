import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// Only a completed upload batch starts automatically. Reopened drafts and
// reordered photos require an explicit request.
function mediaId(photo) {
  try {
    const url = new URL(photo, window.location.origin);
    return url.origin === window.location.origin && url.pathname.match(/^\/api\/media\/(c[a-z0-9]+)\/?$/)?.[1];
  } catch {
    return null;
  }
}

export default function OfferSuggestion({ applyTags, photos, autoPhotos, categories, data, setData }) {
  const [requested, setRequested] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const ids = [...new Set(photos.map(mediaId).filter(Boolean))];
  const automatic = JSON.stringify(autoPhotos) === JSON.stringify(photos);
  const query = useQuery({
    queryKey: ['offerSuggestion', ids],
    queryFn: () => base44.offerSuggestions.create(ids),
    enabled: ids.length > 0 && !dismissed && (requested || automatic),
    staleTime: Infinity, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
  });
  if (dismissed) return null;
  const suggestion = query.data;
  const group = categories.find(c => c.id === suggestion?.categoryId || c.subcategories.some(s => s.id === suggestion?.categoryId));
  const sub = group?.subcategories.find(s => s.id === suggestion?.categoryId);
  function additions(current) {
    const changes = {};
    if (!current.title.trim() && suggestion.title) changes.title = suggestion.title;
    if (!current.description.trim() && suggestion.description) changes.description = suggestion.description;
    if (group && (!current.category || current.category === group.id) && !current.subcategory) {
      if (!current.category) changes.category = group.id;
      if (sub) changes.subcategory = sub.id;
    }
    const existing = current.workshop?.photos || [];
    const captions = ids.flatMap((id,index)=>{
      const src=photos.find(photo=>mediaId(photo)===id);
      const alt=suggestion.alts?.[index];
      return src && alt && !existing.some(p=>p.src===src && p.alt) ? [{src,alt,process:existing.find(p=>p.src===src)?.process}] : [];
    });
    if(captions.length) changes.workshop={...current.workshop,photos:[...existing.filter(p=>!captions.some(c=>c.src===p.src)),...captions]};
    return changes;
  }

  const panel = content => <section className="offer-ai-preview" aria-label="Podpowiedź ze zdjęcia">
    <h2>Podpowiedź ze zdjęcia</h2>
    {content}
  </section>;
  if (!ids.length) return panel(<p className="offer-note">Dodaj jako główne zdjęcie plik z tego urządzenia, aby przygotować podpowiedź.</p>);
  if (query.isPaused) return panel(<p role="status">Oczekiwanie na połączenie z internetem…</p>);
  if (query.isFetching) return panel(<p role="status">Przygotowuję propozycję z {ids.length} zdjęć… Możesz już pisać.</p>);
  if (query.isError) {
    const reason = query.error.data?.error;
    const message = {
      daily_limit: 'Wykorzystano dzisiejszy limit podpowiedzi.',
      too_many_requests: 'Wysłano wiele próśb o podpowiedź. Spróbuj ponownie później.',
      unsupported_photo: 'Wybierz własne zdjęcie główne w formacie JPG, PNG lub WebP.',
      unauthorized: 'Zaloguj się ponownie, aby przygotować podpowiedź.',
    }[reason] || 'Podpowiedź jest chwilowo niedostępna. Możesz samodzielnie uzupełnić ofertę.';
    return panel(<><p role="status">{message}</p>{reason !== 'daily_limit' && <button className="offer-primary" type="button" onClick={()=>query.refetch()}>Spróbuj ponownie</button>}</>);
  }
  if (!suggestion) return panel(<button className="offer-primary" type="button" onClick={()=>setRequested(true)}>Wygeneruj podpowiedź ze zdjęcia</button>);
  if (!suggestion.title && !suggestion.description && !group) return panel(<p>Nie udało się rozpoznać przedmiotu. Wpisz szczegóły poniżej.</p>);
  const fields = additions(data);
  const replace=Boolean(data.description && suggestion.description && data.description!==suggestion.description);
  if (!Object.keys(fields).length && !replace && !suggestion.phrases?.length) return null;
  return panel(<>
    {suggestion.phrases?.length>0 && <p>Jak kupujący może szukać tej pracy? {suggestion.phrases.filter(Boolean).join(' · ')}</p>}
    {applyTags && suggestion.phrases?.length>0 && <button type="button" onClick={()=>applyTags(suggestion.phrases.filter(Boolean))}>Dodaj proponowane tagi</button>}
    {replace && <details><summary>Porównaj z opisem ze zdjęcia</summary><p>{suggestion.description}</p>
      <button type="button" onClick={()=>setData(prev=>({...prev,description:suggestion.description}))}>Zastąp obecny opis</button></details>}
    {fields.workshop && <details><summary>Opisy zdjęć do sprawdzenia</summary>{fields.workshop.photos.filter(p=>photos.includes(p.src)).map(p=><p key={p.src}>{photos.indexOf(p.src)+1}. {p.alt}</p>)}</details>}
    {fields.title && <p>{fields.title}</p>}
    {fields.description && <p>{fields.description}</p>}
    {(fields.category || fields.subcategory) && <p>Kategoria: {group.label}{sub && ' › ' + sub.label}</p>}
    <div className="offer-actions">
      <button disabled={!Object.keys(fields).length} className="offer-primary" type="button" onClick={()=>{
        setData(current => ({...current, ...additions(current)}));
        setDismissed(true);
      }}>Uzupełnij puste pola</button>
      <button type="button" onClick={()=>setDismissed(true)}>Pomiń</button>
    </div>
  </>);
}
