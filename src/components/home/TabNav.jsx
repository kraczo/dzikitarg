import React from 'react';

export default function TabNav({ active, onChange }) {
  const isAuctions = active === 'auctions';
  const target = isAuctions ? 'listings' : 'auctions';
  const label = isAuctions ? 'Produkty' : 'Aukcje';

  return (
    <button
      onClick={() => onChange(target)}
      className="px-3 py-2.5 rounded-full bg-[#2d2a26] text-[#c4a77d] text-sm font-semibold hover:text-[#f5f0e8] transition-colors flex-shrink-0"
    >
      {label}
    </button>
  );
}