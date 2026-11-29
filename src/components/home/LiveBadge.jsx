import React from 'react';
import { Radio } from 'lucide-react';

export default function LiveBadge({ viewers, isLive = true }) {
  if (!isLive) {
    return (
      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#5a6650] text-white">
        WKRÓTCE
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#c23a3a] text-white">
      <Radio className="w-3 h-3 animate-pulse" />
      <span className="text-[10px] font-semibold tracking-wide">LIVE</span>
      {viewers !== undefined && (
        <span className="text-[10px] opacity-80">• {viewers}</span>
      )}
    </div>
  );
}