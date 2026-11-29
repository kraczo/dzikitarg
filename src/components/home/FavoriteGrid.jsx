import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Gavel, Heart, Undo2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ItemCard from './ItemCard';
import { Link } from 'react-router-dom';

function FavoriteTile({ item, favorite, auction, count, user, onRemove }) {
  const client = useQueryClient();
  const wrapper = useRef(null);
  const keepFocus = useRef(false);
  const change = useMutation({
    mutationFn: async included => {
      if (included) return base44.entities.Favorite.create({item_id:item.id, user_email:user.email});
      await base44.entities.Favorite.delete(favorite.id);
      return null;
    },
    onSuccess: async record => {
      const key = ['favorites', user.email];
      await client.cancelQueries({queryKey:key, exact:true});
      if (!record) onRemove(item.id);
      client.setQueryData(key, (current = [])=>{
        const others = current.filter(row=>row.item_id!==item.id);
        return record ? [...others, record] : others;
      });
      await Promise.all([
        ['favorites'], ['allFavorites'], ['favorite', item.id], ['inspirationSources', user.id],
      ].map(queryKey=>client.invalidateQueries({queryKey})));
    },
  });

  useLayoutEffect(()=>{
    if (!change.isPending && keepFocus.current) {
      if (document.activeElement === document.body || wrapper.current?.contains(document.activeElement)) {
        wrapper.current?.querySelector('button')?.focus({preventScroll:true});
      }
      keepFocus.current = false;
    }
  }, [change.isPending]);

  function toggle(included) {
    if (change.isPending) return;
    keepFocus.current = wrapper.current?.contains(document.activeElement);
    change.mutate(included);
  }

  return <div ref={wrapper} className={favorite ? undefined : 'removed-work'}>
    {favorite ? <ItemCard item={item} auction={auction} favoritesCount={count} isFavorite
      onFavoriteToggle={toggle} favoritePending={change.isPending}/> : <>
      <h3>{item.title}</h3>
      <p>Usunięto z ulubionych.</p>
      <button type="button" disabled={change.isPending} onClick={()=>toggle(true)} aria-label={'Cofnij usunięcie „' + item.title + '” z ulubionych'}>
        <Undo2 size={16} aria-hidden="true"/> Cofnij
      </button>
    </>}
    {change.isError && <p role="alert">{change.variables ? 'Nie udało się przywrócić pracy.' : 'Nie udało się usunąć pracy.'} Spróbuj ponownie.</p>}
  </div>;
}

export default function FavoriteGrid({tab, user, items, favorites, counts, auctions}) {
  const [removed, setRemoved] = useState(()=>new Set());
  useEffect(()=>{
    setRemoved(previous=>{
      if (!favorites.some(row=>previous.has(row.item_id))) return previous;
      const next = new Set(previous);
      for (const row of favorites) next.delete(row.item_id);
      return next;
    });
  }, [favorites]);

  if (tab !== 'items' && tab !== 'auctions') return null;
  const isAuction = tab === 'auctions';
  const byItem = new Map(favorites.map(row=>[row.item_id,row]));
  const visible = items.filter(item=>(isAuction ? item.type === 'auction' : !item.type || item.type === 'listing')
    && (byItem.has(item.id) || removed.has(item.id)));
  if (!visible.length) {
    const Icon = isAuction ? Gavel : Heart;
    return <div className="text-center py-12"><Icon className="w-16 h-16 text-[#3d3a35] mx-auto mb-4"/>
      <p className="text-[#8b8580]">{isAuction ? 'Brak obserwowanych aukcji' : 'Brak ulubionych przedmiotów'}</p>
      <p className="mt-2 text-sm text-[#8b8580]">{isAuction ? 'Gdy zapiszesz aukcję, znajdziesz ją tutaj.' : 'Zapisz pracę serduszkiem, aby łatwo do niej wrócić.'}</p>
      <Link className="story-action" to="/">Odkryj prace →</Link>
    </div>;
  }
  return <div className="favorite-grid grid grid-cols-2 gap-3">{visible.map(item=>
    <FavoriteTile key={item.id} item={item} favorite={byItem.get(item.id)} auction={auctions[item.id]}
      count={counts[item.id] || 0} user={user} onRemove={id=>setRemoved(previous=>new Set(previous).add(id))}/>
  )}</div>;
}
