type Reference={name:string;path:string};
type Article=Reference & {description:string;sections:string[][];related:Reference[]};
const studios={name:'Pracownie twórców',path:'/pracownie/'};
const presents={name:'Prezenty do 100 zł',path:'/prezenty/'};
const cups={name:'Kubki i filiżanki',path:'/ceramika/kubki-i-filizanki/'};
export const articles:Article[]=[
  {
    path:'/poradniki/kubek-ceramiczny-na-prezent/',name:'Jak wybrać kubek ceramiczny na prezent?',
    description:'Sprawdź, ile napoju ma pomieścić kubek, jaki uchwyt będzie wygodny i co można odczytać ze zdjęcia szkliwa.',
    sections:[
      ['Zacznij od tego, co trafi do środka','Jeśli obdarowana osoba najczęściej pije kawę z mlekiem, zmierz objętość gotowego napoju razem z pianką. Przykładowo 180 ml kawy i 80 ml mleka to już 260 ml. W kubku o pojemności 260 ml mierzonej do brzegu zabraknie miejsca na piankę i bezpieczne przeniesienie kawy.'],
      ['Poproś o zdjęcie ucha z boku','Duże ucho na zdjęciu z przodu może mieć wąski prześwit. Zmierz wewnętrzną wysokość i szerokość uchwytu ulubionego kubka. Poproś twórcę o te same wymiary, a przy ciężkich naczyniach również o wagę pustego egzemplarza.'],
      ['Sprawdź, który egzemplarz kupujesz','Przy kilku kubkach z tej samej serii układ szkliwa może się różnić. Zapytaj, czy zdjęcie przedstawia dostępny egzemplarz. Jeśli kupujesz do domu ze zmywarką, sprawdź zalecenia autora dotyczące mycia.']
    ],related:[cups,{name:'Filiżanki na prezent',path:'/prezenty/filizanki-ceramiczne/'},studios]
  },
  {
    path:'/poradniki/jak-dobrac-plakat-do-ramy/',name:'Jak dobrać plakat do ramy i miejsca na ścianie?',
    description:'Porównaj format papieru, okno passe-partout i rozmiar całej oprawy. Sprawdź, co obejmuje cena wydruku.',
    sections:[
      ['Zmierz trzy różne prostokąty','Rozmiar arkusza określa, czy praca zmieści się w ramie. Otwór w kartonie passe-partout wyznacza widoczną część obrazu. Zewnętrzny wymiar ramy mówi, ile miejsca potrzebujesz na ścianie. Zapisz te liczby osobno.'],
      ['Przelicz margines','Dla arkusza 30 × 40 cm i wyśrodkowanego otworu 28 × 38 cm karton zasłoni po 1 cm z każdej strony. Przy plakacie z napisem sprawdź odległość liter od krawędzi. Zapytaj też, gdzie znajduje się podpis autora.'],
      ['Przymierz całą kompozycję','Przy kilku plakatach rozłóż na podłodze papierowe prostokąty wielkości zewnętrznych ram. Dodaj przerwy między nimi. Wybierz właściwy wariant w ofercie i sprawdź, czy fotografia przedstawia przykładową aranżację, czy sprzedawany komplet.']
    ],related:[{name:'Plakaty',path:'/sztuka-i-dekoracje-scienne/plakaty/'},{name:'Wydruki artystyczne',path:'/sztuka-i-dekoracje-scienne/reprodukcje-i-wydruki-artystyczne/'},studios]
  },
  {
    path:'/poradniki/prezent-z-pracowni-na-czas/',name:'Jak zamówić prezent z pracowni na konkretny dzień?',
    description:'Rozróżnij czas wykonania, wysyłkę i doręczenie. Przygotuj krótką wiadomość do twórcy przed zakupem.',
    sections:[
      ['Ustal ostatni dzień odbioru','Jeśli w piątek rano wyjeżdżasz na uroczystość, zaplanuj odbiór najpóźniej w czwartek. Cofnij tę datę o czas przewozu i dodaj zapas. Termin wysyłki w ofercie kończy się w momencie nadania przesyłki.'],
      ['Sprawdź, od kiedy biegnie termin','Przy pracy na zamówienie zapytaj, czy twórca zacznie po potwierdzeniu wpłaty, czy dopiero po uzgodnieniu projektu. Przy gotowej pracy upewnij się, że wybrany kolor lub rozmiar jest dostępny.'],
      ['Wiadomość, którą możesz wysłać','„Chcę wręczyć tę pracę w sobotę i potrzebuję jej u siebie do czwartku. Kiedy możesz nadać wybrany wariant, jeśli dzisiaj opłacę zamówienie? Czy możesz zapakować go na prezent i ile to kosztuje?”'],
      ['Przy kilku twórcach policz przesyłki osobno','Zapisz cenę każdej pracy razem z wybraną dostawą. Jeśli prezent składa się z kubka i grafiki z dwóch różnych pracowni, potwierdź oba terminy.']
    ],related:[presents,{name:'Dostawa i płatności',path:'/ShippingPayments'},studios]
  }
];
export const hub:Article={path:'/poradniki/',name:'Poradniki Dzikiego Targu',description:'Jak kupować polskie rękodzieło bezpośrednio u twórców? Zacznij od wymiarów, wariantu i terminu realizacji.',sections:[],related:[studios,presents,{name:'O Dzikim Targu',path:'/About'}]};
export function guidesFor(path:string){
  return articles.filter(a=>a.related.some(target=>target.path===path));
}
export const readingPages=[hub,...articles];
export const aboutFacts=[
  ['Kto sprzedaje na Dzikim Targu?','Na dzikitarg.pl niezależni twórcy wystawiają m.in. ceramikę, biżuterię, plakaty i lampy. W profilu pracowni można poznać autora, zobaczyć jego prace i przejść do ofert.'],
  ['Jak przebiega zakup?','Wybierasz konkretną ofertę i sposób dostawy. Przed zakupem sprawdź wariant, cenę i czas realizacji. Szczegóły wykonania możesz uzgodnić ze sprzedawcą.'],
  ['Skąd pochodzą oceny?','Do średniej ocen twórcy wliczamy opinie kont kupujących powiązane z opłaconymi i dostarczonymi zamówieniami. Starsze opinie bez takiego potwierdzenia oznaczamy oddzielnie.']
];
