import React, { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import InpostGeowidget from './InpostGeowidget';
import { Check, X, Map } from 'lucide-react';

export default function PaczkomatPicker({ value, address, onChange, id }) {
  const [showMap, setShowMap] = useState(false);
  const [mapSelection, setMapSelection] = useState(null);
  const config = useQuery({
    queryKey: ['inpostGeowidget'],
    queryFn: async () => {
      const response = await fetch('/api/inpost/geowidget', { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error('inpost_config_unavailable');
      const { publicToken } = await response.json();
      if (!publicToken) throw new Error('inpost_config_unavailable');
      return publicToken;
    },
    enabled: showMap,
    staleTime: 60_000,
    retry: false,
  });
  const handleSelectFromMap = useCallback(point => {
    const address = typeof point.address === 'string' ? point.address : [point.address?.line1, point.address?.line2].filter(Boolean).join(', ');
    setMapSelection(address && /\d{2}-\d{3}/.test(address) ? point.name : null);
    onChange(point.name, address);
    setShowMap(false);
  }, [onChange]);

  return (
    <div className="space-y-2">
      {/* Input + buttons row */}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Np. WAW01A"
          id={id} required maxLength={80} value={value}
          onChange={e => { setMapSelection(null); onChange(e.target.value.trim().toUpperCase()); }}
          className="min-w-0 flex-1 bg-[#2d2a26] border border-[#4d4a45] text-[#f5f0e8] rounded-xl px-3 py-2.5 text-sm placeholder:text-[#6b6560] focus:outline-none focus:border-[#c4a77d]"
        />
        <button
          type="button"
          aria-expanded={showMap} onClick={() => setShowMap(!showMap)}
          className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${showMap ? 'bg-[#c4a77d] text-[#1a1a1a]' : 'bg-[#2d2a26] text-[#c4a77d] border border-[#4d4a45] hover:border-[#c4a77d]'}`}
        >
          <Map className="w-4 h-4" />
          Wybierz na mapie
        </button>
        {value && (
          <button type="button" aria-label="Wyczyść" onClick={() => { setMapSelection(null); onChange(''); }} className="p-2.5 rounded-xl bg-[#2d2a26] border border-[#4d4a45] hover:border-red-500 transition-colors">
            <X className="w-4 h-4 text-[#6b6560]" />
          </button>
        )}
      </div>

      {/* Selected confirmation */}
      {value && (
        <div className="flex items-center gap-2 text-sm text-[#c4a77d] bg-[#c4a77d]/10 rounded-lg px-3 py-2">
          <Check className="w-4 h-4" />
          <span>Punkt InPost: <strong>{value}</strong>{mapSelection === value && <span className="block">{address}</span>}</span>
        </div>
      )}

      {value && mapSelection !== value && <label className="block text-sm">
        Pełny adres punktu InPost
        <input required maxLength={400} value={address} onChange={event => onChange(value, event.target.value)}
          pattern={String.raw`.*\S.*`} placeholder="Ulica i numer, kod pocztowy, miejscowość"
          className="mt-1 block w-full rounded-lg border p-2" />
      </label>}

      {showMap && !config.data && config.isFetching && <p role="status">Ładowanie mapy InPost…</p>}
      {showMap && !config.data && !config.isFetching && <div role="alert" className="space-y-1 text-sm">
        <p>Nie udało się otworzyć mapy InPost. Możesz wyszukać punkt na stronie InPost i wpisać jego kod oraz adres.</p>
        <button type="button" className="underline" onClick={() => config.refetch()}>Spróbuj ponownie</button>
      </div>}
      {showMap && config.data && <InpostGeowidget token={config.data}
        onSelect={handleSelectFromMap} onClose={() => setShowMap(false)} />}
      <p className="text-xs"><a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noopener noreferrer" className="underline">Znajdź punkt na stronie InPost</a> i wpisz jego kod ręcznie.</p>
    </div>
  );
}