import React from 'react';

const FILTERS = [
  { id: 'handmade', label: 'Rękodzieło', color: '#e87040', dot: 'bg-[#e87040]' },
  { id: 'vintage', label: 'Vintage', color: '#7b9e6b', dot: 'bg-[#7b9e6b]' },
  { id: 'collectibles', label: 'Kolekcje', color: '#3b82f6', dot: 'bg-[#3b82f6]' },
  { id: 'antiques', label: 'Antyki', color: '#eab308', dot: 'bg-[#eab308]' },
];

export default function QuickTypeFilter({ active, onToggle }) {
  return (
    <div className="flex gap-2 items-center flex-wrap">
      <span className="text-[10px] text-[#6b6560] whitespace-nowrap">Pokaż tylko:</span>
      {FILTERS.map(f => {
        const isActive = active.includes(f.id);
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onToggle(f.id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
              isActive
                ? 'border-transparent text-[#1a1a1a]'
                : 'border-[#3d3a35] text-[#8b8580] bg-transparent'
            }`}
            style={isActive ? { backgroundColor: f.color } : {}}
          >
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${f.dot}`}
              style={!isActive ? { opacity: 0.5 } : {}}
            />
            {f.label}
          </button>
        );
      })}
    </div>
  );
}