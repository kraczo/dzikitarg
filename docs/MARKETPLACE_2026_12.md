# Dziki Targ, wydanie marketplace z 15 grudnia 2026

## Przygotowanie wydania

Wydanie łączy API, schemat bazy i interfejs. Samo wysłanie gałęzi dev nie zmienia hostingu. Na MyDevil porównaj schemat i pliki z bieżącym wydaniem, zachowaj kopię aplikacji i wykonaj kopię bazy według AGENTS.md. Zmiany bazy są addytywne. Do poprzedniego API można wrócić bez usuwania danych. Po pierwszym zakupie grupowym stare API nie obsłuży poprawnie anulowania takiego zamówienia. W razie wycofania wstrzymaj obsługę takich zakupów do przywrócenia zgodnego API.

1. Porównaj stan wcześniejszych migracji rozliczeń i pomiarów katalogu. Zastosuj tylko brakujące migracje, w tym 20261215121000_marketplace_tools i 20261215124500_reservation_review. Nie uruchamiaj całej historii na bazie bez rejestru migracji.
2. Użyj Node 22, npm ci, npm run prisma:generate, npm run build:api i npm run build. Wdróż zgodny klient Prisma, API i frontend wraz z public/analytics/measurement.js. Biblioteka qrcode jest częścią paczki przeglądarkowej.
3. Do potwierdzenia gotowości rozliczeń pozostaw MARKETPLACE_FEES_READY=false. Sprawdź instrukcję w ROZLICZENIA_2027.md. Samo ustawienie klucza nie włącza opłat. Sprawdź datę i komunikaty cennika, zanim zaczniesz pobierać opłaty.
4. Sprawdź profil jako gość, właściciel i inne konto. W polach wykorzystywanych do łączenia rekordów prywatny profil ma identyfikator z prefiksem u_. Nie używaj takiego identyfikatora jako adresu wysyłki.
5. Zweryfikuj zakup testowy w środowisku testowym oraz widoki obu stron. Przed aktywacją produkcyjnego Stripe przetestuj także sesje kartowe i BLIK, wypłaty i podpisane powiadomienia zewnętrzne.

## Zakres działania

- Wyszukiwanie i kreator prezentów działają w przeglądarce. Odbiorca, okazja i styl zmieniają kolejność wyników. Budżet i termin nadania są warunkami wyboru. Nadanie nie jest gwarancją dnia doręczenia.
- Koszyk zapisuje identyfikatory ofert w bieżącej przeglądarce. Zamówienie może obejmować do 10 różnych ofert jednej pracowni po jednym wariancie i jednej sztuce. Ten sam gabaryt, termin, tryb realizacji i rozliczenia są wymagane. Wysyłka wspólna wymaga zgody dla wszystkich ofert i nie może przekraczać najniższego limitu. Zakup większej liczby sztuk jednej oferty jest dostępny w kasie pojedynczego produktu.
- W koszyku każda grupa tworzy jedno zamówienie. Pole orders.item_id wskazuje pierwszą pracę. Pole orders.basket zawiera migawkę całej grupy, łącznie z pierwszą pracą. Ceny oblicza serwer w transakcji. Przy anulowaniu zwracane są wszystkie zarezerwowane sztuki. Wartość zamówienia raportuj tylko raz.
- Rezerwacja przelewu lub BLIK na telefon ma termin 72 godzin od przygotowania instrukcji. Po upływie terminu twórca sprawdza rachunek i podejmuje decyzję. Automatyczna anulacja dotyczy wygasłej lub nieudanej kasy Stripe. Starszym zamówieniom nie przypisano dat wstecz. Sprzedawca może zlecić przypomnienie najwyżej raz na dobę, po pierwszych 24 godzinach.
- GA4 rejestruje purchase przy złożeniu zamówienia z uwzględnieniem zgody. Sprzedaż opłaconą pokazuje osobno panel pracowni. Statystyki ruchu zaczynają się po wdrożeniu. Frazy wpisane w wyszukiwarce nie trafiają do GA4. Użytkownik może zapisać do 8 wyszukiwań na swoim koncie.
- Ulubione pokazują dobrowolne powiadomienia i przegląd ostatnich siedmiu dni. Bez automatycznych wysyłek. Program poleceń liczy zweryfikowane rejestracje bez naliczania nagród. Kod QR prowadzi do opublikowanej pracowni. Obrazy promocyjne są generowane lokalnie.
- W okresie bezpłatnym seria tworzy 2–10 prac o wspólnym opisie i warunkach, każdą z osobnym zdjęciem, tytułem i ceną. Dotyczy ofert ze stałą ceną bez rozmiarów. Dla każdej serii sprzedawca sprawdza podgląd i zatwierdza publikację.

## Testy

Na oddzielnej, lokalnej bazie fee_verification z migracjami uruchom kolejno poniższe polecenia. Testy tworzą fikcyjne dane. Poczta, Stripe i OpenAI są symulowane. Dla test-admin-orders.mjs oraz test-ai-usage.mjs użyj osobnych pustych baz opisanych w tych skryptach.

```sh
npm run test:api
node --env-file=.env --import tsx scripts/test-shopping.mjs
node --env-file=.env --import tsx scripts/test-marketplace-fees.mjs
node --env-file=.env --import tsx scripts/test-visibility.mjs
node --env-file=.env --import tsx scripts/test-catalog-seo.mjs
node --env-file=.env --import tsx scripts/test-admin-sorting.mjs
npm run lint
```
