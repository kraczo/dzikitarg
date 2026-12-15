import React, { useState } from 'react';
import Watch from '@/components/profile/Watch';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Heart, Gavel, Users, Star, Clock } from 'lucide-react';
import InspirationLists from '@/components/storefront/InspirationLists';
import { prototypeSite } from '@/lib/productPath';
import FavoriteGrid from '../components/home/FavoriteGrid';
import ItemCard from '../components/home/ItemCard';
import { Link } from 'react-router-dom';
import FollowedPeople from '../components/home/FollowedPeople';

const TABS = [
  { id: 'items', label: 'Ulubione', icon: Heart },
  { id: 'auctions', label: 'Aukcje', icon: Gavel },
  { id: 'people', label: 'Osoby', icon: Users },
  { id: 'recent', label: 'Ostatnio', icon: Clock },
];

export default function Favorites() {
  const [tab, setTab] = useState('items');

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null)
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites', user?.email],
    queryFn: () => base44.entities.Favorite.filter({ user_email: user.email }),
    enabled: !!user
  });

  const { data: allItems = [] } = useQuery({
    queryKey: ['allItemsForFavs'],
    queryFn: () => base44.entities.Item.list('-created_date', 1000),
    enabled: !!user
  });

  const { data: allFavorites = [] } = useQuery({
    queryKey: ['allFavorites'],
    queryFn: () => base44.entities.Favorite.list('-created_date', 1000),
    staleTime: 60_000,
  });

  const favoritesCountMap = allFavorites.reduce((acc, f) => { acc[f.item_id] = (acc[f.item_id] || 0) + (f.count ?? 1); return acc; }, {});

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => base44.entities.Auction.list(),
    enabled: !!user
  });

  // Recently viewed from localStorage
  let recentlyViewedIds = [];
  try {
    const value = JSON.parse(localStorage.getItem('recently_viewed') || '[]');
    if (Array.isArray(value)) recentlyViewedIds = value;
  } catch { /* A broken browser preference should not hide saved work. */ }
  const recentlyViewedItems = recentlyViewedIds
    .map(id => allItems.find(i => i.id === id))
    .filter(Boolean);

  const favItemIds = favorites.map(f => f.item_id);
  const auctionMap = auctions.reduce((acc, a) => { acc[a.item_id] = a; return acc; }, {});

  if (!user) {
    if (prototypeSite) return <div className="page-notice"><Heart aria-hidden="true"/><h1>Ulubione</h1><p>Zaloguj się, aby zobaczyć zapisane oferty i twórców.</p><Link className="story-action" to="/login?returnTo=%2FFavorites">Zaloguj się</Link></div>;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <Heart className="w-16 h-16 text-[#3d3a35] mb-4" />
        <p className="text-[#8b8580] mb-2">Zaloguj się, aby zobaczyć ulubione</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-4">
        <h1 className="text-xl font-bold text-[#f5f0e8] mb-3">Ulubione</h1>
        <div className="flex flex-wrap gap-1">
          {(prototypeSite ? [...TABS, {id:'lists',label:'Listy inspiracji',icon:Star}] : TABS).map(t => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  tab === t.id ? 'bg-[#c4a77d] text-[#1a1a1a]' : 'bg-[#2d2a26] text-[#8b8580]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="px-4 py-4">
        {prototypeSite && <Watch user={user} items={allItems} ids={favItemIds}/>}
        {prototypeSite && tab === 'lists' && <InspirationLists key={user.id} user={user}/>}
        <FavoriteGrid key={'favorites-' + user.id} tab={tab} user={user} items={allItems} favorites={favorites}
          counts={favoritesCountMap} auctions={auctionMap}/>

        {/* Ostatnio przeglądane */}
        {tab === 'recent' && (
          recentlyViewedItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {recentlyViewedItems.map(item => (
                <ItemCard key={item.id} item={item} isFavorite={favItemIds.includes(item.id)} favoritesCount={favoritesCountMap[item.id] || 0} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-16 h-16 text-[#3d3a35] mx-auto mb-4" />
              <p className="text-[#8b8580]">Brak ostatnio przeglądanych</p>
            </div>
          )
        )}

        <FollowedPeople key={'people-' + user.id} user={user} visible={tab === 'people'}/>
      </main>
    </div>
  );
}
