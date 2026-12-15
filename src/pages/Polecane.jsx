import { listingCategories, matchesListingCategory } from '../../server/listingCategories';
import BrandLogo from '@/components/BrandLogo';
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { ArrowLeft } from 'lucide-react';
import ItemCard from '../components/home/ItemCard';
import { prototypeSite } from '@/lib/productPath';
import SiteFooter from '../components/home/SiteFooter';
import { useSeoMeta } from '../lib/useSeoMeta';

const BANNER_IMAGE = '/brand/polecane.png';

export default function Polecane() {
  const navigate = useNavigate();
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const category = listingCategories.find(option => option.id === categoryId);
  const [shuffleSeed] = useState(() => Math.random());

  useSeoMeta({
    title: 'Polecane',
    description: 'Wyjątkowe rękodzieło od prawdziwych twórców. Polecane produkty na dzikitarg.pl.',
    canonicalPath: '/Polecane',
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['items'],
    queryFn: () => base44.entities.Item.list('-created_date', 200),
    staleTime: 60_000,
  });

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => base44.entities.Auction.list('-created_date', 100),
    staleTime: 60_000,
  });

  const { data: allFavorites = [] } = useQuery({
    queryKey: ['allFavorites'],
    queryFn: () => base44.entities.Favorite.list('-created_date', 1000),
    staleTime: 60_000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users-map'],
    queryFn: () => base44.entities.User.list().catch(() => []),
    staleTime: 120_000,
  });

  const creatorMap = useMemo(() => {
    const map = {};
    users.forEach(u => {
      map[u.id] = {
        name: u.display_name || u.full_name || (u.email ? u.email.split('@')[0] : ''),
        avatar: u.avatar_url || null,
      };
    });
    return map;
  }, [users]);

  const favoritesCountMap = useMemo(() =>
    allFavorites.reduce((acc, f) => {
      acc[f.item_id] = (acc[f.item_id] || 0) + (f.count ?? 1);
      return acc;
    }, {}),
    [allFavorites]
  );

  const auctionMap = useMemo(() => auctions.reduce((acc, a) => {
    acc[a.item_id] = a;
    return acc;
  }, {}), [auctions]);

  const seededShuffle = (arr, seed) => {
    const a = [...arr];
    let s = seed;
    for (let i = a.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const promotedItems = useMemo(() => {
    const promoted = items.filter(i => (i.type === 'listing' || !i.type) && i.promoted && i.status === 'available');
    const regular = items.filter(i => (i.type === 'listing' || !i.type) && !i.promoted && i.status === 'available');
    return [...seededShuffle(promoted, shuffleSeed * 1000), ...seededShuffle(regular, shuffleSeed * 500)];
  }, [items, shuffleSeed]);

  const visibleItems = category ? promotedItems.filter(item => matchesListingCategory(item, category.id, subcategoryId)) : promotedItems;

  return (
    <div className="min-h-screen bg-[#1a1512] text-white">
      {/* Top bar */}
      {!prototypeSite && <div className="sticky top-0 z-40 bg-[#1a1512]/90 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Wróć
          </button>
          <BrandLogo className="invert" />
        </div>
      </div>

      }
      {prototypeSite ? <section className="story-cover featured-cover">
        <div className="story-lead"><small>Polecane</small>
          <h1>Michał<br/><em>Różański</em></h1>
          <div className="featured-links"><Link className="story-action" to="/SellerProfile?email=rouzez81@gmail.com&tab=portfolio">Pracownia twórcy ↗</Link>
            <Link to="/SellerProfile?email=rouzez81@gmail.com&tab=listings">Zobacz oferty →</Link></div>
        </div><img src="/brand/pracownie/swiatlo.webp" alt="Zapalona lampa w drewnianej oprawie"/>
      </section> : <>
      {/* Hero banner — plakat zawiera już własny tekst */}
      <section className="relative w-full">
        <img
          src={BANNER_IMAGE}
          alt="Polecane — dzikitarg.pl"
          className="w-full h-auto block"
        />
      </section>

      {/* CTA do wizytówki / ogłoszeń sprzedawcy */}
      <section className="max-w-5xl mx-auto px-4 py-6 flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => navigate('/SellerProfile?email=rouzez81@gmail.com&tab=portfolio')}
          className="px-6 py-3 rounded-full bg-[#c4a77d] text-[#1a1a1a] font-semibold text-sm hover:bg-[#d4b88d] transition-colors"
        >
          Moja wizytówka
        </button>
        <button
          onClick={() => navigate('/SellerProfile?email=rouzez81@gmail.com&tab=listings')}
          className="px-6 py-3 rounded-full border border-[#c4a77d]/50 text-[#c4a77d] font-semibold text-sm hover:bg-[#c4a77d]/10 transition-colors"
        >
          Moje ogłoszenia
        </button>
      </section>

      </>}

      {/* Promoted products */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="font-serif text-2xl md:text-3xl font-bold text-center mb-8">Polecane produkty</h2>
        <div className="mb-6 flex flex-wrap justify-center gap-4">
          <label className="grid gap-1 text-sm">Kategoria
            <select className="rounded border bg-background px-3 py-2 text-foreground" value={categoryId}
              onChange={event => { setCategoryId(event.target.value); setSubcategoryId(''); }}>
              <option value="">Wszystkie kategorie</option>
              {listingCategories.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>
          {category && <label className="grid gap-1 text-sm">Podkategoria
            <select className="rounded border bg-background px-3 py-2 text-foreground" value={subcategoryId}
              onChange={event => setSubcategoryId(event.target.value)}>
              <option value="">Wszystkie podkategorie</option>
              {category.subcategories.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>}
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <p className="text-center text-white/50 py-12">Brak polecanych produktów</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {visibleItems.slice(0, 12).map(item => (
              <ItemCard
                key={item.id}
                item={item}
                auction={auctionMap[item.id]}
                favoritesCount={favoritesCountMap[item.id] || 0}
                creatorName={creatorMap[item.created_by_id]?.name}
                creatorAvatar={creatorMap[item.created_by_id]?.avatar}
              />
            ))}
          </div>
        )}
      </section>

      {!prototypeSite && <SiteFooter />}
    </div>
  );
}
