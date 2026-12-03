import { studioPath } from './studioPath';
import { prototypeSite, productPath } from './productPath';
import { useEffect } from 'react';

const CATEGORY_LABELS = {
  clothing: 'Odzież',
  antiques: 'Antyki',
  numismatics: 'Numizmatyka',
  collectibles: 'Kolekcje',
  vehicles: 'Pojazdy',
  furniture: 'Meble',
  electronics: 'Elektronika',
  art: 'Sztuka',
  jewelry: 'Biżuteria',
  handmade: 'Rękodzieło',
  diy: 'DIY',
};

const CONDITION_MAP = {
  mint: 'https://schema.org/NewCondition',
  excellent: 'https://schema.org/LikeNewCondition',
  good: 'https://schema.org/UsedCondition',
  fair: 'https://schema.org/FairCondition',
  restoration_needed: 'https://schema.org/DamagedCondition',
};

const AVAILABILITY_MAP = {
  available: 'https://schema.org/InStock',
  reserved: 'https://schema.org/PreOrder',
  sold: 'https://schema.org/SoldOut',
};

export function useProductSchema({ item, sellerInfo }) {
  useEffect(() => {
    if (!item) return;

    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: item.title,
      description: item.description || item.title,
      image: item.images?.length > 0 ? item.images : undefined,
      category: CATEGORY_LABELS[item.category] || item.category,
      itemCondition: CONDITION_MAP[item.condition] || 'https://schema.org/UsedCondition',
      url: (prototypeSite ? window.location.origin : 'https://dzikitarg.pl') + productPath(item),
      offers: {
        '@type': 'Offer',
        price: item.price,
        priceCurrency: 'PLN',
        availability: AVAILABILITY_MAP[item.status] || 'https://schema.org/InStock',
        url: (prototypeSite ? window.location.origin : 'https://dzikitarg.pl') + productPath(item),
        seller: {
          '@type': 'Person',
          name: sellerInfo?.full_name || item.created_by || 'Sprzedawca',
          url: prototypeSite ? (sellerInfo?.has_public_studio ? window.location.origin + studioPath(sellerInfo) : undefined) : item.created_by ? `https://dzikitarg.pl/SellerProfile?email=${item.created_by}` : undefined,
        },
      },
    };

    // Remove undefined values
    const clean = JSON.parse(JSON.stringify(schema));

    let el = document.getElementById('schema-product');
    if (!el) {
      el = document.createElement('script');
      el.id = 'schema-product';
      el.type = 'application/ld+json';
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(clean);

    return () => {
      document.getElementById('schema-product')?.remove();
    };
  }, [item, sellerInfo]);
}