import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import StorefrontHeader from './StorefrontHeader';
import { Footer } from './Storefront';
import { ReadingHeader, readingTitles } from './ReadingPages';
import './subpages.css';
import './interiors.css';

const accountPages = {
  Profile:'Moje konto', Favorites:'Ulubione i listy', Messages:'Wiadomości',
  MyOrders:'Moje zakupy', MySales:'Moja sprzedaż', ArtistPortfolio:'Portfolio', Stats:'Statystyki', EditProfile:'Edytuj profil',
};
const titles = {
  ...readingTitles, Inspirations:'Lista inspiracji', ForCreators:'Dla twórców', About:'O nas', Search:'Wyszukiwanie', Favorites:'Ulubione',
  Archive:'Archiwum', Profile:'Moje konto', EditProfile:'Edycja profilu', CreateItem:'Dodaj ofertę',
  EditItem:'Edycja oferty', Checkout:'Zamówienie', Messages:'Wiadomości', MyOrders:'Moje zakupy', MySales:'Moja sprzedaż',
  ArtistPortfolio:'Portfolio', Stats:'Statystyki', AdminPanel:'Panel administracyjny', Polecane:'Polecane',
  Login:'Logowanie', Register:'Rejestracja', ForgotPassword:'Odzyskiwanie hasła', ResetPassword:'Nowe hasło',
  Studio:'Pracownia', Product:'Oferta', NotFound:'Nie znaleziono strony', LiveStream:'Transmisja na żywo',
};

export default function MarketplacePage({name, children}) {
  const navigate = useNavigate();
  const {data:user} = useQuery({queryKey:['currentUser'],queryFn:()=>base44.auth.me().catch(()=>null)});
  const reading = name in readingTitles;
  const admin = user?.role === 'admin';
  const account = !!user && (name in accountPages || (admin && name === 'AdminPanel'));
  const catalog = params => navigate('/?' + new URLSearchParams(params));
  return <div className="workshop subpage-shell">
    <StorefrontHeader user={user} query="" onSearch={q=>q ? catalog({q}) : navigate('/')}
      onPick={(kategoria,typ)=>catalog(typ ? {kategoria,typ} : {kategoria})}/>
    <div className="frame page-trail" aria-label="Ścieżka nawigacji" role="navigation">
      <Link to="/">Strona główna</Link><span aria-hidden="true">›</span><span aria-current="page">{titles[name]}</span>
    </div>
    <div className={'frame page-layout' + (reading ? ' publication-layout' : account ? ' member-layout' : '')}>
      {reading && <ReadingHeader name={name}/>}
      {account && <nav className="member-nav" aria-label="Menu konta">
        {admin && <NavLink to="/dashboard/admin?tab=activity">Panel Administratora</NavLink>}
        {Object.entries(accountPages).map(([id,label])=><NavLink key={id} to={'/'+id}>{label}</NavLink>)}
      </nav>}
      <div className="page-content" data-page={name}>{children}</div>
    </div>
    <Footer/>
  </div>;
}
