import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {base44} from '@/api/base44Client';

const empty = () => ({requests:0,images:0,input:0,output:0,cached:0,writes:0,usd:0,unknown:0,failed:0});
const sum = rows => rows.reduce((a,r)=>{for(const k of Object.keys(a))a[k]+=r[k];return a;},empty());
const number = n => n.toLocaleString('pl-PL');
const money = (usd,fx) => `${usd.toLocaleString('pl-PL',{minimumFractionDigits:6,maximumFractionDigits:6})} USD (≈ ${(usd*fx).toLocaleString('pl-PL',{minimumFractionDigits:6,maximumFractionDigits:6})} zł)`;
function Totals({title,row,fx}) {
  return <section className="rounded-xl bg-[#2d2a26] p-4"><h3 className="font-semibold">{title}</h3>
    <p>{number(row.requests)} wywołań · {number(row.images)} zdjęć</p>
    <p className="text-xl my-2">{number(row.input+row.output)} tokenów</p>
    <p>{money(row.usd,fx)}</p>
    {!!row.unknown && <p role="status">Koszt niepełny: {row.unknown} wywołań bez potwierdzonej wyceny.</p>}
    {!!row.failed && <p>Nieukończone wywołania: {row.failed}</p>}
  </section>;
}
function UsageTable({rows,fx,label}) {
  return <div className="overflow-x-auto"><table className="w-full text-sm text-left"><caption className="text-left font-semibold py-3">{label}</caption>
    <thead><tr>{['Okres','Wywołania','Wejście','Odpowiedź','Z cache¹','Zapis cache¹','Koszt szacowany'].map(t=><th key={t} className="p-2 whitespace-nowrap">{t}</th>)}</tr></thead>
    <tbody>{rows.map(r=><tr key={r.day} className="border-t border-[#3d3a35]">
      <th className="p-2 whitespace-nowrap">{r.day}</th>{['requests','input','output','cached','writes'].map(k=><td className="p-2" key={k}>{number(r[k])}</td>)}
      <td className="p-2 min-w-48">{money(r.usd,fx)}{r.unknown>0 && <span className="block">Niepełny koszt: {r.unknown} niewycenionych wywołań</span>}</td>
    </tr>)}</tbody></table></div>;
}
export default function AiUsageTab() {
  const [selected,setSelected]=useState('');
  const {data,isError,isPending,isFetching,refetch}=useQuery({queryKey:['adminAiUsage'],queryFn:base44.aiUsage.summary,refetchInterval:30000});
  if(isPending)return <p role="status">Wczytywanie zużycia AI…</p>;
  if(isError)return <div role="alert">Nie udało się pobrać zużycia AI. <button onClick={()=>refetch()}>Spróbuj ponownie</button></div>;
  const month=selected||data.today.slice(0,7);
  const months=Array.from({length:12},(_,i)=>{const d=new Date(data.today.slice(0,7)+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()-i);return d.toISOString().slice(0,7);}).filter(m=>m>=data.sinceDay.slice(0,7));
  const monthly=months.map(m=>({day:m,...sum(data.days.filter(r=>r.day.startsWith(m)))}));
  const today=data.days.find(r=>r.day===data.today)||empty();
  const days=data.days.filter(r=>r.day.startsWith(month));
  return <div className="space-y-4 text-[#f5f0e8]">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">Zużycie i koszt AI</h2><button disabled={isFetching} onClick={()=>refetch()} className="rounded border p-2">Odśwież</button></div>
    <p className="text-sm">Pomiar od {new Date(data.since).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'})}. Wcześniejsze wywołania nie są ujęte. Dni i miesiące liczone według czasu polskiego.</p>
    <div className="grid gap-3 md:grid-cols-2"><Totals title="Dzisiaj" row={today} fx={data.fx.rate}/><Totals title="Bieżący miesiąc" row={sum(data.days.filter(r=>r.day.startsWith(data.today.slice(0,7))))} fx={data.fx.rate}/></div>
    <p className="text-sm">Koszt API przed podatkami, obliczony według modelu, trybu i cennika zapisanego przy wywołaniu. PLN orientacyjnie: 1 USD = {data.fx.rate.toLocaleString('pl-PL')} zł, kurs NBP z {data.fx.date}. To szacunek, nie faktura OpenAI.</p>
    <UsageTable rows={monthly} fx={data.fx.rate} label="Zużycie miesięczne (ostatnie 12 miesięcy)"/>
    <label className="block">Miesiąc <select aria-label="Miesiąc zużycia AI" value={month} onChange={e=>setSelected(e.target.value)} className="bg-[#2d2a26] rounded p-2 ml-2">{months.map(m=><option key={m}>{m}</option>)}</select></label>
    {days.length ? <UsageTable rows={days} fx={data.fx.rate} label="Zużycie dzienne"/> : <p>Brak zarejestrowanych wywołań w tym miesiącu.</p>}
    <p className="text-sm">¹ Odczyty i zapisy cache są częścią tokenów wejściowych — nie doliczamy ich drugi raz. Gotowa podpowiedź odczytana z pamięci Dzikiego Targu nie uruchamia API i nie zwiększa liczników. Dni bez wywołań mają zużycie 0.</p>
  </div>;
}
