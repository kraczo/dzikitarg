import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const sellerIcon = new L.DivIcon({
  className: '',
  html: `<div style="background:#c4a77d;border:3px solid #fff;border-radius:50%;width:18px;height:18px;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const userIcon = new L.DivIcon({
  className: '',
  html: `<div style="background:#c23a3a;border:3px solid #fff;border-radius:50%;width:18px;height:18px;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

// Forces Leaflet to recompute its container size after mount — fixes gray/blank tiles
function MapResizer() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 100);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

export default function LocationMap({ item, user }) {
  const [userCoords, setUserCoords] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  const hasItemLocation = item?.lat && item?.lng;

  useEffect(() => {
    if (!user) return;
    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLoadingLocation(false);
      },
      () => setLoadingLocation(false),
      { timeout: 8000 }
    );
  }, [user]);

  if (!hasItemLocation && !item?.city) return null;

  // Fallback center if no lat/lng — use a rough polish center
  const center = hasItemLocation
    ? [item.lat, item.lng]
    : [52.237, 21.017];

  return (
    <div className="rounded-xl overflow-hidden border border-[#3d3a35]">
      <div className="bg-[#2d2a26] px-4 py-3 flex items-center gap-2">
        <MapPin className="w-4 h-4 text-[#c4a77d]" />
        <span className="text-[#f5f0e8] text-sm font-medium">Lokalizacja ogłoszenia</span>
        {(item?.city || item?.province) && (
          <span className="text-[#8b8580] text-xs ml-auto">
            {[item.city, item.province].filter(Boolean).join(', ')}
          </span>
        )}
      </div>

      {hasItemLocation ? (
        <div style={{ height: '220px' }}>
          <MapContainer
            center={center}
            zoom={11}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
            scrollWheelZoom={false}
          >
            <MapResizer />
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution=""
            />
            {/* Seller location - approximate circle */}
            <Circle
              center={[item.lat, item.lng]}
              radius={3000}
              pathOptions={{ color: '#c4a77d', fillColor: '#c4a77d', fillOpacity: 0.15, weight: 2 }}
            />
            <Marker position={[item.lat, item.lng]} icon={sellerIcon}>
              <Popup>
                <div style={{ fontSize: '13px', color: '#333' }}>
                  <strong>Sprzedający</strong><br />
                  {[item.city, item.province].filter(Boolean).join(', ')}
                </div>
              </Popup>
            </Marker>

            {/* User location */}
            {userCoords && (
              <Marker position={[userCoords.lat, userCoords.lng]} icon={userIcon}>
                <Popup>
                  <div style={{ fontSize: '13px', color: '#333' }}>
                    <strong>Twoja lokalizacja</strong>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      ) : (
        <div className="bg-[#1a1a1a] px-4 py-4 text-center">
          <p className="text-[#8b8580] text-sm">
            Dokładna lokalizacja niedostępna – ogłoszenie pochodzi z:{' '}
            <span className="text-[#c4a77d]">{[item.city, item.province].filter(Boolean).join(', ')}</span>
          </p>
        </div>
      )}

      {/* Legend */}
      <div className="bg-[#2d2a26] px-4 py-2 flex items-center gap-4 text-xs text-[#8b8580]">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#c4a77d] border border-white" />
          <span>Sprzedający (przybliżona lokalizacja)</span>
        </div>
        {user && (
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-[#c23a3a] border border-white" />
            <span>Ty</span>
          </div>
        )}
        {user && loadingLocation && (
          <span className="text-[#6b6560]">Pobieranie lokalizacji…</span>
        )}
      </div>
    </div>
  );
}