import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { studioPath, studioName } from '@/lib/studioPath';
import { productPath } from '@/lib/productPath';
import { formatGrosz } from '../../../server/shipping';

const labels = {
  view_item: 'Odsłony prac',
  view_studio: 'Odwiedziny pracowni',
  favorites: 'Dodania do ulubionych',
  add_to_cart: 'Dodania do koszyka',
  begin_checkout: 'Rozpoczęte zakupy',
  orders: 'Zamówienia',
  paid: 'Opłacone',
  goods: 'Wartość opłaconych produktów',
};
const sum = (list, k) => list.reduce((n, r) => n + r[k], 0);
function Promotion({ user, items, stats, published }) {
  const [picked, choose] = useState('');
  const [qr, show] = useState('');
  const [message, tell] = useState('');
  const available = items.filter((i) => i.status === 'available');
  const studio = 'https://dzikitarg.pl' + studioPath({ ...user, id: stats.publicId });
  const item = available.find((i) => i.id === picked) || available[0];
  const url = item ? 'https://dzikitarg.pl' + productPath(item) : studio;
  const text = item
    ? 'Z mojej pracowni · ' +
      item.title +
      '\n' +
      (item.workshop?.material || '') +
      '\nZobacz na Dzikim Targu → ' +
      url +
      '\n#rękodzieło #dzikitarg'
    : 'Zapraszam do mojej pracowni → ' + studio;
  useEffect(() => {
    if (!published) return;
    let active = true;
    import('qrcode')
      .then((q) => q.default.toDataURL(studio, { width: 720, margin: 4 }))
      .then((src) => {
        if (active) show(src);
      })
      .catch(() => tell('Nie udało się utworzyć kodu.'));
    return () => {
      active = false;
    };
  }, [published, studio]);
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      tell('Skopiowano do schowka.');
    } catch {
      tell('Zaznacz tekst i skopiuj ręcznie.');
    }
  }
  async function poster() {
    try {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = item.images[0];
      await image.decode();
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1350;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fbf7ef';
      ctx.fillRect(0, 0, c.width, c.height);
      const scale = Math.min(980 / image.width, 965 / image.height);
      ctx.drawImage(
        image,
        (1080 - image.width * scale) / 2,
        50 + (965 - image.height * scale) / 2,
        image.width * scale,
        image.height * scale,
      );
      ctx.fillStyle = '#8c4025';
      ctx.font = '34px sans-serif';
      ctx.fillText(studioName(user), 50, 1080, 970);
      ctx.fillStyle = '#2d211b';
      ctx.font = 'bold 54px Georgia';
      ctx.fillText(item.title.length > 46 ? item.title.slice(0, 45) + '…' : item.title, 50, 1170, 980);
      ctx.font = '44px Georgia';
      ctx.fillText('dzikitarg.pl', 50, 1280);
      const a = document.createElement('a');
      a.download = 'dziki-targ.png';
      a.href = c.toDataURL();
      a.click();
    } catch {
      tell('Nie udało się przygotować grafiki z tego zdjęcia.');
    }
  }
  const invite = 'https://dzikitarg.pl/register?poleca=' + encodeURIComponent(stats.publicId);
  return (
    <section className="space-y-3 my-5">
      <h3 className="font-semibold">Promuj swoją pracownię</h3>
      {qr && (
        <a className="underline" href={qr} download="kod-pracowni.png">
          <img alt="Kod QR do publicznej pracowni" width="144" src={qr} />
          Pobierz kod QR pracowni
        </a>
      )}
      {item && (
        <select
          aria-label="Wybierz ofertę do promocji"
          className="w-full bg-transparent border rounded p-2"
          value={item.id}
          onChange={(e) => choose(e.target.value)}
        >
          {available.map((i) => (
            <option key={i.id} value={i.id}>
              {i.title}
            </option>
          ))}
        </select>
      )}
      {(item || published) && (
        <>
          <textarea
            className="w-full bg-transparent border rounded p-2"
            aria-label="Propozycja wpisu"
            readOnly
            rows="4"
            value={text}
          />
          <div className="flex flex-wrap gap-4">
            <button className="underline" onClick={() => copy(text)}>
              Kopiuj wpis na Instagram lub Facebook
            </button>
            {item?.images?.[0] && (
              <button className="underline" onClick={poster}>
                Pobierz grafikę 4∶5
              </button>
            )}
          </div>
        </>
      )}
      <h3 className="font-semibold">Poleć Dziki Targ · potwierdzone rejestracje {stats.invites}</h3>
      <p className="break-all text-sm">{invite}</p>
      <button className="underline" onClick={() => copy(invite)}>
        Kopiuj link polecający
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
export default function StudioTools({ user, items, published }) {
  const [days, set] = useState(30);
  const [open, toggle] = useState(false);
  const [key, select] = useState('view_item');
  const { data, isError } = useQuery({
    queryKey: ['performance', user.id, days],
    queryFn: () => base44.performance(days),
    enabled: open,
  });
  const now = data?.series.slice(days) || [],
    before = data?.series.slice(0, days) || [];
  const max = Math.max(1, ...now.map((d) => d[key]));
  return (
    <details className="dt-finder" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Statystyki, kod QR i promocja</summary>
      {isError ? (
        <p role="alert">Nie udało się pobrać statystyk.</p>
      ) : !data ? (
        <p>Ładowanie…</p>
      ) : (
        <>
          <div className="flex gap-4 my-4">
            {[7, 30, 90].map((n) => (
              <button
                type="button"
                className="aria-pressed:underline"
                key={n}
                aria-pressed={days === n}
                onClick={() => set(n)}
              >
                {n} dni
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(labels).map(([k, label]) => {
              const format = (n) => (k === 'goods' ? formatGrosz(n) : n);
              return (
                <button
                  key={k}
                  aria-pressed={key === k}
                  onClick={() => select(k)}
                  className="text-left border rounded p-2 text-sm aria-pressed:border-current"
                >
                  {label}
                  <strong className="block text-lg">{format(sum(now, k))}</strong>Poprzednio {format(sum(before, k))}
                </button>
              );
            })}
          </div>
          <p>
            {labels[key]} · {now[0].day} – {now.at(-1).day}
          </p>
          <div className="flex items-end gap-px h-24 border-b">
            {now.map((d) => (
              <div
                key={d.day}
                title={d.day + ' · ' + (key === 'goods' ? formatGrosz(d[key]) : d[key])}
                style={{ flex: 1, height: (d[key] / max) * 100 + '%', background: 'var(--rust,#bf7949)' }}
              />
            ))}
          </div>
          <p>
            Ruch po zgodzie na statystyki. Ulubione obejmują nadal zapisane prace. Zamówienia według daty złożenia, bez
            anulowanych i kosztów dostawy.
          </p>
          {data.top.length > 0 && <strong>Najczęściej oglądane</strong>}
          {data.top.map((t, i) => (
            <p key={i}>
              {t.title} · {t.views}
            </p>
          ))}
          <Promotion user={user} items={items} stats={data} published={published} />
        </>
      )}
    </details>
  );
}
