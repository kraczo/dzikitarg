import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { listingLimit, listingPrices, proBps, tariffVersion } from '../../server/tariff';
import BillingConsent from '@/components/profile/BillingConsent';

const pln = (grosz) =>
  new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(grosz / 100);

export default function Pricing() {
  const config = useQuery({ queryKey: ['paymentConfig'], queryFn: base44.payments.config });
  const me = useQuery({ queryKey: ['currentUser'], queryFn: () => base44.auth.me().catch(() => null) });
  const seller = useQuery({
    queryKey: ['sellerBilling', me.data?.id],
    queryFn: base44.payments.seller,
    enabled: !!me.data,
  });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function act(action) {
    setBusy(true);
    setMessage('');
    try {
      const offer = config.data?.[action];
      const result = offer
        ? await base44.payments.checkout({
            kind: action,
            expected_grosz: offer.amount,
            expected_credits: offer.credits,
            immediate: consent,
          })
        : await base44.payments.connect({ plan: action, version: tariffVersion });
      if (result.url) window.location.assign(result.url);
      else {
        await seller.refetch();
        setMessage('Zapisano ustawienia konta.');
      }
    } catch {
      setMessage('Nie udało się potwierdzić operacji. Sprawdź aktualny cennik i dostępność płatności.');
    } finally {
      setBusy(false);
    }
  }
  const options = config.data;
  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold">Cennik Dzikiego Targu</h1>
      {options?.freeExtension && <p role="status" className="my-4 border p-4">Okres bezpłatny przedłużony. Publikacja ofert, portfolio i wyróżnienia są aktualnie bezpłatne. Nie pobieramy prowizji.</p>}
      <p>
        Do 31 grudnia 2026 r. wszystkie usługi portalu są bezpłatne. Kupujący płaci sprzedawcy za produkt i
        wybraną dostawę.
      </p>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Od 1 stycznia 2027 r.</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Konta i ogłoszenia – ceny brutto od 1 stycznia 2027 r.</caption>
            <thead className="border-b bg-black/5">
              <tr>
                {['Wariant', 'Opłata z góry', 'Prowizja', 'Co otrzymujesz'].map((label) => (
                  <th scope="col" key={label} className="p-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {[
                ['Konto zwykłe', '0 zł', '0%', `Pierwsze ${listingLimit} nowych ogłoszeń w miesiącu.`],
                [
                  'Dodatkowe ogłoszenie',
                  pln(listingPrices.single.amount),
                  '0%',
                  'Jedna publikacja po wykorzystaniu limitu.',
                ],
                [
                  `Pakiet ${listingPrices.pack.credits} ogłoszeń`,
                  pln(listingPrices.pack.amount),
                  '0%',
                  `${pln(listingPrices.pack.amount / listingPrices.pack.credits)} za publikację. Niewykorzystane publikacje przechodzą na kolejne miesiące.`,
                ],
                [
                  'Zapłać po sprzedaży',
                  '0 zł',
                  `${listingPrices.commissionBps / 100}%`,
                  'Po wykorzystaniu limitu płacisz tylko od sprzedaży z wybranej oferty z ceną stałą przez Stripe.',
                ],
                [
                  'Konto Pro',
                  '0 zł',
                  `${proBps / 100}%`,
                  'Bez abonamentu i limitu ofert z ceną stałą. Karta i BLIK po weryfikacji sprzedawcy w Stripe.',
                ],
              ].map(([label, price, rate, description]) => (
                <tr key={label}>
                  <th scope="row" className="p-3 align-top">
                    {label}
                  </th>
                  <td className="whitespace-nowrap p-3 align-top">{price}</td>
                  <td className="p-3 align-top">{rate}</td>
                  <td className="p-3 align-top">{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <table className="w-full text-left text-sm">
          <caption className="pb-2 text-left text-lg font-semibold">Usługi dodatkowe</caption>
          <thead className="border-b bg-black/5">
            <tr>
              <th scope="col" className="p-3">
                Usługa
              </th>
              <th scope="col" className="p-3">
                Cena brutto
              </th>
              <th scope="col" className="p-3">
                Zakres
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            <tr>
              <th scope="row" className="p-3">
                Portfolio twórcy
              </th>
              <td className="p-3">29 zł jednorazowo</td>
              <td className="p-3">Aktywacja nowej pracowni.</td>
            </tr>
            <tr>
              <th scope="row" className="p-3">
                Promowanie ogłoszenia
              </th>
              <td className="p-3">27 zł za 5 dni</td>
              <td className="p-3">120 godzin wyróżnienia jednej oferty w sekcji Polecane.</td>
            </tr>
          </tbody>
        </table>
        <p>
          Ceny brutto. Prowizję liczymy od ceny produktów bez dostawy. Przy sprzedaży za 100 zł prowizja Pro
          wynosi 6 zł. Portfolio i ogłoszenia promujemy także na zewnętrznych stronach, z oznaczeniem twórcy.
        </p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Po wykorzystaniu 20 publikacji</h2>
        <p>
          Limit odnawia się pierwszego dnia miesiąca według czasu polskiego. Edycja jest bezpłatna. Usunięcie
          ogłoszenia nie przywraca miejsca.
        </p>
        {config.isError && (
          <p role="alert">
            Nie udało się sprawdzić dostępności płatności.{' '}
            <button onClick={() => config.refetch()}>Spróbuj ponownie</button>
          </p>
        )}
        {seller.data && (
          <p>
            Twoje konto: {seller.data.pro ? 'Pro' : 'zwykłe'}. Zakupione publikacje do wykorzystania:{' '}
            {seller.data.credits}.
          </p>
        )}
        {me.data && options && !options.portfolioFeeWaived && (options.single || options.pack) && (
          <>
            <BillingConsent checked={consent} onChange={setConsent} />
            {['single', 'pack'].map(
              (key) =>
                options[key] && (
                  <button
                    className="block underline"
                    key={key}
                    disabled={!consent || busy || !options.enabled}
                    onClick={() => act(key)}
                  >
                    Kupuję i płacę {pln(options[key].amount)} za{' '}
                    {key === 'single' ? '1 publikację' : options[key].credits + ' publikacji'}
                  </button>
                ),
            )}
          </>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Płatności sprzedawcy</h2>
        <p>
          Uzupełnij dane w Stripe. Po powrocie wybierz plan ponownie, aby potwierdzić aktywację. W Pro
          wszystkie zakupy z ceną stałą rozliczasz przez Stripe. Stawkę oferty opublikowanej za prowizję
          zachowujemy po powrocie na konto zwykłe.
        </p>
        {me.data ? (
          <>
            <button
              className="underline block"
              disabled={busy || !options?.enabled}
              onClick={() => act('pro')}
            >
              Wybieram Pro · 6% od sprzedaży od 1 stycznia
            </button>
            <button
              className="underline block"
              disabled={busy || !options?.enabled}
              onClick={() => act('basic')}
            >
              Wybieram konto zwykłe z połączeniem Stripe
            </button>
          </>
        ) : (
          <Link to="/login?returnTo=%2FCennik">Zaloguj się, aby zarządzać płatnościami</Link>
        )}
      </section>
      {message && <p role="status">{message}</p>}
      <Link className="underline" to="/Terms">
        Regulamin serwisu
      </Link>
    </main>
  );
}
