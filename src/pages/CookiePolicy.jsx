import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function CookiePolicy() {
  const navigate = useNavigate();

  return (
    <div className="legal-page min-h-screen pb-12">
      {!prototypeSite && <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Polityka Cookies</h1>
        </div>
      </header>}

      <div className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#c4a77d] mb-1">POLITYKA PLIKÓW COOKIES</h2>
          <p className="text-3xl font-bold text-[#f5f0e8]">dzikitarg.pl</p>
          <p className="text-xs text-[#6b6560] mt-2">Data ostatniej aktualizacji: 29.05.2026 r.</p>
        </div>

        {/* 1 */}
        <div className="bg-[#2d2a26] rounded-xl p-4 space-y-2">
          <h3 className="text-[#c4a77d] font-bold text-base mb-3">1. Informacje ogólne</h3>
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed">Niniejsza Polityka Cookies określa zasady wykorzystywania plików cookies i podobnych technologii przez serwis dzikitarg.pl.</p>
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed">Właścicielem serwisu jest:</p>
          <div className="bg-[#1a1a1a] rounded-lg p-3 text-sm text-[#c4a77d]/80 space-y-1">
            <p className="font-semibold">Galeria Żywa</p>
            <p>Biłgoraj, Polska</p>
            <p>NIP: 9182067597</p>
            <p>E-mail: <a href="mailto:rouzez81@gmail.com" className="underline text-[#c4a77d]">rouzez81@gmail.com</a></p>
          </div>
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed">Podczas korzystania z Serwisu mogą być zapisywane informacje na urządzeniu użytkownika za pomocą plików cookies oraz podobnych technologii.</p>
        </div>

        {/* 2 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-3">2. Czym są pliki cookies?</h3>
          <p className="text-[#c4a77d]/60 text-sm leading-relaxed mb-2">Cookies to niewielkie pliki tekstowe zapisywane na urządzeniu użytkownika podczas korzystania ze strony internetowej. Pliki te umożliwiają między innymi:</p>
          <ul className="space-y-1">
            {['prawidłowe działanie strony', 'zapamiętywanie ustawień użytkownika', 'utrzymanie sesji logowania', 'analizę ruchu w serwisie', 'prowadzenie działań marketingowych'].map((item, i) => (
              <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
            ))}
          </ul>
        </div>

        {/* 3 */}
        <div className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
          <h3 className="text-[#c4a77d] font-bold text-base mb-1">3. W jakim celu wykorzystujemy pliki cookies?</h3>
          {[
            { label: 'Niezbędnym', items: ['logowania użytkowników', 'utrzymania sesji', 'zabezpieczenia serwisu', 'prawidłowego działania formularzy'] },
            { label: 'Analitycznym', items: ['badania liczby odwiedzin', 'analizowania sposobu korzystania z serwisu', 'ulepszania funkcjonalności platformy'] },
            { label: 'Funkcjonalnym', items: ['zapamiętywania ustawień użytkownika', 'wyboru języka', 'preferencji wyświetlania'] },
            { label: 'Marketingowym', items: ['wyświetlania dopasowanych reklam', 'prowadzenia kampanii reklamowych', 'mierzenia skuteczności działań promocyjnych'] },
          ].map(({ label, items }) => (
            <div key={label}>
              <p className="text-[#c4a77d]/80 text-sm font-semibold mb-1">{label}</p>
              <ul className="space-y-1">
                {items.map((item, i) => (
                  <li key={i} className="text-[#c4a77d]/60 text-sm flex gap-2"><span className="text-[#c4a77d]/40">•</span>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* 4 */}
        <div className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
          <h3 className="text-[#c4a77d] font-bold text-base mb-1">4. Rodzaje wykorzystywanych plików cookies</h3>
          {[
            { label: 'Cookies niezbędne', desc: 'Są konieczne do działania strony. Bez nich nie jest możliwe: logowanie, korzystanie z konta użytkownika, składanie zamówień, publikowanie ogłoszeń. Nie wymagają zgody użytkownika.' },
            { label: 'Cookies analityczne', desc: 'Pozwalają zrozumieć które strony są najczęściej odwiedzane, ile czasu użytkownicy spędzają w serwisie, jakie funkcje wymagają ulepszeń. Dane są anonimowe.' },
            { label: 'Cookies funkcjonalne', desc: 'Pozwalają zapamiętać ustawienia użytkownika, ostatnio przeglądane produkty, preferowany język.' },
            { label: 'Cookies marketingowe', desc: 'Mogą być wykorzystywane do wyświetlania reklam dopasowanych do zainteresowań, remarketingu i pomiaru skuteczności kampanii. Wykorzystywane wyłącznie po wyrażeniu zgody przez użytkownika.' },
          ].map(({ label, desc }) => (
            <div key={label}>
              <p className="text-[#c4a77d]/80 text-sm font-semibold mb-1">{label}</p>
              <p className="text-[#c4a77d]/60 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* 5 */}
        <div className="bg-[#2d2a26] rounded-xl p-4 space-y-3">
          <h3 className="text-[#c4a77d] font-bold text-base mb-1">5. Narzędzia zewnętrzne</h3>
          {[
            { label: 'Google Analytics', desc: 'Służy do analizy ruchu w serwisie.' },
            { label: 'Google Ads', desc: 'Służy do prowadzenia kampanii reklamowych i remarketingu.' },
            { label: 'Meta Pixel (Facebook / Instagram)', desc: 'Pozwala mierzyć skuteczność reklam publikowanych w serwisach Facebook i Instagram.' },
          ].map(({ label, desc }) => (
            <div key={label}>
              <p className="text-[#c4a77d]/80 text-sm font-semibold mb-0.5">{label}</p>
              <p className="text-[#c4a77d]/60 text-sm">{desc}</p>
            </div>
          ))}
        </div>

        {/* 6-9 */}
        {[
          { title: '6. Zarządzanie plikami cookies', text: 'Podczas pierwszej wizyty w serwisie użytkownik otrzymuje możliwość zaakceptowania wszystkich plików cookies, odrzucenia plików opcjonalnych lub samodzielnego wyboru kategorii cookies. Użytkownik może w każdej chwili zmienić swoje ustawienia dotyczące plików cookies.' },
          { title: '7. Wyłączenie plików cookies', text: 'Użytkownik może samodzielnie usunąć lub zablokować pliki cookies w ustawieniach swojej przeglądarki internetowej. Wyłączenie niektórych plików cookies może spowodować ograniczenie funkcjonalności Serwisu.' },
          { title: '8. Ochrona danych osobowych', text: 'Informacje pozyskiwane za pomocą plików cookies mogą stanowić dane osobowe w rozumieniu RODO. Szczegółowe informacje dotyczące przetwarzania danych znajdują się w Polityce Prywatności dzikitarg.pl.' },
          { title: '9. Zmiany Polityki Cookies', text: 'Galeria Żywa zastrzega sobie prawo do wprowadzania zmian w niniejszej Polityce Cookies. Aktualna wersja dokumentu będzie publikowana na stronie internetowej dzikitarg.pl.' },
        ].map(({ title, text }) => (
          <div key={title} className="bg-[#2d2a26] rounded-xl p-4">
            <h3 className="text-[#c4a77d] font-bold text-base mb-2">{title}</h3>
            <p className="text-[#c4a77d]/60 text-sm leading-relaxed">{text}</p>
          </div>
        ))}

        {/* 10 */}
        <div className="bg-[#2d2a26] rounded-xl p-4">
          <h3 className="text-[#c4a77d] font-bold text-base mb-3">10. Kontakt</h3>
          <p className="text-[#c4a77d]/60 text-sm mb-2">W sprawach związanych z plikami cookies prosimy o kontakt:</p>
          <div className="bg-[#1a1a1a] rounded-lg p-3 text-sm text-[#c4a77d]/80 space-y-1">
            <p className="font-semibold">Galeria Żywa</p>
            <p>Biłgoraj, Polska</p>
            <p>NIP: 9182067597</p>
            <p>E-mail: <a href="mailto:rouzez81@gmail.com" className="underline text-[#c4a77d]">rouzez81@gmail.com</a></p>
          </div>
        </div>

        <p className="text-center text-xs text-[#6b6560] pt-4">
          © {new Date().getFullYear()} dzikitarg.pl. Wszystkie prawa zastrzeżone.
        </p>
      </div>
    </div>
  );
}