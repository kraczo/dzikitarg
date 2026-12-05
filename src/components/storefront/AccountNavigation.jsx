import React from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';

export const accountPages = {
  Profile:'Moje konto', Favorites:'Ulubione i listy', Messages:'Wiadomości',
  MyOrders:'Moje zakupy', MySales:'Moja sprzedaż', ArtistPortfolio:'Portfolio', Stats:'Statystyki', EditProfile:'Edytuj profil',
};

export function AccountGreeting({user}) {
  const {language} = useLanguage();
  const greeting = {pl:'Witaj', en:'Hello', uk:'Вітаємо', es:'Hola'}[language] || 'Witaj';
  const displayName = user.display_name?.trim() || user.full_name?.trim() || user.email || '';
  const name = displayName.includes('@') ? displayName.split('@')[0] : displayName;
  return name ? greeting + ', ' + name : greeting;
}

export function AccountLinks({admin}) {
  return <>
    {admin && <NavLink to="/dashboard/admin?tab=activity">Panel Administratora</NavLink>}
    {Object.entries(accountPages).map(([id,label]) => <NavLink key={id} to={'/'+id}>{label}</NavLink>)}
  </>;
}
