import { useEffect } from 'react';
import { studioName, studioPath } from './studioPath';
import { productPath, prototypeSite } from './productPath';
import { productSchema } from '../../server/productSeo';

export function useProductSchema({ item, sellerInfo }) {
  useEffect(() => {
    if (!item) return;
    const origin = window.location.origin;
    const seller = sellerInfo ? {
      name: studioName(sellerInfo),
      url: prototypeSite && sellerInfo.has_public_studio ? origin + studioPath(sellerInfo) : undefined,
    } : undefined;
    const el = document.getElementById('catalog-schema') || document.createElement('script');
    el.id = 'catalog-schema';
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify(productSchema(item, origin, productPath(item), seller));
    if (!el.isConnected) document.head.appendChild(el);
    return () => el.remove();
  }, [item, sellerInfo]);
}
