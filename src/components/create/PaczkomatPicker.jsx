import React, { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import InpostGeowidget from './InpostGeowidget';
import { Check, X, Map, Loader2 } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { base44 } from '@/api/base44Client';


const redIcon = new L.DivIcon({
  className: '',
  html: `<div style="background:#c23a3a;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:22px;height:22px;box-shadow:0 2px 6px rgba(0,0,0,0.5);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 22],
  popupAnchor: [0, -24],
});

const selectedIcon = new L.DivIcon({
  className: '',
  html: `<div style="background:#c4a77d;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:28px;height:28px;box-shadow:0 2px 10px rgba(196,167,125,0.8);"></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -30],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => { map.setView([lat, lng], 14); }, [lat, lng]);
  return null;
}

export default function PaczkomatPicker({ value, onChange, userCity, id }) {
  const [showMap, setShowMap] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const config = useQuery({
    queryKey: ['inpostGeowidget'],
    queryFn: async () => {
      const response = await fetch('/api/inpost/geowidget', { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error('inpost_config_unavailable');
      return response.json();
    },
    enabled: showMap,
    staleTime: 60_000,
    retry: false,
  });
  const useLocalMap = showMap && config.isFetched && !config.data?.publicToken;
  const [points, setPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pointsError, setPointsError] = useState(false);
  const [map, setMap] = useState(null);
  const [center, setCenter] = useState({ lat: 52.237, lng: 21.017 });

  // Set center from userCity
  useEffect(() => {
    if (!userCity) return;
    import('@/lib/cityCoords').then(({ CITY_COORDS }) => {
      const coords = CITY_COORDS[userCity];
      if (coords) setCenter(coords);
    });
  }, [userCity]);

  // Load points via backend (Overpass/OSM)
  useEffect(() => {
    if (!useLocalMap) return;
    let active = true;
    setLoading(true);
    setPointsError(false);
    setPoints([]);
    base44.functions.invoke('getInpostPoints', { lat: center.lat, lng: center.lng })
      .then(res => { if (active) setPoints(res.data?.items || []); })
      .catch(() => { if (active) setPointsError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [useLocalMap, center]);

  const handleSelectFromMap = useCallback(point => {
    const address = typeof point.address === 'string' ? point.address : [point.address?.line1, point.address?.line2].filter(Boolean).join(', ');
    setSelectedPoint({ name: point.name, address });
    onChange(point.name);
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
          onChange={e => { setSelectedPoint(null); onChange(e.target.value.trim().toUpperCase()); }}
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
          <button type="button" aria-label="Wyczyść" onClick={() => onChange('')} className="p-2.5 rounded-xl bg-[#2d2a26] border border-[#4d4a45] hover:border-red-500 transition-colors">
            <X className="w-4 h-4 text-[#6b6560]" />
          </button>
        )}
      </div>

      {/* Selected confirmation */}
      {value && (
        <div className="flex items-center gap-2 text-sm text-[#c4a77d] bg-[#c4a77d]/10 rounded-lg px-3 py-2">
          <Check className="w-4 h-4" />
          <span>Punkt InPost: <strong>{value}</strong>{selectedPoint?.name === value && selectedPoint.address && <span className="block">{selectedPoint.address}</span>}</span>
        </div>
      )}

      {showMap && !config.isFetched && <p role="status">Ładowanie mapy InPost…</p>}
      {showMap && config.data?.publicToken && <InpostGeowidget token={config.data.publicToken}
        onSelect={handleSelectFromMap} onClose={() => setShowMap(false)} />}
      {useLocalMap && (
        <div className="rounded-xl overflow-hidden border border-[#3d3a35]">
          <div className="bg-[#2d2a26] px-3 py-2 flex items-center justify-between">
            <span className="text-[#f5f0e8] text-xs flex items-center gap-1.5">
              {loading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Ładowanie paczkomatów...</>
                : pointsError ? 'Nie udało się pobrać punktów.' : `${points.length} paczkomatów — kliknij marker aby wybrać`
              }
            </span>
            <button type="button" aria-label="Zamknij" onClick={() => setShowMap(false)}>
              <X className="w-4 h-4 text-[#6b6560]" />
            </button>
          </div>

          <button type="button" className="w-full py-2 text-sm underline" disabled={!map || loading}
            onClick={() => { const {lat, lng} = map.getCenter(); setCenter({lat, lng}); }}>
            Szukaj w tym obszarze
          </button>
          <div style={{ height: '350px' }}>
            <MapContainer ref={setMap} center={[center.lat, center.lng]} zoom={14} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' />
              <RecenterMap lat={center.lat} lng={center.lng} />
              {points.map(point => {
                const lat = point.lat ?? point.location?.latitude;
                const lng = point.lng ?? point.location?.longitude;
                if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
                return (
                  <Marker
                    key={point.id ?? point.name}
                    position={[lat, lng]}
                    icon={value === point.name ? selectedIcon : redIcon}
                  >
                    <Popup>
                      <div style={{ minWidth: '160px' }}>
                        <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#c23a3a', marginBottom: '4px' }}>{point.name}</div>
                        {point.operator && <div>{point.operator}</div>}
                        {typeof point.address === 'string' && <div>{point.address}</div>}
                        {typeof point.address === 'string' && <div>{point.address}</div>}
                        {point.address?.line1 && <div style={{ fontSize: '12px', color: '#333' }}>{point.address.line1}</div>}
                        {point.address?.line2 && <div style={{ fontSize: '11px', color: '#666', marginBottom: '6px' }}>{point.address.line2}</div>}
                        <button
                          type="button" onClick={() => handleSelectFromMap(point)}
                          style={{ width: '100%', background: '#c23a3a', color: '#fff', border: 'none', borderRadius: '6px', padding: '7px 0', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginTop: '6px' }}
                        >
                          ✓ Wybierz ten paczkomat
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>

          {points.length === 0 && !loading && (
            <div className="bg-[#2d2a26] px-4 py-3 text-center">
              <p className="text-[#8b8580] text-xs">{pointsError ? 'Wpisz numer paczkomatu ręcznie lub spróbuj ponownie.' : 'Brak paczkomatów w okolicy. Spróbuj wpisać numer ręcznie.'}</p>
            </div>
          )}
        </div>
      )}
      <p className="text-xs"><a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noopener noreferrer" className="underline">Znajdź punkt na stronie InPost</a> i wpisz jego kod ręcznie.</p>
    </div>
  );
}