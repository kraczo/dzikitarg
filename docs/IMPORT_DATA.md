# Import danych z Base44

1. Umieść wszystkie eksporty w jednym katalogu. Domyślna ścieżka to `kopia_base44_csv`; można ją zmienić przez `IMPORT_SOURCE_DIR`.
2. Wykonaj migracje bazy i upewnij się, że `STORAGE_ROOT` wskazuje katalog poza publicznym webrootem.
3. Uruchom kolejno:

```bash
IMPORT_SOURCE_DIR=/pełna/ścieżka/do/csv npm run import:base44
npm run import:media
```

Kolejność importu jest zakodowana w importerze: użytkownicy, ogłoszenia, aukcje/live, oferty, ulubione/obserwacje, portfolio, zamówienia, wiadomości i opinie. Operacja jest idempotentna. `legacy_id` oznacza techniczny identyfikator rekordu Base44 — nie nick użytkownika. Użytkowników mapujemy po unikalnym e-mailu, ponieważ eksport kont nie zawierał źródłowego ID.

Importer nie przenosi haseł. Historyczne konta mają `password_reset_required=true` i ustawiają nowe hasło przez „Nie pamiętam hasła”.

Raporty:

- `reports/import-report.json` — liczba rekordów, pominięcia i błędy relacji;
- `reports/media-report.json` — pobrane/użyte pliki i błędy pobierania.

Po imporcie sprawdź, czy w kolumnach mediów nie pozostały adresy `media.base44.com` ani `base44.app`, następnie porównaj liczniki encji i wykonaj smoke test API.
