import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const ownerBlock = (
  <div className="bg-[#1a1a1a] rounded-lg p-3 text-sm text-[#c4a77d]/80 space-y-1 my-2">
    <p className="font-semibold">Galeria Żywa</p>
    <p>Biłgoraj, Polska</p>
    <p>NIP: 9182067597</p>
    <p>E-mail: <a href="mailto:rouzez81@gmail.com" className="underline text-[#c4a77d]">rouzez81@gmail.com</a></p>
  </div>
);

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="legal-page min-h-screen pb-12">
      {!prototypeSite && <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Polityka Prywatności</h1>
        </div>
      </header>}

      <div className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#c4a77d] mb-1">POLITYKA PRYWATNOŚCI (RODO)</h2>
          <p className="text-3xl font-bold text-[#f5f0e8]">dzikitarg.pl</p>
          <p className="text-xs text-[#6b6560] mt-2">Data obowiązywania: 29.05.2026 r.</p>
        </div>

        {/* §1 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§1. Administrator danych osobowych</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Administratorem danych osobowych jest:</p>
          {ownerBlock}
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed mt-2">Administrator przetwarza dane osobowe zgodnie z Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 (RODO) oraz obowiązującymi przepisami prawa polskiego.</p>
        </div>

        {/* §2 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§2. Zakres przetwarzanych danych</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">W związku z korzystaniem z serwisu dzikitarg.pl możemy przetwarzać następujące dane:</p>
          <ul className="space-y-1 mb-2">
            {['imię i nazwisko', 'adres e-mail', 'numer telefonu', 'adres dostawy', 'adres IP', 'dane logowania', 'historię zakupów i sprzedaży', 'treść wiadomości przesyłanych za pośrednictwem platformy', 'dane dotyczące płatności i rozliczeń'].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
          <p className="text-[#c4a77d]/60 text-sm">Podanie danych jest dobrowolne, lecz niezbędne do korzystania z niektórych funkcji serwisu.</p>
        </div>

        {/* §3 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§3. Cele przetwarzania danych</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Dane osobowe przetwarzane są w celu:</p>
          <ol className="space-y-1">
            {[
              'Założenia i prowadzenia konta użytkownika.',
              'Realizacji umów sprzedaży pomiędzy użytkownikami.',
              'Obsługi płatności i rozliczeń.',
              'Kontaktu z użytkownikiem.',
              'Rozpatrywania reklamacji i zgłoszeń.',
              'Zapewnienia bezpieczeństwa serwisu.',
              'Wypełnienia obowiązków podatkowych i księgowych.',
              'Prowadzenia działań marketingowych po uzyskaniu odpowiedniej zgody.',
              'Dochodzenia lub obrony przed roszczeniami.',
            ].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2">
                <span className="text-[#c4a77d]/40 flex-shrink-0">{i + 1}.</span>{item}
              </li>
            ))}
          </ol>
        </div>

        {/* §4 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§4. Podstawa prawna przetwarzania</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Przetwarzanie danych odbywa się na podstawie:</p>
          <ul className="space-y-1">
            {[
              'art. 6 ust. 1 lit. a RODO – zgoda użytkownika',
              'art. 6 ust. 1 lit. b RODO – wykonanie umowy',
              'art. 6 ust. 1 lit. c RODO – obowiązek prawny',
              'art. 6 ust. 1 lit. f RODO – prawnie uzasadniony interes administratora',
            ].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
        </div>

        {/* §5 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§5. Odbiorcy danych</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Dane mogą być przekazywane:</p>
          <ul className="space-y-1 mb-2">
            {['operatorom płatności', 'firmom kurierskim i pocztowym', 'dostawcom hostingu', 'dostawcom usług informatycznych', 'biuru rachunkowemu', 'organom publicznym uprawnionym na podstawie przepisów prawa'].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
          <p className="text-[#c4a77d]/60 text-sm">Administrator nie sprzedaje danych osobowych osobom trzecim.</p>
        </div>

        {/* §6 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§6. Okres przechowywania danych</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Dane przechowywane są:</p>
          <ul className="space-y-1 mb-2">
            {['przez okres posiadania konta użytkownika', 'przez czas wymagany przepisami podatkowymi i rachunkowymi', 'do czasu wycofania zgody marketingowej', 'do czasu przedawnienia ewentualnych roszczeń'].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
          <p className="text-[#c4a77d]/60 text-sm">Po upływie wymaganych okresów dane są usuwane lub anonimizowane.</p>
        </div>

        {/* §7 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§7. Prawa użytkownika</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">Każdy użytkownik ma prawo do:</p>
          <ul className="space-y-1 mb-3">
            {['dostępu do swoich danych', 'sprostowania danych', 'usunięcia danych („prawo do bycia zapomnianym")', 'ograniczenia przetwarzania', 'przenoszenia danych', 'wniesienia sprzeciwu wobec przetwarzania', 'cofnięcia zgody w dowolnym momencie'].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
          <p className="text-[#c4a77d]/60 text-sm mb-1">W celu realizacji swoich praw użytkownik może skontaktować się z administratorem:</p>
          <a href="mailto:rouzez81@gmail.com" className="text-[#c4a77d] text-sm underline">rouzez81@gmail.com</a>
        </div>

        {/* §8 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§8. Prawo wniesienia skargi</h3>
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed mb-2">Użytkownik ma prawo wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (PUODO), jeśli uzna, że przetwarzanie danych narusza przepisy RODO.</p>
          <div className="bg-[#1a1a1a] rounded-lg p-3 text-sm text-[#c4a77d]/80 space-y-0.5">
            <p>Urząd Ochrony Danych Osobowych</p>
            <p>ul. Stawki 2</p>
            <p>00-193 Warszawa</p>
          </div>
        </div>

        {/* §9-§13 simple */}
        {[
          { title: '§9. Bezpieczeństwo danych', text: 'Administrator stosuje odpowiednie środki techniczne i organizacyjne mające na celu ochronę danych osobowych przed: utratą, zniszczeniem, nieuprawnionym dostępem, ujawnieniem, modyfikacją.' },
          { title: '§10. Pliki cookies', text: 'Serwis dzikitarg.pl wykorzystuje pliki cookies zgodnie z odrębną Polityką Cookies dostępną na stronie internetowej.' },
          { title: '§11. Dane dzieci', text: 'Serwis nie jest przeznaczony dla osób poniżej 18 roku życia bez zgody opiekuna prawnego. Administrator nie przetwarza świadomie danych dzieci bez wymaganej zgody.' },
          { title: '§12. Zmiany Polityki Prywatności', text: 'Administrator zastrzega sobie prawo do aktualizacji niniejszej Polityki Prywatności. Nowa wersja dokumentu będzie publikowana na stronie dzikitarg.pl wraz z datą aktualizacji.' },
        ].map(({ title, text }) => (
          <div key={title} className="bg-[#2d2a26] rounded-xl p-4">
            <h3 className="text-[#c4a77d] font-bold text-base mb-2">{title}</h3>
            <p className="text-[#c4a77d]/60 text-sm leading-relaxed">{text}</p>
          </div>
        ))}

        {/* §13 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-2">§13. Kontakt</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">W sprawach dotyczących ochrony danych osobowych prosimy o kontakt:</p>
          {ownerBlock}
        </div>

        <p className="text-center text-xs text-[#6b6560] pt-4">
          © {new Date().getFullYear()} dzikitarg.pl. Wszystkie prawa zastrzeżone.
        </p>
      </div>
    </div>
  );
}