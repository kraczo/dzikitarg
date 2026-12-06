import React from 'react';
import { MapPin, X } from 'lucide-react';
import AddressSuggestionInput from '@/components/AddressSuggestionInput';

export default function CitySearch({value, onChange}) {
  return <div className="relative">
    <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 top-2.5 z-10 h-4 w-4 text-[#6b6560]"/>
    <AddressSuggestionInput id="listing-city" value={value || ''} maxLength={120}
      placeholder="Wpisz miasto lub miejscowość..." className="bg-[#2d2a26] border-none text-[#f5f0e8] pl-10 pr-9"
      onChange={event => onChange(event.target.value, '', false)}
      onPick={option => onChange(option.city, option.province, option.urban === '1')}/>
    {value && <button type="button" aria-label="Wyczyść miejscowość" onClick={() => onChange('', '', false)}
      className="absolute right-3 top-2.5"><X className="h-4 w-4 text-[#6b6560]"/></button>}
  </div>;
}
