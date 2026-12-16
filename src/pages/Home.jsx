import { matchesListingCategory } from '../../server/listingCategories';
import { prototypeSite as isPrototype } from '@/lib/productPath';
import React, { useState, useEffect, useMemo, useRef } from 'react';

import { catalogParams, catalogMeta, pageForParams, pageNumber } from '../../server/catalogSeo';
import { useSearchParams, useLocation } from 'react-router-dom';
import { categories, catalogCategory } from '../components/storefront/catalog';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { ChevronLeft, ChevronRight, Sparkles, Star, TrendingUp } from 'lucide-react';

import HomeHeader from '../components/home/HomeHeader';
import SectionHeader from '../components/home/SectionHeader';
import ItemCard from '../components/home/ItemCard';
import ItemCardSkeleton from '../components/home/ItemCardSkeleton';
import AdBanner from '../components/home/AdBanner';
import HeroBanner from '../components/home/HeroBanner';
import SiteFooter from '../components/home/SiteFooter';
import { CITY_COORDS, haversineDistance } from '../lib/cityCoords';
import { trackSearch, trackCategory, getPreferences } from '../lib/useUserPreferences';
import { useSeoMeta, getCategoryOgImageUrl } from '../lib/useSeoMeta';
import {studioName,studioPath} from '@/lib/studioPath';
import Storefront from '../components/storefront/Storefront';

const PAGE_SIZE = 40;

