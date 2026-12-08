import BrandLogo from '@/components/BrandLogo';
import { InspirationMembership } from '../item/InspirationMembership';
import { ListableTile } from '../item/ProductListPicker';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { shippingLabel } from '@/lib/workshop';
import { productPath } from '@/lib/productPath';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import ItemCard from '../home/ItemCard';
import ItemCardSkeleton from '../home/ItemCardSkeleton';
import StorefrontHeader from './StorefrontHeader';
import { catalogCategory, collections, browseCollections, followedCollection, inCategory, availableListings } from './catalog';
import { isStorefrontCard, rememberCard } from '@/lib/rememberCard';
import { resultLabel, storefrontCardId, storefrontProductSearch } from './offerNavigation';
import { savedHomeView, homeReturnUrl, openFromHome, openResultsFromList } from './homeReturn';
import './storefront.css';

const featured = {
  'galeria-na-sciane': ['6ac9e67ecd72ebd1e42008aa','6aaa803383fbb8e32d279574','6aa24692ec7b35348773294b'],
  prezenty: ['6a9eb09e814b4d7c08239ffa','6a01d88db4bd9c7ae504f95b','6aa9307e595c07ef4e70db2e'],
  'poranna-kawa': ['6aa35e74b3a5d8859f37dc35','6a01d88db4bd9c7ae504f95b','6a8b30ef665e4b459b1529fa'],
  'po-zmroku': ['6a04adf6ccb811000cad9e64','6a1c127ae1c35b16a3977cae','6a07a8bec126a0addc73440f'],
};
function cardStep(track) {
  const [first, second] = track.children;
  return second ? second.getBoundingClientRect().left - first.getBoundingClientRect().left : 0;
}

function Rail({ collection, items, params, user }) {
  const track=useRef(null);
  const [paused,setPaused]=useState(false);
  const interaction=useRef({hover:false,focus:false,until:0});
  const automatic=collection.id==='nowosci';
  useEffect(()=>{
    const el=track.current;
    if(!automatic || paused || !el) return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer=window.setInterval(()=>{
      const state=interaction.current;
      if(motion.matches || document.hidden || state.hover || state.focus || Date.now()<state.until) return;
      const rect=el.getBoundingClientRect();
      if(rect.bottom<0 || rect.top>window.innerHeight) return;
      const end=el.scrollWidth-el.clientWidth;
      if(end<=2)return;
      el.scrollTo({left:el.scrollLeft>=end-2?0:Math.min(end,el.scrollLeft+cardStep(el)),behavior:'smooth'});
    },3500);
    return ()=>window.clearInterval(timer);
  },[automatic,paused,items]);
  const navigate = useNavigate();
  const collectionUrl = '/?kolekcja=' + collection.id;
  function openCollection(event) {
    const el = track.current;
    openFromHome(event, navigate, collectionUrl, el.closest('section'), el.scrollLeft / (cardStep(el) || 1));
  }
  const previews=items.slice(0,10);
  const productSearch = storefrontProductSearch(params, collection.id);
  function scroll(step){
    interaction.current.until=Date.now()+7000;
    const el=track.current, end=el.scrollWidth-el.clientWidth;
    const increment=cardStep(el);
    const left=step<0 && el.scrollLeft<=2 ? end : step>0 && el.scrollLeft>=end-2 ? 0 : el.scrollLeft+step*increment;
    el.scrollTo({left,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  return <section id={collection.id} className={'frame shelf '+(collection.intro?'editorial ':'')+collection.id}
    onPointerEnter={e=>{if(e.pointerType==='mouse')interaction.current.hover=true;}}
    onPointerLeave={()=>{interaction.current.hover=false;}}
    onPointerDown={()=>{interaction.current.until=Date.now()+7000;}}
    onPointerUp={()=>{interaction.current.until=Date.now()+7000;}}
    onFocusCapture={()=>{interaction.current.focus=true;}}
    onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))interaction.current.focus=false;}}>

    <div className="shelf-head"><div>{collection.label && <small>{collection.label}</small>}<h2><Link to={collectionUrl} onClick={openCollection}>{collection.name} <sup>↗</sup></Link></h2>{collection.intro && <p>{collection.intro}</p>}</div>
    {previews.length>1 && <div className="arrows">{automatic && <button aria-label={paused?'Wznów przewijanie Nowo dodane':'Wstrzymaj przewijanie Nowo dodane'} aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?'▶':'Ⅱ'}</button>}{[-1,1].map(step=><button key={step} aria-label={collection.name+(step<0?' – przewiń w lewo':' – przewiń w prawo')} onClick={()=>scroll(step)}>{step<0?<ArrowLeft/>:<ArrowRight/>}</button>)}</div>}</div>
    <div ref={track} className="shelf-track" tabIndex={0} aria-label={collection.name}>{previews.map(item=><ListableTile key={item.id} item={item} user={user}><Link id={storefrontCardId(item.id,collection.id)} onClick={rememberCard} to={productPath(item)} state={{listingSearch:productSearch}}>
      <div className="shelf-image">{item.images?.[0] && <img src={item.images[0]} alt="" loading="lazy" decoding="async"/>}</div><div className="caption"><h3>{item.title}</h3><b>{item.price?.toLocaleString('pl-PL')} zł</b></div>{shippingLabel(item.workshop) && <p className="shipping-label">{shippingLabel(item.workshop)}</p>}
    </Link></ListableTile>)}</div>
  </section>;
}
export function Footer({ onOpenCollection } = {}) {
  const {state} = useLocation();
  return <footer className="market-foot"><div className="frame foot-cols">
    <div><Link className="brand-name" to={homeReturnUrl(state)} state={state}><BrandLogo footer/></Link><p>Polskie rękodzieło od niezależnych twórców.</p></div>
    <div><h3>O dzikitarg.pl</h3><Link to="/About">O nas</Link><Link to="/ForCreators">Dla twórców</Link><Link to="/SellerTerms">Zasady sprzedaży</Link></div>
    <div><h3>Pomoc</h3><Link to="/Help">Pytania i kontakt</Link><Link to="/ShippingPayments">Wysyłka i płatności</Link><Link to="/ReturnsComplaints">Zwroty i reklamacje</Link></div>
    <div><h3>Z pracowni</h3><p>Zobacz, co ostatnio pojawiło się w katalogu.</p><Link id="stopka-nowosci" to="/?kolekcja=nowosci" onClick={onOpenCollection}>Nowo dodane →</Link></div>
    </div><div className="frame legal"><span>© {new Date().getFullYear()} dzikitarg.pl</span><Link to="/Terms">Regulamin</Link><Link to="/PrivacyPolicy">Polityka prywatności</Link><Link to="/CookiePolicy">Pliki cookies</Link></div></footer>;
}

