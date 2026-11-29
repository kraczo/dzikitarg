import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function AIContentButton({ label, loadingLabel, prompt, onResult, disabled }) {
  const [loading, setLoading] = useState(false);
  const enabled = import.meta.env.VITE_AI_FEATURE_ENABLED === 'true';

  const generate = async () => {
    if (!prompt || disabled) return;
    setLoading(true);
    try {
      const result = await base44.integrations.Core.InvokeLLM({ prompt });
      if (onResult) onResult(result);
    } finally {
      setLoading(false);
    }
  };

  if (!enabled) return null;
  return (
    <button
      type="button"
      onClick={generate}
      disabled={loading || disabled}
      className="mt-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c4a77d]/10 border border-[#c4a77d]/30 text-[#c4a77d] text-xs font-medium hover:bg-[#c4a77d]/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      {loading ? (
        <div className="w-3 h-3 border border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
      ) : (
        <Sparkles className="w-3 h-3" />
      )}
      {loading ? loadingLabel : label}
    </button>
  );
}
