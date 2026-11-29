# Checklista przełączenia dzikitarg.pl

- [ ] Uzupełnić testowe, a następnie produkcyjne klucze Stripe oraz utworzyć webhook `https://dzikitarg.pl/api/payments/webhook`.
- [ ] W Google Cloud dodać produkcyjny callback `https://dzikitarg.pl/api/auth/google/callback`.
- [ ] Potwierdzić docelową skrzynkę SMTP i SPF/DKIM/DMARC dla domeny.
- [ ] Wykonać pełny test rejestracji, OTP, Google OAuth, resetu hasła, ogłoszenia, uploadu, aukcji, wiadomości, zamówienia, opinii, portfolio, panelu admina i płatności.
- [ ] Wykonać test współbieżnych ofert aukcyjnych i podpisu webhooka Stripe.
- [ ] Wykonać świeży eksport Base44, próbny import do pustej bazy i zatwierdzić raport bez błędów.
- [ ] Zamrozić zapisy w starej aplikacji na czas finalnego eksportu/importu.
- [ ] Wykonać backup bazy i storage oraz próbę odtworzenia.
- [ ] Ustawić `PUBLIC_APP_URL`, `APP_ORIGIN`, callback Google i adresy Stripe na `https://dzikitarg.pl`.
- [ ] Dopiero po przełączeniu usunąć stagingowy meta tag `noindex, nofollow`, zmienić `robots.txt` na indeksowanie produkcji i zweryfikować sitemap/OG.
- [ ] Obniżyć TTL DNS co najmniej 24 godziny przed przełączeniem.
- [ ] Skonfigurować certyfikat HTTPS dla `dzikitarg.pl` i `www.dzikitarg.pl` przed zmianą DNS.
- [ ] Przełączyć DNS dopiero po akceptacji testów; zachować możliwość szybkiego rollbacku.
- [ ] Monitorować logi, błędy 5xx, e-maile, webhooki i nowe zamówienia przez pierwsze 48 godzin.
