# Deployment staging na MyDevil

Staging jest odizolowany w `/usr/home/kraczo/deployments/zreki-staging`. Passenger startuje przez `/usr/home/kraczo/domains/kraczo.2ap.pl/public_nodejs/app.js`, a statyczny frontend znajduje się w podkatalogu `public` tego vhosta. Prywatne media nie leżą w webroot.

Minimalna procedura aktualizacji:

1. Lokalnie: `npm ci`, `npx prisma generate`, `npm run build:api`, `npm run build`, `npm run test:api`.
2. Skopiuj kod z wyłączeniem `.env`, `.storage`, `node_modules`, backupów i raportów.
3. Na serwerze wykonaj `npm ci`. Prisma używa `engineType="client"` oraz adaptera PostgreSQL; na FreeBSD wygenerowany klient należy dostarczyć z platformy buildowej, ponieważ Prisma nie publikuje natywnego silnika dla FreeBSD 14.
4. Zastosuj migracje do dedykowanej bazy. Przed migracją wykonaj backup.
5. Oba hosty współdzielą katalog publiczny. Dla prototypu dzikitarg.pl skopiuj wersjonowane zasoby oraz pliki marki z lokalnego buildu do serwerowych `dist/` i `public_nodejs/public/`. Po przesłaniu zasobów opublikuj lokalny `dist/index.html` jako serwerowy `dist/dzikitarg.html`. Fastify wybiera dokument według hosta. Dla wcześniejszej witryny używa `dist/legacy-home.html` i `dist/index.html`. Wspólny plik `public_nodejs/public/index.html` przesłoniłby ten wybór. Po zmianach backendu zrestartuj aplikację poleceniem `devil www restart kraczo.2ap.pl`.
6. Sprawdź `/api/health`, stronę główną, `/robots.txt`, `/sitemap.xml`, logowanie, reset hasła, upload i odczyt ogłoszeń.

Plik `.env` na serwerze ma mieć tryb `0600`. HTTPS jest wymuszony. Staging celowo zwraca `Disallow: /` w `robots.txt` oraz ma meta tag `noindex, nofollow`; obu zabezpieczeń nie wolno usuwać przed zatwierdzonym przełączeniem produkcji.
