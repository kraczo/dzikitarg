import { catalogHref } from '../../../server/catalogSeo';
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { checkoutSessionQuery } from '@/lib/checkoutSession';
import { accountPages, AccountLinks } from './AccountNavigation';
import StorefrontHeader from './StorefrontHeader';
import { Footer } from './Storefront';
import { ReadingHeader, readingTitles } from './ReadingPages';
import './subpages.css';
import './interiors.css';

const titles = {
  Basket:'Koszyk', ...readingTitles, Knowledge:'Poradniki', Cennik:'Cennik', Inspirations:'Lista inspiracji', ForCreators:'Dla twórców', About:'O nas', Search:'Wyszukiwanie', Favorites:'Ulubione',
  Archive:'Archiwum', Profile:'Moje konto', EditProfile:'Edycja profilu', CreateItem:'Dodaj ofertę',
  EditItem:'Edycja oferty', Checkout:'Zamówienie', Messages:'Wiadomości', MyOrders:'Moje zakupy', MySales:'Moja sprzedaż',
  ArtistPortfolio:'Portfolio', Stats:'Statystyki', AdminPanel:'Panel administracyjny', Polecane:'Polecane',
  Login:'Logowanie', Register:'Rejestracja', ForgotPassword:'Odzyskiwanie hasła', ResetPassword:'Nowe hasło',
  Studio:'Pracownia', Product:'Oferta', NotFound:'Nie znaleziono strony', LiveStream:'Transmisja na żywo',
};

export default function MarketplacePage({name, children}) {
  const navigate = useNavigate();
  const {data:user} = useQuery(name === 'Checkout' ? checkoutSessionQuery : {
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me().catch(() => null),
  });
  const reading = name in readingTitles;
  const admin = user?.role === 'admin';
  const account = !!user && (name in accountPages || (admin && name === 'AdminPanel'));
  const catalog = params => navigate(catalogHref(new URLSearchParams(params)));
  return <div className="workshop subpage-shell">
    <StorefrontHeader user={user} query="" onSearch={q=>q ? catalog({q}) : navigate('/')}
      onPick={(kategoria,typ)=>catalog(typ ? {kategoria,typ} : {kategoria})}/>
    <div className="frame page-trail" aria-label="Ścieżka nawigacji" role="navigation">
      <Link to="/">Strona główna</Link><span aria-hidden="true">›</span><span aria-current="page">{titles[name]}</span>
    </div>
    <div className={'frame page-layout' + (reading ? ' publication-layout' : account ? ' member-layout' : '')}>
      {reading && <ReadingHeader name={name}/>}
      {account && <nav className="member-nav" aria-label="Menu konta">
        <AccountLinks admin={admin}/>
      </nav>}
      <div className="page-content" data-page={name}>{children}</div>
    </div>
    <Footer/>
  </div>;
}
