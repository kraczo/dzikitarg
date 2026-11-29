# Audyt migracji Base44 → Node.js/PostgreSQL

Aktualizacja: 16 listopada 2026.

## Zrealizowane

- Frontend React/Vite/Tailwind zachowuje dotychczasowy routing i wygląd.
- Usunięto pakiety `@base44/sdk` i `@base44/vite-plugin`; frontend korzysta z własnego klienta `/api`.
- Fastify/TypeScript, PostgreSQL 16, Prisma z adapterem `pg`, Passenger i HTTPS działają na izolowanym stagingu `https://kraczo.2ap.pl`.
- Auth: Argon2, sesje HTTP-only/Secure/SameSite, CSRF, rate limiting, OTP e-mail, reset hasła i Google OAuth.
- Encje marketplace mają odczyt/zapis z kontrolą właściciela/admina. Składanie ofert aukcyjnych używa transakcji `Serializable` i wersjonowania rekordu.
- Media są w storage poza webrootem; prywatne załączniki wiadomości wymagają udziału w rozmowie.
- Importer CSV i migrator mediów są idempotentne; przeniesiono 256 plików i usunięto adresy Base44 z zaimportowanych pól.
- Działają OSM/Overpass dla paczkomatów, sitemap, robots, OG fallback, SMTP i feature flag dla AI.
- Stripe Checkout i podpisane webhooki są zaimplementowane, ale czekają na testowe klucze/Price IDs.
- Dodano instrukcje importu, deployu, backupu/restore oraz checklistę produkcyjną.

## Ograniczenia i prace przed produkcją

- Testy Stripe end-to-end są zablokowane brakiem czterech testowych wartości Stripe.
- MFA z pełnej kopii kodu było niepodłączonym modułem Base44 i nie było częścią aktywnego routingu ani eksportowanych danych. Przed produkcją należy zdecydować, czy wdrażamy własne TOTP; nie jest ono obecnie oferowane użytkownikom.
- Oficjalny token InPost jest opcjonalny; staging zachowuje dotychczasowy mechanizm OSM/Overpass.
- AI pozostaje celowo ukryte.
- Należy wykonać finalny import ze świeżego eksportu po zamrożeniu zapisów w starej aplikacji.
- Statyczne zależności frontendu mają istniejące ostrzeżenia lint/typecheck; build produkcyjny przechodzi. Wynik `npm audit` wymaga osobnej oceny i aktualizacji bez łamania UI.

## Ochrona produkcji

Nie zmieniono `zreki.pl`, jego DNS ani danych produkcyjnych. Staging ma `robots.txt: Disallow: /`. Przełączenie jest opisane w `docs/PRODUCTION_SWITCH_CHECKLIST.md` i wymaga osobnej decyzji po zakończeniu testów.
