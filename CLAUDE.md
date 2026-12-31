# Regeln für die Arbeit an diesem Repository

- **`UEBERGABE.md` immer aktuell halten.** Jeder Pull Request, der Funktionen, Aufbau, Dienste, Einrichtung, Tests oder offene Punkte ändert, passt auch `UEBERGABE.md` an: den betroffenen Abschnitt, das Datum bei „Stand“ und eine Zeile unter „Verlauf“. Ändert sich daran nichts, bleibt die Datei, wie sie ist.
- Vor der ersten Änderung `UEBERGABE.md` lesen. Dort stehen Aufbau, Dienste und Regeln.
- Das Repository ist öffentlich. Keine Passwörter, geheimen Schlüssel, Signaturschlüssel, Adresse des App-Postfachs, privaten Gründe oder Einzelheiten zu offenen Sicherheitslücken hineinschreiben, auch nicht in Commits, Pull Requests oder Issues.
- Ein Push auf `main` veröffentlicht `docs/` sofort für alle.
- Antworten auf Deutsch. Texte in der App stehen auf Deutsch in `$t` und bekommen im selben Pull Request ihre Übersetzung in `docs/sprache/en.js`. Wie das geht, steht in `UEBERGABE.md` unter „Sprachen“.
- **Jede Änderung vor dem Veröffentlichen auf Sicherheit prüfen.** Mindestens: Alles, was von anderen Nutzern, aus Codes oder Sicherungen kommt, wird streng geprüft und mit `esc()` angezeigt. Ohne Freigabe verlässt nichts das Gerät, und Geteiltes geht nur verschlüsselt hinaus. Zurückgenommene Freigaben werden gelöscht. Rechte prüfen Server und Zugriffsregeln, nicht nur die App. Beim Kontowechsel vermischt sich nichts. Im Pull Request steht in einem Satz, was geprüft wurde. Offene Funde gehören nicht hinein, sondern in den Thread.
- **Tour aktuell halten.** Neue oder geänderte Funktionen kommen im selben Pull Request in die Tour (`TOUR` in `docs/index.html`). Wie das geht, steht in `UEBERGABE.md` unter „Tour aktuell halten“.
