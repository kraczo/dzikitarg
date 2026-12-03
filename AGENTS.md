# Dziki Targ — instrukcja pracy w repozytorium

Dziki Targ to polski marketplace rękodzieła, wcześniej działający jako zreki.pl. Kupujący przeglądają oferty i pracownie, kupują również jako goście lub licytują. Sprzedawcy zarządzają ofertami, odbierają wpłaty i nadają paczki. Produkcja działa pod [dzikitarg.pl](https://dzikitarg.pl). Domena zreki.pl przekierowuje na nowy adres.

## Od czego zacząć

- Repozytorium to `kraczo/dzikitarg` na GitHubie. Gałąź robocza zespołu to `dev`. Na komputerze właściciela właściwy checkout jest w `/Users/kraczo/Projects/dzikitarg`. Sprawdź `git rev-parse --show-toplevel` i `git status --short --branch`, szczególnie gdy sesja startuje w katalogu o starej nazwie.
- Git i hosting mają osobne cykle publikacji. Część zmian na produkcji może jeszcze oczekiwać na commit. Taki stan potwierdzono 3 grudnia 2026 m.in. dla publikowania pracowni i statystyk administratora. Przed wdrożeniem porównaj dotykane pliki z działającą wersją. Przy commicie wybierz pliki i fragmenty związane z zadaniem.
- Konfiguracja lokalna jest w `.env`, a lista obsługiwanych ustawień w [.env.example](.env.example). Dane dostępowe, eksporty klientów, kopie bazy i prywatne media przechowuj poza Gitem. Zasady dla tych plików opisano w [instrukcji sekretów i eksportów](docs/SECRETS_AND_EXPORTS.md).

## Mapa kodu

| Obszar | Gdzie zacząć |
| --- | --- |
| Interfejs | React, React Router, TanStack Query, Vite i Tailwind. [src/App.jsx](src/App.jsx) składa trasy. W `src/pages/` są widoki, w `src/components/storefront/` wspólny układ sklepu, a w `src/i18n/` tłumaczenia. Alias `@/` wskazuje na `src/`. |
| Połączenie z API | [src/api/base44Client.js](src/api/base44Client.js) wysyła żądania do `/api/*` na tej samej domenie. Nazwa klienta pochodzi sprzed migracji z Base44. Backend działa na własnym hostingu. |
| Backend i dostęp | [server/index.ts](server/index.ts) składa aplikację Fastify. `server/auth.ts` obsługuje logowanie i sesje w cookie HTTP-only, a `server/entities.ts` operacje na encjach i ich widoczność. Trasy zmieniające dane sprawdzają uprawnienia po stronie API i korzystają z ochrony CSRF. |
| Oferty i pracownie | `server/listingCategories.ts` jest wspólnym źródłem kategorii. `server/studios.ts` buduje publiczny katalog, a `src/pages/ArtistPortfolio.jsx` obsługuje publikację z profilu. Do katalogu trafia aktywny twórca z zapisanym opisem lub zdjęciem portfolio. Samo wystawienie oferty wystarcza do sprzedaży. |
| Zamówienia, płatności i dostawa | `src/pages/Checkout.jsx`, `MySales.jsx` i `MyOrders.jsx` obsługują zakup i realizację. `server/entities.ts` rezerwuje stan magazynowy, `server/shipping.ts` wylicza dostawę, `server/orderPayments.ts` obsługuje wpłatę do sprzedawcy, a `server/shipmentTracking.ts` wysyła śledzenie także gościom. Geowidget używa `INPOST_GEOWIDGET_PUBLIC_TOKEN`. Sprzedawca płaci za nadanie w InPost. Integracja Stripe dla usług portalu jest w `server/payments.ts`. |
| Administracja | Menu konta składa `src/components/storefront/MarketplacePage.jsx`. Statystyki wejść są pod `/dashboard/admin?tab=activity`. Kod produkcyjny wykorzystuje `src/pages/AdminPanel.jsx`, `src/components/admin/ActivityTab.jsx` i `server/activity.ts`. API statystyk sprawdza rolę administratora. |

## PostgreSQL i pliki

Schemat referencyjny jest w [prisma/schema.prisma](prisma/schema.prisma), a kolejne zmiany SQL w [prisma/migrations/](prisma/migrations/). Backend łączy się przez [server/db.ts](server/db.ts), Prisma Client z `engineType = "client"` i adapter `@prisma/adapter-pg`.

- `User` jest właścicielem swoich `Item` i ma co najwyżej jedno `Portfolio`. `Order` wskazuje ofertę. Sprzedawca wynika z właściciela oferty, kupujący z konta lub danych gościa zapisanych w zamówieniu. Status realizacji i status wpłaty są osobnymi polami.
- `Auction` i `Bid` obsługują licytacje. `Session`, `AuthToken` i `MfaFactor` dotyczą logowania. `StoredFile` przechowuje metadane pliku, a jego treść jest pod `STORAGE_ROOT`. Przy odtwarzaniu środowiska potrzebne są zarówno baza, jak i katalog mediów.
- Importowane dane zachowują `legacyId` (kolumna `legacy_id`). Publiczne API i stare linki mogą używać tego identyfikatora zamiast wewnętrznego ID. [Instrukcja importu](docs/IMPORT_DATA.md) opisuje import ofert, użytkowników i mediów.

## Uruchomienie lokalne i sprawdzenie zmiany

Użyj Node.js 22, npm i osobnej lokalnej bazy PostgreSQL 16. W katalogu repozytorium wykonaj `npm ci`. Jeśli nie masz jeszcze `.env`, utwórz go przez `cp -n .env.example .env`. Utwórz pustą bazę dla projektu w lokalnym PostgreSQL. Ustaw wskazujący na nią `DATABASE_URL`, `STORAGE_ROOT` i własne wartości `SESSION_SECRET` oraz `CSRF_SECRET` (co najmniej 32 znaki każda).

```sh
npm run prisma:generate
npm run prisma:migrate
npm run build:api
npm run build
npm run test:api
npm run start:api
```

Przy domyślnym `PORT=3000` otwórz `http://127.0.0.1:3000`. Fastify obsłuży z jednego adresu gotowy frontend z `dist/` i API. Ustaw `APP_ORIGIN` oraz `PUBLIC_APP_URL` na adres używany w teście. Smoke test sprawdza m.in. healthcheck, CSRF, konfigurację płatności i robots. Funkcję zmienianą w zadaniu sprawdź też przez jej zwykły ekran lub endpoint.

Do pracy z przeładowaniem służą `npm run dev:api` i `npm run dev` w oddzielnych terminalach. Obecny `vite.config.js` nie definiuje proxy dla `/api`. Przy teście całego zakupu najprościej użyć wersji zbudowanej powyżej. Nowy wygląd Dzikiego Targu zależy też od nazwy hosta. Warunki są w `src/lib/productPath.js` i `server/siteBrand.ts`. W testach widoku produkcyjnego kieruj ruch dla odpowiedniej nazwy hosta do lokalnego frontendu i testowego API.

## Hosting i połączenie

Stan sprawdzony 3 grudnia 2026. Aplikacja działa na MyDevil, FreeBSD, pod Node.js 22 i Passengerem. Na komputerze właściciela działa alias SSH `mydevil`. Odpowiada połączeniu `ssh -p 22 kraczo@s5.mydevil.net` i wymaga klucza dopuszczonego na koncie hostingowym.

```sh
ssh mydevil
cd ~/deployments/zreki-staging
pwd
node -v
curl -fsS https://dzikitarg.pl/api/health
```

| Zasób | Lokalizacja i znaczenie |
| --- | --- |
| Działająca aplikacja | `~/deployments/zreki-staging/` obsługuje ruch produkcyjny mimo historycznej nazwy. Zawiera `.env`, `app.mjs`, `build/server/` i `dist/`. |
| Vhost i start procesu | `dzikitarg.pl` i `prototype.kraczo.2ap.pl` wskazują na vhost `kraczo.2ap.pl`. Jego `~/domains/kraczo.2ap.pl/public_nodejs/app.js` uruchamia `app.mjs` z katalogu wdrożenia. Domeny współdzielą proces i konfigurację. |
| Statyka i wydania | Publiczne zasoby vhosta są w `~/domains/kraczo.2ap.pl/public_nodejs/public/`. Katalogi poszczególnych wydań, manifesty i kopie poprzednich plików są w `~/deployments/zreki-ui-releases/`. |
| Baza i media | PostgreSQL 16 na `pgsql5.mydevil.net:5432`, baza `p13675_zreki_sta`, schemat `public`. Parametry połączenia aplikacji pochodzą z serwerowego `DATABASE_URL`. Aktualny `STORAGE_ROOT` to `~/deployments/zreki-staging/.storage/`. |

Poniższe polecenie uruchomione w katalogu wdrożenia pokazuje nazwę bazy i schemat używany przez aplikację.

```sh
node -r dotenv/config - <<'JS'
const { Client } = require('pg');
(async () => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    console.log((await db.query('SELECT current_database(), current_schema()')).rows[0]);
  } finally {
    await db.end();
  }
})().catch(() => { console.error('Błąd połączenia z bazą'); process.exitCode = 1; });
JS
```

## Wdrożenie na dzikitarg.pl

1. Zbuduj lokalnie frontend i API z przeznaczonego do publikacji stanu kodu. Przygotuj wydanie, porównaj sumy zmienianych plików z produkcją i zachowaj ich poprzednie wersje. Zadbaj o osobne kopie `.env` i mediów przy przenoszeniu całego środowiska.
2. Przy zmianie schematu zrób backup w katalogu aplikacji na serwerze przez `node -r dotenv/config scripts/backup-database.mjs`. Produkcja ma migracje zastosowane jako SQL i przy weryfikacji nie miała tabeli `_prisma_migrations`. Porównaj stan schematu z SQL konkretnej migracji, zastosuj brakującą zmianę i zweryfikuj wynik. Uruchomienie całej historii przez `prisma migrate deploy` na tej bazie wymaga wcześniejszego uzgodnienia historii migracji. Przy zmianie schematu dostarcz też zgodny wygenerowany klient Prisma z maszyny budującej. Szczegóły platformy i kopii opisują [wdrożenie MyDevil](docs/DEPLOY_MYDEVIL.md) i [backup oraz odtworzenie](docs/BACKUP_AND_RESTORE.md).
3. Skopiuj zmieniony backend do `build/server/`. Wersjonowane zasoby Vite opublikuj w aplikacyjnym `dist/assets/` oraz publicznym `public_nodejs/public/assets/`. Zmienione pliki marki również trafiają do obu drzew. Po przesłaniu zasobów opublikuj lokalny `dist/index.html` na serwerze jako **`dist/dzikitarg.html`**. Serwerowe `dist/index.html` i `dist/legacy-home.html` służą starszej witrynie. Umieszczenie `index.html` w katalogu publicznym vhosta przesłoni wybór strony przez Fastify.
4. Przeładuj wspólną aplikację przez `devil www restart kraczo.2ap.pl`. Sprawdź `https://dzikitarg.pl/api/health`, docelową stronę, pobieranie jej nowych zasobów i zachowanie zmienionej funkcji. Przy cofnięciu wydania korzystaj z jego kopii plików. Skutki migracji danych oceń osobno.
