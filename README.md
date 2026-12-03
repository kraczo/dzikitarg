# dzikitarg.pl

Niezależna od Base44 aplikacja marketplace: React/Vite/Tailwind, Fastify/TypeScript, PostgreSQL 16 i Prisma. Staging działa pod `https://kraczo.2ap.pl`; serwis produkcyjny działa pod `https://dzikitarg.pl`.

[AGENTS.md](AGENTS.md) opisuje strukturę projektu, połączenie SSH i aktualny układ produkcji na MyDevil.

## Uruchomienie lokalne

Wymagane są Node.js 22 i PostgreSQL 16.

```bash
npm ci
cp .env.example .env
npx prisma generate
npm run prisma:migrate
npm run dev:api
npm run dev
```

Sekrety wpisuj wyłącznie do `.env`. Frontend używa tego samego originu i ścieżek `/api/*`; sesja znajduje się w bezpiecznym cookie HTTP-only.

## Najważniejsze polecenia

```bash
npm run build
npm run build:api
npm run lint
npm run test:api
npm run import:base44
npm run import:media
npm run backup:db
```

Importer jest idempotentny, zachowuje źródłowe identyfikatory w `legacy_id` i generuje raporty w `reports/`. Haseł z Base44 nie importujemy; konta historyczne przechodzą przez reset hasła.

## Dokumentacja

- `docs/MIGRATION_AUDIT.md` — zakres i bieżący stan migracji.
- `docs/SECRETS_AND_EXPORTS.md` — wymagane zmienne i brakujące dane.
- `docs/IMPORT_DATA.md` — import CSV i mediów.
- `docs/DEPLOY_MYDEVIL.md` — deployment i Passenger.
- `docs/BACKUP_AND_RESTORE.md` — kopie zapasowe i odtworzenie.
- `docs/PRODUCTION_SWITCH_CHECKLIST.md` — bezpieczne przełączenie `dzikitarg.pl`.
