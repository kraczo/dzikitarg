import React from 'react';
import { ChevronDown } from 'lucide-react';

const allCategories = [
  { id: 'handmade_ceramics', label: 'Ceramika', group: 'handmade' },
  { id: 'handmade_wood', label: 'Wyroby z drewna', group: 'handmade' },
  { id: 'handmade_lighting', label: 'Oświetlenie', group: 'handmade' },
  { id: 'handmade_paintings', label: 'Dekoracje ścienne', group: 'handmade' },
  { id: 'handmade_jewelry', label: 'Biżuteria', group: 'handmade' },
  { id: 'handmade_fashion', label: 'Moda', group: 'handmade' },
  { id: 'handmade_other', label: 'Pozostałe', group: 'handmade' },
  { id: 'art_paintings_painting', label: 'Malarstwo', group: 'art' },
  { id: 'art_paintings_photography', label: 'Fotografia', group: 'art' },
  { id: 'art_paintings_graphics', label: 'Grafika', group: 'art' },
  { id: 'art_paintings_sculpture', label: 'Rzeźba', group: 'art' },
  { id: 'art_paintings_print', label: 'Druk', group: 'art' },
  { id: 'art_paintings_poster', label: 'Druk', group: 'art' },
];

export default function CategoryScroll({ selected, onSelect, activeGroup }) {
  const visibleCategories = !activeGroup
    ? [{ id: null, label: 'Wszystkie' }]
    : [{ id: null, label: 'Wszystkie' }, ...allCategories.filter(c => c.group === activeGroup)];

  return (
    <div className="overflow-x-auto scrollbar-hide">
      <div className="flex gap-2 pb-1">
        {visibleCategories.map((cat) => {
          const isActive = selected === cat.id;
          return (
            <button
              key={cat.label}
              onClick={() => onSelect(cat.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all flex items-center gap-1 ${
                isActive
                  ? 'bg-[#c4a77d] text-[#1a1a1a]'
                  : 'bg-[#2d2a26] text-[#8b8580] hover:text-[#f5f0e8]'
              }`}
            >
              {cat.label}
              {cat.id && <ChevronDown className="w-3 h-3 opacity-50" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}