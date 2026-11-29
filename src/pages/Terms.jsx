import { prototypeSite } from '@/lib/productPath';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSeoMeta } from '@/lib/useSeoMeta';
import { ArrowLeft } from 'lucide-react';

const sections = [
  {
    title: '§1. Postanowienia ogólne',
    content: [
      'Niniejszy Regulamin określa zasady korzystania z serwisu internetowego dzikitarg.pl.',
      'Właścicielem i administratorem serwisu jest: Galeria Żywa, Biłgoraj, Polska, NIP: 9182067597, e-mail: rouzez81@gmail.com.',
      'Serwis umożliwia użytkownikom sprzedaż, zakup oraz prezentację rękodzieła oraz dzieł sztuki.',
    ]
  },
  {
    title: '§2. Definicje',
    content: [
      'Serwis – platforma internetowa dzikitarg.pl.',
      'Użytkownik – osoba fizyczna lub firma korzystająca z Serwisu.',
      'Konto – indywidualny profil Użytkownika.',
      'Oferta – ogłoszenie sprzedaży przedmiotu opublikowane przez Użytkownika.',
      'Kupujący – Użytkownik dokonujący zakupu.',
      'Sprzedający – Użytkownik publikujący ofertę sprzedaży.',
    ]
  },
  {
    title: '§3. Rejestracja i konto',
    content: [
      'Korzystanie z podstawowych funkcji Serwisu wymaga utworzenia konta.',
      'Użytkownik zobowiązuje się podawać prawdziwe dane.',
      'Zabronione jest tworzenie kont fikcyjnych lub podszywanie się pod inne osoby.',
      'Użytkownik odpowiada za bezpieczeństwo swojego hasła.',
    ]
  },
  {
    title: '§4. Przedmioty dopuszczone do sprzedaży',
    content: [
      'W Serwisie można sprzedawać: rękodzieło oraz dzieła sztuki.',
    ]
  },
  {
    title: '§5. Przedmioty zabronione',
    content: [
      'Zakazane jest wystawianie: przedmiotów nielegalnych, podróbek, broni i amunicji, narkotyków, materiałów niebezpiecznych, treści pornograficznych, produktów naruszających prawa autorskie, zwierząt.',
      'Administrator może usuwać takie oferty bez uprzedzenia.',
    ]
  },
  {
    title: '§6. Publikowanie ofert',
    content: [
      'Sprzedający jest zobowiązany do rzetelnego opisu przedmiotu.',
      'Zdjęcia muszą przedstawiać rzeczywisty stan produktu.',
      'Niedozwolone jest wprowadzanie Kupujących w błąd.',
      'Administrator może usunąć ofertę naruszającą Regulamin.',
    ]
  },
  {
    title: '§7. Zawarcie umowy sprzedaży',
    content: [
      'Umowa sprzedaży zostaje zawarta pomiędzy Kupującym a Sprzedającym.',
      'dzikitarg.pl nie jest stroną umowy sprzedaży.',
      'Serwis udostępnia jedynie narzędzia umożliwiające kontakt i realizację transakcji.',
    ]
  },
  {
    title: '§8. Płatności i prowizje',
    content: [
      'Platforma dzikitarg.pl pobiera opłaty za następujące usługi:',
      'a) promowanie ogłoszeń — opłata zgodnie z wybranym pakietem promocji;',
      'b) portfolio twórcy — jeśli obowiązuje jednorazowa opłata za utworzenie portfolio, jej wysokość jest podana przed aktywacją;',
      'c) aukcje — prowizja w wysokości 2% całkowitej kwoty wylicytowanej za dany przedmiot.',
      'Aktualne stawki i cenniki opłat publikowane są na stronie Serwisu.',
      'Płatności realizowane są za pośrednictwem operatora płatności (Stripe).',
    ]
  },
  {
    title: '§9. Dostawa',
    content: [
      'Sposób dostawy ustalają Kupujący i Sprzedający.',
      'Sprzedający zobowiązuje się nadać przesyłkę w uzgodnionym terminie.',
      'Ryzyko uszkodzenia przesyłki przechodzi zgodnie z obowiązującymi przepisami prawa.',
    ]
  },
  {
    title: '§10. Reklamacje',
    content: [
      'Reklamacje dotyczące działania Serwisu można składać drogą elektroniczną na adres: rouzez81@gmail.com.',
      'Reklamacja powinna zawierać: dane zgłaszającego, opis problemu, datę wystąpienia problemu.',
      'Reklamacje rozpatrywane są w terminie 14 dni.',
    ]
  },
  {
    title: '§11. Ochrona danych osobowych',
    content: [
      'Dane osobowe przetwarzane są zgodnie z RODO.',
      'Szczegółowe zasady opisuje Polityka Prywatności dostępna w Serwisie.',
    ]
  },
  {
    title: '§12. Odpowiedzialność',
    content: [
      'dzikitarg.pl nie odpowiada za jakość, legalność ani zgodność ofert publikowanych przez użytkowników.',
      'Administrator nie ponosi odpowiedzialności za działania użytkowników naruszające prawo.',
      'Użytkownik ponosi pełną odpowiedzialność za publikowane treści.',
    ]
  },
  {
    title: '§13. Zawieszenie lub usunięcie konta',
    content: [
      'Administrator może zawiesić lub usunąć konto w przypadku: naruszania Regulaminu, publikowania zabronionych treści, oszustw, działań szkodzących Serwisowi lub innym użytkownikom.',
    ]
  },
  {
    title: '§14. Treści publikowane przez Sprzedawców',
    content: [
      'Sprzedawca oświadcza, że posiada wszelkie prawa autorskie i majątkowe do treści publikowanych w ramach ogłoszenia (w szczególności zdjęć, opisów, grafik) lub posiada odpowiednie licencje/zgody uprawniające go do ich wykorzystania i publikacji na Platformie.',
      'Sprzedawca ponosi wyłączną odpowiedzialność za zgodność publikowanych treści z obowiązującym prawem, w tym z przepisami o prawie autorskim i prawach pokrewnych (Dz.U. 1994 nr 24 poz. 83 z późn. zm.).',
      'Zabrania się publikowania na Platformie: reprodukcji cudzych dzieł (obrazów, grafik, fotografii) bez zgody twórcy lub uprawnionego podmiotu, treści wykorzystujących cudze znaki towarowe, logotypy lub chronioną własność intelektualną bez odpowiedniej licencji, materiałów naruszających prawa osób trzecich w jakikolwiek inny sposób.',
      'Administrator Platformy nie weryfikuje z góry zgodności z prawem treści publikowanych przez Sprzedawców i nie ponosi odpowiedzialności za naruszenia dokonane przez Użytkowników, o ile nie posiadał wiedzy o bezprawnym charakterze danej treści.',
    ]
  },
  {
    title: '§15. Zgłaszanie naruszeń (notice-and-takedown)',
    content: [
      'Każda osoba, która uważa, że dana treść publikowana na Platformie narusza jej prawa autorskie lub inne prawa, może zgłosić to naruszenie za pośrednictwem formularza kontaktowego / adresu e-mail: rouzez81@gmail.com.',
      'Zgłoszenie powinno zawierać: link do ogłoszenia/treści, której dotyczy zgłoszenie, opis naruszenia i wskazanie, jakie prawo zostało naruszone, dane kontaktowe zgłaszającego, w miarę możliwości — dowód posiadania praw (np. link do oryginalnego dzieła, dokument potwierdzający autorstwo).',
      'Administrator zobowiązuje się rozpatrzyć zgłoszenie niezwłocznie, nie później niż w terminie 3–5 dni roboczych od jego otrzymania.',
      'W przypadku uzasadnionego zgłoszenia Administrator: usuwa lub blokuje dostęp do spornej treści, informuje Sprzedawcę o przyczynie usunięcia i możliwości złożenia wyjaśnień, może zawiesić lub usunąć konto Sprzedawcy w przypadku powtarzających się naruszeń.',
      'Sprzedawca, którego treść została usunięta, ma prawo złożyć odwołanie od decyzji Administratora w terminie 14 dni, przedstawiając dowody legalności publikowanej treści.',
    ]
  },
  {
    title: '§16. Odpowiedzialność i konsekwencje',
    content: [
      'W przypadku rażącego lub powtarzającego się naruszania praw autorskich osób trzecich, Administrator zastrzega sobie prawo do: trwałego usunięcia ogłoszenia, zawieszenia konta Sprzedawcy, trwałego zablokowania dostępu do Platformy.',
      'Sprzedawca ponosi pełną odpowiedzialność odszkodowawczą wobec osób trzecich za szkody wynikłe z naruszenia ich praw autorskich w związku z treściami publikowanymi na Platformie.',
    ]
  },
  {
    title: '§17. Promocja twórców i wykorzystanie prac',
    content: [
      'dzikitarg.pl zastrzega sobie prawo do publikowania prac, dzieł oraz zdjęć zamieszczonych przez twórców w Serwisie na własnych profilach w mediach społecznościowych oraz innych kanałach promocyjnych prowadzonych przez platformę.',
      'Celem takiej publikacji jest promocja danego twórcy (artysty, rękodzielnika) oraz samej platformy dzikitarg.pl.',
      'Publikacja obejmuje prezentowanie prac wraz z oznaczeniem autorstwa (imię lub nazwa twórcy oraz odnośnik do profilu lub oferty w Serwisie).',
      'dzikitarg.pl nie nabywa praw autorskich do prac twórców — wykorzystanie ma charakter wyłącznie promocyjny, niewyłączny i nieograniczony w czasie trwania konta w Serwisie.',
      'Twórca może w każdej chwili wnioskować o zaprzestanie publikacji jego prac w mediach społecznościowych platformy, kontaktując się z Administratorem drogą elektroniczną.',
    ]
  },
  {
    title: '§18. Postanowienia końcowe',
    content: [
      'Administrator może aktualizować Regulamin.',
      'O zmianach użytkownicy zostaną poinformowani drogą elektroniczną lub poprzez komunikat w Serwisie.',
      'W sprawach nieuregulowanych zastosowanie mają przepisy prawa polskiego.',
      'Regulamin obowiązuje od dnia 29.05.2026.',
    ]
  },
];

