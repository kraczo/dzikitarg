import { prototypeSite } from '@/lib/productPath';
import React, { useState, useMemo } from 'react';
import { CITY_COORDS, haversineDistance } from '@/lib/cityCoords';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Search as SearchIcon, SlidersHorizontal, X, MapPin, ArrowUpDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import ItemCard from '../components/home/ItemCard';
import { useSeoMeta } from '@/lib/useSeoMeta';

const categories = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'handmade_ceramics', label: 'Ceramika' },
  { id: 'handmade_wood', label: 'Wyroby z drewna' },
  { id: 'handmade_lighting', label: 'Oświetlenie' },
  { id: 'handmade_paintings', label: 'Dekoracje ścienne' },
  { id: 'handmade_jewelry', label: 'Biżuteria' },
  { id: 'handmade_fashion', label: 'Moda' },
  { id: 'handmade_other', label: 'Pozostałe' },
  { id: 'art_paintings_painting', label: 'Malarstwo' },
  { id: 'art_paintings_photography', label: 'Fotografia' },
  { id: 'art_paintings_graphics', label: 'Grafika' },
  { id: 'art_paintings_sculpture', label: 'Rzeźba' },
  { id: 'art_paintings_print', label: 'Druk' },
  { id: 'art_paintings_poster', label: 'Druk' },
];

const conditions = [
  { id: 'all', label: 'Każdy stan' },
  { id: 'mint', label: 'Idealny' },
  { id: 'excellent', label: 'Bardzo dobry' },
  { id: 'good', label: 'Dobry' },
  { id: 'fair', label: 'Zadowalający' },
  { id: 'restoration_needed', label: 'Do renowacji' },
];

const sortOptions = [
  { id: 'newest', label: 'Najnowsze' },
  { id: 'oldest', label: 'Najstarsze' },
  { id: 'price_asc', label: 'Cena: od najniższej' },
  { id: 'price_desc', label: 'Cena: od najwyższej' },
];

