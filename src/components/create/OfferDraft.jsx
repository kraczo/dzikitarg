import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';

function readDraft(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return { raw, saved: null };
  const entry = JSON.parse(raw);
  return { raw, saved: entry?.values && typeof entry.values === 'object' ? entry : null };
}

export function OfferDraft({ account, offerId, children }) {
  const key = 'zreki.offer-draft.v1/' + encodeURIComponent(account) + '/' + (offerId ? 'edit/' + encodeURIComponent(offerId) : 'new');
  const [initial] = useState(() => {
    try { return readDraft(key); } catch { return { raw: null, saved: null }; }
  });
  const [choice, setChoice] = useState(initial.saved ? null : 'fresh');
  const [saved, setSaved] = useState(!!initial.saved);
  const [error, setError] = useState('');
  const previous = useRef(initial.raw);
  const finished = useRef(false);

  const write = useCallback(raw => {
    try {
      if (localStorage.getItem(key) !== previous.current) {
        setError('Szkic zmienił się w innej karcie. Odśwież stronę, aby otworzyć najnowszą wersję.');
        return false;
      }
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
      previous.current = raw;
      setSaved(raw !== null);
      setError('');
      return true;
    } catch {
      setError('Przeglądarka nie mogła zapisać zmian w szkicu na tym urządzeniu.');
      return false;
    }
  }, [key]);

  const persist = useCallback(raw => {
    if (!finished.current && raw !== previous.current) write(raw);
  }, [write]);
  const complete = () => {
    finished.current = true;
    if (previous.current !== null) write(null);
  };

  if (!choice) return <main className="offer-editor offer-draft">
    <h1>Masz zapisany <em>szkic.</em></h1>
    <p>{initial.saved.title || (offerId ? 'Edycja oferty' : 'Nowa oferta')}</p>
    <div className="offer-actions">
      <button className="offer-primary" onClick={() => setChoice('resume')}>Wznów edycję</button>
      <button onClick={() => { if (write(null)) setChoice('fresh'); }}>Odrzuć szkic</button>
    </div>
    {error && <p className="offer-error" role="alert">{error}</p>}
  </main>;

  return <>
    {error && <p className="offer-error" role="alert">{error}</p>}
    {children({ restored: choice === 'resume' ? initial.saved.values : null, persist, complete, saved: saved && !error })}
  </>;
}

// Store only fields the seller changed, so resuming an edit keeps other server updates.
export function useOfferAutosave(session, original, current, title) {
  let raw = null;
  if (session) {
    const values = {};
    for (const key of Object.keys(current)) {
      if (JSON.stringify(current[key]) !== JSON.stringify(original[key])) values[key] = current[key];
    }
    if (Object.keys(values).length) raw = JSON.stringify({ title, values });
  }
  const persist = session?.persist;
  useLayoutEffect(() => { persist?.(raw); }, [persist, raw]);
}
