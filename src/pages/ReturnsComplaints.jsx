import { SupportGuide } from '@/components/storefront/ReadingPages';
import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { RotateCcw } from 'lucide-react';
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
    title: 'Zakup od konkretnego twórcy',
    body: "dzikitarg.pl jest marketplace'em łączącym kupujących z niezależnymi sprzedawcami.\n\n**Umowa sprzedaży zawierana jest pomiędzy kupującym a sprzedającym**, dlatego kwestie dotyczące zwrotów, reklamacji i niezgodności produktu z umową należy kierować przede wszystkim do sprzedającego.",
  },
  {
    title: 'Zwrot produktu',
    body: "Jeżeli kupujący ma prawo do odstąpienia od umowy, może skorzystać z niego zgodnie z obowiązującymi przepisami oraz zasadami przedstawionymi przez sprzedającego.\n\nPrzed zakupem warto sprawdzić informacje dotyczące konkretnego produktu oraz zasady zwrotów obowiązujące u danego sprzedawcy.\n\nNiektóre produkty mogą być objęte wyjątkami od prawa odstąpienia od umowy, na przykład produkty wykonane według indywidualnych wytycznych kupującego, jeżeli przepisy przewidują takie wyłączenie.",
  },
  {
    title: 'Reklamacja',
    body: "Jeżeli produkt jest wadliwy, uszkodzony, niezgodny z umową lub nie odpowiada opisowi oferty, należy **skontaktować się ze sprzedającym** i opisać problem.\n\nWarto dołączyć:\n\n* numer zamówienia,\n* opis problemu,\n* zdjęcia produktu,\n* zdjęcia ewentualnych uszkodzeń,\n* zdjęcia opakowania, jeżeli problem dotyczy transportu.\n\nSprzedający powinien rozpatrzyć reklamację zgodnie z obowiązującymi przepisami.",
  },
  {
    title: 'Produkt uszkodzony podczas transportu',
    body: "Jeżeli produkt dotarł uszkodzony, nie wyrzucaj opakowania.\n\nZrób zdjęcia:\n\n* zewnętrznej części paczki,\n* etykiety przesyłkowej,\n* zabezpieczeń wewnątrz paczki,\n* uszkodzonego produktu.\n\nNastępnie skontaktuj się ze sprzedającym oraz, w razie potrzeby, z przewoźnikiem.\n\nZespół dzikitarg.pl może pomóc w kontakcie pomiędzy kupującym a sprzedającym, ale **nie jest stroną umowy sprzedaży i nie przejmuje odpowiedzialności za produkt ani jego transport**.",
  },
  {
    title: 'Kontakt z zespołem dzikitarg.pl',
    body: "Jeżeli masz problem ze sprzedającym lub potrzebujesz pomocy w sprawie zamówienia, możesz skontaktować się również z zespołem dzikitarg.pl.\n\nPostaramy się pomóc w komunikacji i wyjaśnieniu sytuacji.",
  },
  {
    title: 'Ważne',
    body: "dzikitarg.pl jest platformą, która umożliwia twórcom prezentowanie i oferowanie własnych produktów. **Za produkt, jego zgodność z ofertą, realizację zamówienia oraz obowiązki sprzedającego wynikające z przepisów odpowiada sprzedający.**\n\nSzczegółowe zasady określa Regulamin dzikitarg.pl.",
  },
];

export default function ReturnsComplaints() {
  useSeoMeta({
    title: 'Zwroty i reklamacje',
    description: 'Informacje o zwrotach i reklamacjach na dzikitarg.pl.',
    canonicalPath: '/ReturnsComplaints',
  });

  if (prototypeSite) return <SupportGuide sections={sections}/>;

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <RotateCcw className="w-7 h-7 text-[#c4a77d]" />
          <h1 className="text-2xl font-bold text-[#f5f0e8]">Zwroty i reklamacje</h1>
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