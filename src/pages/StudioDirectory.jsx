import { listingCategories } from '../../server/listingCategories';
import { currentCategoryName } from '../../server/wallDecor';
import React, { useLayoutEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { rememberCard } from '@/lib/rememberCard';
import { directoryCardAnchor, directoryFilterSearch } from '@/lib/studioDirectoryFilters';
import { studioName, studioPath } from '@/lib/studioPath';
import { useSeoMeta } from '@/lib/useSeoMeta';
import { homeReturnUrl } from '../components/storefront/homeReturn';
import { Footer } from '../components/storefront/Storefront';
import StorefrontHeader from '../components/storefront/StorefrontHeader';
import '../components/seller/directory.css';

const featuredPath = '/pracownia/michal-rozanski/';
const fold = value => value.toLocaleLowerCase('pl').replaceAll('ł','l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const plural = new Intl.PluralRules('pl');
function countLabel(studio) {
  if (!studio.count) return studio.portfolio ? 'Portfolio' : 'Brak aktywnych ofert';
  const form = {one:'oferta', few:'oferty'}[plural.select(studio.count)] || 'ofert';
  return studio.count + ' ' + form;
}

async function loadDirectory() {
  const rows = await base44.studios.list();
  return rows.map(row => {
    const path = studioPath(row.seller,row.sourceId);
    const name = row.seller ? studioName(row.seller,{bio:row.signature}) : 'Autor oferty „'+row.sourceTitle.trim()+'”';
    return {...row, path, name, searchable:fold(name+' '+row.city)};
  }).sort((a,b)=> b.count-a.count || a.name.localeCompare(b.name,'pl'));
}

function StudioCard({studio, eager, filterSearch}) {
  const {state} = useLocation();
  const photos = studio.path===featuredPath && studio.cover ? [...new Set([studio.cover,...studio.photos])].slice(0,2) : studio.photos;
  return <Link id={directoryCardAnchor(studio.path)} onClick={rememberCard} state={state} className="studio-entry" to={studio.path + filterSearch}>
    <div className={'entry-photo'+(photos.length>1?' two':'')}>{photos.map(src=>
      <img key={src} src={src} alt="" loading={eager?'eager':'lazy'} decoding="async"/>)}
      <span className="entry-count">{countLabel(studio)}</span>
    </div>
    <div className="entry-details"><div><p className="entry-type">{studio.fields.slice(0,2).join(' · ') || 'Pracownia'}</p>
      <h3>{studio.name}</h3>{studio.city && <p className="entry-city">{studio.city}</p>}</div><span className="enter" aria-hidden="true">↗</span></div>
  </Link>;
}

export default function StudioDirectory() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hash, state } = useLocation();
  const search = params.get('q') || '';
  const field = currentCategoryName(params.get('dziedzina')) || '';
  const filterSearch = directoryFilterSearch(search, field);
  function updateFilters(query, discipline) {
    navigate({search:directoryFilterSearch(query, discipline), hash:hash.startsWith('#pracownia-') ? '#katalog' : hash}, {replace:true, preventScrollReset:true,state});
  }
  const {data:studios=[],isLoading,isError,isSuccess,refetch} = useQuery({queryKey:['studioDirectory'],queryFn:loadDirectory,staleTime:30_000});
  const {data:user} = useQuery({queryKey:['currentUser'],queryFn:()=>base44.auth.me().catch(()=>null)});
  useSeoMeta({title:'Pracownie twórców',description:'Poznaj twórców, zobacz ich portfolio i znajdź pracownię po nazwie, miejscowości lub dziedzinie.',canonicalPath:'/pracownie/'});
  const fields = useMemo(() => listingCategories.map(group => group.label).filter(label => studios.some(studio => studio.fields.includes(label))), [studios]);
  const featured = studios.find(s=>s.path===featuredPath && (s.cover || s.photos.length)) || studios.find(s=>s.cover || s.photos.length);
  const cards = studios.filter(s=>s!==featured);
  if (featured) cards.splice(3,0,featured);
  const terms = fold(search).split(/\s+/);
  const visible = cards.filter(s=>(!field || s.fields.includes(field)) && terms.every(term=>s.searchable.includes(term)));
  const featuredAnchor = featured && directoryCardAnchor(featured.path);
  useLayoutEffect(()=>{
    if (hash === '#katalog') {
      document.getElementById('katalog')?.scrollIntoView();
      return;
    }
    if (!isSuccess || !hash.startsWith('#pracownia-')) return;
    const card = document.getElementById(hash.slice(1));
    card?.focus({preventScroll:true});
    (card || document.getElementById('katalog'))?.scrollIntoView({behavior:'instant', block:card ? 'center' : 'start'});
  }, [hash, isSuccess]);
  const catalog = params=>navigate('/?'+new URLSearchParams(params));
  return <div className="workshop">
    <StorefrontHeader user={user} query="" onSearch={q=>q?catalog({q}):navigate('/')} onPick={(kategoria,typ)=>catalog(typ?{kategoria,typ}:{kategoria})}/>
    <main className="directory frame"><nav className="trail" aria-label="Ścieżka nawigacji"><Link to={homeReturnUrl(state)} state={state}>Strona główna</Link><span>›</span>Pracownie</nav>
      <section className={'directory-intro'+(!featured && !isLoading?' plain':'')}>
        <div className="intro-copy"><div className="directory-label">Polskie pracownie</div><h1>Poznaj<br/><em>twórców.</em></h1>
          <p>Odwiedź pracownie, zajrzyj do portfolio i odkryj przedmioty prosto od ich autorów.</p>
          <Link className="jump" to={{search:params.toString(),hash:'#katalog'}} state={state}>Przeglądaj pracownie <span aria-hidden="true">↓</span></Link></div>
        {featured && <Link className="featured-maker" id={visible.includes(featured) ? undefined : featuredAnchor}
          state={state} onClick={event=>rememberCard(event, featuredAnchor)} to={featured.path + filterSearch}><img src={featured.cover || featured.photos[0]} alt=""/>
          <div className="featured-caption"><div><span>W pracowni{featured.city && ' · '+featured.city}</span><strong>{featured.name}</strong></div><span className="featured-arrow" aria-hidden="true">↗</span></div></Link>}
      </section>
      <section id="katalog" aria-labelledby="dir-heading"><div className="catalog-tools"><div className="directory-heading">
        <h2 id="dir-heading">Wszystkie pracownie</h2><span id="dir-count" aria-live="polite">{!isLoading && !isError && visible.length}</span></div>
        <div className="controls"><label className="finder"><Search aria-hidden="true"/><input type="search" value={search} onChange={e=>updateFilters(e.target.value,field)}
          aria-label="Szukaj twórcy lub miejscowości" placeholder="Twórca lub miejscowość"/></label>
          <label className="discipline"><select aria-label="Dziedzina twórczości" value={field} onChange={e=>updateFilters(search,e.target.value)}>
            <option value="">Wszystkie dziedziny</option>{fields.map(name=><option key={name}>{name}</option>)}</select></label></div></div>
        {isLoading ? <p role="status">Ładowanie pracowni…</p> : isError ? <p role="alert">Nie udało się wczytać katalogu. <button onClick={()=>refetch()}>Spróbuj ponownie</button></p> :
          visible.length ? <div className="studio-grid">{visible.map((s,i)=><StudioCard key={s.path} studio={s} eager={i<3} filterSearch={filterSearch}/>)}</div> :
          <div id="empty"><h3>{studios.length?'Nie znaleziono pracowni':'Katalog jest jeszcze pusty'}</h3>
            {(search || field) && <button id="clear" onClick={()=>updateFilters('','')}>Wyczyść filtry</button>}</div>}
      </section></main><Footer/>
  </div>;
}
