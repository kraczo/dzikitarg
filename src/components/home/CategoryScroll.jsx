import React from 'react';
import { ChevronDown } from 'lucide-react';

import { listingCategories } from '../../../server/listingCategories';

export default function CategoryScroll({ selected, onSelect, activeGroup }) {
  const visibleCategories = !activeGroup
    ? [{ id: null, label: 'Wszystkie' }]
    : [{ id: null, label: 'Wszystkie' }, ...listingCategories];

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