import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const sections = [
  {
    title: '§1. Postanowienia ogólne',
    items: [
      'Regulamin określa zasady sprzedaży produktów za pośrednictwem platformy dzikitarg.pl.',
      null, // owner block
      'Sprzedający zobowiązuje się do przestrzegania niniejszego Regulaminu oraz obowiązujących przepisów prawa.',
    ]
  },
  {
    title: '§2. Warunki korzystania z konta Sprzedającego',
    items: [
      'Sprzedającym może być osoba pełnoletnia posiadająca pełną zdolność do czynności prawnych lub przedsiębiorca.',
      'Sprzedający odpowiada za prawdziwość danych podanych podczas rejestracji.',
      'Jeden użytkownik może posiadać jedno konto, chyba że administrator wyrazi zgodę na dodatkowe konta.',
    ]
  },
  {
    title: '§3. Publikowanie ofert',
    items: [
      'Sprzedający może wystawiać wyłącznie przedmioty, których jest właścicielem lub posiada prawo do ich sprzedaży.',
      'Oferta musi zawierać: prawdziwy opis produktu, aktualne zdjęcia produktu, rzeczywisty stan przedmiotu, cenę sprzedaży.',
      'Zabrania się publikowania ofert: niezgodnych z prawem, naruszających prawa autorskie, zawierających podróbki, dotyczących broni/narkotyków/materiałów niebezpiecznych, zawierających treści obraźliwe lub dyskryminujące.',
      'Administrator ma prawo usunąć ofertę naruszającą regulamin bez wcześniejszego ostrzeżenia.',
    ]
  },
  {
    title: '§4. Odpowiedzialność Sprzedającego',
    items: [
      'Sprzedający ponosi pełną odpowiedzialność za: zgodność opisu z rzeczywistym stanem produktu, legalność oferowanego przedmiotu, prawa autorskie do zdjęć i treści zamieszczonych w ofercie.',
      'Sprzedający odpowiada za wszelkie szkody wynikające z podania nieprawdziwych informacji.',
    ]
  },
  {
    title: '§5. Zawarcie umowy sprzedaży',
    items: [
      'Umowa sprzedaży zawierana jest bezpośrednio pomiędzy Kupującym a Sprzedającym.',
      'dzikitarg.pl nie jest stroną umowy sprzedaży.',
      'dzikitarg.pl zapewnia wyłącznie infrastrukturę techniczną umożliwiającą kontakt między stronami.',
    ]
  },
  {
    title: '§6. Wysyłka produktów',
    items: [
      'Sprzedający zobowiązuje się do wysłania produktu w terminie określonym w ofercie.',
      'Produkt powinien być odpowiednio zabezpieczony na czas transportu.',
      'Sprzedający ponosi odpowiedzialność za prawidłowe przygotowanie przesyłki.',
    ]
  },
  {
    title: '§7. Zwroty i reklamacje',
    items: [
      'Sprzedający będący przedsiębiorcą jest zobowiązany do przestrzegania przepisów dotyczących praw konsumenta.',
      'W przypadku sprzedaży między osobami prywatnymi obowiązują przepisy Kodeksu Cywilnego.',
      'Sprzedający powinien rozpatrzyć reklamację w rozsądnym terminie i współpracować z Kupującym w celu rozwiązania sporu.',
    ]
  },
  {
    title: '§8. Opłaty i prowizje',
    items: [
      'Publikowanie ofert może być bezpłatne lub płatne zgodnie z aktualnym cennikiem dzikitarg.pl.',
      'dzikitarg.pl może pobierać prowizję od sprzedaży lub opłaty za dodatkowe usługi promocyjne.',
      'Aktualny cennik publikowany jest na stronie internetowej platformy.',
    ]
  },
  {
    title: '§9. System ocen i opinii',
    items: [
      'Kupujący mogą wystawiać opinie dotyczące przeprowadzonych transakcji.',
      'Zabrania się publikowania opinii: nieprawdziwych, obraźliwych, naruszających dobra osobiste innych osób.',
      'Administrator może usunąć opinię naruszającą regulamin.',
    ]
  },
  {
    title: '§10. Zawieszenie lub usunięcie konta',
    items: [
      'Administrator może zawiesić lub usunąć konto Sprzedającego w przypadku: oszustw, sprzedaży przedmiotów zabronionych, wielokrotnego naruszania regulaminu, działania na szkodę platformy lub innych użytkowników, podawania nieprawdziwych danych.',
    ]
  },
  {
    title: '§11. Ograniczenie odpowiedzialności dzikitarg.pl',
    items: [
      'dzikitarg.pl nie gwarantuje sprzedaży wystawionych produktów.',
      'dzikitarg.pl nie odpowiada za: jakość oferowanych produktów, przebieg transakcji, niewykonanie umowy przez Kupującego lub Sprzedającego, utracone korzyści użytkowników.',
    ]
  },
  {
    title: '§12. Promocja twórców i wykorzystanie prac',
    items: [
      'dzikitarg.pl zastrzega sobie prawo do publikowania prac, dzieł oraz zdjęć zamieszczonych przez Sprzedającego w Serwisie na własnych profilach w mediach społecznościowych oraz innych kanałach promocyjnych prowadzonych przez platformę.',
      'Celem takiej publikacji jest promocja danego twórcy (artysty, rękodzielnika) oraz samej platformy dzikitarg.pl.',
      'Publikacja obejmuje prezentowanie prac wraz z oznaczeniem autorstwa (imię lub nazwa twórcy oraz odnośnik do profilu lub oferty w Serwisie).',
      'dzikitarg.pl nie nabywa praw autorskich do prac Sprzedającego — wykorzystanie ma charakter wyłącznie promocyjny, niewyłączny i nieograniczony w czasie trwania konta w Serwisie.',
      'Sprzedający może w każdej chwili wnioskować o zaprzestanie publikacji jego prac w mediach społecznościowych platformy, kontaktując się z Administratorem drogą elektroniczną.',
    ]
  },
  {
    title: '§13. Postanowienia końcowe',
    items: [
      'Administrator może zmieniać niniejszy Regulamin.',
      'O zmianach użytkownicy zostaną poinformowani poprzez publikację nowej wersji dokumentu na stronie.',
      'W sprawach nieuregulowanych zastosowanie mają przepisy prawa polskiego.',
      'Regulamin obowiązuje od dnia 29.05.2026 r.',
    ]
  },
];

