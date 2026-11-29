# Sekrety i dane zewnętrzne

Sekrety są wyłącznie w lokalnym/serwerowym `.env` (tryb `0600`) i nie trafiają do kodu. `.env.example` zawiera tylko nazwy oraz bezpieczne przykłady.

## Stan stagingu

Skonfigurowane: PostgreSQL, sekrety sesji/CSRF, lokalny storage, SMTP MyDevil i Google OAuth. AI pozostaje wyłączone. Punkty paczkomatów korzystają z OSM/Overpass i nie potrzebują tokenu.

Brakujące do pełnego testu płatności:

- `STRIPE_SECRET_KEY` — testowy `sk_test_...`;
- `STRIPE_WEBHOOK_SECRET` — sekret endpointu `https://kraczo.2ap.pl/api/payments/webhook`;
- `STRIPE_PROMOTE_PRICE_ID` — testowy Price ID promowania;
- `PORTFOLIO_FEE_WAIVED=true` umożliwia bezpłatne tworzenie portfolio. Aby przywrócić opłatę 29 zł za nowe portfolio, skonfiguruj Stripe, ustaw flagę na `false` i zrestartuj aplikację.

Dla usług objętych opłatą bez kluczy Stripe backend zwraca kontrolowane `stripe_unavailable`, a UI nie aktywuje usługi bez potwierdzonego webhooka.

Opcjonalne później: `INPOST_API_TOKEN` dla oficjalnego API oraz `OPENAI_API_KEY` po świadomym włączeniu `AI_FEATURE_ENABLED` i `VITE_AI_FEATURE_ENABLED`.

## Eksport

Dostarczono komplet użytych plików CSV, w tym `zreki-users.csv`. Cztery eksporty (`ChatMessage`, `PromoCode`, `PromotePayment`, `SiteBanner`) były celowo puste. Eksport użytkowników nie ma źródłowego ID; użytkownicy są stabilnie mapowani po e-mailu, natomiast pozostałe rekordy zachowują `legacy_id`.

Aktualny import staging: 39 użytkowników, 97 ogłoszeń, 2 aukcje, 2 oferty, 3 live, 20 ulubionych, 2 obserwacje, 3 portfolio, 31 zamówień, 35 wiadomości i 9 opinii przed korektą dwóch relacji z zamówień. Storage zawiera 256 przeniesionych plików. Hasła nie były importowane.
