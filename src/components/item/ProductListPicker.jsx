import React, { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookmarkCheck, BookmarkPlus, Check, Plus, Undo2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import { productPath } from '@/lib/productPath';

import { inspirationListsQuery, useMembershipCount, withListMembership } from './InspirationMembership';

function ListChoices({item, user, open, trigger}) {
  const client = useQueryClient();
  const query = inspirationListsQuery(user.id);
  const [removed, setRemoved] = useState([]);
  const lists = useQuery({...query, enabled:open || removed.length > 0});
  const undoArea = useRef(null);
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const request = useRef(null);
  const save = useMutation({
    mutationFn: async ({list, included, title}) => {
      if (list) {
        await base44.workshop.include(list.id, item.id, included);
        return list.id;
      }
      if (request.current?.title !== title) request.current = {title, id:crypto.randomUUID()};
      const created = await base44.workshop.createList(title, {itemId:item.id, requestId:request.current.id});
      return created.id;
    },
    onSuccess: async (id, {list, included, title, undo}) => {
      if (!list) { setName(''); request.current = null; }
      await client.cancelQueries({queryKey:query.queryKey, exact:true});
      if (undo && undoArea.current?.contains(document.activeElement)) {
        trigger.current?.focus({preventScroll:true});
      }
      setRemoved(previous => {
        if (included) return previous.filter(listId=>listId!==id);
        return previous.includes(id) ? previous : [...previous, id];
      });
      client.setQueryData(query.queryKey, current => {
        if (!current) return current;
        if (!current.some(entry=>entry.id===id)) {
          return list ? current : [...current, {id, name:title, shareToken:null, items:[item]}];
        }
        return withListMembership(current, id, item, included);
      });
      setNotice((undo ? 'Przywrócono na listę „' : included ? 'Zapisano na liście „' : 'Usunięto z listy „') + (list?.name ?? title) + '”.');
      if (list?.shareToken) void client.invalidateQueries({queryKey:['sharedList',list.shareToken]});
      return client.invalidateQueries({queryKey:query.queryKey, exact:true});
    },
    onError: () => client.invalidateQueries({queryKey:query.queryKey, exact:true}),
    onMutate: () => setNotice(''),
  });

  const targets = (lists.data ?? []).filter(list=>removed.includes(list.id) && !list.items.some(entry=>entry.id===item.id));
  function restore(list) {
    save.mutate({list, included:true, undo:true});
  }

  return <>
    {!open && <div className="product-list-undo" ref={undoArea}>
      {targets.map(list=><div className="undo-row" key={list.id}>
        <span>Usunięto z listy „{list.name}”.</span>
        <button type="button" disabled={save.isPending} aria-label={'Cofnij usunięcie z listy „' + list.name + '”'} onClick={()=>restore(list)}>
          <Undo2 size={15} aria-hidden="true"/> Cofnij
        </button>
      </div>)}
      {save.variables?.undo && notice && <p role="status">{notice}</p>}
      {save.isError && <p role="alert">Nie udało się zmienić listy. Spróbuj ponownie.</p>}
    </div>}
    <DialogContent data-workshop-modal className="product-dialog product-list-dialog">
      <DialogTitle>Listy inspiracji</DialogTitle>
      <DialogDescription>{item.title}</DialogDescription>
      {!lists.data ? (lists.isError
        ? <p role="alert">Nie udało się wczytać list. <button onClick={()=>lists.refetch()}>Spróbuj ponownie</button></p>
        : <p role="status">Wczytywanie list…</p>) : <>
        {lists.data.length > 0 && <ul className="product-list-options" aria-label="Twoje listy inspiracji">
          {lists.data.map(list=>{
            const included = list.items.some(entry=>entry.id===item.id);
            const canUndo = !included && removed.includes(list.id);
            const action = canUndo ? 'Cofnij usunięcie z listy „' : included ? 'Usuń z listy „' : 'Dodaj do listy „';
            return <li key={list.id}><button type="button" disabled={save.isPending} aria-label={action + list.name + '”'} onClick={()=>canUndo ? restore(list) : save.mutate({list, included:!included})}>
              <span className="list-name">{included && <Check size={16} aria-hidden="true"/>}{list.name}</span>
              <span className="list-action">{canUndo ? <><Undo2 size={15} aria-hidden="true"/> Cofnij</> : included ? 'Usuń' : <><Plus size={15} aria-hidden="true"/> Dodaj</>}</span>
            </button></li>;
          })}
        </ul>}
        <form className="product-list-new" onSubmit={e=>{e.preventDefault(); if (name.trim() && !save.isPending) save.mutate({title:name.trim(), included:true});}}>
          <label htmlFor="new-inspiration-list">Nazwa nowej listy</label>
          <input id="new-inspiration-list" placeholder="np. Prezenty dla bliskich" value={name} maxLength={80} required disabled={save.isPending} onChange={e=>setName(e.target.value)}/>
          <button type="submit" disabled={save.isPending || !name.trim()}>Utwórz listę i dodaj pracę</button>
        </form>
        {notice && <p role="status">{notice}</p>}
        {save.isError && <p role="alert">Nie udało się zmienić listy. Spróbuj ponownie.</p>}
      </>}
    </DialogContent>
  </>;
}

export function ListableTile({item, user, children}) {
  return <article className="listable-tile">{children}<ProductListPicker item={item} user={user} tile/></article>;
}

export default function ProductListPicker({item,user,tile=false}) {
  const location = useLocation();
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [visited, setVisited] = useState(false);
  const count = useMembershipCount(item.id);
  const saved = count > 0;
  const label = saved ? (count === 1 ? 'Na 1 liście' : 'Na ' + count + ' listach')
    : (user && count === undefined ? 'Listy inspiracji' : 'Dodaj do listy');
  const Icon = saved ? BookmarkCheck : BookmarkPlus;
  const returnTo = tile ? location.pathname + location.search + location.hash : productPath(item);
  return <Dialog open={open} onOpenChange={next=>{
    setOpen(next);
    if (next) setVisited(true);
  }}>
    <DialogTrigger asChild><button ref={trigger} type="button" className="product-list-trigger" data-saved={saved || undefined} aria-label={tile ? label + ' · ' + item.title : undefined}><Icon size={17} aria-hidden="true"/>{label}</button></DialogTrigger>
    {user ? visited && <ListChoices key={JSON.stringify([user.id,item.id])} item={item} user={user} open={open} trigger={trigger}/> :
      <DialogContent data-workshop-modal className="product-dialog product-list-dialog">
        <DialogTitle>Listy inspiracji</DialogTitle>
        <DialogDescription>{item.title}</DialogDescription>
        <Link className="product-list-login" to={'/login?returnTo=' + encodeURIComponent(returnTo)}>Zaloguj się, aby wybrać listę</Link>
      </DialogContent>}
  </Dialog>;
}
