import { catalogHref } from '../../../server/catalogSeo';
import { InspirationMembership } from '../item/InspirationMembership';
import { ListableTile } from '../item/ProductListPicker';
import { shippingLabel } from '@/lib/workshop';
import React, { useLayoutEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import StorefrontHeader from '../storefront/StorefrontHeader';
import { Footer } from '../storefront/Storefront';
import { listingCategories } from '../../../server/listingCategories';
import { studioCategory as categoryFor } from '../../../server/studioCategory';
import { productPath } from '@/lib/productPath';
import { studioOfferFilters, studioOfferSearch, studioOfferAnchor } from '@/lib/studioOfferFilters';
import { rememberCard } from '@/lib/rememberCard';
import { homeReturnUrl } from '../storefront/homeReturn';
import { directoryCardAnchor, directoryFiltersFrom } from '@/lib/studioDirectoryFilters';
import { studioName } from '@/lib/studioPath';
import './studio.css';
import PortfolioCard from './PortfolioCard';

const choices = ['6a01d88db4bd9c7ae504f95b','6aa1b97768be737ff2548bca','6aac460c30222549564684ed','6af3ba4cd99b1cb4fa1823c0'];
const categoryOrder = listingCategories.map(group => group.label);
function picked(item) {
  const index = choices.indexOf(item.id);
  return index === -1 ? choices.length : index;
}
function StudioOffers({items, user, loading, failed, retry}) {
  const {search, hash, state} = useLocation();
  const navigate = useNavigate();
  const filters = studioOfferFilters(search);
  const {category, order, limit} = filters;
  const productSearch = studioOfferSearch(search, filters, true);
  function updateFilters(changes) {
    const nextHash = hash.startsWith('#oferta-') && ('category' in changes || 'order' in changes) ? '#oferty' : hash;
    navigate({search:studioOfferSearch(search, {...filters, ...changes}), hash:nextHash}, {replace:true, preventScrollReset:true,state});
  }
  const groups = useMemo(()=>{
    const present = new Set(items.map(categoryFor));
    return [...new Set([...categoryOrder, ...present])].filter(name=>present.has(name));
  }, [items]);
  const visible = useMemo(()=>{
    const result = items.filter(i=>!category || categoryFor(i) === category);
    return result.sort((a,b)=>{
      if (order === 'asc' || order === 'desc') return (Number(a.price)-Number(b.price)) * (order === 'asc' ? 1 : -1);
      const rank = order === 'picked' ? picked(a)-picked(b) : 0;
      return rank || String(b.created_date).localeCompare(String(a.created_date));
    });
  },[items,category,order]);
  const targetIndex = hash.startsWith('#oferta-') ? visible.findIndex(item=>'#'+studioOfferAnchor(item.id) === hash) : -1;
  const shown = Math.min(visible.length, Math.max(limit,targetIndex+1));
  return <section id="oferty" className="studio-offers"><div className="offer-head">
    <h2>Oferty z pracowni {!loading && !failed && <span>{visible.length}</span>}</h2>
    {items.length > 1 && <label className="order">Sortuj <select value={order} onChange={e=>updateFilters({order:e.target.value, limit:8})}>
      <option value="picked">Wybrane</option><option value="new">Najnowsze</option><option value="asc">Cena rosnąco</option><option value="desc">Cena malejąco</option>
    </select></label>}</div>
    {groups.length > 1 && <div className="offer-filters" role="group" aria-label="Kategorie ofert">{['',...groups].map(g=>
      <button key={g} aria-pressed={category===g} onClick={()=>updateFilters({category:g, limit:8})}>{g||'Wszystkie'}</button>)}</div>}
    {loading ? <p role="status">Ładowanie ofert…</p> : failed ? <p>Nie udało się pobrać ofert. <button onClick={retry}>Spróbuj ponownie</button></p> :
      !visible.length ? <p>Obecnie w tej pracowni nie ma dostępnych ofert.</p> :
      <><div className="studio-cards">{visible.slice(0,shown).map(item=><ListableTile key={item.id} item={item} user={user}><Link id={studioOfferAnchor(item.id)} onClick={rememberCard} state={state} className="studio-card" to={productPath(item) + productSearch}>
        <div className="card-photo">{item.images?.[0] ? <img loading="lazy" decoding="async" alt="" src={item.images[0]} /> : <span>Brak zdjęcia</span>}</div>
        <div className="card-cat">{categoryFor(item)}{item.type==='auction' && ' · Aukcja'}</div><h3>{item.title}</h3>
        {shippingLabel(item.workshop) && <p className="shipping-label">{shippingLabel(item.workshop)}</p>}
        {item.price != null && <b>{Number(item.price).toLocaleString('pl-PL')} zł</b>}
      </Link></ListableTile>)}</div><div className="studio-paging"><p aria-live="polite">Wyświetlono {shown} z {visible.length} ofert</p>
      {visible.length>shown && <button className="studio-more" onClick={()=>updateFilters({limit:shown+20})}>Pokaż więcej ofert ↓</button>}</div></>}
  </section>;
}

export default function CreatorStudio({studio, user, portfolio, items, loading, failed, retry, follow, followPending, onFollow, onContact, reviews, trust, trustFailed, reviewAllowed, onReview, followersCount, soldCount}) {
  const navigate = useNavigate();
  const { hash, search, state } = useLocation();
  const images = (portfolio?.images || []).filter(Boolean);
  const name = studioName(studio.seller, portfolio);
  const words = name.split(/\s+/);
  const surname = words.pop();
  const city = studio.seller?.city || items.find(i=>i.city)?.city;
  const bio = portfolio?.bio || studio.seller?.bio;
  const offerImages = items.map(i=>i.images?.[0]).filter(Boolean);
  const hero = images[0] || offerImages[0] || studio.seller?.avatar_url;
  const detail = (images.length ? images : offerImages).find(src=>src!==hero);
  const catalog = values=>navigate(catalogHref(new URLSearchParams(values)));
  React.useEffect(()=>{
    if(studio.seller?.id)window.dispatchEvent(new CustomEvent('dzikitarg:metric',{detail:{kind:'view_studio',item_id:studio.seller.id}}));
  },[studio.seller?.id]);
  const own = Boolean(user?.email && user.email === studio.email);
  useLayoutEffect(()=>{
    if (!hash) return;
    if (hash.startsWith('#oferta-')) {
      if (loading) return;
      const tile = document.getElementById(hash.slice(1));
      tile?.focus({preventScroll:true});
      (tile || document.getElementById('oferty'))?.scrollIntoView({behavior:'instant', block:tile ? 'center' : 'start'});
    } else {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash, loading]);
  const directoryLink = '/pracownie/' + directoryFiltersFrom(search) + '#' + directoryCardAnchor(studio.path);
  const traits = portfolio?.styles?.slice(0,3).join(', ');
  return <InspirationMembership user={user}><div className="workshop creator-studio">
    <StorefrontHeader directoryLink={directoryLink} user={user} query="" onSearch={q=>q?catalog({q}):navigate('/')} onPick={(kategoria,typ)=>catalog(typ?{kategoria,typ}:{kategoria})}/>
    <main className="frame studio-page"><nav className="studio-crumb" aria-label="Ścieżka nawigacji"><Link to={homeReturnUrl(state)} state={state}>Strona główna</Link><span aria-hidden="true">›</span><Link to={directoryLink} state={state}>Pracownie</Link><span aria-hidden="true">›</span><span aria-current="page">{studio.sourceTitle ? `Autor oferty „${studio.sourceTitle}”` : name}</span></nav>
    <section className={'studio-hero'+(!hero?' text-only':'')}><div className="studio-intro"><div className="studio-kicker">Pracownia{city && ' · '+city}</div>
      <h1>{words.length>0 && <>{words.join(' ')} <br/></>}<em>{surname}</em></h1>
      {trust?.completed && <Link to={{search,hash:'#opinie'}} className="studio-textbtn">✓ Potwierdzona sprzedaż{trust.rated>0 && ' · '+trust.average+'/5 ('+trust.rated+')'}</Link>}
      {traits && <p>{traits}</p>}
      <div className="studio-actions"><Link className="studio-primary" to={{search,hash:'#oferty'}} state={state}>Zobacz oferty ↓</Link><Link className="studio-textbtn" to={{search,hash:'#o-pracowni'}} state={state}>O pracowni</Link></div></div>
      {hero && <Link to={{search,hash:images.length?'#o-pracowni':'#oferty'}} state={state} className={'studio-photo'+(!detail?' single-photo':'')}><img className="at-work" src={hero} alt=""/>
        {detail && <img className="painting" src={detail} alt=""/>}<span className="photo-caption">{images.length?'Z portfolio twórcy':'Z ofert twórcy'} ↗</span></Link>}
    </section>
    <StudioOffers items={items} user={user} loading={loading} failed={failed} retry={retry}/>
    <section id="o-pracowni">
      {own && portfolio && <div className="mb-3 flex justify-end">
        <Link className="studio-primary" to="/ArtistPortfolio?tryb=edycja">Edytuj portfolio</Link>
      </div>}
      {portfolio ? <PortfolioCard portfolio={{...portfolio,bio}} sellerInfo={studio.seller}/> :
        <div className="studio-about text-only"><div><div className="fine-label">Twórca</div><h2>O pracowni</h2>{bio && <p>{bio}</p>}</div></div>}
      {(followersCount>0 || soldCount>0) && <p className="studio-stats">{[followersCount>0 && 'Obserwujący: '+followersCount,soldCount>0 && 'Sprzedane przedmioty: '+soldCount].filter(Boolean).join(' · ')}</p>}
      <div className="studio-links">
      {!own && studio.seller && <button disabled={followPending} aria-pressed={!!follow} onClick={onFollow}>{follow?'Przestań obserwować':'Obserwuj twórcę'}</button>}
      {!own && items.length>0 && <button onClick={onContact}>Napisz do twórcy</button>}</div>
    </section>
    <details className="studio-reviews" id="opinie" open={hash==='#opinie'||undefined}><summary>Opinie o twórcy ({reviews.length})</summary>
      <p>Średnia obejmuje wyłącznie zakupy opłacone i oznaczone jako dostarczone. Po otrzymaniu pracy możesz ją ocenić w zakładce „Moje zakupy”.</p>
      {trust?.timing && <p>Wysyłka oznaczona w terminie dla {trust.timing.percent}% zamówień (próba {trust.timing.count}). Liczymy od potwierdzenia wpłaty do oznaczenia wysyłki przez sprzedawcę według terminu z oferty. Dni robocze liczymy od poniedziałku do piątku, również w święta.</p>}
      {reviews.map(r=><article key={r.id}><strong>{r.rating}/5 · {r.verified?'Potwierdzony zakup':'Opinia archiwalna bez potwierdzenia'}</strong> · {r.date}
      {r.photo && <a href={r.photo}><img style={{maxWidth:'12rem'}} loading="lazy" src={r.photo} alt="Zdjęcie pracy od kupującego"/></a>}{r.comment && <p>{r.comment}</p>}</article>)}
      {trustFailed?<p>Nie udało się pobrać ocen.</p>:trust && !reviews.length && <p>Nie dodano jeszcze opinii.</p>}{reviewAllowed && studio.seller && <button onClick={onReview}>Oceń w Moich zakupach</button>}</details>
    </main><Footer/>
  </div></InspirationMembership>;
}