export default function Storefront({items,categoryItems,loading,failed,retry,user,favorites,favoriteCounts,creators}) {
  const [params]=useSearchParams(), navigate=useNavigate();
  const searchInput = useRef(null);
  const query=params.get('q')||'', section=params.get('typ')||'';
  const category=catalogCategory(params.get('kategoria'), section);
  const collection=browseCollections.find(c=>c.id===params.get('kolekcja'));
  const filtered=Boolean(query||category), landing=!collection&&!filtered;
  const {pathname, search:locationSearch, hash:publicHash, state} = useLocation();
  const hash = publicHash || (isStorefrontCard(state?.returnCard) ? '#' + state.returnCard : '');
  // Accept previously shared tile links and keep their target in this history entry.
  useLayoutEffect(() => {
    const id = publicHash.slice(1);
    if (isStorefrontCard(id)) {
      navigate({pathname,search:locationSearch}, {replace:true, preventScrollReset:true, state:{...state,returnCard:id}});
    }
  }, [pathname,locationSearch,publicHash,state,navigate]);
  const homeView = savedHomeView(state);
  const returnView = landing ? homeView : state?.resultsReturn;
  const fromHome = !landing && !!homeView;
  const homeUrl = homeReturnUrl(fromHome ? state : null, collection ? '/#' + collection.id : '/');
  const sort = ['rosnaco','malejaco'].includes(params.get('sort')) ? params.get('sort') : 'wybrane';
  const defaultLimit = collection ? 20 : 10;
  const requestedLimit = Number(params.get('limit'));
  const limit = Number.isSafeInteger(requestedLimit) && requestedLimit >= defaultLimit ? requestedLimit : defaultLimit;
  const productSearch = storefrontProductSearch(params);
  const catalog=useMemo(()=>categoryItems ? items : availableListings(items),[items,categoryItems]);
  const feed = useQuery({queryKey:['followedOffers',user?.id],queryFn:base44.workshop.followed,enabled:!!user});
  const personal = collection?.id === followedCollection.id;
  const busy = loading || (personal && feed.isLoading);
  const error = failed || (personal && feed.isError);
  const fulfillment = ['ready','made'].includes(params.get('realizacja')) ? params.get('realizacja') : '';
  const groups=useMemo(()=>Object.fromEntries(collections.map(c=>{
    const picks=featured[c.id]||[];
    const rank=id=>picks.includes(id)?picks.indexOf(id):picks.length;
    return [c.id,catalog.filter(c.matches).sort((a,b)=>rank(a.id)-rank(b.id)||new Date(b.created_date)-new Date(a.created_date))];
  })),[catalog]);
  const visible=useMemo(()=>{
    const list=(personal ? (feed.data || []) : collection?groups[collection.id]:catalog).filter(i=>!fulfillment || i.workshop?.mode===fulfillment).filter(i=>!category||inCategory(i,category,section)).filter(i=>{
      if(!query)return true;
      const searchable=[i.title,i.description,i.subcategory,...(Array.isArray(i.tags)?i.tags:[])].join(' ').toLocaleLowerCase('pl');
      return query.toLocaleLowerCase('pl').split(/\s+/).every(word=>searchable.includes(word));
    });
    if(sort!=='wybrane')list.sort((a,b)=>(Number(a.price)-Number(b.price))*(sort==='rosnaco'?1:-1));
    return list;
  },[collection,groups,catalog,category,section,query,sort,fulfillment,personal,feed.data]);
  const targetIndex = hash.startsWith('#kafelek-') ? visible.findIndex(item=>'#'+storefrontCardId(item.id) === hash) : -1;
  const shown = categoryItems ? visible.length : Math.min(visible.length, Math.max(limit, targetIndex+1));
  useLayoutEffect(()=>{
    if (busy || error || !hash) return;
    const tile = document.getElementById(hash.slice(1));
    if (tile && hash === '#' + returnView?.id) {
      const track = tile.querySelector('.shelf-track');
      const heading = track ? tile.querySelector('h2 a') : tile;
      if (heading) {
        track?.scrollTo({left:returnView.position * cardStep(track), behavior:'instant'});
        if (returnView.categoryScroll != null) {
          heading.closest('.category-bar')?.scrollTo({left:returnView.categoryScroll, behavior:'instant'});
        }
        heading.focus({preventScroll:true});
        // Apply the saved offset after the browser finishes navigating to the fragment.
        const frame = requestAnimationFrame(() => {
          const top = Math.min(returnView.headingTop, window.innerHeight - heading.offsetHeight);
          window.scrollBy({top:heading.getBoundingClientRect().top - top, behavior:'instant'});
        });
        return () => cancelAnimationFrame(frame);
      }
    } else if (hash.startsWith('#kafelek-') || hash.startsWith('#polka-')) {
      tile?.focus({preventScroll:true});
      (tile || document.getElementById('produkty'))?.scrollIntoView({behavior:'instant', block:tile ? 'center' : 'start', inline:'nearest'});
    } else {
      tile?.scrollIntoView({behavior:'instant'});
    }
  },[hash, busy, error, returnView, feed.data]);

  function updateList(nextSort, nextLimit, mode = fulfillment) {
    const next = new URLSearchParams(params);
    if (mode) next.set('realizacja',mode); else next.delete('realizacja');
    if (nextSort === 'wybrane') next.delete('sort'); else next.set('sort',nextSort);
    if (nextLimit === defaultLimit) next.delete('limit'); else next.set('limit',String(nextLimit));
    const newHash = isStorefrontCard(publicHash.slice(1)) ? '' : publicHash;
    navigate({search:next.toString(),hash:newHash},{replace:true,preventScrollReset:true,state:{...state,returnCard:null}});
  }
  function openHomeLink(event, anchor = event.currentTarget) {
    const destination = event.currentTarget.getAttribute('href');
    openFromHome(event, navigate, destination, anchor);
  }
  function search(values, anchor){
    const filters = new URLSearchParams(values);
    if (fulfillment && !values.kategoria) filters.set('realizacja',fulfillment);
    if (sort !== 'wybrane') filters.set('sort',sort);
    openResultsFromList(navigate, '/?'+filters.toString(), anchor, landing);
  }
  function submitSearch(text, anchor) {
    if (!text && !category && !collection && fromHome) {
      navigate(homeUrl,{state});
      return;
    }
    if (query) {
      const next = new URLSearchParams(params);
      if (text) next.set('q',text); else next.delete('q');
      next.delete('limit');
      openResultsFromList(navigate, next.size ? '/?' + next : '/', anchor, false);
    } else if (text) search({q:text}, anchor);
    else if (!landing) navigate(homeUrl,{state});
  }
  function editSearch() {
    searchInput.current?.focus();
    searchInput.current?.select();
  }
  const title=collection?.name || resultLabel(query, section, category?.name) || 'Odkrywaj rękodzieło';
  return <InspirationMembership user={user}><div className="workshop">
    <StorefrontHeader onOpenBrowseLink={landing ? openHomeLink : undefined} homeUrl={fromHome ? homeUrl : undefined} homeState={fromHome ? state : undefined} user={user} query={query} searchInputRef={searchInput} onSearch={submitSearch} onPick={(kategoria,typ,anchor)=>search(typ?{kategoria,typ}:{kategoria},anchor)}/>
    <main>
    {landing && <section className="cover-photo"><div className="frame"><div className="cover-copy"><small>Polskie rękodzieło</small><h1>Znajdź coś<br/><em>swojego.</em></h1><p>Wyjątkowe przedmioty od niezależnych twórców.</p><a className="browse" href="#produkty">Odkryj rękodzieło <ArrowRight size={17}/></a></div></div></section>}
    <section className="frame listing" id="produkty">{!landing && <Link className="back" to={homeUrl} state={fromHome ? state : undefined}>← Strona główna</Link>}
    <div className="listing-head"><div><small>Od niezależnych twórców</small><h2>{title}</h2></div>
    <div className="browse-filters"><label><span>Realizacja</span><select aria-label="Filtruj według realizacji" value={fulfillment} onChange={e=>updateList(sort,defaultLimit,e.target.value)}><option value="">Wszystkie</option><option value="ready">Gotowe do wysyłki</option><option value="made">Na zamówienie</option></select></label>
    <label><span>Sortowanie</span><select aria-label="Sortuj oferty" value={sort} onChange={e=>updateList(e.target.value,defaultLimit)}><option value="wybrane">Wybrane</option><option value="rosnaco">Cena rosnąco</option><option value="malejaco">Cena malejąco</option></select></label></div></div>
    {busy?<div className="offer-grid">{Array.from({length:8},(_,i)=><ItemCardSkeleton key={i}/>)}</div>:error?<p>Nie udało się pobrać ofert. <button onClick={()=>personal && feed.isError ? feed.refetch() : retry()}>Spróbuj ponownie</button></p>:!visible.length?<div className="empty-results">
      <p role="status">{fulfillment ? 'Brak ofert przy wybranym sposobie realizacji.' : query ? 'Nie znaleziono ofert dla tej frazy.' : 'Brak ofert w tym wyborze.'}</p>
      {query && <button type="button" onClick={editSearch}>Zmień frazę</button>}
      {fulfillment && <button type="button" onClick={()=>updateList(sort,limit,'')}>Wyczyść filtr realizacji</button>}
      {!query && !fulfillment && !landing && <Link to={homeUrl} state={state}>Wróć do katalogu →</Link>}
    </div>:<>
    <div className="offer-grid">{visible.slice(0,shown).map(item=><ListableTile key={item.id} item={item} user={user}><ItemCard cardId={storefrontCardId(item.id)} detailState={{...(fromHome ? state : null),listingSearch:productSearch}} item={item} isFavorite={favorites.includes(item.id)} favoritesCount={favoriteCounts[item.id]} creatorName={creators[item.created_by_id]?.name} creatorAvatar={creators[item.created_by_id]?.avatar} showCreator/></ListableTile>)}</div>
    <div className="load-more"><span aria-live="polite">{'Wyświetlono ' + shown + ' z ' + visible.length + ' ofert'}</span>{shown<visible.length&&<button onClick={()=>updateList(sort,shown+20)}>Ładuj więcej</button>}</div></>}
    </section>
    {landing && <>{feed.data?.length > 0 && <Rail user={user} collection={followedCollection} items={feed.data} params={params}/>}<aside className="frame makers"><img src="/brand/pracownie/patera.webp" alt="Ręcznie uformowana ceramiczna patera w dłoniach" loading="lazy"/><div><small>Polskie pracownie</small><h2>Każdy przedmiot<br/>ma swojego <em>twórcę.</em></h2><Link id="poznaj-tworcow" to="/pracownie/" onClick={openHomeLink}>Poznaj twórców →</Link></div></aside>
    {collections.map(c=>groups[c.id].length>0&&<Rail user={user} key={c.id} collection={c} items={groups[c.id]} params={params}/>)}</>}</main><Footer onOpenCollection={landing ? openHomeLink : undefined}/>
  </div></InspirationMembership>;
}
