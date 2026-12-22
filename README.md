# EISEN – Trainingslog

Trainings-App als PWA. Sie läuft offline, und der Trainingsverlauf bleibt immer auf dem Gerät.

- App: https://denn1su.github.io/gym-app/
- `docs/` ist die veröffentlichte App. GitHub Pages veröffentlicht jeden Push auf `main` automatisch.

## Installieren

- **iPhone:** Link in Safari öffnen, Teilen, „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen, Menü, „App installieren“.

## Konto und Freunde

Die Oberfläche steht als eigener Skriptblock in `docs/index.html`, damit die App als eine Version aktualisiert wird. `supabase/migrations/` enthält die Datenbank mit den Zugriffsregeln. Solange `EISEN_CONFIG` dort leer ist, bleibt der Bereich in der App ausgeblendet.

- Auf dem Server liegen nur E-Mail, Profil, Freundschaften und Pläne, bis der Empfänger sie übernimmt.
- Freunde sehen den Benutzernamen und eine freigegebene Bio, sonst nichts.
- Geheime Schlüssel und Mail-Zugangsdaten gehören nie in dieses Repository.
- Zugriffsregeln testen: `supabase/tests/run.sh` (braucht ein lokales Postgres).

Einstellungen im Supabase-Projekt: Region Frankfurt, E-Mail-Bestätigung an, Code mit 6 Stellen und 10 Minuten Gültigkeit, Passwort ab 10 Zeichen, eigener SMTP-Versand. Die Mailvorlagen „Confirm signup“ und „Reset password“ enthalten `{{ .Token }}` statt eines Links.
