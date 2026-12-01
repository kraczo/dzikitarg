import ParcelSizeField from './ParcelSizeField';
import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { emptyWorkshop, leadTimes } from '@/lib/workshop';

export default function FulfillmentFields({ value = emptyWorkshop, change, account }) {
  const client = useQueryClient();
  const [name, setName] = useState('');
  const [selected, select] = useState('');
  const key = ['offerTemplates', account];
  const templates = useQuery({queryKey:key, queryFn:base44.workshop.templates, enabled:!!account});
  const chosen = templates.data?.find(t=>t.id===selected);
  const save = useMutation({
    mutationFn: async () => {
      const {mode,time,care,packing} = value;
      return base44.workshop.saveTemplate(name.trim(), {mode,time,care,packing});
    },
    onSuccess: async result => { await client.invalidateQueries({queryKey:key}); select(result.id); setName(''); },
  });
  const remove = useMutation({mutationFn:base44.workshop.removeTemplate, onSuccess:async () => {
    select(''); await client.invalidateQueries({queryKey:key});
  }});
  const set = (field, v) => change({...value,[field]:v});
  return <section>
    <h2>Realizacja i pielęgnacja</h2>
    <ParcelSizeField value={value.shipping_size} onChange={v=>set('shipping_size',v)}/>
    <div className="offer-pair">
      <label className="offer-field">Realizacja<select value={value.mode} onChange={e=>change({...value,mode:e.target.value,time:e.target.value ? value.time || '2d' : ''})}>
        <option value="">Nie podaję terminu</option><option value="ready">Gotowe do wysyłki</option><option value="made">Na zamówienie</option>
      </select></label>
      {value.mode && <label className="offer-field">{value.mode==='ready'?'Czas do wysyłki':'Czas wykonania'}<select value={value.time} onChange={e=>set('time',e.target.value)}>
        {Object.entries(leadTimes).map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select></label>}
    </div>
    <label className="offer-field">Pielęgnacja<textarea rows="2" maxLength="2000" value={value.care} onChange={e=>set('care',e.target.value)}/></label>
    <label className="offer-field">Pakowanie<textarea rows="2" maxLength="2000" value={value.packing} onChange={e=>set('packing',e.target.value)}/></label>
    <label className="offer-check"><input type="checkbox" checked={value.repeat} onChange={e=>set('repeat',e.target.checked)}/>Po sprzedaży przyjmuję zapytania o podobną pracę</label>
    <details className="offer-extra template-fields"><summary>Moje szablony</summary>
      <p className="offer-note">Szablon obejmuje realizację, pielęgnację i pakowanie.</p>
      {templates.isError && <p role="alert">Nie udało się pobrać szablonów. <button type="button" onClick={()=>templates.refetch()}>Ponów</button></p>}
      {!!templates.data?.length && <><label className="offer-field">Zapisane szablony<select value={selected} onChange={e=>select(e.target.value)}><option value="">Wybierz szablon</option>{templates.data.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        {chosen && <div className="offer-actions"><button type="button" onClick={()=>change({...value,...chosen.values})}>Zastosuj szablon</button>
          <button type="button" disabled={remove.isPending} onClick={()=>remove.mutate(chosen.id)}>Usuń szablon</button></div>}</>}
      <label className="offer-field">Nazwa szablonu<input maxLength="80" value={name} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault();}} onChange={e=>setName(e.target.value)}/></label>
      <button type="button" disabled={!name.trim() || save.isPending} onClick={()=>save.mutate()}>{templates.data?.some(t=>t.name===name.trim())?'Aktualizuj szablon':'Zapisz szablon'}</button>
      {save.isSuccess && <p role="status">Szablon zapisany.</p>}
      {(save.isError || remove.isError) && <p role="alert">Nie udało się zapisać zmiany szablonu.</p>}
    </details>
  </section>;
}
