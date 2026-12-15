import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, Image as ImageIcon } from 'lucide-react';
import { maxSizeLength, maxSizeVariants, sizeKey, supportsSizes } from '../../../server/sizeVariants';
import FulfillmentFields from './FulfillmentFields';
import { shippingLabel } from '@/lib/workshop';
import ProductGallery from '../item/ProductGallery';
import { craftFacts } from '../../../server/productSeo';
import OfferDetails from './OfferDetails';
import OfferSuggestion from './OfferSuggestion';
import OfferPhotos from './OfferPhotos';
import './offerForm.css';

const currency = new Intl.NumberFormat('pl-PL', {style:'currency',currency:'PLN',minimumFractionDigits:0,maximumFractionDigits:2});
const durations = {24:'24 godziny',48:'48 godzin',72:'72 godziny',168:'7 dni'};

export default function WorkshopOfferForm({allowSeries,applyTags,itemId, data, setData, type, setType, images, setImages, upload, categories,
  busy, setBusy, accepted, setAccepted, publish, pending, publishError, editing = false, auctionPrice, account, draftSaved, publication, children}) {
  const [review,setReview] = useState(false);
  const [missingPhoto,setMissingPhoto] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const [autoPhotos, setAutoPhotos] = useState(null);
  const heading = useRef(null);
  const submit = useRef(null);
  const category = categories.find(c=>c.id===data.category);
  const subcategory = category?.subcategories.find(option => option.id === data.subcategory);
  const auction = type==='auction';
  const priceKey = auction ? 'startingPrice' : 'price';
  const showSizes = !auction && supportsSizes(data.subcategory);
  const variants = showSizes ? data.size_variants || [] : [];
  const [sizeError, setSizeError] = useState('');
  function setVariants(rows) {
    change('size_variants', rows);
    setSizeError('');
  }
  function editVariant(index, key, value) {
    setVariants(variants.map((row, i) => i === index ? {...row, [key]:value} : row));
  }
  const price = editing && auction ? auctionPrice : data[priceKey];
  const change = (key,value) => setData(previous=>({...previous,[key]:value}));

  const maySplit=allowSeries && !auction && !editing && !data.size_variants?.length && images.length>=2 && images.length<=10 && new Set(images).size===images.length;
  const series=maySplit && data.series;
  function check(e) {
    if(data.series && !maySplit)change('series',null);
    if(series){
      const names=[data.title,...images.slice(1).map(src=>series[src]?.title||'')].map(t=>t.trim().toLowerCase());
      if(names.some(n=>n.length<2)||new Set(names).size!==names.length){e.preventDefault();setSizeError('Nadaj każdej pracy inną nazwę.');return}
      setSizeError('');
    }
    e.preventDefault();
    if (busy) return;
    if (!images.length && !(editing && data.allowEmptyGallery)) {
      setMissingPhoto(true);
      document.querySelector('.offer-add input')?.focus();
      return;
    }
    const names = variants.map(row => sizeKey(row.size));
    if (names.includes('') || new Set(names).size !== names.length) {
      setSizeError('Podaj różne nazwy dla wszystkich rozmiarów.');
      return;
    }
    setReview(true);
    requestAnimationFrame(()=>heading.current?.focus());
  }

  return <main className={'offer-editor'+(review?' reviewing':'')}>
    <h1>{review?'Sprawdź ofertę':<>{editing ? 'Edytuj swoją' : 'Dodaj swoją'} <em>pracę.</em></>}</h1>
    {draftSaved && <p className="offer-note draft-status">Szkic zapisany w tej przeglądarce.</p>}
    {!review && <a className="offer-preview-jump" href="#podglad-oferty">Zobacz podgląd ↓</a>}
    <div className="offer-columns">
      <form hidden={review} onSubmit={check}>
        {!editing && <label className="offer-check"><input type="checkbox" checked={useAi}
          onChange={event => { setUseAi(event.target.checked); setAutoPhotos(null); }}/>
          <span>Podpowiedzi ze zdjęcia. OpenAI przeanalizuje maksymalnie 3 pierwsze zdjęcia po zakończeniu dodawania i zaproponuje tytuł, opis, kategorię, frazy wyszukiwania i opisy ujęć. Sprawdź propozycje przed publikacją.</span></label>}
        <OfferPhotos onUploadComplete={!editing && useAi ? setAutoPhotos : undefined} images={images} setImages={setImages} upload={upload} busy={busy} setBusy={setBusy} requiredError={missingPhoto}/>
        {(editing || useAi) && !busy && images[0] && <OfferSuggestion applyTags={applyTags} key={JSON.stringify(images.slice(0, 3))}
          photos={images.slice(0, 3)} autoPhotos={editing?null:autoPhotos} categories={categories} data={data} setData={setData}/>}
        <section><h2>O przedmiocie</h2>
          <label className="offer-field">Nazwa pracy<input required value={data.title} onChange={e=>change('title',e.target.value)} placeholder="np. Lampa z drewna „Żar”"/></label>
          <label className="offer-field"><span id="offer-description-label">Opis</span><textarea aria-labelledby="offer-description-label" rows="4" value={data.description} onChange={e=>change('description',e.target.value)} placeholder="Opisz materiały, wymiary i sposób wykonania."/></label>
          {!editing && <label className="offer-field">Stan przedmiotu
            <select value={data.condition || ''} onChange={event => change('condition', event.target.value)}>
              <option value="">Wybierz stan</option>
              <option value="new">Nowy</option>
              <option value="used">Używany</option>
            </select>
          </label>}
          <div className="offer-pair"><label className="offer-field"><span id="offer-category-label">Kategoria</span><select aria-labelledby="offer-category-label" required={!editing} value={data.category} onChange={e=>setData(previous=>({...previous,category:e.target.value,subcategory:''}))}>
            <option value="" disabled={editing && !!data.category}>Wybierz kategorię</option>{categories.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
          </select></label>
          {!!category?.subcategories.length && <label className="offer-field"><span id="offer-subcategory-label">Podkategoria</span><select aria-labelledby="offer-subcategory-label" value={data.subcategory} onChange={e=>change('subcategory',e.target.value)}>
            <option value="">Wybierz podkategorię</option>{category.subcategories.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
          </select></label>}</div>
          <OfferDetails {...{itemId,data,images,change,price,type,variants}}/>
        </section>
        <section><div className="offer-row"><h2>Cena i sprzedaż</h2>{editing ? <span className="offer-note">{auction ? 'Aukcja' : 'Stała cena'}</span> : <div className="offer-modes" role="group" aria-label="Sposób sprzedaży">
          <button type="button" aria-pressed={!auction} onClick={()=>setType('listing')}>Stała cena</button><button type="button" aria-pressed={auction} onClick={()=>setType('auction')}>Aukcja</button>
        </div>}</div>
        {editing && auction ? <p className="offer-note">Cena wynika z przebiegu licytacji.</p> : <>
        <div className="offer-pair">
          {!variants.length && <label className="offer-field">{auction?'Cena wywoławcza (zł)':'Cena (zł)'}<input type="number" min={editing && data.allowZeroPrice ? 0 : 0.01} step="0.01" inputMode="decimal" required placeholder="0,00" value={price} onChange={e=>change(priceKey,e.target.value)}/></label>}
          {auction ? <label className="offer-field"><span id="offer-duration-label">Czas trwania</span><select aria-labelledby="offer-duration-label" value={data.auctionDuration} onChange={e=>change('auctionDuration',e.target.value)}>{Object.entries(durations).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label> :
          <label className="offer-field">Liczba sztuk<input type="number" min={editing && data.allowZeroStock ? 0 : 1} step="1" required value={data.quantity} onChange={e=>change('quantity',e.target.value)}/></label>}
        </div>
        {showSizes && <fieldset className="offer-sizes"><legend>Ceny według rozmiaru</legend>
          {variants.map((row, i) => <div key={i} className="offer-size-row">
            <label className="offer-field">Rozmiar<input required maxLength={maxSizeLength} placeholder="np. 30 × 40 cm" value={row.size} onChange={e=>editVariant(i,'size',e.target.value)}/></label>
            <label className="offer-field">Cena (zł)<input type="number" inputMode="decimal" required min="0.01" max="9999999999.99" step="0.01" value={row.price} onChange={e=>editVariant(i,'price',e.target.value)}/></label>
            <button type="button" aria-label={'Usuń rozmiar ' + (row.size || i + 1)} onClick={()=>setVariants(variants.filter((_, n)=>n!==i))}>Usuń</button>
          </div>)}
          {sizeError && <p role="alert" className="offer-error">{sizeError}</p>}
          {variants.length < maxSizeVariants && <button type="button" onClick={()=>setVariants([...variants,{size:'',price:variants.length ? '' : data.price}])}>Dodaj rozmiar</button>}
        </fieldset>}
        {auction ? <label className="offer-field">Minimalne podbicie (zł)<input type="number" min="0.01" step="0.01" required value={data.bidIncrement} onChange={e=>change('bidIncrement',e.target.value)}/></label> :
          <label className="offer-check"><input type="checkbox" checked={data.negotiable} onChange={e=>change('negotiable',e.target.checked)}/>Cena do negocjacji</label>}</>}
        </section>
        <FulfillmentFields account={account} value={data.workshop} change={v=>change('workshop',v)}/>
        {maySplit && <section><label className="offer-check"><input type="checkbox" checked={!!series} onChange={e=>change('series',e.target.checked?{}:null)}/>Seria prac · osobna oferta dla każdego zdjęcia</label>
          {series && <><p className="offer-note">Pierwsze zdjęcie użyje głównej nazwy i ceny. Wszystkie prace mają ten sam opis, liczbę sztuk, kategorię i warunki wysyłki. Sprawdź zgodność przed publikacją.</p>
            {images.slice(1).map(src=><div key={src} className="offer-pair"><img width="72" alt="" src={src}/>
              <label className="offer-field">Nazwa pracy<input required maxLength={180} value={series[src]?.title||''} onChange={e=>change('series',{...series,[src]:{...series[src],title:e.target.value}})}/></label>
              <label className="offer-field">Cena w zł<input required type="number" step=".01" min=".01" value={series[src]?.price||''} onChange={e=>change('series',{...series,[src]:{...series[src],price:e.target.value}})}/></label></div>)}
            {sizeError && <p role="alert">{sizeError}</p>}</>}
        </section>}
        {publication}
        <details className="offer-extra"><summary>{editing ? 'Dodatkowe informacje' : 'Dodatkowe informacje i dostawa'}</summary><div>{children}</div></details>
        <button ref={submit} className="offer-primary" type="submit" disabled={busy}>Sprawdź ofertę <ArrowRight size={16}/></button>
      </form>
      <aside id="podglad-oferty" className="offer-preview" aria-label="Podgląd oferty">
        <p className="offer-caption" ref={heading} tabIndex="-1"><Eye size={16}/> Podgląd oferty</p>
        {images.length ? <div className="product-detail offer-gallery"><ProductGallery key={JSON.stringify(images)} images={images} workshop={data.workshop} title={data.title || 'Zdjęcie oferty'}/></div> : <div className="offer-cover blank"><ImageIcon size={32}/><span>Dodaj zdjęcie główne</span></div>}
        <div className="offer-copy">
          {category && <p className="offer-category">{category.label}{subcategory && <> › {subcategory.label}</>}</p>}
          <h3>{data.title || 'Nazwa pracy'}</h3>
          {variants.length ? <ul>{variants.map((row,i)=><li key={i}>{row.size || 'Rozmiar'} · {row.price ? currency.format(row.price) : 'Podaj cenę'}</li>)}</ul> : <p className="offer-amount">{price != null && price !== '' && Number(price)>=0 ? (auction && !editing?'Od ':'')+currency.format(price) : 'Podaj cenę'}</p>}
          {shippingLabel(data.workshop) && <p>{shippingLabel(data.workshop)}</p>}
          <p className="offer-description">{data.description || 'Tutaj pojawi się opis Twojej pracy.'}</p>
          {craftFacts(data).map(([label,value])=><p key={label}><strong>{label}</strong> {value}</p>)}
          {data.workshop?.story && <p className="offer-description">{data.workshop.story}</p>}
          {data.workshop?.question && data.workshop?.answer && <p><strong>{data.workshop.question}</strong> {data.workshop.answer}</p>}
        </div>
        {review && <form className="offer-confirm" onSubmit={e=>{e.preventDefault();if((editing || accepted) && !pending) publish();}}>
          <p>{auction ? (editing ? 'Aukcja' : 'Aukcja · '+durations[data.auctionDuration]+' · podbicie '+currency.format(data.bidIncrement)) : 'Liczba sztuk: '+data.quantity+(data.negotiable?' · Cena do negocjacji':'')}</p>
          {series && <div><strong>Opublikujesz {images.length} ofert z jednym zdjęciem każda</strong>{images.slice(1).map(src=><p key={src}>{series[src]?.title} · {currency.format(series[src]?.price)}</p>)}</div>}
          {!editing && <label className="offer-check"><input required type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>Akceptuję <Link to="/SellerTerms" target="_blank" rel="noopener">Regulamin Sprzedającego</Link>.</span></label>}
          {publishError && <p role="alert" className="offer-error">{editing ? 'Nie udało się zapisać zmian.' : 'Nie udało się opublikować oferty.'} Spróbuj ponownie.</p>}
          <div className="offer-actions"><button type="button" disabled={pending} onClick={()=>{setReview(false);requestAnimationFrame(()=>submit.current?.focus());}}>Wróć do edycji</button>
          <button className="offer-primary" type="submit" disabled={pending}>{editing ? (pending ? 'Zapisywanie…' : 'Zapisz zmiany') : pending?'Publikowanie…':auction?'Rozpocznij aukcję':series?'Opublikuj serię ('+images.length+')':'Opublikuj ofertę'}</button></div>
        </form>}
      </aside>
    </div>
  </main>;
}