export default function SellerTerms() {
  const navigate = useNavigate();

  return (
    <div className="legal-page min-h-screen pb-12">
      {!prototypeSite && <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Regulamin Sprzedającego</h1>
        </div>
      </header>}

      <div className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#c4a77d] mb-1">REGULAMIN SPRZEDAJĄCEGO</h2>
          <p className="text-3xl font-bold text-[#f5f0e8]">dzikitarg.pl</p>
          <p className="text-xs text-[#6b6560] mt-2">Data obowiązywania: 29.05.2026 r.</p>
        </div>

        {sections.map((section, si) => (
          <div key={si} className="bg-[#2d2a26] rounded-xl p-4">
            <h3 className="text-[#c4a77d] font-bold text-base mb-3">{section.title}</h3>
            {/* Special owner block for §1 item index 1 */}
            {section.title === '§1. Postanowienia ogólne' ? (
              <ol className="space-y-2">
                <li className="text-[#c4a77d]/60 text-sm leading-relaxed flex gap-2">
                  <span className="text-[#c4a77d]/40 flex-shrink-0">1.</span>
                  <span>{section.items[0]}</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-[#c4a77d]/40 flex-shrink-0 text-sm">2.</span>
                  <div className="bg-[#1a1a1a] rounded-lg p-3 text-sm text-[#c4a77d]/80 space-y-1 flex-1">
                    <p className="font-semibold">Galeria Żywa</p>
                    <p>Biłgoraj, Polska</p>
                    <p>NIP: 9182067597</p>
                    <p>E-mail: <a href="mailto:rouzez81@gmail.com" className="underline text-[#c4a77d]">rouzez81@gmail.com</a></p>
                  </div>
                </li>
                <li className="text-[#c4a77d]/60 text-sm leading-relaxed flex gap-2">
                  <span className="text-[#c4a77d]/40 flex-shrink-0">3.</span>
                  <span>{section.items[2]}</span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2">
                {section.items.map((item, i) => (
                  <li key={i} className="text-[#c4a77d]/60 text-sm leading-relaxed flex gap-2">
                    <span className="text-[#c4a77d]/40 flex-shrink-0">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}

        <p className="text-center text-xs text-[#6b6560] pt-4">
          © {new Date().getFullYear()} dzikitarg.pl. Wszystkie prawa zastrzeżone.
        </p>
      </div>
    </div>
  );
}