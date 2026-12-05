import AccountActivity from './AccountActivity';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { base44 } from '@/api/base44Client';

function shortDate(day) {
  return day.slice(8) + '.' + day.slice(5, 7);
}

function fullDate(day) {
  return shortDate(day) + '.' + day.slice(0, 4);
}

const percentFormat = new Intl.NumberFormat('pl-PL', { style: 'percent', maximumFractionDigits: 1 });

function PeriodChange({ count, previous }) {
  if (previous == null) return <dd className="mt-1 text-sm">Brak pełnych danych z poprzedniego okresu.</dd>;
  const difference = count == null ? null : count - previous;
  let change = 'Brak pełnych danych do porównania.';
  if (difference === 0) change = 'Bez zmian';
  if (difference != null && difference !== 0) {
    const direction = difference > 0 ? 'Wzrost' : 'Spadek';
    change = direction + ' o ' + Math.abs(difference).toLocaleString('pl-PL');
    if (previous > 0) {
      const rate = Math.abs(difference) / previous;
      change += ' (' + (rate < 0.001 ? '<0,1%' : percentFormat.format(rate)) + ')';
    }
  }
  return <dd className="mt-1 text-sm">{change}<span className="block text-xs">Poprzednio: {previous.toLocaleString('pl-PL')}</span></dd>;
}

function trafficBuckets(days, unit) {
  const buckets = [];
  for (const { day, views } of days) {
    let key = day;
    if (unit === 'month') key = day.slice(0, 7);
    if (unit === 'week') {
      const monday = new Date(day + 'T00:00:00Z');
      monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
      key = monday.toISOString().slice(0, 10);
    }
    let bucket = buckets.at(-1);
    if (bucket?.key !== key) {
      bucket = { key, day, end: day, views: null };
      buckets.push(bucket);
    }
    bucket.end = day;
    if (views != null) bucket.views = (bucket.views ?? 0) + views;
  }
  return buckets;
}

