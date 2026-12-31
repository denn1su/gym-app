# EISENTO – Trainingslog

Trainings-App als PWA. Sie läuft offline, und der Trainingsverlauf bleibt auf dem Gerät, solange man ihn nicht selbst im Konto sichert oder für Freunde freigibt.

- App: https://denn1su.github.io/gym-app/
- `docs/` ist die veröffentlichte App. GitHub Pages veröffentlicht jeden Push auf `main` automatisch.

Aufbau, Zugänge, Betrieb und Umzug: [UEBERGABE.md](UEBERGABE.md)

## Installieren

- **iPhone:** Link in Safari öffnen, Teilen, „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen, im Profil „Als App installieren“ (oder im Menü von Chrome „App installieren“). Eine Verknüpfung aus einem anderen Browser reicht nicht, dann bleiben Adressleiste oder Browser-Symbol.

## Konto und Freunde

Die Oberfläche steht als eigener Skriptblock in `docs/index.html`. Der Dienst dahinter ist ein kostenloses Firebase-Projekt (Anmeldung und Datenbank) mit einem Google Apps Script für die E-Mails.

- `server/firestore.rules`: wer was lesen und schreiben darf
- `server/Code.gs`: Codes per Mail (6 Stellen, für ein neues Passwort 8), Freigabe neuer Konten per Mail, Admin-Bereich, Erinnerungen, Löschen
- `server/tests/`: Tests gegen den Firebase-Emulator

Bio, Ziel, Erfahrung, Nachrichten, geteilte Pläne, Trainingstermine und alles für Freunde Freigegebene werden auf dem Gerät verschlüsselt. Wer zustimmt, sichert auch alle Trainings, Pläne, Körperdaten und das Essen so im Konto. Sonst verlassen Alter, Größe und Gewicht das Gerät nur nach eigener Freigabe für Freunde, Geburtstag, Geschlecht und Körpermaße nie. Lesbar auf dem Server sind E-Mail, Benutzername, Freundschaften und, wenn eingeschaltet, die Uhrzeiten der Erinnerungen. Der Schlüssel hängt am Passwort: Nach „Passwort vergessen“ müssen die Angaben neu eingetragen werden.

Geheime Schlüssel, Passwörter und die Adresse des App-Postfachs gehören nie in dieses Repository.

### Tests

Geplante Trainings und Kalendereintrag: `python3 -m http.server 8098 -d docs` starten, dann `node server/tests/kalender.js`. Dauereinträge im Kalender: genauso, mit `node server/tests/serie.js`. Stoppuhr im Training: genauso, mit `node server/tests/stoppuhr.js`. Mehrere Gewichte im Satz und Merken fürs nächste Training: genauso, mit `node server/tests/saetze.js`. Ferrito in 3D: genauso, mit `node server/tests/kilo3d.js`. Satzart und alle anderen Änderungen im Plan merken: genauso, mit `node server/tests/satzart.js`. Ferrito bei Pause, Rekord, Planen und auf leeren Seiten: genauso, mit `node server/tests/kilo.js`. Level: genauso, mit `node server/tests/level.js`. Rückblick als Bild: genauso, mit `node server/tests/rueckblick.js`. Fortschrittsfotos: genauso, mit `node server/tests/fotos.js`. Eisento-Ton: genauso, mit `node server/tests/ton.js`. Vergleich mit dem letzten Training: genauso, mit `node server/tests/vergleich.js`. Ferrito als Coach: genauso, mit `node server/tests/coach.js`. Geräte-Notizen: genauso, mit `node server/tests/geraete.js`. Trainingsdauer: genauso, mit `node server/tests/dauer.js`. Einzelnen Tag teilen: genauso, mit `node server/tests/teilen.js`. Sprachen: genauso, mit `node server/tests/sprache.js`. Freunde-Seite: genauso, mit `node server/tests/freunde.js`. Profil-Seite: genauso, mit `node server/tests/profil.js`. Kalorientracker: genauso, mit `node server/tests/essen.js`. Tagesauswertung: genauso, mit `node server/tests/auswertung.js`. Hinweis zur Gesundheit und Rechenwege: genauso, mit `node server/tests/gesundheit.js`. Wischgesten: genauso, mit `node server/tests/wischen.js`. Vorlagen und Benachrichtigungen wegwischen: genauso, mit `node server/tests/wegwischen.js`. Mehrere aktive Pläne: genauso, mit `node server/tests/plaene.js`. Körperfett und Überschriften: genauso, mit `node server/tests/koerperfett.js`. Abstand oben auf dem iPhone: genauso, mit `node server/tests/abstand.js`. Bedienung: genauso, mit `node server/tests/bedienung.js`. Rückgängig, Anleitungen und andere Bedienfehler: genauso, mit `node server/tests/bedienfehler.js`. Tab-Wechsel: genauso, mit `node server/tests/tabs.js`. Zwei-Tipps-Wege („Mehr“, Startseite, zurück): genauso, mit `node server/tests/wege.js`. Ferritos Muskeln: genauso, mit `node server/tests/muskeln.js`. Ferrito anziehen: genauso, mit `node server/tests/kleidung.js`. Münzen dafür: genauso, mit `node server/tests/muenzen.js`. Tour: genauso, mit `node server/tests/tour.js`. Als App installieren: genauso, mit `node server/tests/installieren.js`. Umgang mit fremden Sicherungen: genauso, mit `node server/tests/sicherheit.js`.

Emulator mit `server/tests/firebase.json` starten (`firebase emulators:start --project demo-eisen`), dann `node server/tests/rules.js`. Prüfungen direkt am Mail-Skript: `node server/tests/script.js`. Code-Mail beim Registrieren: `node server/tests/code.js`. Admin-Bereich: `node server/tests/admin.js`. Einrichtung nach dem Login: `node server/tests/einrichtung.js`. Kontowechsel: `node server/tests/konten.js`. Erinnerungen: `node server/tests/erinnerungen.js` und `node server/tests/erinnerungwege.js`. Andere Meldungen: `node server/tests/meldungen.js`. Glocke: `node server/tests/glocke.js`. Vor jeder Veröffentlichung: `node server/tests/neu.js`. Trainings je Konto: `node server/tests/daten.js`. Chat: `node server/tests/chat.js`. Freunde ohne Internet: `node server/tests/ohnenetz.js`. Einträge ändern und Nachfragen: `node server/tests/eintraege.js`. Einladungen und Lesebestätigung: `node server/tests/einladung.js`. Antworten und Reaktionen im Chat: `node server/tests/nachrichten.js`. Eigene Daten im Chat: `node server/tests/datenkarte.js`. Melden und Blockieren: `node server/tests/melden.js`. Duelle: `node server/tests/duell.js`. Live-Training: `node server/tests/livetraining.js`, geplant über den Kalender: `node server/tests/livetermin.js`. Live-Verbindung und Filter im Chat: `node server/tests/live.js`, die Wortliste allein ohne Emulator: `node server/tests/filter.js`. Sticker im Chat: `node server/tests/sticker.js`. Sicherung im Konto: `node server/tests/sicherung.js`. Alle mit frisch gestartetem Emulator und `server.js`. Für den ganzen Ablauf auf leerem Emulator `node server/tests/server.js` starten und `node server/tests/app.js` ausführen (braucht Playwright).
