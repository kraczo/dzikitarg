# Google OAuth — staging dzikitarg.pl

Zaloguj się jako `zreki.info@gmail.com`. Nie przesyłaj pliku JSON ani Client
Secret przez czat. Po utworzeniu klienta wpisz wartości bezpośrednio do
lokalnego pliku `.env`.

1. Otwórz [Google Cloud Console](https://console.cloud.google.com/) i utwórz
   projekt dla dzikitarg.pl.
2. Otwórz [Google Auth platform — Branding](https://console.cloud.google.com/auth/branding),
   wybierz odbiorców **External**, ustaw nazwę aplikacji `dzikitarg.pl`, adres
   wsparcia `zreki.info@gmail.com` i kontakt dewelopera
   `zreki.info@gmail.com`.
3. W [Audience](https://console.cloud.google.com/auth/audience) pozostaw na
   razie status **Testing** i dodaj jako testowych użytkowników wszystkie
   konta, które będą testować staging. Tryb testowy pozwala maksymalnie 100
   użytkownikom; po migracji aplikację można opublikować.
4. W [Clients](https://console.cloud.google.com/auth/clients) wybierz **Create
   client**, typ **Web application**, nazwa `dzikitarg.pl staging`.
5. Dodaj do **Authorized JavaScript origins**:
   - `https://kraczo.2ap.pl`
   - `https://prototype.kraczo.2ap.pl`
   - `http://localhost:5173`
6. Dodaj do **Authorized redirect URIs** dokładnie:
   - `https://kraczo.2ap.pl/api/auth/google/callback`
   - `https://prototype.kraczo.2ap.pl/api/auth/google/callback`
   - `http://localhost:3000/api/auth/google/callback`
7. Po utworzeniu skopiuj Client ID oraz Client Secret od razu do `.env`:

   ```dotenv
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   GOOGLE_CALLBACK_URL=https://kraczo.2ap.pl/api/auth/google/callback
   ```

Na serwerze produkcyjnym adres redirect jest wyznaczany z domeny bieżącej
strony: osobno dla prototypu i starszej witryny. `GOOGLE_CALLBACK_URL` służy
do lokalnego developmentu. Adres redirect musi odpowiadać znak w znak wpisowi
w konsoli (HTTPS, domena, ścieżka i brak końcowego ukośnika). Oficjalne wymagania Google opisują
[konfigurację klienta web](https://developers.google.com/workspace/guides/create-credentials)
i [walidację redirect URI](https://developers.google.com/identity/protocols/oauth2/web-server).
