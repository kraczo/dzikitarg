import React, { useEffect, useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { suggestAddresses, suggestCities } from '@/lib/addressSuggestions';

export default function AddressSuggestionInput({mode = 'city', city = '', localityId = '', province = '', onPick, value, onChange, ...props}) {
  const listId = useId();
  const [editing, setEditing] = useState(false);
  const [options, setOptions] = useState([]);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState('');
  useEffect(() => {
    setOptions([]);
    setActive(-1);
    setMessage('');
    if (!editing || value.trim().length < (mode === 'city' ? 2 : 1)) return;
    if (mode === 'address' && !city.trim()) {
      setMessage('Aby zobaczyć podpowiedzi adresu, wpisz miejscowość.');
      return;
    }
    const controller = new AbortController();
    let cancelled = false;
    let deadline;
    const timer = setTimeout(async () => {
      deadline = setTimeout(() => controller.abort(), 6500);
      try {
        const found = mode === 'city' ? await suggestCities(value, controller.signal)
          : await suggestAddresses(value, city, localityId, province, controller.signal);
        if (!controller.signal.aborted) {
          setOptions(found);
          if (!found.length) setMessage('Brak podpowiedzi. Możesz wpisać dane ręcznie.');
        }
      } catch {
        if (!cancelled) setMessage('Podpowiedzi są niedostępne. Możesz wpisać dane ręcznie.');
      } finally { clearTimeout(deadline); }
    }, mode === 'city' ? 120 : 400);
    return () => { cancelled = true; clearTimeout(timer); clearTimeout(deadline); controller.abort(); };
  }, [value, editing, city, localityId, province, mode]);

  const open = editing && options.length > 0;
  function pick(option) {
    setEditing(false);
    onPick(option);
  }
  function handleKey(event) {
    if (!open) return;
    if (event.key === 'Escape') { setEditing(false); return; }
    if (event.key === 'Enter' && active >= 0) { event.preventDefault(); pick(options[active]); return; }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? (active + 1) % options.length : (active <= 0 ? options.length - 1 : active - 1);
    setActive(next);
    document.getElementById(listId + next)?.scrollIntoView({block:'nearest'});
  }
  return <div className="relative min-w-0">
    <Input {...props} value={value} role="combobox" aria-autocomplete="list" aria-expanded={open}
      aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 ? listId + active : undefined}
      onFocus={() => setEditing(mode === 'city')} onBlur={() => setEditing(false)} onKeyDown={handleKey}
      onChange={event => { setEditing(true); setOptions([]); setActive(-1); onChange(event); }}/>
    {open && <div className="relative z-10 rounded-md border bg-popover text-popover-foreground shadow-sm">
      <ul id={listId} role="listbox" aria-label="Podpowiedzi" className="max-h-60 overflow-y-auto">
        {options.map((option, i) => <li key={option.id} id={listId + i} role="option" aria-selected={i === active}
          className={'cursor-pointer px-3 py-2 text-sm hover:bg-accent ' + (active === i ? 'bg-accent' : '')}
          onMouseDown={event => event.preventDefault()} onClick={() => pick(option)}>
          <strong>{option.title}</strong><br/><span className="text-xs">{option.detail}</span>
        </li>)}
      </ul>
      <p className="px-3 py-1 text-xs">{mode === 'city' ? 'Źródło: GUS, TERYT' : 'Źródło: GUGiK, Geoportal'}</p>
    </div>}
    {editing && message && <p role="status" className="mt-1 text-xs">{message}</p>}
  </div>;
}
