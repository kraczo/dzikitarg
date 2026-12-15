import {CartLink} from '../item/Basket';
import {Suggestions} from './Discovery';
import { catalogHref } from '../../../server/catalogSeo';
import { Utensils, Armchair, Shirt, Notebook, Baby } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { AccountGreeting, AccountLinks } from './AccountNavigation';
import BrandLogo from '@/components/BrandLogo';
import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, UserRound, ChevronDown, Coffee, Lamp, Gem, House, Package, Image, Plus, Store, Moon, Sun } from 'lucide-react';
import { homeReturnUrl } from './homeReturn';
import { categories, collections } from './catalog';
import LanguageSwitcher from '@/i18n/LanguageSwitcher';

import { useTheme } from '@/lib/useTheme';
import { useLanguage } from '@/i18n/LanguageContext';
import './theme.css';

const themeLabels = {
  pl: ['Włącz ciemny motyw', 'Włącz jasny motyw'],
  en: ['Switch to dark mode', 'Switch to light mode'],
  uk: ['Увімкнути темну тему', 'Увімкнути світлу тему'],
  es: ['Activar el tema oscuro', 'Activar el tema claro'],
};

const icons = { handmade_ceramics: Coffee, handmade_lighting: Lamp, handmade_paintings: Image,
  handmade_jewelry: Gem, handmade_home: House, handmade_other: Package, handmade_kitchen: Utensils, handmade_furniture: Armchair, handmade_fashion: Shirt, handmade_paper: Notebook, handmade_children: Baby };

