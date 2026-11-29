import React from 'react';

export default function SectionHeader({ title, icon: Icon, onViewAll }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="w-5 h-5 text-[#c4a77d]" />}
        <h2 className="text-xl font-bold text-[#f5f0e8] tracking-tight">{title}</h2>
      </div>
      {onViewAll && (
        <button
          onClick={onViewAll}
          className="text-sm text-[#8b8580] hover:text-[#c4a77d] transition-colors flex items-center gap-1"
        >
          Zobacz wszystkie
        </button>
      )}
    </div>
  );
}