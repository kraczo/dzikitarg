import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function AdBanner({ position = 'home_top' }) {
  const { data: banners = [] } = useQuery({
    queryKey: ['siteBanners'],
    queryFn: () => base44.entities.SiteBanner.list('sort_order', 100),
    staleTime: 120_000,
  });

  const activeBanners = banners.filter(b => b.active && b.position === position);

  if (activeBanners.length === 0) return null;

  return (
    <div className="space-y-3">
      {activeBanners.map(banner => (
        <div key={banner.id} className="rounded-2xl overflow-hidden w-full">
          {banner.link_url ? (
            <a href={banner.link_url} target="_blank" rel="noopener noreferrer">
              <img src={banner.image_url} alt={banner.name} className="w-full h-auto block" loading="lazy" decoding="async" />
            </a>
          ) : (
            <img src={banner.image_url} alt={banner.name} className="w-full h-auto block" loading="lazy" decoding="async" />
          )}
        </div>
      ))}
    </div>
  );
}