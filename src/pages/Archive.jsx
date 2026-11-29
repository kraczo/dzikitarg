import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Archive as ArchiveIcon } from 'lucide-react';
import ItemCard from '../components/home/ItemCard';

export default function Archive() {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ['soldItems'],
    queryFn: () => base44.entities.Item.filter({ status: 'sold' }, '-updated_date', 50)
  });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-4">
        <h1 className="text-xl font-bold text-[#f5f0e8]">Archiwum</h1>
        <p className="text-sm text-[#8b8580]">Sprzedane przedmioty</p>
      </header>

      <main className="px-4 py-4">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="aspect-square rounded-xl bg-[#2d2a26] animate-pulse" />
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {items.map(item => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <ArchiveIcon className="w-16 h-16 text-[#3d3a35] mx-auto mb-4" />
            <p className="text-[#8b8580] mb-2">Archiwum jest puste</p>
            <p className="text-sm text-[#6b6560]">
              Tutaj znajdziesz historię sprzedanych przedmiotów
            </p>
          </div>
        )}
      </main>
    </div>
  );
}