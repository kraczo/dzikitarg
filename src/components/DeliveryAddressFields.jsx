import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AddressSuggestionInput from './AddressSuggestionInput';
import { provinces } from '@/lib/addressSuggestions';

const inputStyle = 'mt-1 bg-[#2d2a26] border-none text-[#f5f0e8]';

export default function DeliveryAddressFields({data, update, checkout = false}) {
  const [locality, setLocality] = useState(null);
  const required = checkout ? ' *' : '';
  const constraints = checkout ? {required:true, pattern:String.raw`.*\S.*`} : {};
  const change = fields => update(previous => ({...previous, ...fields}));
  function pickCity(option) {
    setLocality(option);
    change({city:option.city, ...(!checkout && {province:option.province})});
  }
  function editCity(event) {
    setLocality(null);
    change({city:event.target.value, ...(!checkout && {province:''})});
  }
  return <>
    <div>
      <Label htmlFor="city" className="text-[#8b8580]">Miejscowość{required}</Label>
      <AddressSuggestionInput id="city" value={data.city} autoComplete="address-level2" maxLength={120} {...constraints}
        onChange={editCity} onPick={pickCity} placeholder="np. Warszawa" className={inputStyle}/>
    </div>
    {!checkout && <div>
      <Label htmlFor="province" className="text-[#8b8580]">Województwo</Label>
      <select id="province" value={data.province} autoComplete="address-level1"
        className={'block w-full rounded-md p-2 ' + inputStyle}
        onChange={event => { setLocality(null); change({province:event.target.value}); }}>
        <option value="">Wybierz województwo</option>
        {provinces.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
    </div>}
    <StreetAddressFields data={data} change={change} checkout={checkout}
      localityId={locality?.city === data.city ? locality.id : ''}/>
  </>;
}

export function StreetAddressFields({data, change, localityId, checkout = false}) {
  const postalKey = checkout ? 'postal' : 'postal_code';
  const required = checkout ? ' *' : '';
  const constraints = checkout ? {required:true, pattern:String.raw`.*\S.*`} : {};
  return <>
    <div>
      <Label htmlFor="address" className="text-[#8b8580]">Ulica i numer{required}</Label>
      <AddressSuggestionInput mode="address" id="address" value={data.address} autoComplete="street-address"
        city={data.city} province={data.province} localityId={localityId} {...constraints} maxLength={300}
        onChange={event => change({address:event.target.value})}
        onPick={option => change({address:option.address, ...(!checkout && {province:option.province}),
          ...(option.postal && {[postalKey]:option.postal})})}
        placeholder="ul. Przykładowa 123/4" className={inputStyle}/>
    </div>
    <div>
      <Label htmlFor="postal" className="text-[#8b8580]">Kod pocztowy{required}</Label>
      <Input id="postal" value={data[postalKey]} autoComplete="postal-code" maxLength={30} {...constraints}
        onChange={event => change({[postalKey]:event.target.value})} placeholder="00-000" className={inputStyle}/>
    </div>
  </>;
}
