import { SupportQuestions } from '@/components/storefront/ReadingPages';
import { prototypeSite } from '@/lib/productPath';
import React, { useState } from 'react';
import { Mail, HelpCircle, MessageCircle, ChevronDown } from 'lucide-react';
import { useSeoMeta } from '@/lib/useSeoMeta';

const contacts = [
  { label: 'Pomoc z kontem, zakupem lub sprzedażą', email: 'pomoc@dzikitarg.pl' },
  { label: 'Pytania ogólne', email: 'info@dzikitarg.pl' },
];

const faqs = [
  { q: 'Co znajdę na dzikitarg.pl?', a: 'dzikitarg.pl to marketplace poświęcony **polskiemu rękodziełu, sztuce i autorskiej twórczości**. Łączymy niezależnych twórców z osobami, które szukają wyjątkowych, niepowtarzalnych przedmiotów.' },
  { q: 'Co można sprzedawać na dzikitarg.pl?', a: 'Przede wszystkim własne rękodzieło, dzieła sztuki i autorskie produkty. Mogą to być między innymi ceramika, obrazy, grafiki, fotografie, druk, rzeźby, meble, lampy, biżuteria czy inne przedmioty stworzone przez twórcę.' },
  { q: 'Od kogo kupuję na dzikitarg.pl?', a: 'Kupujesz od niezależnych twórców. dzikitarg.pl to platforma, na której prezentują i sprzedają swoje prace.\n\nTwórca wystawia swój produkt, a kupujący może go znaleźć i kupić za pośrednictwem platformy.' },
  { q: 'Czy każdy może sprzedawać na dzikitarg.pl?', a: 'dzikitarg.pl jest przeznaczony dla twórców oferujących własne rękodzieło, sztukę lub autorskie produkty zgodne z zasadami platformy.\n\nNie jest to miejsce dla masowej produkcji i przypadkowego handlu.' },
  { q: 'Czy mogę sprzedawać rzeczy wykonane przez kogoś innego?', a: 'Nie. dzikitarg.pl jest miejscem dla własnej twórczości i produktów, za którymi stoi konkretny twórca.' },
  { q: 'Czy muszę być profesjonalnym artystą?', a: 'Nie.\n\nNie musisz mieć galerii, pracowni ani wieloletniego doświadczenia. Jeżeli tworzysz własne rzeczy i chcesz je pokazać innym, dzikitarg.pl jest również dla Ciebie.' },
  { q: 'Jak zacząć sprzedawać?', a: 'Załóż konto twórcy, uzupełnij swój profil i dodaj produkty zgodnie z zasadami dzikitarg.pl.' },
  { q: 'Czy mogę sprzedawać pojedyncze, unikatowe przedmioty?', a: 'Tak. dzikitarg.pl jest szczególnie dobrym miejscem dla rzeczy unikatowych, wykonywanych pojedynczo lub w małych seriach.' },
  { q: 'Czy mogę sprzedawać produkty wykonywane na zamówienie?', a: 'Tak, jeżeli charakter produktu i sposób realizacji są jasno opisane w ofercie.' },
  { q: 'Kto odpowiada za produkt?', a: 'Za produkt, jego opis, jakość, zgodność z ofertą oraz realizację zamówienia odpowiada twórca, który go wystawił.' },
  { q: 'Jak wygląda wysyłka?', a: 'Sposób dostawy wybierasz przy składaniu zamówienia. Kwotę za dostawę i całe zamówienie zobaczysz przed zakupem. Szczegółowe informacje znajdziesz w sekcji **Wysyłka i płatności**.' },
  { q: 'Co jeśli chcę zwrócić produkt?', a: 'Zasady zwrotów zależą między innymi od rodzaju produktu oraz okoliczności zakupu. Szczegóły znajdziesz w sekcji **Zwroty i reklamacje** oraz w Regulaminie.' },
  { q: 'Czy mogę skontaktować się z twórcą?', a: 'Tak. Informacje dostępne przy profilu lub produkcie pozwalają poznać autora i jego twórczość.' },
  { q: 'Czy dzikitarg.pl pobiera prowizję?', a: 'Zasady dotyczące opłat i prowizji dla twórców są określone w aktualnych warunkach korzystania z platformy.' },
  { q: 'Czy mogę kupić kilka produktów od różnych twórców?', a: 'Tak. Należy jednak pamiętać, że produkty mogą być wysyłane przez różnych twórców i w związku z tym mogą zostać wysłane osobno.' },
  { q: 'Kto może tworzyć na dzikitarg.pl?', a: 'Ideą dzikitarg.pl jest przede wszystkim **promowanie polskiego rękodzieła i polskiej sztuki**. Szczegółowe zasady dotyczące tego, kto może sprzedawać na platformie, określa Regulamin.' },
];

