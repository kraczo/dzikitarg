import React from 'react';
import { parcelSizes, tariffs } from '../../../server/shipping';


export default function ParcelSizeField({ value, onChange, studio = false }) {
  return <label className="offer-field block">Gabaryt zapakowanego przedmiotu
    <select className="block w-full mt-1 rounded p-2" value={value || ''} onChange={event => onChange(event.target.value || null)}>
      <option value="">{studio ? 'Domyślny gabaryt portalu (B)' : 'Użyj gabarytu pracowni'}</option>
      {parcelSizes.map(size => <option key={size} value={size}>{size === 'pickup_only' ? 'Tylko odbiór osobisty' :
        size + ' · do ' + tariffs[size].dimensions + ' · ' + tariffs[size].kg + ' kg'}</option>)}
    </select>
    <small>Stawki InPost za jedną paczkę. Każda sztuka jest nadawana osobno. XS wymaga aplikacji InPost Mobile. D jest dostępny przez Manager Paczek, z dostawą kurierem.</small>
  </label>;
}
