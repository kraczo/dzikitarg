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

export const categories = [
  { id: null, label: 'Wszystkie', icon: LayoutGrid, subcategories: [] },
  { id: 'handmade_ceramics', label: 'Ceramika', icon: Mug, subcategories: [
    { id: 'handmade_ceramics_mug', label: 'Kubki' },
    { id: 'handmade_ceramics_bowl', label: 'Miski' },
    { id: 'handmade_ceramics_plate', label: 'Talerze' },
    { id: 'handmade_ceramics_platter', label: 'Patery' },
    { id: 'handmade_ceramics_vase', label: 'Wazony' },
    { id: 'handmade_ceramics_deco', label: 'Dekoracje ceramiczne' },
  ]},
  { id: 'handmade_lighting', label: 'Oświetlenie', icon: Lightbulb, subcategories: [
    { id: 'handmade_lighting_table', label: 'Lampy stołowe' },
    { id: 'handmade_lighting_floor', label: 'Lampy stojące' },
    { id: 'handmade_lighting_wall', label: 'Kinkiety' },
    { id: 'handmade_lighting_chandelier', label: 'Żyrandole' },
    { id: 'handmade_lighting_desk', label: 'Lampki biurkowe' },
  ]},
  { id: 'handmade_paintings', label: 'Obrazy', icon: Image, subcategories: [
    { id: 'handmade_paintings_painting', label: 'Malarstwo' },
    { id: 'handmade_paintings_poster', label: 'Druk' },
    { id: 'handmade_paintings_graphics', label: 'Grafiki' },
    { id: 'handmade_paintings_sculpture', label: 'Rzeźba' },
    { id: 'handmade_paintings_photo', label: 'Fotografia' },
    { id: 'handmade_paintings_drawing', label: 'Rysunek' },
    { id: 'handmade_paintings_other', label: 'Inne' },
  ]},
  { id: 'handmade_jewelry', label: 'Biżuteria', icon: Gem, subcategories: [
    { id: 'handmade_jewelry_necklace', label: 'Naszyjniki' },
    { id: 'handmade_jewelry_chain', label: 'Łańcuszki' },
    { id: 'handmade_jewelry_bracelet', label: 'Bransoletki' },
    { id: 'handmade_jewelry_ring', label: 'Pierścionki' },
    { id: 'handmade_jewelry_earring', label: 'Kolczyki' },
    { id: 'handmade_jewelry_brooch', label: 'Broszki' },
  ]},
  { id: 'handmade_home', label: 'Do domu', icon: Home, subcategories: [
    { id: 'handmade_home_kitchen', label: 'Do kuchni' },
    { id: 'handmade_home_textiles', label: 'Tekstylia' },
    { id: 'handmade_home_vases', label: 'Wazony' },
    { id: 'handmade_home_planters', label: 'Doniczki' },
    { id: 'handmade_home_candles', label: 'Świece' },
    { id: 'handmade_home_wreaths', label: 'Wianki' },
    { id: 'handmade_home_furniture', label: 'Meble' },
    { id: 'handmade_home_clocks', label: 'Zegary' },
    { id: 'handmade_home_other', label: 'Pozostałe' },
  ]},
  { id: 'handmade_other', label: 'Pozostałe', icon: Package, subcategories: [
    { id: 'handmade_other_cosmetics', label: 'Kosmetyki' },
    { id: 'handmade_other_fashion', label: 'Moda' },
    { id: 'handmade_other_cards', label: 'Kartki' },
    { id: 'handmade_other_stickers', label: 'Naklejki' },
    { id: 'handmade_other_pins', label: 'Przypinki' },
    { id: 'handmade_other_calendars', label: 'Kalendarze' },
    { id: 'handmade_other_metalwork', label: 'Metaloplastyka' },
    { id: 'handmade_other_toys', label: 'Zabawki' },
    { id: 'handmade_other_other', label: 'Pozostałe' },
  ]},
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