import { cardImage } from '@/lib/compressImage';
import { soldItemLabel } from '@/lib/saleStatus';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Undo2 } from 'lucide-react';
import { withListMembership } from '@/components/item/InspirationMembership';
import { base44 } from '@/api/base44Client';
import { productPath } from '@/lib/productPath';
import { shippingLabel } from '@/lib/workshop';

function ListCards({ items, remove, restore, busy, removed = [], listName }) {
  const cards = items.map(item=>({item}));
  for (const entry of removed) {
    if (!items.some(item=>item.id===entry.item.id)) cards.splice(entry.position, 0, entry);
  }
  return <div className="inspiration-grid">{cards.map(({item, position}, index)=>
    <article key={item.id} className={position !== undefined ? 'removed-work' : undefined}>
      {position !== undefined ? <>
        <h3>{item.title}</h3>
        <p>Usunięto z listy „{listName}”.</p>
        <button type="button" disabled={busy} onClick={()=>restore(item)} aria-label={'Cofnij usunięcie pracy „' + item.title + '” z listy „' + listName + '”'}>
          <Undo2 size={16} aria-hidden="true"/> Cofnij
        </button>
      </> : <>
        <Link to={productPath(item)}>{item.images?.[0] && <img src={cardImage(item.images[0])} loading="lazy" alt=""/>}
          <h3>{item.title}</h3><p>{Number(item.price).toLocaleString('pl-PL')} zł{item.status==='sold' && ' · ' + soldItemLabel(item)}</p>
          {shippingLabel(item.workshop) && <p className="shipping-label">{shippingLabel(item.workshop)}</p>}
        </Link>{remove && <button type="button" disabled={busy} onClick={()=>remove(item,index)}>Usuń z listy</button>}
      </>}
    </article>
  )}</div>;
}

export function SharedList() {
  const {token} = useParams();
  const list = useQuery({queryKey:['sharedList',token],queryFn:()=>base44.workshop.shared(token),retry:false});
  if (list.isLoading) return <p role="status">Wczytywanie listy…</p>;
  if (list.isError) return <p>{list.error.status===404 ? 'Ta lista nie jest udostępniona.' : 'Nie udało się wczytać listy.'}</p>;
  return <main className="inspirations"><h1>{list.data.name}</h1>{list.data.items.length ? <ListCards items={list.data.items}/> : <p>Na tej liście nie ma jeszcze prac.</p>}</main>;
}

export default function InspirationLists({ user }) {
  const client = useQueryClient();
  const key = ['inspirationLists',user.id];
  const [selected,setSelected] = useState('');
  const [name,setName] = useState('');
  const [itemId,pick] = useState('');
  const [removed,setRemoved] = useState([]);
  const [notice,setNotice] = useState(null);
  const [copied,markCopied] = useState(false);
  const lists = useQuery({queryKey:key,queryFn:base44.workshop.lists});
  const list = lists.data?.find(l=>l.id===selected) || lists.data?.[0];
  const saved = useQuery({queryKey:['inspirationSources',user.id],queryFn:base44.workshop.saved});
  const candidates = saved.data?.filter(i=>!list?.items.some(j=>j.id===i.id)) || [];
  const candidate = candidates.find(item=>item.id===itemId);
  const update = useMutation({mutationFn:action=>action(),onSuccess:()=>client.invalidateQueries({queryKey:key})});
  const busy = update.isPending;
  const removedHere = removed.filter(entry=>entry.listId===list?.id).sort((a,b)=>a.position-b.position);
  function changeMembership(item, included, position) {
    const {id, name:listName, shareToken} = list;
    setNotice(null);
    update.mutate(async()=>{
      await base44.workshop.include(id,item.id,included);
      if (included) pick(current=>current===item.id ? '' : current);
      await client.cancelQueries({queryKey:key,exact:true});
      client.setQueryData(key, current=>withListMembership(current,id,item,included));
      setRemoved(previous=>{
        const remaining = previous.filter(entry=>entry.listId!==id || entry.item.id!==item.id);
        return included ? remaining : [...remaining, {listId:id, item, position}];
      });
      if (!included || removedHere.some(entry=>entry.item.id===item.id)) {
        setNotice({listId:id, text:included ? 'Przywrócono „' + item.title + '” na listę „' + listName + '”.'
          : 'Usunięto „' + item.title + '” z listy „' + listName + '”.'});
      }
      if (shareToken) void client.invalidateQueries({queryKey:['sharedList',shareToken]});
    });
  }
  const url = list?.shareToken ? window.location.origin + '/inspiracje/' + list.shareToken + '/' : '';
  return <section className="inspirations">
    <h2>Listy inspiracji</h2>
    <form onSubmit={e=>{e.preventDefault(); if(name.trim() && !busy) update.mutate(async()=>{const l=await base44.workshop.createList(name.trim());setName('');setSelected(l.id);pick('');markCopied(false);});}}>
      <label>Nazwa nowej listy<input required maxLength="80" placeholder="np. Do nowego mieszkania" value={name} onChange={e=>setName(e.target.value)}/></label>
      <button disabled={busy || !name.trim()}>Utwórz listę</button>
    </form>
    {lists.isLoading && <p role="status">Wczytywanie list…</p>}
    {lists.isError && <p role="alert">Nie udało się pobrać list. <button onClick={()=>lists.refetch()}>Ponów</button></p>}
    {list && <>
      <label>Moje listy<select value={list.id} onChange={e=>{setSelected(e.target.value);pick('');markCopied(false);}}>
        {lists.data.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      {candidates.length>0 ? <div className="list-controls"><label>Dodaj z ulubionych<select value={itemId} onChange={e=>pick(e.target.value)}>
        <option value="">Wybierz pracę</option>{candidates.map(i=><option value={i.id} key={i.id}>{i.title}</option>)}</select></label>
        <button disabled={!candidate || busy} onClick={()=>changeMembership(candidate,true)}>Dodaj do listy</button>
      </div> : <p>{saved.isLoading ? 'Wczytywanie ulubionych…' : saved.isError ? 'Nie udało się wczytać ulubionych.' : 'Pracę możesz też zapisać bezpośrednio z jej karty przyciskiem „Dodaj do listy”.'}</p>}
      <ListCards items={list.items} listName={list.name} busy={busy} removed={removedHere}
        remove={(item,position)=>changeMembership(item,false,position)} restore={item=>changeMembership(item,true)}/>
      <p role="status" className="list-membership-notice">{notice?.listId===list.id && notice.text}</p>
      {url ? <div className="list-controls"><label>Publiczny link do listy<input readOnly value={url} onFocus={e=>e.target.select()}/></label>
        <button onClick={async()=>{try {await navigator.clipboard.writeText(url);markCopied(true);} catch {document.querySelector('.list-controls input[readonly]')?.focus();}}}>{copied?'Skopiowano':'Kopiuj link'}</button>
        <button disabled={busy} onClick={()=>update.mutate(()=>base44.workshop.share(list.id,false))}>Wyłącz link</button></div> :
        <button disabled={busy} onClick={()=>{markCopied(false);update.mutate(()=>base44.workshop.share(list.id,true));}}>Udostępnij listę linkiem</button>}
    </>}
    {update.isError && <p role="alert">Nie udało się zapisać zmiany. Spróbuj ponownie.</p>}
  </section>;
}
