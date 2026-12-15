import {AddToCart} from './Basket';
import {shippingFrom} from '@/lib/discovery';
import { craftFacts } from '../../../server/productSeo';
import { giftPages, matchesGift, productCategory, catalogHref } from '../../../server/catalogSeo';
import { formatGrosz, tariffs, effectiveSize } from '../../../server/shipping';
import { soldItemLabel } from '@/lib/saleStatus';
import { InspirationMembership } from '../item/InspirationMembership';
import { shippingLabel } from '@/lib/workshop';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import StorefrontHeader from '../storefront/StorefrontHeader';
import { Footer } from '../storefront/Storefront';
import { categories, inCategory } from '../storefront/catalog';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { studioOfferSearch, studioOfferFilters, studioOfferAnchor } from '@/lib/studioOfferFilters';
import { directoryFiltersFrom } from '@/lib/studioDirectoryFilters';
import { homeReturnUrl } from '../storefront/homeReturn';
import { storefrontReturn } from '../storefront/offerNavigation';
import { studioName, studioPath } from '@/lib/studioPath';
import ProductListPicker from './ProductListPicker';
import SizePicker from './SizePicker';
import ProductGallery from './ProductGallery';
import SimilarItems from './SimilarItems';

import CountdownTimer from '../ui/CountdownTimer';
import './product.css';

const LocationMap = React.lazy(() => import('./LocationMap'));
const categoryNames = {handmade:'Rękodzieło', art:'Sztuka', collectibles:'Kolekcje', antiques:'Antyki', vehicles:'Pojazdy', furniture:'Meble', jewelry:'Biżuteria', clothing:'Odzież', electronics:'Elektronika', numismatics:'Numizmatyka', diy:'DIY'};
const catalogUrl = params => catalogHref(new URLSearchParams(params));
const money = value => value == null ? 'Cena niepodana' : Number(value).toLocaleString('pl-PL') + ' zł';