export default function StorefrontHeader({ catalog, user, query, searchInputRef, onSearch, onPick, directoryLink = '/pracownie/', homeUrl, homeState, onOpenBrowseLink }) {
  const {state} = useLocation();
  const { theme, toggle: toggleTheme } = useTheme();
  const { language } = useLanguage();
  const dark = theme === 'dark';
  const themeLabel = themeLabels[language][dark ? 1 : 0];
  const returnUrl = homeUrl ?? homeReturnUrl(state);
  const returnState = homeState ?? state;
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(null);
  const [pinned, setPinned] = useState(false);
  const header = useRef(null);
  const trigger = useRef(null);
  const close = () => { setOpen(null); setPinned(false); };
  useEffect(() => { setText(query); }, [query]);
  useEffect(() => {
    const outside = e => { if (!header.current?.contains(e.target)) close(); };
    const escape = e => { if (e.key === 'Escape' && header.current?.contains(document.activeElement)) { close(); trigger.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, []);
  function toggle(name, button) {
    trigger.current = button;
    if (open === name && pinned) close();
    else { setOpen(name); setPinned(true); }
  }
  const category = categories.find(c => c.name === open);
  return <header className="market-head" ref={header} onBlur={e => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(); }}
    onPointerLeave={e => { if (e.pointerType === 'mouse' && open!=='results' && !pinned) close(); }}>
    <div className="mast frame">
      <button id="menu-glowne" aria-label="Menu" aria-expanded={open === 'menu'} onClick={e => toggle('menu', e.currentTarget)}><Menu /></button>
      <Link className="brand-name" to={returnUrl} state={returnState} onClick={close}><BrandLogo/></Link>
      <form role="search" onSubmit={e => { e.preventDefault(); close(); onSearch(text.trim(), e.currentTarget.querySelector('button')); }}>
        <Search size={19}/><input ref={searchInputRef} type="search" aria-label="Szukaj rękodzieła" placeholder="Czego szukasz?" value={text} autoComplete="off" onFocus={()=>setOpen("results")} onChange={e => {setText(e.target.value); setOpen("results");setPinned(true)}}/><button id="szukaj-rekodziela" type="submit">Szukaj</button>
        {open==='results' && <Suggestions catalog={catalog} text={text} close={close}/>}
      </form>
      {user ? <div className="account-control">
        <button type="button" className="account-trigger" aria-expanded={open === 'account'} aria-controls="header-account-menu"
          onClick={e => toggle('account',e.currentTarget)}>
          <UserRound size={20} aria-hidden="true"/>
          <span className="account-caption"><strong><AccountGreeting user={user}/></strong><span>Moje konto</span></span>
          <ChevronDown size={16} aria-hidden="true"/>
        </button>
        <nav id="header-account-menu" aria-label="Menu konta" hidden={open !== 'account'} onClick={close}>
          <AccountLinks admin={user.role === 'admin'}/>
          <button type="button" onClick={() => base44.auth.logout('/')}>Wyloguj się</button>
        </nav>
      </div> : <Link className="account" aria-label="Zaloguj się" to="/login"><UserRound/><span>Zaloguj się</span></Link>}
      <Link className="sell-button" to={user ? '/CreateItem' : '/login?returnTo=%2FCreateItem'}><Plus size={17}/>Sprzedawaj</Link>
      <LanguageSwitcher />
      <button type="button" className="theme-toggle" aria-label={themeLabel} title={themeLabel} onClick={toggleTheme}>
        {dark ? <Sun size={18} aria-hidden="true"/> : <Moon size={18} aria-hidden="true"/>}
      </button>
    </div>
    <nav className="category-bar frame" aria-label="Pracownie i kategorie">
      <NavLink id="menu-pracownie" className="studios-link" to={directoryLink} state={state} end onClick={e=>{close();onOpenBrowseLink?.(e);}} onFocus={close}
        onPointerEnter={e => { if (e.pointerType === 'mouse' && open!=='results' && !pinned) close(); }}><Store aria-hidden="true"/>Pracownie</NavLink>
      {categories.map(c => {
      const Icon = icons[c.id];
      const id = 'kategoria-' + c.id;
      return <div key={id} className="category-choice"
        onPointerEnter={e => { if (e.pointerType === 'mouse' && open !== 'menu' && open !== 'account' && open !== c.name) { trigger.current=e.currentTarget.querySelector('button'); setOpen(c.name); setPinned(false); } }}>
        <Link id={id} to={catalogHref(new URLSearchParams({kategoria:c.name}))}
          onClick={e => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            close();
            onPick(c.name, undefined, e.currentTarget);
          }}><Icon aria-hidden="true"/>{c.name}</Link>
        <button id={id + '-menu'} type="button" aria-label={c.name + ' – podkategorie'} aria-expanded={open === c.name}
          onKeyDown={e => { if(e.key === 'ArrowDown') { e.preventDefault(); trigger.current=e.currentTarget; setOpen(c.name); setPinned(true); requestAnimationFrame(()=>header.current?.querySelector('.drop button')?.focus()); } }}
          onClick={e => toggle(c.name,e.currentTarget)}><ChevronDown size={14}/></button>
      </div>;
    })}</nav>
    {category && <div className="drop"><div className="frame drop-body"><div><small>Kategorie</small><h2>{category.name}</h2><button onClick={() => { close(); onPick(category.name, undefined, trigger.current); }}>Zobacz wszystko →</button></div><div className="sub-options">{category.sections.map(([name]) => <button key={name} onClick={() => { close(); onPick(category.name,name,trigger.current); }}>{name}<span>↗</span></button>)}</div></div></div>}
    {open === 'menu' && <div className="drop"><nav className="frame menu-links" aria-label="Nawigacja" onClick={close}>
      <Link to={returnUrl} state={returnState}>Strona główna</Link><NavLink to={directoryLink} state={state} onClick={e=>onOpenBrowseLink?.(e, header.current.querySelector('#menu-glowne'))} end>Pracownie</NavLink><Link to="/poradniki/">Poradniki</Link>{collections.filter(c=>!c.path || c.id==='prezenty').map(c=><Link key={c.id} to={catalogHref(new URLSearchParams({kolekcja:c.id}))} onClick={e=>onOpenBrowseLink?.(e, header.current.querySelector('#menu-glowne'))}>{c.name}</Link>)}<Link to="/Favorites">Ulubione</Link><Link to="/ForCreators">Dla twórców</Link><Link to="/Help">Pomoc</Link>
    </nav></div>}
    <CartLink/>
  </header>;
}
