# Kontrola jakości Dzikiego Targu

## Raport poranny

W katalogu repozytorium użyj Node 22.19+ lub 24, Chrome i skonfigurowanego aliasu SSH `mydevil`. Narzędzia pomiarowe są oddzielone od aplikacji. Po pobraniu repozytorium zainstaluj je raz przez `npm ci --prefix scripts/qa`. Nie instaluj ich na hostingu.

```sh
node scripts/qa/daily.mjs
```

Skrypt zapisuje statystyki w prywatnym katalogu `~/.dzikitarg-reports/RRRR-MM-DD.json`. Drugie uruchomienie tego samego dnia zastąpi poprzedni pomiar. Wynik zawiera ostrzeżenia, dwie zakończone doby według czasu polskiego, stan hostingu, próbki dostępności, wyniki Lighthouse na telefonie i komputerze oraz kontrolę katalogu i cen z pliku Google. Użyj daty `previousDate` do porównania. Jeżeli raport pochodzi z innego dnia niż wczoraj, zaznacz przerwę. Zaplanowany raport w Codex działa lokalnie o 7.45 czasu polskiego, wymaga dostępnego urządzenia i aplikacji.

- `views` oznacza żądania dokumentów HTML liczone przez serwer. Mogą obejmować automatyczne testy, odświeżenia i roboty. `guests` obejmuje wyłącznie gości, którzy osobno włączyli lokalny licznik. Puste pole oznacza brak pomiaru.
- Wartość zamówionych produktów jest liczona w dniu złożenia zamówienia, bez wysyłki, również przy późniejszym anulowaniu. Kwoty przy potwierdzonych wpłatach są pogrupowane według daty potwierdzenia. Żadna z tych kwot nie jest prowizją serwisu.
- `http:api` i `http:page` to liczniki 404 i 5xx aplikacji od 16 grudnia 2026 około 9.00. Nie obejmują odpowiedzi zwróconych przed dotarciem do aplikacji. `bot:` bazuje na deklaracji User-Agent. Błędy robotów mogą być także zawarte w licznikach HTTP.
- Wskaż przedział pomiarowy i liczbę próbek. Plan to 96 prób na dobę. Brak próbki traktuj jako lukę. Test wykonywany z MyDevil nie wykaże wszystkich awarii sieci i hostingu. p95 dotyczy odpowiedzi API. Lighthouse jest badaniem laboratoryjnym, wyniki zależą też od rotacji ofert.
- Status HTTP, mapa i Product JSON-LD potwierdzają techniczną dostępność. Stan indeksu, decyzje Merchant Center i rzeczywiste zdarzenia GA4 sprawdź w zalogowanych panelach. `node scripts/visibility-report.mjs --read` zwraca jedynie ostatni zapisany raport z datami. Nie zastępuj braku danych zerem.
- Powyżej 90% zajętości konta zgłoś alert. Powyżej 95% wstrzymaj rozbudowę cache miniatur. Przegląd kopii i czyszczenie współdzielonego konta wymagają osobnego zakresu prac.

## Po publikacji

Przed publikacją uruchom testy zgodnie z AGENTS.md. Buduj interfejs przez `NODE_ENV=production npm run build`, ponieważ lokalny plik środowiska może wskazywać tryb programistyczny. Testy `scripts/test-card-previews.mjs`, `scripts/test-visibility.mjs` i `scripts/test-shopping.mjs` uruchamiaj przez `node --import tsx` wyłącznie z lokalną bazą testową. Ostatni test wymaga nazwy fee_verification. Po publikacji uruchom oba polecenia z komputera operatora.

```sh
node scripts/qa/check.mjs
node scripts/audit-catalog.mjs --feed
```

W MyDevil cron co 15 minut wywołuje `node scripts/qa/check.mjs --watch` w katalogu aplikacji. Sprawdza DNS, TLS i zdrowie API. Po zmianie sumy HTML, skryptu pomiaru lub kompilacji serwera oraz raz na dobę UTC dochodzi kontrola strony głównej, nagłówków, czasu odpowiedzi, sum plików JS i CSS, kompresji JS, obecności pomiaru GA4, robots.txt, mapy, pliku produktowego, przykładowej oferty, okładki i odpowiedzi tras koszyka oraz zamówienia. Dopiero pomyślna kontrola zapisuje identyfikator wersji. Wyniki trafiają do `~/.dzikitarg-qa/*.jsonl` na serwerze na około 35 dni. Brak automatycznego cofania wdrożeń. Skrypt nie składa zamówień ani nie wysyła testowych zakupów do Google.

Pełne badanie wszystkich adresów i Lighthouse jest wykonywane rano. Różnicę między mapą a ofertami Google zweryfikuj z listą `excluded`. Oferty z wyłączną możliwością odbioru osobistego nie mają stawki kurierskiej w pliku produktowym. Warianty rozmiaru mają oddzielne wpisy.

## Obrazy

`node scripts/qa/previews.mjs "$katalog"` generuje lokalnie pliki WebP dla publicznych okładek z pliku Google oraz indeks ikon starych awatarów. Użyj prywatnego katalogu poza repozytorium. Przed aktualizacją sprawdź wielkość danych i wolną przestrzeń. Publikuj tylko wygenerowane miniatury w `STORAGE_ROOT/.cards` bez zastępowania oryginałów. Indeks `icons.json` jest wczytywany przy starcie aplikacji. Nie zapisuj tych plików w Git. Nowe oferty wyświetlają zdjęcie źródłowe do czasu kolejnego wygenerowania miniatur. Usunięcie lub zmiana prywatności oryginału blokuje jego podgląd w API.
