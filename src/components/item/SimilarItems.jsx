import { shippingLabel } from '@/lib/workshop';
import { productPath } from '@/lib/productPath';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';

export default function SimilarItems({ item, workshop = false }) {
  const { data: similar = [] } = useQuery({
    queryKey: ['similar', item?.id, workshop],
    queryFn: async () => {
      if (workshop) return base44.catalog.similar(item.id);
      if (!item?.category) return [];
      // Fetch items in same category, excluding current
      const results = await base44.entities.Item.list('-created_date', 50);

      const others = results.filter(i => i.id !== item.id && i.category === item.category && i.status === 'available');

      // Score by tag overlap + subcategory match
      const itemTags = item.tags || [];
      const scored = others.map(i => {
        let score = 0;
        if (i.subcategory && i.subcategory === item.subcategory) score += 3;
        if (i.era === item.era) score += 2;
        if (i.style === item.style) score += 1;
        const iTags = i.tags || [];
        const overlap = itemTags.filter(t => iTags.includes(t)).length;
        score += overlap * 2;
        return { ...i, _score: score };
      });

      return scored.sort((a, b) => b._score - a._score).slice(0, 8);
    },
    enabled: !!item?.id
  });

  if (similar.length === 0) return null;

  if (workshop) return <section className="similar"><div className="similar-head"><h2>W podobnym stylu</h2><Link to="/">Odkrywaj rękodzieło ↗</Link></div>
    <div className="related-grid">{similar.slice(0,4).map(s => <Link key={s.id} to={s.path || productPath(s)}>
      {s.images?.[0] && <img src={s.images[0]} alt="" loading="lazy" />}
      <h3>{s.title}</h3><b>{s.variants && 'od '}{s.price?.toLocaleString('pl-PL')} zł</b>{shippingLabel(s.workshop) && <p className="shipping-label">{shippingLabel(s.workshop)}</p>}
    </Link>)}</div></section>;

  return (
    <div className="mt-6 px-4">
      <h3 className="text-[#f5f0e8] font-semibold mb-3 flex items-center gap-2">
        <span className="text-base">✨</span>
        Podobne ogłoszenia
      </h3>
      <div className="overflow-x-auto -mx-4 px-4 scrollbar-hide">
        <div className="flex gap-3">
          {similar.map(s => (
            <Link
              key={s.id}
              to={productPath(s)}
              className="flex-shrink-0 w-[130px] group"
            >
              <div className="aspect-square rounded-xl overflow-hidden bg-[#2d2a26] mb-1.5">
                <img
                  src={s.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200'}
                  alt={s.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <p className="text-xs text-[#f5f0e8] line-clamp-2 leading-tight group-hover:text-[#c4a77d] transition-colors">
                {s.title}
              </p>
              <p className="text-xs text-[#c4a77d] font-semibold mt-0.5">
                {s.price?.toLocaleString('pl-PL')} zł
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
