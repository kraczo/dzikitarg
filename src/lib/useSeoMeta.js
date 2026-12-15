import { absoluteImage } from '../../server/productSeo';
import { useEffect } from 'react';

const BASE_URL = window.location.origin;
const DEFAULT_IMAGE = window.location.origin + '/brand/dzikitarg/udostepnij.png?v=dt-2';

// Returns the OG image URL for a product (SVG via backend function)
export function getProductOgImageUrl(itemId) {
  return `/api/og/item/${encodeURIComponent(itemId)}`;
}

// Returns the OG image URL for a category
export function getCategoryOgImageUrl(category) {
  return `/api/og/category/${encodeURIComponent(category)}`;
}

function setMeta(property, content, isName = false) {
  if (!content) return;
  const attr = isName ? 'name' : 'property';
  let el = document.querySelector(`meta[${attr}="${property}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url) {
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

export function useNoIndex() {
  useEffect(() => {
    let el = document.querySelector('meta[name="robots"]');
    if (!el) {
      el = document.createElement('meta');
      el.name = 'robots';
      document.head.appendChild(el);
    }
    el.setAttribute('content', 'noindex, nofollow');
    return () => { el.setAttribute('content', 'index, follow'); };
  }, []);
}

export function useSeoMeta({ title, description, image, canonicalPath, type = 'website', socialTitle, enabled = true }) {
  useEffect(() => {
    if (!enabled) return;
    const fullTitle = title ? `${title} | dzikitarg.pl` : 'dzikitarg.pl – Polskie rękodzieło i sztuka';
    const ogTitle = socialTitle || fullTitle;
    const fullDescription = description?.slice(0, 160) || 'Odkryj polskie rękodzieło i sztukę od niezależnych twórców na Dzikim Targu.';
    const fullImage = absoluteImage(image || DEFAULT_IMAGE,BASE_URL) || DEFAULT_IMAGE;
    const canonicalUrl = `${BASE_URL}${canonicalPath || '/'}`;

    document.title = fullTitle;

    // Standard
    setMeta('description', fullDescription, true);

    // Open Graph
    setMeta('og:title', ogTitle);
    setMeta('og:description', fullDescription);
    setMeta('og:image', fullImage);
    setMeta('og:url', canonicalUrl);
    setMeta('og:type', type);
    setMeta('og:site_name', 'dzikitarg.pl');
    setMeta('og:locale', 'pl_PL');

    // Twitter / X Card
    setMeta('twitter:card', 'summary_large_image', true);
    setMeta('twitter:title', ogTitle, true);
    setMeta('twitter:description', fullDescription, true);
    setMeta('twitter:image', fullImage, true);

    // Canonical
    setCanonical(canonicalUrl);
  }, [title, description, image, canonicalPath, type, socialTitle, enabled]);
}

// Helper: build SEO description from item data
export function buildItemDescription(item) {
  const parts = [];
  if (item.description) {
    parts.push(item.description.slice(0, 120));
  } else {
    if (item.category) parts.push(`Kategoria: ${item.category}`);
    if (item.era) parts.push(`Era: ${item.era}`);
    if (item.condition) parts.push(`Stan: ${item.condition}`);
  }
  if (item.price) parts.push(`Cena: ${item.price.toLocaleString('pl-PL')} zł`);
  return parts.join('. ');
}