export default function WorkshopProduct({ item, user, seller, favorite, save, follow, toggleFollow, contact, negotiate, buy, bid, condition, era, reviewCount, soldCount }) {
  const navigate = useNavigate();
  const [mapOpen, setMapOpen] = useState(false);
  const variants = item.size_variants || [];
  const {search, state} = useLocation();
  const requestedSize = new URLSearchParams(search).get('rozmiar');
  const [selectedSize, setSelectedSize] = useState(() => variants.some(row => row.size === requestedSize) ? requestedSize : '');
  const selected = variants.find(option => option.size === selectedSize);
  const [ended, setEnded] = useState(false);
  const isAuction = item.type === 'auction';
  const active = bid.auction?.status === 'active' && (!bid.auction.end_time || new Date(bid.auction.end_time) > new Date()) && !ended;
  const available = item.status === 'available' && (isAuction ? active : item.quantity !== 0);
  const size = effectiveSize(item.shipping_size);
  const fees = tariffs[size];
  const stock = item.status === 'sold' ? soldItemLabel(item) : item.status === 'reserved' ? 'Zarezerwowane' :
    isAuction && bid.loading ? 'Ładowanie aukcji' : isAuction ? (available ? 'Aukcja trwa' : 'Licytacja niedostępna') :
    !available ? 'Niedostępne' : item.quantity === 1 ? 'Dostępna 1 sztuka' : item.quantity > 1 ? 'Dostępne: ' + item.quantity + ' szt.' : 'Dostępne';
  const category = categories.find(c => inCategory(item,c));
  const section = category?.sections.find(([name]) => inCategory(item, category, name))?.[0];
  const title = (item.title || 'Oferta').replace(/\s*\|\s*handmade\s*$/i,'');
  const quoted = title.match(/^(.+?)\s+[„“"](.+?)[”"]$/);
  const headline = (quoted?.[2] || title).split(/\s+/);
  const accent = headline.pop();
  const rawDescription = (item.description || '').trim();
  const firstLine = rawDescription.split(/\r?\n/,1)[0];
  const firstSentence = firstLine.split(/(?<=[.!?])\s/,1)[0];
  const headingKey = value => value.normalize('NFC').replace(/\s+/g,' ').trim().replace(/[.!?]+$/u,'').toLocaleLowerCase('pl');
  const titleKeys = [title, item.title, quoted?.[2]].filter(Boolean).map(headingKey);
  const repeatedHeading = [firstLine,firstSentence].find(part=>part && titleKeys.includes(headingKey(part)));
  const description = repeatedHeading ? rawDescription.slice(repeatedHeading.length).trimStart() : rawDescription;
  const intro = repeatedHeading ? '' : firstSentence;
  const listing = storefrontReturn(search || state?.listingSearch,item.id);
  const listingState = listing ? {...state,returnCard:listing.card} : state;
  const fromStudio = new URLSearchParams(search).get('z') === 'pracowni';
  const {data:portfolio} = useQuery({
    queryKey:['portfolio', item.created_by],
    queryFn:()=>base44.entities.Portfolio.filter({artist_email:item.created_by}),
    select:rows=>rows[0],
    enabled:fromStudio && !!item.created_by,
  });
  const maker = studioName(seller, portfolio);
  const studioLink = seller?.id ? studioPath(seller) + (fromStudio ?
    studioOfferSearch(search,studioOfferFilters(search)) + '#' + studioOfferAnchor(item.id) : '') : null;
  const MakerIdentity = studioLink ? Link : 'div';
  const d = item.workshop || {};
  const process = d.photos?.filter(photo=>photo.process && item.images?.includes(photo.src)) || [];
  const explore = [...productCategory(item),...giftPages.filter(p=>!isAuction && matchesGift(item,p.id))];
  const facts = [...craftFacts(item),['Kategoria', category?.name || categoryNames[item.category]], ['Podkategoria', section], ['Stan', condition], ['Okres', era], ['Nr ogłoszenia', item.id.slice(-8).toUpperCase()]];
  return <InspirationMembership user={user}><div className="workshop product-detail">
    <StorefrontHeader user={user} query="" onSearch={q=>navigate(q ? catalogUrl({q}) : '/')} onPick={(kategoria,typ)=>navigate(catalogUrl(typ ? {kategoria,typ} : {kategoria}))} />
    <main className="product-wrap frame">
      <nav className="crumb" aria-label="Ścieżka nawigacji"><Link to={listing?.onHome ? listing.href : homeReturnUrl(state)} state={listing?.onHome ? listingState : state}>Strona główna</Link>
        {fromStudio && studioLink ? <>
          <span aria-hidden="true">›</span><Link to={'/pracownie/'+directoryFiltersFrom(search)} state={state}>Pracownie</Link>
          <span aria-hidden="true">›</span><Link to={studioLink} state={state}>{maker}</Link>
          <span aria-hidden="true">›</span><span aria-current="page">{title}</span>
        </> : listing?.label ? <>
          <span aria-hidden="true">›</span><Link to={listing.href} state={listingState}>{listing.label}</Link>
          <span aria-hidden="true">›</span><span aria-current="page">{title}</span>
        </> : <>
        {category && <><span>›</span><Link to={catalogUrl({kategoria:category.name})}>{category.name}</Link></>}
        {section && <><span>›</span><Link to={catalogUrl({kategoria:category.name,typ:section})}>{section}</Link></>}
        </>}
      </nav>
      <section className="spread" aria-labelledby="product-title">
        <div><ProductGallery workshop={d} images={Array.isArray(item.images) ? item.images.filter(Boolean) : []} title={title} />
          {item.status === 'sold' && item.workshop?.repeat && item.created_by !== user?.email &&
            <button className="buy-btn repeat-order" onClick={()=>contact(true)}>Zamów podobną pracę</button>}
        </div>
        <div className="purchase">
          <div className="overline">{quoted?.[1] || section || category?.name || categoryNames[item.category] || 'Przedmiot'}</div>
          <h1 id="product-title">{headline.length > 0 && headline.join(' ') + ' '}<em>{accent}</em></h1>
          {intro && <p className="summary">{intro.length > 180 ? intro.slice(0,177).trimEnd() + '…' : intro}</p>}
          {variants.length > 0 && <SizePicker variants={variants} value={selected?.size || ''} onChange={setSelectedSize}/>}
          <div className="price-line"><strong>{variants.length > 0 && !selected && 'od '}{money(isAuction ? bid.auction?.current_bid || bid.auction?.starting_price || item.price : selected?.price ?? item.price)}</strong><span><i style={{opacity:available ? 1 : .4}} />{stock}</span></div>
          {shippingLabel(item.workshop) && <p className="shipping-label">{shippingLabel(item.workshop)}</p>}
          {available && !isAuction && <div className="delivery-terms">
            <p>{fees.paczkomat !== null && 'Paczkomat ' + formatGrosz(fees.paczkomat) + ' · '}{fees.courier !== null && 'Kurier ' + formatGrosz(fees.courier) + ' · '}{size === 'pickup_only' ? 'Tylko odbiór osobisty' : 'Gabaryt ' + size + ' za sztukę'}</p>
            {shippingFrom(item)!=null && <p><strong>Z wysyłką od {formatGrosz(Math.round((selected?.price ?? item.price)*100)+shippingFrom(item))}</strong></p>}
            {!shippingLabel(item.workshop) && <p>Termin nadania do ustalenia z twórcą.</p>}
            <p>Płatność · {item.available_payment_methods?.map(m=>({stripe:'Karta lub BLIK',blik:'BLIK na telefon',transfer:'Przelew bankowy'})[m]).join(' lub ') || 'Twórca prześle dane do wpłaty po zamówieniu'}</p>
            <p>Odbiór osobisty jest bezpłatny po uzgodnieniu ze sprzedawcą.</p>
          </div>}
          {isAuction && bid.auction && <div className="bid-details">
            {active && bid.auction.end_time && <CountdownTimer endTime={bid.auction.end_time} onEnd={()=>setEnded(true)} />}
            <p>Liczba ofert: {bid.auction.bid_count || 0}{bid.last && ' · Ostatnia oferta: ' + money(bid.last.amount)}</p>
            {available && <p>Minimalna oferta: {money(bid.min)}</p>}
          </div>}

          {!isAuction && item.workshop?.personalization && <div className="my-4 space-y-1 text-sm [overflow-wrap:anywhere]">
            <strong>Personalizacja w cenie</strong>
            {item.workshop.personalization.prompt && <p className="whitespace-pre-wrap">{item.workshop.personalization.prompt}</p>}
            <p>{item.workshop.personalization.required ? 'Wpisz treść przy składaniu zamówienia' : 'Treść możesz wpisać przy składaniu zamówienia'} · do {item.workshop.personalization.limit} znaków</p>
          </div>}
          <div className="action-row">
            {available && isAuction && user && <input aria-label="Twoja oferta w złotych" type="number" min={bid.min} step=".01" value={bid.amount} onChange={e=>bid.setAmount(e.target.value)} placeholder={String(bid.min)} />}
            {available && <button className="buy-btn" onClick={isAuction ? bid.submit : () => buy(selected?.size)} disabled={(variants.length > 0 && !selected) || isAuction && user && (!Number.isFinite(parseFloat(bid.amount)) || Number(bid.amount)<bid.min || bid.pending)}>
              {isAuction ? user ? 'Licytuj' : 'Zaloguj się, aby licytować' : 'Kup teraz'} <ArrowRight size={18} /></button>}
            <button className="save" disabled={save.pending} aria-label={favorite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'} aria-pressed={!!favorite} onClick={save.run}><Heart size={21}/></button>
          </div>
          <ProductListPicker key={item.id} item={item} user={user}/>
          {bid.error && <p role="alert">Nie udało się złożyć oferty. Sprawdź aktualną kwotę.</p>}
          {available && !isAuction && user?.email!==item.created_by && <AddToCart item={item} size={selected?.size}/>}
          {available && item.negotiable && !isAuction && <button className="detail-link" onClick={negotiate}>Negocjuj cenę</button>}
          <div className="maker-mini">
            <MakerIdentity className="maker-identity" {...(studioLink ? {to:studioLink, state, 'aria-label':'Pracownia: ' + maker} : {})}>
              <span className="avatar">{seller?.avatar_url ? <img src={seller.avatar_url} alt=""/> : maker.charAt(0)}</span>
              <div><small>Twórca</small><strong>{maker}{studioLink && ' ↗'}</strong><span>{item.city}</span></div>
            </MakerIdentity>
            {item.created_by && <button onClick={()=>contact(false)}>Zapytaj twórcę o szczegóły lub personalizację ↗</button>}
          </div>
          {['care','packing'].map(key=>item.workshop?.[key] && <details key={key}><summary>{key==='care'?'Pielęgnacja':'Pakowanie'}</summary><p style={{whiteSpace:'pre-wrap'}}>{item.workshop[key]}</p></details>)}
          <details><summary>Wysyłka i płatności</summary><p>Sprawdź <Link to="/ShippingPayments">informacje o dostawie i metodach płatności</Link>.</p></details>
          {item.created_by && <details><summary>Więcej o sprzedającym</summary><div className="seller-actions">
            <button onClick={toggleFollow}>{follow ? 'Przestań obserwować' : 'Obserwuj twórcę'}</button>
            {reviewCount > 0 && <span>Opinie: {reviewCount}</span>}{soldCount > 0 && <span>Sprzedane przedmioty: {soldCount}</span>}
            {seller?.phone && seller.show_phone !== false && <a href={'tel:'+seller.phone}>Zadzwoń do sprzedającego</a>}
            {seller?.show_email && seller.email && <a href={'mailto:'+seller.email}>{seller.email}</a>}
          </div></details>}
        </div>
      </section>
      <section className="story"><div><div className="overline">Opis przedmiotu</div><h2>{section === 'Kubki i filiżanki' && /kubek/i.test(title) ? 'O tym kubku' : 'O przedmiocie'}</h2></div>
        <div className="storycopy">{description && <p>{description}</p>}<dl>{facts.filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {(d.story || process.length>0) && <div className="offer-process"><h3>Jak powstała ta praca</h3>{d.story && <p>{d.story}</p>}
            {process.map(p=><img key={p.src} loading="lazy" src={p.src} alt={p.alt || title}/>)}</div>}
          {d.question && d.answer && <details><summary>{d.question}</summary><p>{d.answer}</p></details>}
          {item.tags?.length > 0 && <p className="product-tags">{item.tags.map((tag,i)=><Link key={i} to={catalogUrl({q:tag})}>#{tag}</Link>)}</p>}
          {(item.lat || item.city) && <details onToggle={e=>setMapOpen(e.currentTarget.open)}><summary>Lokalizacja{item.city && ' · ' + item.city}</summary>{mapOpen && <React.Suspense fallback={<p>Ładowanie mapy…</p>}><LocationMap item={item} user={user} /></React.Suspense>}</details>}
        </div>
      </section>
      <nav className="occasion-links" aria-label="Odkryj więcej">{explore.map(p=><Link key={p.path} to={p.path}>{p.name}</Link>)}
        {studioLink && <Link to={studioLink} state={state}>Więcej prac tego twórcy ↗</Link>}</nav>
      <SimilarItems item={item} workshop />
    </main><Footer />
  </div></InspirationMembership>;
}
