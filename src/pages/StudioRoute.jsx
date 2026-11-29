import React from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { studioOfferSearch, studioOfferFilters } from '@/lib/studioOfferFilters';
import { useStudioIdentity } from '@/lib/useStudioIdentity';
import MarketplacePage from '../components/storefront/MarketplacePage';
import SellerProfile from './SellerProfile';

export default function StudioRoute() {
  const { slug } = useParams();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const legacyEmail = !slug && params.get('email');
  const identity = useStudioIdentity(slug, legacyEmail);
  if (identity.isLoading) return <main className="studio-notice" role="status">Ładowanie pracowni…</main>;
  if (identity.isError || !identity.data) return <MarketplacePage name="Studio"><main className="page-notice">
    <h1>{identity.isError ? 'Nie udało się otworzyć pracowni' : 'Nie znaleziono pracowni'}</h1>
    {identity.isError && <button onClick={()=>identity.refetch()}>Spróbuj ponownie</button>}
    <Link className="story-action" to="/pracownie/">Wróć do pracowni →</Link></main></MarketplacePage>;
  const studio = identity.data;
  if (location.pathname !== studio.path) {
    const oldTab = {portfolio:'#o-pracowni', reviews:'#opinie', listings:'#oferty'}[params.get('tab')];
    return <Navigate replace state={location.state} to={studio.path + studioOfferSearch(location.search, studioOfferFilters(location.search)) + (oldTab || location.hash || '')} />;
  }
  return <SellerProfile key={studio.email} studio={studio} />;
}