export default function Home() {
  const [activeTab, setActiveTab] = useState('listings');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState({ province: '', city: '', radius: 25 });
  const [user, setUser] = useState(null);
  const [page, setPage] = useState(1);
  const [shuffleSeed] = useState(() => Math.random());

  const [queryParams] = useSearchParams();
  const { pathname } = useLocation();
  const params = catalogParams(pathname, queryParams);
  const catalogPage = pageForParams(params);
  useSeoMeta(isPrototype ? catalogMeta(catalogPage, pageNumber(params)) : {
    title: selectedCategory
      ? `${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)} – Polskie Rękodzieło`
      : 'Polskie rękodzieło',
    description: 'Polski marketplace rękodzieła. Unikalne produkty tworzone z pasją przez polskich twórców.',
    image: selectedCategory ? getCategoryOgImageUrl(selectedCategory) : undefined,
    socialTitle: selectedCategory ? undefined : 'dzikitarg.pl – Polski marketplace dla twórców i rękodzielników',
    canonicalPath: selectedCategory ? `/?category=${selectedCategory}` : '/',
  });

  useEffect(() => { setPage(1); }, [selectedCategory, searchQuery, activeTab, location]);

  const handleCategorySelect = (cat) => {
    if (cat) trackCategory(cat);
    setSelectedCategory(cat);
    getPreferences();
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchQuery.length >= 2) {
        trackSearch(searchQuery);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const browseCategory = catalogCategory(params.get('kategoria'), params.get('typ'));
  const categoryId = isPrototype && !params.has('kolekcja') && categories.includes(browseCategory) ? browseCategory.id : null;
  const { data: items = [], isLoading: itemsLoading, isError: itemsFailed, refetch: retryItems } = useQuery({
    queryKey: ['items', ...(isPrototype ? ['storefront', categoryId] : [])],
    queryFn: () => categoryId ? base44.catalog.categoryItems(categoryId) : base44.entities.Item.list('-created_date', isPrototype ? 1000 : 200),
    staleTime: 60_000,
  });

  const { data: auctions = [] } = useQuery({
    queryKey: ['auctions'],
    queryFn: () => base44.entities.Auction.list('-created_date', 100),
    staleTime: 60_000,
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const u = await base44.auth.me().catch(() => null);
      if (!u) return [];
      return base44.entities.Favorite.filter({ user_email: u.email });
    },
    staleTime: 60_000,
  });

  const { data: allFavorites = [] } = useQuery({
    queryKey: ['allFavorites'],
    queryFn: () => base44.entities.Favorite.list('-created_date', 1000),
    staleTime: 60_000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users-map'],
    queryFn: () => base44.entities.User.list(undefined,1000).catch(() => []),
    staleTime: 120_000,
  });

  const creatorMap = useMemo(() => {
    const map = {};
    users.forEach(u => {
      map[u.id] = {
        studio:u.has_public_studio ? {name:studioName(u),path:studioPath(u),created:u.created_date} : null,
        name: u.display_name || u.full_name || 'Twórca',
        avatar: u.avatar_preview || (/^https:\/\/(base44\.app|media\.base44\.com)\//.test(u.avatar_url) ? null : u.avatar_url),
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

  const favoriteItemIds = useMemo(() => favorites.map(f => f.item_id), [favorites]);

  const auctionMap = useMemo(() => auctions.reduce((acc, a) => {
    acc[a.item_id] = a;
    return acc;
  }, {}), [auctions]);

  const filteredItems = useMemo(() => {
    const isHandmadeOrArt = (i) =>
      i.category === 'handmade' || i.category === 'art' ||
      i.subcategory?.startsWith('handmade_') || i.subcategory?.startsWith('art_');

    const base = (activeTab === 'auctions'
      ? items.filter(i => i.type === 'auction')
      : items.filter(i => i.type === 'listing' || !i.type)
    ).filter(isHandmadeOrArt);

    return base.filter(item => {
      if (!searchQuery && selectedCategory && !matchesListingCategory(item, selectedCategory)) return false;

      if (searchQuery) {
        const words = searchQuery.toLowerCase().trim().split(/\s+/);
        const matchesTitle = words.every(w => item.title.toLowerCase().includes(w));
        const matchesTags = item.tags?.some(tag => words.some(w => tag.toLowerCase().includes(w)));
        const matchesDesc = words.every(w => item.description?.toLowerCase().includes(w));
        const matchesCategory = words.some(w => item.category?.toLowerCase().includes(w) || item.subcategory?.toLowerCase().includes(w));
        if (!matchesTitle && !matchesTags && !matchesDesc && !matchesCategory) return false;
      }
      if (location.city) {
        const selectedCoords = CITY_COORDS[location.city];
        if (selectedCoords && item.lat && item.lng) {
          const dist = haversineDistance(selectedCoords.lat, selectedCoords.lng, item.lat, item.lng);
          if (dist > (location.radius || 25)) return false;
        } else if (item.city && item.city !== location.city) {
          return false;
        }
      } else if (location.province && !location.city) {
        if (item.province && item.province !== location.province) return false;
      }
      return true;
    });
  }, [items, activeTab, selectedCategory, searchQuery, location]);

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
    const base = items.filter(i => (i.type === 'listing' || !i.type) && i.promoted && i.status === 'available');
    return seededShuffle(base, shuffleSeed * 1000);
  }, [items, shuffleSeed]);

  const sortedListings = useMemo(() => {
    if (activeTab !== 'listings') return filteredItems;
    const regular = filteredItems.filter(i => !i.promoted);
    return seededShuffle(regular, shuffleSeed * 500);
  }, [filteredItems, activeTab, selectedCategory, shuffleSeed]);

  const totalPages = Math.ceil(sortedListings.length / PAGE_SIZE);
  const pagedItems = sortedListings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const recentItems = useMemo(() =>
    [...filteredItems.filter(i => i.type === 'listing' || !i.type)]
      .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
      .slice(0, 10),
    [filteredItems]
  );

  const recentScrollRef = useRef(null);
  const [recentCanLeft, setRecentCanLeft] = useState(false);
  const [recentCanRight, setRecentCanRight] = useState(false);

  const updateRecentScrollState = () => {
    const el = recentScrollRef.current;
    if (!el) return;
    setRecentCanLeft(el.scrollLeft > 8);
    setRecentCanRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
  };

  useEffect(() => {
    updateRecentScrollState();
  }, [recentItems]);

  const scrollRecent = (dir) => {
    const el = recentScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const scrollToProducts = () => document.getElementById('produkty')?.scrollIntoView({ behavior: 'smooth' });



  const ProductGrid = ({ list }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      {list.map(item => (
        <ItemCard
          key={item.id}
          item={item}
          auction={auctionMap[item.id]}
          isFavorite={favoriteItemIds.includes(item.id)}
          favoritesCount={favoritesCountMap[item.id] || 0}
          creatorName={creatorMap[item.created_by_id]?.name}
          creatorAvatar={creatorMap[item.created_by_id]?.avatar}
          showCreator={isPrototype}
        />
      ))}
    </div>
  );

  const Pagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center gap-2 py-8">
        <button
          onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          disabled={page === 1}
          className="flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#2d2a26] text-[#c4a77d] disabled:opacity-30 text-sm font-semibold hover:bg-[#3d3a35] transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Poprzednia
        </button>
        <div className="flex gap-1">
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let p;
            if (totalPages <= 5) p = i + 1;
            else if (page <= 3) p = i + 1;
            else if (page >= totalPages - 2) p = totalPages - 4 + i;
            else p = page - 2 + i;
            return (
              <button
                key={p}
                onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className={`w-10 h-10 rounded-full text-sm font-bold transition-all ${
                  p === page
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : 'bg-[#2d2a26] text-[#8b8580] hover:text-[#f5f0e8]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          disabled={page === totalPages}
          className="flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#2d2a26] text-[#c4a77d] disabled:opacity-30 text-sm font-semibold hover:bg-[#3d3a35] transition-colors"
        >
          Następna
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    );
  };

  if (isPrototype) {
    return <Storefront params={params} catalogPage={catalogPage} categoryItems={Boolean(categoryId)} items={items} loading={itemsLoading} failed={itemsFailed} retry={retryItems}
      user={user} favorites={favoriteItemIds} favoriteCounts={favoritesCountMap} creators={creatorMap} />;
  }

  return (
    <div className="min-h-screen">
      <HomeHeader
        user={user}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedCategory={selectedCategory}
        handleCategorySelect={handleCategorySelect}
        location={location}
        setLocation={setLocation}
      />

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-10">

        {/* Hero */}
        {page === 1 && activeTab === 'listings' && <HeroBanner />}

        {/* Auctions */}
        {activeTab === 'auctions' && (
          <>
            {page === 1 && filteredItems.length > 0 && (
              <section>
                <SectionHeader title="Nowo dodane" icon={Sparkles} onViewAll={scrollToProducts} />
                <ProductGrid list={filteredItems.slice(0, 10)} />
              </section>
            )}

            {page === 1 && (() => {
              const endingSoon = filteredItems
                .filter(item => {
                  const auction = auctionMap[item.id];
                  if (!auction) return false;
                  const hoursLeft = (new Date(auction.end_time) - new Date()) / (1000 * 60 * 60);
                  return hoursLeft > 0 && hoursLeft < 24;
                })
                .sort((a, b) => new Date(auctionMap[a.id]?.end_time) - new Date(auctionMap[b.id]?.end_time));
              return endingSoon.length > 0 && (
                <section>
                  <SectionHeader title="Kończą się wkrótce" icon={TrendingUp} onViewAll={scrollToProducts} />
                  <ProductGrid list={endingSoon.slice(0, 10)} />
                </section>
              );
            })()}

            <section id="produkty">
              <SectionHeader title={`Wszystkie aukcje (${filteredItems.length})`} />
              {pagedItems.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-[#8b8580]">Brak aukcji w tej kategorii</p>
                </div>
              ) : (
                <ProductGrid list={pagedItems} />
              )}
              <Pagination />
            </section>
          </>
        )}

        {/* Listings */}
        {activeTab === 'listings' && (
          <>
            {/* Polecane (tylko strona główna) */}
            {page === 1 && !selectedCategory && promotedItems.length > 0 && (
              <section>
                <SectionHeader title="Polecane" icon={Star} />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {promotedItems.slice(0, 10).map(item => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      auction={auctionMap[item.id]}
                      isFavorite={favoriteItemIds.includes(item.id)}
                      favoritesCount={favoritesCountMap[item.id] || 0}
                      creatorName={creatorMap[item.created_by_id]?.name}
                      creatorAvatar={creatorMap[item.created_by_id]?.avatar}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Wszystkie produkty */}
            <section id="produkty">
              <SectionHeader title="Wszystkie produkty" />
              {itemsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => <ItemCardSkeleton key={i} />)}
                </div>
              ) : pagedItems.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-[#8b8580]">Brak produktów w tej kategorii</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {pagedItems.map(item => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      auction={auctionMap[item.id]}
                      isFavorite={favoriteItemIds.includes(item.id)}
                      favoritesCount={favoritesCountMap[item.id] || 0}
                      creatorName={creatorMap[item.created_by_id]?.name}
                      creatorAvatar={creatorMap[item.created_by_id]?.avatar}
                    />
                  ))}
                </div>
              )}
              <Pagination />
            </section>

            {/* Promowane - zawsze na dole w kategoriach i podkategoriach */}
            {selectedCategory && promotedItems.length > 0 && (
              <section>
                <SectionHeader title="Promowane" icon={Star} />
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {promotedItems.slice(0, 10).map(item => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      auction={auctionMap[item.id]}
                      isFavorite={favoriteItemIds.includes(item.id)}
                      favoritesCount={favoritesCountMap[item.id] || 0}
                      creatorName={creatorMap[item.created_by_id]?.name}
                      creatorAvatar={creatorMap[item.created_by_id]?.avatar}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Nowo dodane - karuzela (na dole, każda strona) */}
            {!selectedCategory && recentItems.length > 0 && (
              <section>
                <SectionHeader title="Nowo dodane" />
                <div className="relative">
                  {recentCanLeft && (
                    <button
                      onClick={() => scrollRecent(-1)}
                      className="hidden sm:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#2d2a26] border border-[#3d3a35] items-center justify-center text-[#c4a77d] hover:bg-[#3d3a35] transition-colors shadow-lg"
                      aria-label="Przewiń w lewo"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  )}
                  {recentCanRight && (
                    <button
                      onClick={() => scrollRecent(1)}
                      className="hidden sm:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#2d2a26] border border-[#3d3a35] items-center justify-center text-[#c4a77d] hover:bg-[#3d3a35] transition-colors shadow-lg"
                      aria-label="Przewiń w prawo"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  )}
                  <div
                    ref={recentScrollRef}
                    onScroll={updateRecentScrollState}
                    className="overflow-x-auto scrollbar-hide -mx-1 px-1"
                  >
                    <div className="flex gap-3 pb-2">
                      {recentItems.map(item => (
                        <div key={item.id} className="flex-shrink-0 w-40 sm:w-44">
                          <ItemCard
                            item={item}
                            auction={auctionMap[item.id]}
                            isFavorite={favoriteItemIds.includes(item.id)}
                            favoritesCount={favoritesCountMap[item.id] || 0}
                            creatorName={creatorMap[item.created_by_id]?.name}
                            creatorAvatar={creatorMap[item.created_by_id]?.avatar}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* pasek przewijania */}
                  <div className="mt-2 flex items-center justify-center gap-3 sm:hidden">
                    <button
                      onClick={() => scrollRecent(-1)}
                      disabled={!recentCanLeft}
                      className="w-8 h-8 rounded-full bg-[#2d2a26] flex items-center justify-center text-[#c4a77d] disabled:opacity-30"
                      aria-label="Przewiń w lewo"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => scrollRecent(1)}
                      disabled={!recentCanRight}
                      className="w-8 h-8 rounded-full bg-[#2d2a26] flex items-center justify-center text-[#c4a77d] disabled:opacity-30"
                      aria-label="Przewiń w prawo"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {page === totalPages && totalPages > 1 && (
              <AdBanner position="home_bottom" />
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
