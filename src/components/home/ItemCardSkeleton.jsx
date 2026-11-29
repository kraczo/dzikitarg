import React from 'react';

export default function ItemCardSkeleton() {
  return (
    <div className="block animate-pulse">
      <div className="aspect-[4/5] rounded-2xl bg-[#2d2a26]" />
      <div className="mt-3 space-y-2">
        <div className="h-3.5 bg-[#2d2a26] rounded w-4/5" />
        <div className="h-4 bg-[#2d2a26] rounded w-1/2" />
        <div className="h-3 bg-[#2d2a26] rounded w-2/3" />
      </div>
    </div>
  );
}