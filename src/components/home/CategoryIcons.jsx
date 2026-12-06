import { Utensils, Armchair, Shirt, Notebook, Baby } from 'lucide-react';
import { listingCategories } from '../../../server/listingCategories';
import React from 'react';
import {
  LayoutGrid, Lightbulb, Image, Gem, Package, Home, ChevronUp, ChevronDown
} from 'lucide-react';

const Mug = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 8h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
    <path d="M16 10h2.5a2.5 2.5 0 0 1 0 5H16" />
    <path d="M7 3v2M11 3v2" />
  </svg>
);

const icons = { handmade_ceramics: Mug, handmade_lighting: Lightbulb, handmade_paintings: Image,
  handmade_jewelry: Gem, handmade_home: Home, handmade_other: Package, handmade_kitchen: Utensils, handmade_furniture: Armchair, handmade_fashion: Shirt, handmade_paper: Notebook, handmade_children: Baby };
export const categories = [
  { id: null, label: 'Wszystkie', icon: LayoutGrid, subcategories: [] },
  ...listingCategories.map(category => ({ ...category, icon: icons[category.id] })),
];

export default function CategoryIcons({ selected, onSelect }) {
  const activeCategory = categories.find(c => c.id === selected) ||
    categories.find(c => c.subcategories?.some(s => s.id === selected)) ||
    null;

  const activeSubcategories = activeCategory?.subcategories || [];
  const hasSubs = activeSubcategories.length > 0;

  return (
    <div>
      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex gap-3 pb-1">
          {categories.map(cat => {
            const isActive = activeCategory?.id === cat.id;
            const Icon = cat.icon;
            const showChevron = cat.subcategories.length > 0;
            return (
              <button
                key={cat.label}
                onClick={() => onSelect(cat.id)}
                className="flex flex-col items-center gap-1.5 group flex-shrink-0"
              >
                <div className={`w-14 h-14 rounded-xl flex items-center justify-center transition-all relative ${
                  isActive
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : 'bg-[#2d2a26] text-[#8b8580] group-hover:text-[#c4a77d]'
                }`}>
                  <Icon className="w-6 h-6" />
                  {showChevron && (
                    <div className={`absolute bottom-1 right-1 ${isActive ? 'text-[#1a1a1a]' : 'text-[#6b6560]'}`}>
                      {isActive ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </div>
                  )}
                </div>
                <span className={`text-[10px] font-medium transition-colors ${
                  isActive ? 'text-[#c4a77d]' : 'text-[#8b8580] group-hover:text-[#c4a77d]'
                }`}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {hasSubs && (
        <div className="overflow-x-auto scrollbar-hide mt-3">
          <div className="flex gap-2 pb-1">
            <button
              onClick={() => onSelect(activeCategory.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                selected === activeCategory.id
                  ? 'bg-[#c4a77d] text-[#1a1a1a]'
                  : 'bg-[#2d2a26] text-[#8b8580] hover:text-[#c4a77d]'
              }`}
            >
              Wszystkie
            </button>
            {activeSubcategories.map(sub => (
              <button
                key={sub.id}
                onClick={() => onSelect(sub.id)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  selected === sub.id
                    ? 'bg-[#c4a77d] text-[#1a1a1a]'
                    : 'bg-[#2d2a26] text-[#8b8580] hover:text-[#c4a77d]'
                    }`}
                    >
                    {sub.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}