import {adminDate} from '@/lib/adminLists';
import AdminSort from './AdminSort';
import {Link} from 'react-router-dom';
import {productPath} from '@/lib/productPath';
import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {base44} from '@/api/base44Client';
const statuses={PENDING:'Oczekujące',CONFIRMED:'Potwierdzone',SHIPPED:'Wysłane',DELIVERED:'Dostarczone / odebrane',CANCELLED:'Anulowane'};
const payments={PENDING:'Nieopłacone',PAID:'Opłacone',FAILED:'Płatność nieudana',REFUNDED:'Zwrócone'};
const blank={from:'',to:'',q:'',status:'',payment:''};
const money=v=>Number(v).toLocaleString('pl-PL',{style:'currency',currency:'PLN'});
const date=v=>v ? adminDate(v.replace(' ','T')+'Z') : '—';
export default function AdminOrdersTab(){
 const [draft,setDraft]=useState(blank),[filters,setFilters]=useState(blank),[page,setPage]=useState(1),[sort,setSort]=useState('-created_date');
 const args={...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)),page,sort};
 const {data,isPending,isError,isFetching,refetch}=useQuery({queryKey:['adminOrders',args],queryFn:()=>base44.adminOrders.list(args)});
 const field=(key,value)=>setDraft(d=>({...d,[key]:value}));
 const input='w-full min-w-0 rounded border border-[#62594d] bg-[#2d2a26] p-2 text-[#f5f0e8]';
 return <section className="space-y-4 min-w-0 text-[#f5f0e8]">
  <h2 className="text-xl font-semibold">Zamówienia i sprzedaż</h2>
  <AdminSort value={sort} onChange={v=>{setSort(v);setPage(1);}}/>
  <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" onSubmit={e=>{e.preventDefault();setFilters({...draft});setPage(1);}}>
   <label>Od dnia<input type="date" className={input} value={draft.from} max={draft.to||undefined} onChange={e=>field('from',e.target.value)}/></label>
   <label>Do dnia<input type="date" className={input} value={draft.to} min={draft.from||undefined} onChange={e=>field('to',e.target.value)}/></label>
   <label>Szukaj<input type="search" maxLength={120} className={input} placeholder="Produkt, osoba, e-mail lub nr zamówienia" value={draft.q} onChange={e=>field('q',e.target.value)}/></label>
   <label>Realizacja<select className={input} value={draft.status} onChange={e=>field('status',e.target.value)}><option value="">Wszystkie statusy</option>{Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
   <label>Płatność<select className={input} value={draft.payment} onChange={e=>field('payment',e.target.value)}><option value="">Wszystkie płatności</option>{Object.entries(payments).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
   <div className="flex flex-wrap gap-2 items-end"><button className="rounded bg-[#c4a77d] text-[#1a1a1a] px-4 py-2" type="submit">Filtruj</button><button type="button" className="border rounded p-2" onClick={()=>{setDraft(blank);setFilters(blank);setPage(1);}}>Wyczyść</button><button type="button" className="border rounded p-2" disabled={isFetching} onClick={()=>refetch()}>Odśwież</button></div>
  </form>
  <p className="text-sm text-[#b8afa3]">Filtry dat dotyczą dnia złożenia zamówienia. Podsumowanie obejmuje wszystkie wyniki filtrów, nie tylko bieżącą stronę. Status opłacenia oznacza potwierdzenie w serwisie, nie automatyczną weryfikację bankową.</p>
  {isPending?<p role="status">Wczytywanie zamówień…</p>:isError?<p role="alert">Nie udało się pobrać zamówień. Sprawdź filtry i spróbuj ponownie.</p>:<>
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{[['Zamówienia',data.summary.count],['Opłacone',data.summary.paid],['Anulowane',data.summary.cancelled],['Opłacone z dostawą',money(data.summary.paid_total)]].map(([label,value])=><div key={label} className="rounded-xl bg-[#2d2a26] p-3 break-words"><p className="text-sm">{label}</p><strong className="text-xl">{value}</strong></div>)}</div>
   <p>Wartość produktów: <strong>{money(data.summary.products)}</strong> · Razem z dostawą: <strong>{money(data.summary.total)}</strong> (wszystkie statusy, także anulowane).</p>
   {data.orders.length===0?<p>Brak zamówień dla wybranych filtrów.</p>:data.orders.map(o=><article key={o.id} className="rounded-xl border border-[#544a40] bg-[#2d2a26] p-4 space-y-3 break-words">
    <div className="flex flex-wrap justify-between gap-2"><strong>#{o.id.slice(-8).toUpperCase()}</strong><span>{date(o.created_at)}</span></div>
    <Link to={productPath({id:o.item_id,title:o.title})} className="flex items-center gap-3 rounded focus-visible:outline focus-visible:outline-2">
     {o.image ? <img src={o.image} alt={o.title} loading="lazy" className="h-24 w-24 shrink-0 rounded-lg object-cover" onError={e=>{e.currentTarget.style.display='none';}}/> : <span className="h-24 w-24 shrink-0 rounded-lg border flex items-center justify-center text-sm text-center">Brak zdjęcia</span>}
     <div className="min-w-0"><h3 className="font-semibold">{o.title}</h3><span className="text-sm underline">Zobacz ofertę →</span></div>
    </Link>
    <div className="grid sm:grid-cols-2 gap-3"><div><p className="text-sm text-[#b8afa3]">Kupujący</p><p>{o.buyer_name}</p><p className="[overflow-wrap:anywhere]">{o.buyer_email||'Brak e-maila'}</p></div><div><p className="text-sm text-[#b8afa3]">Sprzedawca</p><p>{o.seller_name||'Sprzedawca'}</p><p className="[overflow-wrap:anywhere]">{o.seller_email}</p></div></div>
    <p>{o.quantity} szt.{o.variant_size?` · Rozmiar: ${o.variant_size}`:''} · Produkty: {money(o.amount)} · Dostawa: {money(o.shipping_cost)} · <strong>Razem: {money(o.total_amount)}</strong></p>
    <p><strong className={o.payment_status==='PAID'?'text-green-300':'text-amber-200'}>{payments[o.payment_status]||o.payment_status}</strong> · {statuses[o.status]||o.status} · {{blik:'BLIK',transfer:'Przelew',arrange:'Do ustalenia'}[o.payment_method]||o.payment_method}</p>
    {o.paid_at&&<p className="text-sm">Potwierdzenie płatności: {date(o.paid_at)}</p>}
   </article>)}
   <div className="flex flex-wrap items-center justify-between gap-3"><button className="border rounded p-2 disabled:opacity-40" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Poprzednia</button><span>Strona {page} z {Math.max(1,Math.ceil(data.summary.count/data.pageSize))}</span><button className="border rounded p-2 disabled:opacity-40" disabled={page*data.pageSize>=data.summary.count} onClick={()=>setPage(p=>p+1)}>Następna</button></div>
  </>}
 </section>;
}
