# Statystyki AI

Panel: `/dashboard/admin?tab=ai`, API: `GET /api/admin/ai-usage` (tylko ADMIN).
Pomiar dotyczy podpowiedzi ofert. Początek pomiaru zapisuje migracja
`20261206130000_ai_usage`. Historyczne wywołania sprzed wdrożenia nie są rekonstruowane.
Dni i miesiące używają strefy Europe/Warsaw. Panel pokazuje ostatnie 12 miesięcy.

Odpowiedź dostawcy zapisujemy przed sprawdzaniem poprawności sugestii. Wywołania
nieukończone też mogą mieć koszt. Brak danych zużycia lub nieobsługiwany model/tryb
oznacza nieznany koszt, nie darmowe wywołanie. Odczyt gotowej sugestii z cache
aplikacji nie tworzy zdarzenia. ID odpowiedzi zapobiega podwójnemu naliczeniu.

Cennik w `server/aiUsagePricing.ts`: [OpenAI](https://developers.openai.com/api/docs/pricing?latest-pricing=flex),
zweryfikowany 6 grudnia 2026. Ceny obliczane są w całkowitych pikodolarach,
a snapshot kosztu i wersji cennika przechowywany jest w bazie. Tokeny cache i zapisu
cache zawierają się w `input_tokens`; ich odejmowanie zapobiega podwójnemu naliczeniu.
Zmiana cennika wymaga aktualizacji stawek i `priceVersion`. Nie przelicza historii.
PLN jest orientacyjne, według jawnie wskazanego kursu NBP z 4 grudnia 2026;
aktualizacja kursu prezentacji w `server/aiUsage.ts` nie zmienia zapisanych kosztów USD.

Przed zapisem do bazy powstaje atomowy plik w `STORAGE_ROOT/.offer-ai/usage-outbox`.
Po awarii bazy pobranie statystyk ponawia zapis oczekujących plików. Powtórzenie
nie nalicza ponownie tego samego ID. Nie usuwać plików kolejki ręcznie.
Kolejka nie zawiera zdjęć, promptów, danych użytkowników ani kluczy API.

Testy: `npm run build:api`, następnie `DATABASE_URL=postgresql://...@127.0.0.1:PORT/ai_usage_test node scripts/test-ai-usage.mjs`.
Wymagana osobna pusta lokalna baza `ai_usage_test`. Test odrzuca hosty zdalne,
tworzy tabele, sprawdza realne przykłady zużycia, awarię bazy, idempotencję,
cache podpowiedzi, granicę dnia/miesiąca i uprawnienia. Testy zostawiają dane wyłącznie w tej bazie.

Rollback kodu może pozostawić obie nowe tabele — są addytywne i nie wpływają na stare funkcje.
Nie kasować historii kosztów podczas wycofania kodu.
