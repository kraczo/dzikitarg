import { PersonalizationSettings } from '@/components/item/Personalization';
import {scoreOffer} from '../../../server/offerQuality';
import React, {useMemo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {base44} from '@/api/base44Client';
import {productTitle, productDescription} from '../../../server/productSeo';
import {normalizeWords, shingles, similarCopy} from '@/lib/catalogSimilarity';

export default function OfferDetails({data,images,change,price,type,itemId,variants}) {
  const d=data.workshop || {};
  const set=(key,value)=>change('workshop',{...d,[key]:value});
  const photo=src=>d.photos?.find(p=>p.src===src);
  function editPhoto(src,values) {
    set('photos',[...(d.photos||[]).filter(p=>p.src!==src && images.includes(p.src)),{src,alt:'',...photo(src),...values}]);
  }
  const enabled=Boolean(data.title.trim() || data.description.trim());
  const query=useQuery({queryKey:['items','storefront',null],
    queryFn:()=>base44.entities.Item.list('-created_date',1000),enabled,staleTime:60000,retry:false});
  const index=useMemo(()=>(query.data||[]).filter(i=>i.id!==itemId && i.status==='available')
    .map(i=>({title:normalizeWords(i.title),words:shingles(i.description)})),[query.data,itemId]);
  const key=normalizeWords(data.title);
  const sameTitle=key && index.some(row=>row.title===key);
  const words=shingles(data.description);
  const near=words.size>=5 && index.some(row=>similarCopy(words,row.words));
  const isMug=data.subcategory==='handmade_ceramics_mug';
  const hints=[!d.material && 'materiał', !d.technique && 'technikę', !d.dimensions && (isMug?'pojemność w ml':'wymiary')].filter(Boolean);
  const preview={...data,type,size_variants:variants,price:variants.length?Math.min(...variants.map(v=>Number(v.price)||0)):Number(price)};
  function field(key,label,max,placeholder,lines) {
    const Control=lines?'textarea':'input';
    return <label className="offer-field">{label}<Control value={d[key]||''} maxLength={max} rows={lines} placeholder={placeholder} onChange={e=>set(key,e.target.value)}/></label>;
  }
  const quality=scoreOffer({...data,images});
  const measures=(data.description||'').match(/\b\d+(?:[.,]\d+)?(?:\s*[-–x×]\s*\d+(?:[.,]\d+)?){0,2}\s*(?:cm|mm|ml|l|m)\b/gi);
  const dimensions=[...new Set(measures)].slice(0,4).join(', ').slice(0,120);
  const clean=(data.description||'').trim().replace(/[ \t]+/g,' ').replace(/ +([,.!])/g,'$1').replace(/^\p{L}/u,c=>c.toLocaleUpperCase('pl'));
  return <div className="craft-fields">
    <details className="offer-extra"><summary>Jakość oferty · {quality.score}/100</summary>
      <progress value={quality.score} max="100" aria-label="Kompletność oferty"/>
      {quality.tips.map(t=><p className="offer-note" key={t}>{t}</p>)}
      {!quality.tips.length && <p>Wszystkie elementy gotowe.</p>}
    </details>
    {dimensions && !d.dimensions && <button className="underline" type="button" onClick={()=>set('dimensions',dimensions)}>Użyj wymiarów z opisu · {dimensions}</button>}
    {clean && clean!==data.description && <details><summary>Uporządkuj pisownię i odstępy</summary><p>{clean}</p><button type="button" onClick={()=>change('description',clean)}>Zastosuj poprawki</button></details>}
    {type==='listing' && <PersonalizationSettings rule={d.personalization} onChange={value=>set('personalization',value)}/>}
    {type==='listing' && <label className="offer-field">Wspólna wysyłka
      <select value={d.bundleLimit||1} onChange={e=>set('bundleLimit',Number(e.target.value))}>
        <option value="1">Wysyłam osobno</option>
        {[2,3,4,5,6,8,10].map(n=><option key={n} value={n}>Do {n} różnych prac w paczce</option>)}
      </select><span className="offer-note">Włącz dla prac, które możesz bezpiecznie łączyć w tym samym gabarycie i terminie wysyłki. Obowiązuje najmniejszy wybrany limit.</span>
    </label>}
    {sameTitle && <p role="status">W katalogu jest już taki tytuł. Wyróżnij swoją pracę kolorem, wzorem lub wymiarem.</p>}
    {near && <p role="status">Opis jest bardzo podobny do innej oferty. Opowiedz, co odróżnia ten egzemplarz.</p>}
    {enabled && query.isError && <p className="offer-note">Nie udało się porównać opisów z katalogiem.</p>}
    <details className="offer-extra"><summary>Szczegóły pracy i jej historia</summary>
      {hints.length>0 && <p className="offer-note">Warto podać {hints.join(', ')}.</p>}
      <div className="offer-pair">{field('material','Materiał',120,'np. kamionka')}{field('dimensions',isMug?'Pojemność i wymiary':'Wymiary lub pojemność',120,isMug?'np. 250 ml, wys. 10 cm':'np. 20 × 30 cm')}</div>
      {field('technique','Technika',120,'Jak wykonano przedmiot?')}
      {field('story','Jak powstała ta praca?',1200,'Opowiedz o pomyśle, kolejnych etapach i tym, co wyróżnia egzemplarz.',3)}
      {field('question','Pytanie kupującego',180,isMug?'Czy kubek można myć w zmywarce?':'O co najczęściej pytają kupujący?')}
      {field('answer','Twoja odpowiedź',600,'Podaj tylko sprawdzone informacje, bez danych osobowych.',2)}
      {Boolean(d.question?.trim())!==Boolean(d.answer?.trim()) && <p>Na stronie pokażemy wyłącznie kompletne pytanie z odpowiedzią.</p>}
    </details>
    {images.length>0 && <details className="offer-extra"><summary>Opisy zdjęć i etapy tworzenia</summary>
      <p className="offer-note">Opisz każde ujęcie dla osób korzystających z czytnika ekranu. Zdjęcia z warsztatu możesz też pokazać w historii pracy.</p>
      {images.slice(0,100).map((src,i)=><div className="caption-row" key={src+i}>
        <img src={src} alt="" loading="lazy"/><div><label className="offer-field">Zdjęcie {i+1}<input maxLength={180} value={photo(src)?.alt||''} onChange={e=>editPhoto(src,{alt:e.target.value})} placeholder="Co widać na tym ujęciu?"/></label>
        <label className="offer-check"><input type="checkbox" checked={!!photo(src)?.process} onChange={e=>editPhoto(src,{process:e.target.checked})}/>Pokaż też w historii pracy</label></div></div>)}
    </details>}
    {key && <details className="offer-extra"><summary>Podgląd w wyszukiwarce</summary>
      <div className="snippet-preview"><small>dzikitarg.pl</small><strong>{productTitle(preview)} | dzikitarg.pl</strong><p>{productDescription(preview)}</p></div>
      <p className="offer-note">Tytuł i opis aktualizują się wraz z ofertą. Google może wyświetlić inny fragment.</p>
    </details>}
  </div>;
}
