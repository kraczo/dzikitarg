import { SupportGuide } from '@/components/storefront/ReadingPages';
import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { Truck } from 'lucide-react';
import { useSeoMeta } from '@/lib/useSeoMeta';

function RichText({ text }) {
  return (
    <p className="text-[#8b8580] text-sm leading-relaxed whitespace-pre-line">
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith('**') && part.endsWith('**')
          ? <span key={i} className="text-[#c4a77d] font-semibold">{part.slice(2, -2)}</span>
          : <React.Fragment key={i}>{part}</React.Fragment>
      )}
    </p>
  );
}

const sections = [
  {
    title: 'Jak wygląda zakup na dzikitarg.pl?',
    body: "dzikitarg.pl jest marketplace'em, który łączy kupujących z niezależnymi twórcami.\n\nKażdy produkt jest oferowany przez konkretnego sprzedawcę. Jeśli sprzedawca dodał metody płatności, wybierzesz jedną z nich przy zakupie. W pozostałych przypadkach sprzedawca poda metodę przy akceptacji zamówienia. Po akceptacji otrzymasz pełną kwotę z dostawą i dane do przelewu w wiadomościach, a przy zakupie bez konta — e-mailem.",
  },
  {
    title: 'Płatność',
    body: "Płatność za produkt odbywa się **bezpośrednio pomiędzy kupującym a sprzedającym**.\n\nSerwis dzikitarg.pl udostępnia platformę, na której twórca może zaprezentować i oferować swoje produkty, ale **nie jest stroną umowy sprzedaży zawieranej pomiędzy kupującym a sprzedającym**.\n\nPrzed dokonaniem zakupu warto zapoznać się z opisem produktu oraz informacjami dotyczącymi jego ceny, realizacji i wysyłki.",
  },
  {
    title: 'Wysyłka',
    body: "Za przygotowanie produktu, jego odpowiednie zapakowanie oraz przekazanie przesyłki przewoźnikowi odpowiada sprzedający.\n\nSposób dostawy wybierasz przy składaniu zamówienia. Sprzedawca podaje koszt wysyłki przy akceptacji. Odbiór osobisty jest bezpłatny.\n\nW przypadku zakupu produktów od różnych twórców zamówienia mogą być wysyłane w osobnych przesyłkach.",
  },
  {
    title: 'Uszkodzenie lub zaginięcie przesyłki',
    body: "dzikitarg.pl **nie odpowiada za przesyłkę w trakcie transportu**. Odpowiedzialność za prawidłowe przygotowanie i nadanie przesyłki ponosi sprzedający, a za sam transport odpowiada wybrany przewoźnik – zgodnie z obowiązującymi zasadami.\n\nJeżeli przesyłka dotrze uszkodzona, niekompletna lub nie dotrze w przewidywanym terminie, **w pierwszej kolejności skontaktuj się ze sprzedającym, a następnie – jeżeli potrzebujesz dodatkowej pomocy – z dzikitarg.pl**.\n\nW przypadku uszkodzonej przesyłki warto:\n\n* zrobić zdjęcia paczki przed jej otwarciem,\n* zrobić zdjęcia opakowania po otwarciu,\n* sfotografować uszkodzony produkt,\n* zachować opakowanie do czasu wyjaśnienia sprawy.",
  },
  {
    title: 'Dokumentowanie przesyłki',
    body: "Sprzedającym rekomendujemy wykonanie **zdjęć produktu oraz sposobu jego zapakowania przed wysyłką**.\n\nW przypadku uszkodzenia lub sporu takie zdjęcia mogą pomóc ustalić, w jakim stanie produkt został przygotowany i przekazany do wysyłki.",
  },
  {
    title: 'Ważne',
    body: "dzikitarg.pl jest platformą łączącą twórców i kupujących. **Umowa sprzedaży zawierana jest pomiędzy kupującym a sprzedającym.**\n\nSzczegółowe zasady dotyczące odpowiedzialności, sprzedaży, zwrotów i reklamacji określa **Regulamin dzikitarg.pl**.",
  },
];

export default function ShippingPayments() {
  useSeoMeta({
    title: 'Wysyłka i płatności',
    description: 'Informacje o zakupach, płatnościach i wysyłce na dzikitarg.pl.',
    canonicalPath: '/ShippingPayments',
  });

  if (prototypeSite) return <SupportGuide sections={sections}/>;

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Truck className="w-7 h-7 text-[#c4a77d]" />
          <h1 className="text-2xl font-bold text-[#f5f0e8]">Wysyłka i płatności</h1>
        </div>

        <div className="bg-[#2d2a26] rounded-xl p-6 space-y-6">
          {sections.map((s, i) => (
            <div key={i} className="border-b border-[#3d3a35] last:border-0 last:pb-0 pb-6">
              <h2 className="text-[#f5f0e8] text-sm font-semibold mb-2">{s.title}</h2>
              <RichText text={s.body} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}