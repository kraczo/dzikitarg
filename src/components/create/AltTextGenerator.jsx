import React, { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function AltTextGenerator({ imageUrl, itemTitle, itemCategory, itemStyle, itemEra, onAltGenerated }) {
  const [loading, setLoading] = useState(false);
  const [altTexts, setAltTexts] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(null);
  const enabled = import.meta.env.VITE_AI_FEATURE_ENABLED === 'true';

  const generate = async () => {
    if (!imageUrl) return;
    setLoading(true);
    try {
      const res = await base44.functions.invoke('generateAltText', {
        image_url: imageUrl,
        item_title: itemTitle,
        item_category: itemCategory,
        item_style: itemStyle,
        item_era: itemEra,
      });
      setAltTexts(res.data);
      setExpanded(true);
      if (onAltGenerated) onAltGenerated(res.data);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text, lang) => {
    await navigator.clipboard.writeText(text);
    setCopied(lang);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!enabled) return null;
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={generate}
        disabled={loading || !imageUrl}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c4a77d]/10 border border-[#c4a77d]/30 text-[#c4a77d] text-xs font-medium hover:bg-[#c4a77d]/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {loading ? (
          <div className="w-3 h-3 border border-[#c4a77d] border-t-transparent rounded-full animate-spin" />
        ) : (
          <Sparkles className="w-3 h-3" />
        )}
        {loading ? 'Generuję ALT...' : 'Generuj ALT text (AI)'}
      </button>

      {altTexts && (
        <div className="mt-2 bg-[#2d2a26] rounded-xl overflow-hidden">
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="flex items-center justify-between w-full px-3 py-2 text-xs text-[#c4a77d]"
          >
            <span className="font-medium">Wygenerowane ALT teksty</span>
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {expanded && (
            <div className="px-3 pb-3 space-y-2">
              {[{ lang: 'pl', label: '🇵🇱 Polski' }, { lang: 'en', label: '🇬🇧 English' }].map(({ lang, label }) => (
                <div key={lang} className="bg-[#1a1a1a] rounded-lg p-2.5 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] text-[#6b6560] mb-1">{label}</p>
                    <p className="text-xs text-[#f5f0e8] leading-relaxed">{altTexts[lang]}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(altTexts[lang], lang)}
                    className="flex-shrink-0 p-1 rounded hover:bg-[#2d2a26] transition-colors text-[#6b6560] hover:text-[#c4a77d]"
                  >
                    {copied === lang ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