function FaqItem({ item, isOpen, onToggle }) {
  return (
    <div className="border-b border-[#3d3a35] last:border-0">
      <button
        aria-expanded={isOpen}
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 py-4 text-left"
      >
        <span className="text-[#f5f0e8] text-sm font-semibold">{item.q}</span>
        <ChevronDown className={`w-4 h-4 text-[#c4a77d] flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="pb-4 text-[#8b8580] text-sm leading-relaxed whitespace-pre-line">
          {item.a.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
            part.startsWith('**') && part.endsWith('**')
              ? <span key={i} className="text-[#c4a77d] font-semibold">{part.slice(2, -2)}</span>
              : <React.Fragment key={i}>{part}</React.Fragment>
          )}
        </div>
      )}
    </div>
  );
}

export default function Help() {
  const [openIndex, setOpenIndex] = useState(0);
  useSeoMeta({
    title: 'Pomoc',
    description: 'Centrum pomocy dzikitarg.pl. Dowiedz się jak kupować, sprzedawać i rozwiązywać problemy.',
    canonicalPath: '/Help',
  });

  if (prototypeSite) return <SupportQuestions questions={faqs} contacts={contacts}/>;

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <HelpCircle className="w-7 h-7 text-[#c4a77d]" />
          <h1 className="text-2xl font-bold text-[#f5f0e8]">Pomoc</h1>
        </div>

        <div className="bg-[#2d2a26] rounded-xl p-6 mb-6">
          <h2 className="text-lg font-semibold text-[#f5f0e8] mb-4">FAQ</h2>
          <div>
            {faqs.map((item, i) => (
              <FaqItem
                key={i}
                item={item}
                isOpen={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? -1 : i)}
              />
            ))}
          </div>
          <p className="text-[#8b8580] text-sm leading-relaxed mt-4">
            Jeżeli nie znalazłeś tutaj odpowiedzi, <span className="text-[#c4a77d] font-semibold">skontaktuj się z nami</span> poniżej. Chętnie pomożemy.
          </p>
        </div>

        <div className="bg-[#2d2a26] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <MessageCircle className="w-5 h-5 text-[#c4a77d]" />
            <h2 className="text-lg font-semibold text-[#f5f0e8]">Kontakt</h2>
          </div>
          <p className="text-[#8b8580] leading-relaxed">
            Masz pytanie dotyczące zakupu, sprzedaży lub dostępności przedmiotów?
          </p>
          <p className="text-[#8b8580] leading-relaxed">
            Szukasz wyjątkowych rzeczy z drugiej ręki, staroci, dekoracji, mebli lub unikalnych znalezisk?
          </p>
          <p className="text-[#8b8580] leading-relaxed font-semibold">
            Zapraszamy
          </p>
          {contacts.map(({ label, email }) => (
            <a key={email} href={`mailto:${email}`}
              className="flex items-center gap-3 p-4 bg-[#1a1a1a] rounded-xl hover:bg-[#3d3a35] transition-colors group">
              <div className="w-10 h-10 rounded-full bg-[#c4a77d]/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-[#c4a77d]" />
              </div>
              <div>
                <p className="text-xs text-[#8b8580]">{label}</p>
                <p className="text-[#c4a77d] font-semibold group-hover:underline">{email}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}