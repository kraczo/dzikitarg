import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

const dateTime = new Intl.DateTimeFormat('pl-PL', {
  timeZone:'Europe/Warsaw', day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit',
});

export default function AccountActivity({today, rangeStart, rangeEnd}) {
  const [period, setPeriod] = useState('today');
  const from = period === 'today' ? today : rangeStart;
  const to = period === 'today' ? today : rangeEnd;
  const {data, isPending, isError, refetch} = useQuery({
    queryKey:['adminActivityAccounts', from, to],
    queryFn:() => base44.activity.accounts({from, to}),
    enabled:!!from && !!to,
    refetchInterval:to === today ? 30000 : false,
  });
  return <section aria-labelledby="accounts-title" className="space-y-3 rounded-xl bg-[#2d2a26] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id="accounts-title" className="font-semibold">Aktywność poszczególnych kont</h3>
      <label className="text-sm">Pokaż <select value={period} onChange={e=>setPeriod(e.target.value)} className="rounded border px-2 py-1 text-stone-900">
        <option value="today">Dzisiaj</option><option value="range">Okres z wykresu</option>
      </select></label>
    </div>
    <p className="text-sm">Logowanie oznacza rozpoczęcie nowej sesji. Kliknięcia obejmują kliknięcia i dotknięcia na stronie po zalogowaniu.</p>
    {data?.since && <p className="text-xs">Pierwszy dzień pomiaru logowań i kliknięć: {data.since.split('-').reverse().join('.')}. Ten dzień obejmuje czas od uruchomienia liczników. Kreska oznacza brak danych.</p>}
    {isError && <p role="alert">Nie udało się pobrać aktywności kont. <button className="underline" onClick={()=>refetch()}>Spróbuj ponownie</button></p>}
    {isPending && <p role="status">Ładowanie kont…</p>}
    {data?.accounts.length === 0 && <p>Brak zarejestrowanej aktywności kont w tym okresie.</p>}
    {data?.accounts.length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-sm">
      <thead><tr>{['Konto','Logowania','Kliknięcia','Ostatnie logowanie w okresie','Ostatnia aktywność'].map(col=><th key={col} scope="col" className="p-2">{col}</th>)}</tr></thead>
      <tbody>{data.accounts.map(row=><tr key={row.id} className="border-t">
        <th scope="row" className="p-2">{row.name && <span className="block">{row.name}</span>}<span className="font-normal">{row.email}</span></th>
        <td className="p-2">{row.logins ?? '—'}</td><td className="p-2">{row.clicks ?? '—'}</td>
        <td className="p-2">{row.lastLogin ? dateTime.format(new Date(row.lastLogin)) : '—'}</td>
        <td className="p-2">{dateTime.format(new Date(row.lastSeen))}</td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}
