# Uruchomienie opłat Dzikiego Targu

Wersja cennika od 1 stycznia 2027 r., godz. 00.00 w Warszawie. Strony użytkownika to `/Terms`, `/SellerTerms` i `/Cennik`. Operator potwierdza przed publikacją dane rejestrowe, adres do reklamacji i zgodność tekstu ze sposobem obsługi zwrotów i promocji przez partnerów. Przekazuje zmiany dotychczasowym użytkownikom e-mailem z wyprzedzeniem opisanym w regulaminie i zachowuje wcześniejszą wersję.

## Parametry handlowe

Kwoty dla użytkownika są brutto. Portfolio kosztuje 29 zł jednorazowo, wyróżnienie 27 zł za 120 godzin. Konto Pro obejmuje publikacje z ceną stałą i potrącenie 6% od wartości produktów. Kupujący opłaca także dostawę. Przy zastosowanych destination charges opłaty procesora obciążają saldo platformy. Aukcje nie mają internetowego checkoutu sprzedaży. Dla ogłoszeń aukcyjnych działa limit publikacji i można użyć zakupionych publikacji.

Po pierwszych 20 bezpłatnych publikacjach w miesiącu pojedyncza publikacja kosztuje 3,90 zł, a pakiet 10 publikacji kosztuje 29 zł. Zamiast opłaty z góry sprzedawca może wybrać 9% od wartości produktów sprzedanych z danej oferty z ceną stałą, z wyłączeniem dostawy. Zatwierdzone kwoty są zapisane w `server/tariff.ts`. Zakupione publikacje przechodzą na kolejne miesiące. Promocję na stronach partnerów organizuje zespół zgodnie z licencją w regulaminie.

## Stripe i baza

Dopiero po testach karty, BLIK, wypłaty i webhooków oraz potwierdzeniu terminu opłat ustaw `MARKETPLACE_FEES_READY=true`. Bez tego przełącznika lub przy braku kluczy okres bezpłatny jest automatycznie przedłużony. Wyłączenie przełącznika zatrzymuje nowe opłaty, ale nie unieważnia istniejących sesji Stripe.

1. Zastosuj migrację `202612110001_marketplace_fees` zgodnie z procedurą repozytorium i wygeneruj odpowiadający jej klient Prisma. Wdróż razem API i frontend.
2. Ustaw `STRIPE_SECRET_KEY` i `STRIPE_WEBHOOK_SECRET` dla tego samego środowiska. W Stripe skonfiguruj Connect Express w Polsce, płatności kartą i BLIK w PLN oraz wypłaty. Sprzedawca rozpoczyna onboarding z Cennika i potwierdza plan po powrocie. Konto platformy oraz konto sprzedawcy muszą obsługiwać wybrane metody. Sprawdź również wysyłkę potwierdzeń przez SMTP.
3. Endpoint konta **platformy** to `/api/payments/webhook`. Zasubskrybuj `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` i `checkout.session.expired`. W trybie testowym sprawdź kartę, BLIK, porzucenie kasy, dostawę e-maili i wypłatę należności na konto testowe sprzedawcy.
4. Przy zwrocie obsługiwanym przez operatora uzgodnij kwotę ze sprzedawcą i odnotuj rozliczenie. Dla destination charge uwzględnij odwrócenie transferu i zwrot stosownej części prowizji. Zwroty, reklamacje i spory wymagają obsługi operatora. Kod automatyzuje pobranie płatności, przyznanie usługi i zwolnienie rezerwacji po wygaśnięciu sesji.

Test integracyjny wymaga osobnej lokalnej bazy PostgreSQL o nazwie `fee_verification` z migracjami. Uruchom `node --env-file=.env --import tsx scripts/test-marketplace-fees.mjs` z jej `DATABASE_URL`. Test korzysta z kontrolowanego zegara, atrap Stripe i poczty.

## Źródła projektu regulaminu

- Publikacje, pakiety i usługi promowania jako osobne zakupy. [Regulamin OLX](https://pomoc.olx.pl/olxplhelp/s/article/aktualny-regulamin-V32-olx)
- Odrębne rozliczanie sprzedaży i wyróżnień. [Opłaty Allegro Lokalnie](https://allegro.pl/pomoc/dla-kupujacych/oplaty-za-sprzedaz-na-allegro-lokalnie/jakie-sa-oplaty-na-allegro-lokalnie-jD47BK7zjU7)
- Obowiązki informacyjne, potwierdzenie umowy, odstąpienie i reklamacje. [Ustawa o prawach konsumenta](https://eli.gov.pl/eli/DU/2026/1244/ogl) i [wyjaśnienia UOKiK](https://prawakonsumenta.uokik.gov.pl/pytania-i-odpowiedzi/obowiazki-informacyjne/)
- Warunki dla przedsiębiorców i moderacja. [Rozporządzenie P2B](https://eur-lex.europa.eu/eli/reg/2019/1150/oj) i [akt o usługach cyfrowych](https://eur-lex.europa.eu/eli/reg/2022/2065/oj)
- Konfiguracja płatności. [Stripe Connect](https://docs.stripe.com/connect/destination-charges) i [BLIK](https://docs.stripe.com/payments/blik)
