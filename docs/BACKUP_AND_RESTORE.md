# Backup i odtworzenie

## Backup bazy

```bash
BACKUP_DIR=/bezpieczny/katalog npm run backup:db
```

Skrypt tworzy backup PostgreSQL w formacie custom (`pg_dump -Fc`) z uprawnieniami `0600`. Na MyDevil zalecany katalog to `/usr/home/kraczo/backups/zreki`; retencję i kopię poza serwerem należy skonfigurować przed produkcją.

Storage plików kopiuj osobno, np. narzędziem backupowym hostingu, zachowując całą strukturę katalogu wskazanego przez `STORAGE_ROOT`. Backup bazy i storage powinny pochodzić z tego samego okna czasowego.

## Odtworzenie

Odtwarzaj najpierw do pustej bazy testowej:

```bash
createdb zreki_restore_test
pg_restore --exit-on-error --no-owner --no-acl --dbname zreki_restore_test /ścieżka/zreki-....dump
```

Następnie ustaw tymczasowo aplikację na bazę testową, uruchom healthcheck i sprawdź liczniki. Odtworzenie do produkcyjnej bazy jest operacją destrukcyjną: najpierw zatrzymaj zapisy, wykonaj świeży backup, zweryfikuj cel i dopiero wtedy użyj `pg_restore --clean --if-exists`.
