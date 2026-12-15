import { pageForPath } from '../../../server/catalogSeo';
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { subscribeRequests, isRequestPending } from '@/lib/requestActivity';
import { isStorefrontCard } from '@/lib/rememberCard';
import './motion.css';

export default function SiteMotion({ children }) {
  const { pathname, search, hash } = useLocation();
  // Updating catalogue or studio filters edits the current view in place.
  const filters = new URLSearchParams(search);
  filters.delete('sort');
  filters.delete('limit');
  const inCatalog = Boolean(pageForPath(pathname)) || /^\/(?:home\/?)?$/i.test(pathname);
  const pageSearch = /^\/(?:pracownie|pracownia\/[^/]+)\/?$/i.test(pathname) ? '' : inCatalog ? filters.toString() : search;
  const content = useRef(null);
  const waiting = useSyncExternalStore(subscribeRequests, isRequestPending);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!waiting) { setShow(false); return; }
    const id = setTimeout(() => setShow(true), 180);
    return () => clearTimeout(id);
  }, [waiting]);
  useEffect(() => {
    const returningToCard = inCatalog && isStorefrontCard(window.history.state?.usr?.returnCard);
    if (!hash && !returningToCard) window.scrollTo(0, 0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = content.current.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 190, easing: 'ease-out' });
    return () => animation.cancel();
  }, [pathname, pageSearch, hash, inCatalog]);
  return <><div ref={content} className="market-view">{children}</div>{show && <div className="site-progress" role="status" aria-label="Ładowanie strony"><i /></div>}</>;
}
