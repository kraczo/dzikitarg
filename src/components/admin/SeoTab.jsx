import React, {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {base44} from '@/api/base44Client';

const dateRange = row => row.from+' – '+row.to;
const money = v => v.toLocaleString('pl-PL',{style:'currency',currency:'PLN'});
function Table({labels,rows}) {
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm">
    <thead><tr>{labels.map(label=><th className="py-2 pr-4 text-[#c4a77d]" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr className="border-t border-[#464038]" key={i}>{row.map((v,j)=><td key={j} className="pr-4 py-2 align-top">{v??'—'}</td>)}</tr>)}</tbody>
  </table></div>;
}
function Block({title,note,children}){
  return <section className="rounded-xl bg-[#2d2a26] p-4 min-w-0">
    <h2 className="font-semibold text-lg">{title}</h2><p className="text-sm text-[#c5bdb4] mb-3">{note}</p>{children}
  </section>;
}
export default function SeoTab(){
  const {data,error,refetch}=useQuery({queryKey:['adminVisibility'],queryFn:base44.activity.seo,staleTime:60000});
  const [filter,setFilter]=useState('');
  if(error) return <button onClick={()=>refetch()}>Nie udało się pobrać danych. Ponów.</button>;
  if(!data) return <p>Wczytuję dane…</p>;
  const {report,counts,offers}=data;
  const {search:s,traffic:t,index,sitemap,research:r}=report||{};
  const group=prefix=>counts.filter(c=>c.source.startsWith(prefix+':')).map(c=>[c.source.split(':')[1],c.hits,c.errors,c.since]);
  const filtered=offers.filter(o=>o.title.toLowerCase().includes(filter.toLowerCase()));
  return <div className="grid grid-cols-1 gap-4 text-[#f5f0e8]">
    {report ? <>
      <Block title="Google Search Console" note={'Dane z raportu za '+dateRange(s)}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">{[['Kliknięcia',s.clicks],['Wyświetlenia',s.impressions],['CTR',s.impressions?(100*s.clicks/s.impressions).toFixed(1)+'%':'—'],['Śr. pozycja',s.position]].map(([k,v])=><div key={k} className="bg-[#1e1b19] p-3 rounded-lg"><p className="text-sm">{k}</p><strong className="text-2xl">{v}</strong></div>)}</div>
        <p>Funkcje AI Google · wyświetlenia {s.aiViews??'—'} · kliknięcia {s.aiClicks??'—'}</p>
        <p>Indeksowanie ({index.date}) · w indeksie {index.indexed} · poza indeksem {index.excluded}</p>
        <p>Mapa ({sitemap.date}) · odkryte adresy {sitemap.discovered}</p>
        <details className="mt-3"><summary className="cursor-pointer">Wybrane zapytania</summary>
          <Table labels={['Fraza','Kliknięcia','Wyświetlenia','Pozycja']} rows={s.queries}/></details>
        <a className="underline inline-block mt-3" href="https://search.google.com/search-console/performance/search-analytics?resource_id=https%3A%2F%2Fdzikitarg.pl%2F">Otwórz Search Console ↗</a>
      </Block>
      <Block title="GA4 · zamówienia według kanału" note={dateRange(t)+' · Wartość produktów w momencie zamówienia, bez dostawy. Dane po zgodzie na analitykę.'}>
        <Table labels={['Kanał','Sesje','Zaangażowane','Zakupy','Wartość']} rows={[...t.channels,['Razem',...[1,2,3,4].map(i=>t.channels.reduce((sum,c)=>sum+c[i],0))]].map(([a,b,c,d,e])=>[a,b,c,d,money(e)])}/>
        <a className="underline inline-block mt-3" href="https://analytics.google.com/analytics/web/#/a418740612p567521364/reports/intelligenthome">Otwórz GA4 ↗</a>
      </Block>
      <Block title="Konkurencja i zalecenia" note={'Analiza z '+r.date+' · Strony do porównania, bez przypisywania im pozycji w Google.'}>
        <Table labels={['Temat','Strona','Co sprawdzić']} rows={r.comparisons.map(([q,url,tip])=>[q,<a className="underline" href={url}>{new URL(url).hostname}</a>,tip])}/>
        <ol className="list-decimal pl-5 mt-3">{r.actions.map(a=><li key={a}>{a}</li>)}</ol>
      </Block>
    </>:<p>Brak poprawnego raportu z Google.</p>}
    {['visit','bot'].map(k=><Block key={k} title={k==='visit'?'Wejścia z AI i Pinteresta':'Pobrania przez boty'} note={'Ostatnie 28 dni · pomiar od 15.12.2026 · '+(k==='visit'?'Rozpoznane źródła po zgodzie. Wejścia mogą różnić się od sesji GA4.':'Identyfikacja według deklaracji przeglądarki. Pobranie nie świadczy o cytowaniu.')}>
      {group(k).length?<Table labels={['Źródło','Liczba','Błędy','Pierwszy zapis']} rows={group(k)}/>:<p>Brak zarejestrowanych wejść.</p>}
    </Block>)}
    <Block title={'Jakość ofert · '+offers.length} note="Bieżąca ocena kompletności w skali 0–100. Rozwiń ofertę, aby sprawdzić punktację. Wynik nie określa pozycji w Google.">
      <input className="w-full bg-[#1a1a1a] p-3 rounded-lg mb-3" placeholder="Szukaj po nazwie oferty" aria-label="Szukaj ofert" value={filter} onChange={e=>setFilter(e.target.value)}/>
      {filtered.map(o=><details key={o.path} className="border-t border-[#464038] py-3"><summary className="cursor-pointer"><strong className="text-[#e7bc89] mr-3">{o.score}/100</strong>{o.title}</summary>
        <ul className="list-disc ml-5 my-2 text-sm">{o.tips.map(t=><li key={t}>{t}</li>)}</ul><a href={o.path} className="underline">Otwórz ofertę →</a></details>)}
      {!filtered.length && <p>Brak pasujących ofert.</p>}
    </Block>
  </div>;
}