export default function Terms() {
  const navigate = useNavigate();
  useSeoMeta({
    title: 'Regulamin',
    description: 'Regulamin serwisu dzikitarg.pl. Zasady korzystania, prawa konsumenta i polityka prywatności.',
    canonicalPath: '/Terms',
  });

  return (
    <div className="legal-page min-h-screen pb-12">
      {!prototypeSite && <header className="sticky top-0 z-40 bg-[#1a1a1a]/95 backdrop-blur-lg border-b border-[#3d3a35] px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 -ml-2">
            <ArrowLeft className="w-5 h-5 text-[#f5f0e8]" />
          </button>
          <h1 className="text-lg font-bold text-[#f5f0e8]">Regulamin serwisu</h1>
        </div>
      </header>}

      <div className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#c4a77d] mb-1">REGULAMIN SERWISU</h2>
          <p className="text-3xl font-bold text-[#f5f0e8]">dzikitarg.pl</p>
        </div>

        {sections.map((section) => (
          <div key={section.title} className="bg-[#2d2a26] rounded-xl p-4">
            <h3 className="text-[#c4a77d] font-bold text-base mb-3">{section.title}</h3>
            <ol className="space-y-2">
              {section.content.map((item, i) => (
                <li key={i} className="text-[#c4a77d]/60 text-sm leading-relaxed flex gap-2">
                  <span className="text-[#c4a77d]/40 flex-shrink-0">{i + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}

        <p className="text-center text-xs text-[#6b6560] pt-4">
          © {new Date().getFullYear()} dzikitarg.pl. Wszystkie prawa zastrzeżone.
        </p>
      </div>
    </div>
  );
}