export default function SearchPage() {
  useSeoMeta({
    title: 'Szukaj',
    description: 'Przeszukaj tysiące staroci, antyków i rękodzieła na dzikitarg.pl. Znajdź unikalne przedmioty od polskich sprzedawców.',
    canonicalPath: '/Search',
  });

  const [query, setQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [distanceKm, setDistanceKm] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [filters, setFilters] = useState({
    category: 'all',
    condition: 'all',
    priceRange: [0, 10000],
    status: 'available',
    type: 'all'
  });

  const { data: items = [] } = useQuery({
    queryKey: ['items'],
    queryFn: () => base44.entities.Item.list('-created_date', 100)
  });

  const { data: favorites = [] } = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const user = await base44.auth.me().catch(() => null);
      if (!user) return [];
      return base44.entities.Favorite.filter({ user_email: user.email });
    }
  });

  const { data: allFavorites = [] } = useQuery({
    queryKey: ['allFavorites'],
    queryFn: () => base44.entities.Favorite.list('-created_date', 1000),
    staleTime: 60_000,
  });

  const favoriteItemIds = favorites.map(f => f.item_id);
  const favoritesCountMap = useMemo(() =>
    allFavorites.reduce((acc, f) => { acc[f.item_id] = (acc[f.item_id] || 0) + 1; return acc; }, {}),
    [allFavorites]
  );

  const filteredItems = useMemo(() => {
    const isHandmadeOrArt = (i) =>
      i.category === 'handmade' || i.category === 'art' ||
      i.subcategory?.startsWith('handmade_') || i.subcategory?.startsWith('art_');

    let result = items.filter(isHandmadeOrArt).filter(item => {
      if (query) {
        const q = query.toLowerCase();
        const inTitle = item.title?.toLowerCase().includes(q);
        const inDescription = item.description?.toLowerCase().includes(q);
        const inTags = (item.tags || []).some(tag => tag.toLowerCase().includes(q));
        if (!inTitle && !inDescription && !inTags) return false;
      }
      if (cityQuery) {
        if (distanceKm === 'all') {
          if (!(item.city || '').toLowerCase().includes(cityQuery.toLowerCase())) return false;
        } else {
          const searchCoords = CITY_COORDS[Object.keys(CITY_COORDS).find(c => c.toLowerCase().includes(cityQuery.toLowerCase()))];
          if (!searchCoords || !item.lat || !item.lng) {
            if (!(item.city || '').toLowerCase().includes(cityQuery.toLowerCase())) return false;
          } else {
            const dist = haversineDistance(searchCoords.lat, searchCoords.lng, item.lat, item.lng);
            if (dist > parseInt(distanceKm)) return false;
          }
        }
      }
      if (filters.category !== 'all' && item.subcategory !== filters.category) return false;
      if (filters.condition !== 'all' && item.condition !== filters.condition) return false;
      if (item.price < filters.priceRange[0] || item.price > filters.priceRange[1]) return false;
      if (filters.status !== 'all' && item.status !== filters.status) return false;
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      return true;
    });

    // Sort results
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.created_date) - new Date(a.created_date);
        case 'oldest':
          return new Date(a.created_date) - new Date(b.created_date);
        case 'price_asc':
          return (a.price || 0) - (b.price || 0);
        case 'price_desc':
          return (b.price || 0) - (a.price || 0);
        default:
          return 0;
      }
    });

    return result;
  }, [items, query, filters, sortBy, cityQuery, distanceKm]);

  const activeFiltersCount = [
    filters.category !== 'all',
    filters.condition !== 'all',
    filters.priceRange[0] > 0 || filters.priceRange[1] < 10000,
  ].filter(Boolean).length;

  const resetFilters = () => {
    setFilters({
      category: 'all',
      condition: 'all',
      priceRange: [0, 10000],
      status: 'available',
      type: 'all'
    });
    setSortBy('newest');
  };

  return (
    <div className="min-h-screen">
      {prototypeSite && <h1 className="catalog-heading">Wyszukiwanie</h1>}
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3 space-y-3">
        <div className="flex gap-2 mb-0">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6560]" />
            <Input
              placeholder="Szukaj..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560] rounded-xl h-11"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4 text-[#6b6560]" />
              </button>
            )}
          </div>
          <div className="flex gap-2 flex-1">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6560]" />
              <Input
                placeholder="Miasto..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                className="w-full pl-10 bg-[#2d2a26] border-none text-[#f5f0e8] placeholder:text-[#6b6560] rounded-xl h-11"
              />
              {cityQuery && (
                <button
                  onClick={() => setCityQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="w-4 h-4 text-[#6b6560]" />
                </button>
              )}
            </div>
            <Select value={distanceKm} onValueChange={setDistanceKm}>
              <SelectTrigger className="h-11 w-28 bg-[#2d2a26] border-none text-[#8b8580] text-xs rounded-xl shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#2d2a26] border-[#3d3a35]">
                <SelectItem value="all" className="text-[#f5f0e8]">Cały kraj</SelectItem>
                <SelectItem value="5" className="text-[#f5f0e8]">do 5 km</SelectItem>
                <SelectItem value="15" className="text-[#f5f0e8]">do 15 km</SelectItem>
                <SelectItem value="35" className="text-[#f5f0e8]">do 35 km</SelectItem>
                <SelectItem value="50" className="text-[#f5f0e8]">do 50 km</SelectItem>
                <SelectItem value="75" className="text-[#f5f0e8]">do 75 km</SelectItem>
                <SelectItem value="100" className="text-[#f5f0e8]">do 100 km</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button 
                variant="outline" 
                className="h-11 px-3 border-[#3d3a35] bg-[#2d2a26] text-[#c4a77d] relative"
              >
                <SlidersHorizontal className="w-5 h-5" />
                {activeFiltersCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#c23a3a] text-white text-[10px] flex items-center justify-center">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="bg-[#1a1a1a] border-[#3d3a35] rounded-t-3xl max-h-[80vh] overflow-y-auto">
              <SheetHeader className="text-left">
                <SheetTitle className="text-[#f5f0e8]">Filtry</SheetTitle>
              </SheetHeader>
              
              <div className="space-y-6 py-6">
                {/* Category */}
                <div>
                  <Label className="text-[#8b8580] mb-3 block">Kategoria</Label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => setFilters(f => ({ ...f, category: cat.id }))}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                          filters.category === cat.id ? 'bg-[#c4a77d] text-[#1a1a1a]' : 'bg-[#2d2a26] text-[#8b8580]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Condition */}
                <div>
                  <Label className="text-[#8b8580] mb-3 block">Stan</Label>
                  <div className="flex flex-wrap gap-2">
                    {conditions.map(cond => (
                      <button
                        key={cond.id}
                        onClick={() => setFilters(f => ({ ...f, condition: cond.id }))}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                          filters.condition === cond.id
                            ? 'bg-[#c4a77d] text-[#1a1a1a]'
                            : 'bg-[#2d2a26] text-[#8b8580]'
                        }`}
                      >
                        {cond.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <Label className="text-[#8b8580] mb-3 block">
                    Cena: {filters.priceRange[0].toLocaleString('pl-PL')} - {filters.priceRange[1].toLocaleString('pl-PL')} zł
                  </Label>
                  <div className="px-2">
                    <Slider
                      value={filters.priceRange}
                      onValueChange={(value) => setFilters(f => ({ ...f, priceRange: value }))}
                      min={0}
                      max={10000}
                      step={100}
                      className="[&_[role=slider]]:bg-[#c4a77d] [&_[role=slider]]:border-2 [&_[role=slider]]:border-[#1a1a1a] [&_[role=slider]]:w-5 [&_[role=slider]]:h-5"
                    />
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-[#6b6560]">
                    <span>0 zł</span>
                    <span>10 000 zł</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={resetFilters}
                    className="flex-1 border-[#3d3a35] text-[#8b8580]"
                  >
                    Wyczyść
                  </Button>
                  <SheetTrigger asChild>
                    <Button className="flex-1 bg-[#c4a77d] text-[#1a1a1a] hover:bg-[#d4b78d]">
                      Pokaż ({filteredItems.length})
                    </Button>
                  </SheetTrigger>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Quick filters bar */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4">
          {/* Price filter */}
          <Popover>
            <PopoverTrigger asChild>
              <button className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                filters.priceRange[0] > 0 || filters.priceRange[1] < 10000
                  ? 'bg-[#c4a77d] text-[#1a1a1a]'
                  : 'bg-[#2d2a26] text-[#8b8580]'
              }`}>
                <SlidersHorizontal className="w-3 h-3" />
                {filters.priceRange[0] > 0 || filters.priceRange[1] < 10000
                  ? `${filters.priceRange[0].toLocaleString('pl-PL')}–${filters.priceRange[1].toLocaleString('pl-PL')} zł`
                  : 'Cena'}
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-72 bg-[#2d2a26] border-[#3d3a35] p-4" align="start">
              <Label className="text-[#8b8580] mb-3 block text-sm">
                Cena: {filters.priceRange[0].toLocaleString('pl-PL')} – {filters.priceRange[1].toLocaleString('pl-PL')} zł
              </Label>
              <Slider
                value={filters.priceRange}
                onValueChange={(value) => setFilters(f => ({ ...f, priceRange: value }))}
                min={0}
                max={10000}
                step={100}
                className="[&_[role=slider]]:bg-[#c4a77d] [&_[role=slider]]:border-2 [&_[role=slider]]:border-[#1a1a1a] [&_[role=slider]]:w-5 [&_[role=slider]]:h-5"
              />
              <div className="flex justify-between mt-2 text-xs text-[#6b6560]">
                <span>0 zł</span>
                <span>10 000 zł</span>
              </div>
              <button
                onClick={() => setFilters(f => ({ ...f, priceRange: [0, 10000] }))}
                className="mt-3 text-xs text-[#c4a77d] hover:underline"
              >
                Wyczyść cenę
              </button>
            </PopoverContent>
          </Popover>

          {/* Sort */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-8 px-3 bg-[#2d2a26] border-none text-[#8b8580] text-xs min-w-fit">
              <ArrowUpDown className="w-3 h-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#2d2a26] border-[#3d3a35]">
              {sortOptions.map(opt => (
                <SelectItem key={opt.id} value={opt.id} className="text-[#f5f0e8]">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>


        </div>
      </header>

      {/* Results */}
      <main className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-[#8b8580]">
            {filteredItems.length} {filteredItems.length === 1 ? 'wynik' : 'wyników'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {filteredItems.map(item => (
            <ItemCard 
              key={item.id} 
              item={item}
              isFavorite={favoriteItemIds.includes(item.id)}
              favoritesCount={favoritesCountMap[item.id] || 0}
            />
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[#8b8580] mb-2">Nie znaleziono przedmiotów</p>
            <p className="text-sm text-[#6b6560]">Spróbuj zmienić filtry lub wyszukaj coś innego</p>
          </div>
        )}
      </main>
    </div>
  );
}