function ActivityTooltip({ active, label, payload }) {
  if (!active || !label || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-md border bg-[#fffaf1] px-3 py-2 text-sm text-[#382b25] shadow-sm">
      <strong>{fullDate(label)}{point.end && point.end !== label && ' – ' + fullDate(point.end)}</strong>
      {point.end ? <p>Wejścia: {point.views ?? 'Brak danych'}</p> : <>
      <p>Zalogowani: {point.users ?? 'Brak danych'}</p>
      <p>Goście: {point.guests ?? 'Brak danych'}</p>
      </>}
    </div>
  );
}

export default function ActivityTab() {
  const [metric, setMetric] = useState('views');
  const [unit, setUnit] = useState('day');
  const trafficChart = metric === 'views';
  const [rangeDays, setRangeDays] = useState(30);
  const [draft, setDraft] = useState({ from: '', to: '' });
  const [applied, setApplied] = useState(null);
  const { data, isError, refetch } = useQuery({
    queryKey: ['adminActivity'],
    queryFn: base44.activity.summary,
    refetchInterval: 30_000,
  });

  const today = data?.days.at(-1)?.day;
  const custom = rangeDays === 'custom';
  const history = useQuery({
    queryKey: ['adminActivityHistory', applied],
    queryFn: () => base44.activity.history(applied),
    enabled: custom && !!applied,
    refetchInterval: custom && applied?.to === today ? 30_000 : false,
  });
  const visibleDays = custom ? history.data?.days ?? [] : data?.days.slice(-rangeDays) ?? [];

  const chartDays = trafficChart ? trafficBuckets(visibleDays, unit) : visibleDays;
  const totals = custom ? history.data?.totals : data?.totals?.[rangeDays];
  const rangeStart = custom ? applied?.from : visibleDays[0]?.day;

  function selectRange(value) {
    if (value === 'custom' && !applied) {
      const initial = { from: data.days.at(-rangeDays).day, to: today };
      setDraft(initial);
      setApplied(initial);
    }
    setRangeDays(value);
  }

  return (
    <section className="space-y-4" aria-label="Aktywność kont i gości">
      {isError && <p role="alert">Nie udało się odświeżyć statystyk. <button className="underline" onClick={() => refetch()}>Spróbuj ponownie</button></p>}
      {!data && !isError && <p role="status">Ładowanie statystyk…</p>}
      {data && <>
        <section aria-label="Wejścia na stronę" className="space-y-2">
          <h3 className="font-semibold">Wejścia na stronę</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Dzisiaj', data.traffic.today, 'Od północy'],
              ['Ten tydzień', data.traffic.week, 'Od poniedziałku'],
              ['Ten miesiąc', data.traffic.month, 'Od pierwszego dnia miesiąca'],
            ].map(([label, count, detail]) => (
              <div key={label} className="rounded-xl bg-[#2d2a26] p-4">
                <h4 className="text-sm font-medium">{label}</h4>
                <p className="my-1 text-3xl font-bold tabular-nums">{count?.toLocaleString('pl-PL') ?? 'Brak danych'}</p>
                <p className="text-xs">{detail} · czas polski</p>
              </div>
            ))}
          </div>
          <p className="text-sm">Każde załadowanie lub odświeżenie strony przez zalogowanych i gości zwiększa licznik. Przejścia bez przeładowania strony są pomijane.</p>
          {data.totals[30].viewsSince && <p className="text-xs">Pomiar wejść od {fullDate(data.totals[30].viewsSince)}.</p>}
        </section>
        <AccountActivity today={today} rangeStart={custom ? applied?.from : rangeStart} rangeEnd={custom ? applied?.to : today}/>
        <details>
          <summary className="mb-2 cursor-pointer text-sm font-semibold">Aktywność kont i gości teraz</summary>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ['Konta online', data.online, 'Ostatnie 5 minut'],
            ['Konta dzisiaj', data.today, 'Od północy czasu polskiego'],
            ['Goście online (ze zgodą)', data.guests.online, 'Ostatnie 5 minut'],
            ['Goście dzisiaj (ze zgodą)', data.guests.today, 'Od północy czasu polskiego'],
          ].map(([label, count, detail]) => (
            <div key={label} className="rounded-xl bg-[#2d2a26] p-4">
              <h3 className="text-sm font-medium">{label}</h3>
              <p className="my-1 text-3xl font-bold tabular-nums">{count ?? 'Brak danych'}</p>
              <p className="text-xs">{detail}</p>
            </div>
          ))}
        </div>
        <p className="text-sm">Gości liczymy raz na przeglądarkę po włączeniu pomiaru w polityce cookies. Zero oznacza brak zarejestrowanych przeglądarek ze zgodą.</p>
        </details>
        <div className="rounded-xl bg-[#2d2a26] p-4">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Aktywność · {custom ? fullDate(applied.from) + ' – ' + fullDate(applied.to) : 'ostatnie ' + rangeDays + ' dni'}</h3>
            <div role="group" aria-label="Zakres wykresu" className="inline-flex flex-wrap gap-1">
              {[7, 30, 'custom'].map(days => (
                <button key={days} type="button" aria-pressed={rangeDays === days}
                  onClick={() => selectRange(days)}
                  className="rounded-md border border-current px-3 py-1.5 text-sm aria-pressed:bg-[#c4a77d] aria-pressed:font-semibold aria-pressed:text-[#1a1a1a]">
                  {days === 'custom' ? 'Własny zakres' : days + ' dni'}
                </button>
              ))}
            </div>
          </div>
          {custom && (
            <form className="my-3 flex flex-wrap items-end gap-3" onSubmit={event => {
              event.preventDefault();
              setApplied({ ...draft });
            }}>
              <label className="grid gap-1 text-sm">Od
                <input type="date" required max={today} value={draft.from}
                  className="rounded-md border bg-transparent px-2 py-1.5"
                  onChange={event => setDraft({ ...draft, from: event.target.value })} />
              </label>
              <label className="grid gap-1 text-sm">Do
                <input type="date" required min={draft.from} max={today} value={draft.to}
                  className="rounded-md border bg-transparent px-2 py-1.5"
                  onChange={event => setDraft({ ...draft, to: event.target.value })} />
              </label>
              <button type="submit" className="rounded-md border border-current px-3 py-1.5 text-sm font-semibold">Pokaż zakres</button>
            </form>
          )}
          {custom && history.isError && <p role="alert">Nie udało się pobrać historii. <button className="underline" onClick={() => history.refetch()}>Spróbuj ponownie</button></p>}
          {custom && history.isPending && <p role="status">Ładowanie wykresu…</p>}
          {custom && history.data && !visibleDays.length && <p>Brak danych z wybranego okresu.</p>}
          {totals && (
            <section aria-label="Podsumowanie zakresu" className="my-4">
              <h4 className="font-semibold">Łącznie w wybranym okresie</h4>
              <p className="mb-2 text-sm">Każde konto i każdą przeglądarkę gościa liczymy raz w całym okresie.</p>
              {totals.previous && (
                <p className="mb-2 text-sm">Poprzedni okres: {fullDate(totals.previous.from)} – {fullDate(totals.previous.to)}.
                  {totals.to === today && ' Dzisiejsze dane obejmują czas do teraz.'}</p>
              )}
              <dl className="grid gap-3 sm:grid-cols-3">
                {[
                  ['Wejścia', totals.views, totals.viewsSince, totals.previous?.views],
                  ['Zalogowane konta', totals.users, totals.usersSince, totals.previous?.users],
                  ['Goście ze zgodą', totals.guests, totals.guestsSince, totals.previous?.guests],
                ].map(([label, count, since, previous]) => (
                  <div key={label} className="rounded-md border p-3">
                    <dt className="text-sm">{label}</dt>
                    <dd className="text-xl font-semibold tabular-nums">{count ?? 'Brak danych'}</dd>
                    <PeriodChange count={count} previous={previous} />
                    {count != null && since > rangeStart && <dd className="text-xs">Pomiar od {fullDate(since)}</dd>}
                  </div>
                ))}
              </dl>
            </section>
          )}
          {visibleDays.length > 0 && <>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
              <label>Wykres <select value={metric} onChange={event => setMetric(event.target.value)} className="rounded-md border px-2 py-1 text-stone-900">
                <option value="views">Wejścia na stronę</option><option value="people">Zalogowani i goście</option>
              </select></label>
              {trafficChart && <label>Grupuj <select value={unit} onChange={event => setUnit(event.target.value)} className="rounded-md border px-2 py-1 text-stone-900">
                <option value="day">Dziennie</option><option value="week">Tygodniowo</option><option value="month">Miesięcznie</option>
              </select></label>}
            </div>
            <div className="overflow-x-auto">
              <div style={{ minWidth: chartDays.length * 12 }}>
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart accessibilityLayer data={chartDays} margin={{ top: 8, right: 4, bottom: 4, left: 0 }}>
                    <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                    <XAxis dataKey="day" tickFormatter={shortDate} minTickGap={18} tick={{ fontSize: 11, fill: 'currentColor' }} />
                    <YAxis allowDecimals={false} width={34} domain={[0, max => Math.max(1, max)]} tick={{ fontSize: 11, fill: 'currentColor' }} />
                    <Tooltip filterNull={false} content={<ActivityTooltip />} />
                    <Legend iconType="square" iconSize={10} />
                    {trafficChart && <Bar dataKey="views" name="Wejścia" fill="#438783" radius={[3, 3, 0, 0]} isAnimationActive={false} />}
                    {!trafficChart && <Bar dataKey="users" name="Zalogowani" fill="#aa7453" radius={[3, 3, 0, 0]} isAnimationActive={false} />}
                    {!trafficChart && <Bar dataKey="guests" name="Goście" fill="#438783" radius={[3, 3, 0, 0]} isAnimationActive={false} />}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {custom && visibleDays[0].day > applied.from && <p className="mt-2 text-xs">Dane dostępne od {fullDate(visibleDays[0].day)}.</p>}
            {visibleDays.some(point => trafficChart ? point.views == null : point.users === null || point.guests === null) && <p className="mt-2 text-xs">Daty sprzed rozpoczęcia pomiaru nie wchodzą do sum.</p>}
          </>}
        </div>
      </>}
    </section>
  );
}
