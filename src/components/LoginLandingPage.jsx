import React from 'react';
import { base44 } from '@/api/base44Client';

export default function LoginLandingPage() {
  return (
    <div className="min-h-screen bg-[#1a1a1a] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm flex flex-col items-center gap-8">
        <span className="text-5xl font-bold text-white tracking-tight">BierzTu</span>

        <div className="text-center">
          <p className="text-[#8b8580] text-sm leading-relaxed">
            Odkrywaj unikalne przedmioty vintage, licytuj i kupuj od kolekcjonerów z całej Polski.
          </p>
        </div>

        <div className="w-full space-y-3">
          <button
            onClick={() => base44.auth.redirectToLogin()}
            className="w-full py-4 bg-[#c4a77d] hover:bg-[#d4b78d] text-[#1a1a1a] font-bold text-base rounded-xl transition-colors"
          >
            Zaloguj się
          </button>
          <button
            onClick={() => base44.auth.redirectToLogin()}
            className="w-full py-4 bg-[#2d2a26] hover:bg-[#3d3a35] text-[#f5f0e8] font-semibold text-base rounded-xl border border-[#3d3a35] transition-colors"
          >
            Załóż konto
          </button>
        </div>
      </div>
    </div>
  );
}