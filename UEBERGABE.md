# Übergabe: EISEN (Gym-App)

**Stand: 29.12.2026**

Mit dieser Datei kann jemand die App weiterführen, der sie noch nicht kennt: du selbst, eine andere Person oder Claude in einem anderen Konto. Sie wird bei jeder größeren Änderung mitgepflegt (Regel in `CLAUDE.md`).

Dieses Repository ist öffentlich. Passwörter, geheime Schlüssel und private Notizen stehen deshalb nicht hier.

## Auf einen Blick

| Was | Wo |
|---|---|
| App | https://denn1su.github.io/gym-app/ |
| Code | https://github.com/denn1su/gym-app, Branch `main` |
| Veröffentlichung | GitHub Pages aus `docs/`, automatisch bei jedem Push auf `main` |
| Anmeldung und Datenbank | Google Firebase, Projekt `gym-app-bc6f4`, kostenloser Tarif |
| E-Mails und Freigabe neuer Konten | Google Apps Script „gym-app“ im Google-Konto der App |
| Kosten | keine, und das soll so bleiben |

## Diese Zugänge braucht man

Alles hängt an zwei Konten. Wer beide hat, hat die ganze App.

1. **GitHub-Konto `denn1su`**: Code und Veröffentlichung.
2. **Google-Konto der App** (die Kontaktadresse in der Datenschutzerklärung der App): Firebase, Mail-Skript und die Mails, mit denen neue Konten zugelassen werden.

Für beide sollte gelten:

- Die hinterlegte E-Mail-Adresse und Telefonnummer zur Wiederherstellung sind privat und dauerhaft erreichbar.
- Passwort und Wiederherstellungscodes liegen in einem privaten Passwortmanager.
- Die Zwei-Faktor-Anmeldung hängt an einem eigenen Gerät.

Dazu kommt das eigene EISEN-Konto in der App: Seine E-Mail-Adresse lässt sich in der App nicht ändern, und Codes für ein neues Passwort gehen nur dorthin. Es sollte deshalb mit einer dauerhaften privaten Adresse angelegt sein. Sonst ein neues Konto mit der richtigen Adresse anlegen und das alte in der App löschen. Die Trainings auf dem Gerät vorher sichern.

Das Claude-Konto ist nur ein Werkzeug. Die App läuft ohne es weiter.

## Umzug in ein anderes Claude-Konto

Projekt, Chats, Notizen, Projektdateien und Artefakte ziehen nicht von selbst mit um.

**Solange das alte Konto noch offen ist**

1. Das private Sicherungspaket aus dem Projekt herunterladen (`EISEN-Sicherung-privat.zip`) und privat ablegen. Es enthält, was nicht in dieses Repository gehört oder nur im Projekt liegt: Design-Quellen, Android-Projekt mit Signaturschlüssel und Arbeitsnotizen. Nie öffentlich hochladen.
2. Artefakte, die man behalten möchte, einzeln sichern, zum Beispiel den Styleguide.
3. Die Zugänge oben prüfen.

**Im neuen Konto**

1. Ein neues Projekt anlegen und als Projektanweisung eintragen: „Die Gym-App immer über das Repository https://github.com/denn1su/gym-app mit GitHub Pages deployen und als PWA veröffentlichen. Zuerst UEBERGABE.md lesen und sie immer aktuell halten.“
2. GitHub unter https://claude.ai/connect-github verbinden und `gym-app` freigeben.
3. Das Repository zum Projekt hinzufügen und das Sicherungspaket hochladen.
4. Als erste Nachricht schreiben: „Lies UEBERGABE.md im Repository gym-app und die Notizen im Sicherungspaket und arbeite dort weiter.“
5. Danach in den GitHub-Einstellungen unter „Applications“ prüfen, welche Zugriffe noch gebraucht werden.

An der App, an Firebase und am Mail-Skript ändert sich dabei nichts.

## Trainingsdaten auf dem Handy

Trainings, Pläne, Gewicht und Körpermaße liegen im Browser-Speicher des jeweiligen Geräts. Wer zustimmt, sichert sie zusätzlich verschlüsselt im Konto (**Profil > Einstellungen > Daten sichern**). Dann sind sie nach dem Anmelden auch auf einem neuen Gerät da, und mehrere Geräte bleiben gleich. Ohne diese Sicherung sind sie weg, wenn man die App löscht oder das Handy wechselt. Der andere Weg: dort den Code kopieren, privat aufheben und am neuen Gerät wieder einfügen.

## Was die App kann

- Pläne anlegen, Trainings protokollieren, Verlauf, Übungen und Muskeln auswerten
- Seite „Pläne“: Kacheln nebeneinander, darauf nur Icon und Name, in der Farbe des Plans. Nicht aktive stehen darunter in Grau. Ein Tipp öffnet den Plan, dort liegt auch das Menü (Teilen, Duplizieren, Löschen). Name, Farbe und Icon wählt man beim Anlegen und im Plan (`planForm()`, `TOENE`, `PLANIC`). Ohne eigene Wahl folgen sie aus Name und Übungen (`planTon()`, `planIcon()`). Hat ein Plan nur einen Tag ohne eigenen Namen („Tag 1“), erscheint der Tag nirgends (`einTag()`), das Training heißt wie der Plan.
- Kalender: Geplante und erledigte Trainings haben Farbe und Icon ihres Plans (`terminC()`, `terminIcon()`, `fertig()`), auch auf der Startseite. Erledigt heißt großes Icon, geplant kleines Icon mit Uhrzeit. Ändert man den Plan, ändert sich der Kalender mit. Geteilte Termine nehmen beides mit (`c`, `y`). Erledigte Trainings von Freunden tragen es nicht, dort ergibt es sich aus dem Namen.
- Vergangene Trainings ändern oder nachtragen (`V.wedit`, Entwurf in `UI.we`): im Training über „Training ändern“, im Verlauf über „Training nachtragen“ oder einen leeren vergangenen Tag. Vorgeschlagen werden die Sätze vom letzten Mal. Beim Speichern und Löschen rechnet `rekordeNeu()` die Rekorde der betroffenen Übungen ab dort neu. Der Plan bleibt unverändert.
- Nach dem Training zeigt die Startseite „Heute geschafft“, dazu das nächste geplante Training oder „Nächstes planen“.
- Mehrere aktive Pläne: ein- und ausschalten im Plan selbst oder in seinem Menü (`setAktiv()`). „Jetzt trainieren“ zeigt die Tage aller aktiven, beim Planen stehen sie vorn. Vorausgewählt ist der, nach dem zuletzt trainiert wurde. Ein Plan bleibt immer aktiv. Eine neue Vorlage ist gleich aktiv, ohne die anderen abzulösen.
- Trainings-Bildschirm: oben das Gewicht in 3D, wie es am Gerät aussieht (Langhantel, SZ-Stange, Kurzhanteln, Gewichtsblock, Scheiben am Gerät, T-Bar, Körpergewicht mit Zusatzscheibe), dann Eingabe, „Satz fertig“ und eine Tabelle mit letztem Mal und heute. Das Gerät erkennt die App am Namen der Übung (`gerOf()`), ein Tipp auf seinen Namen ändert es. Die SZ-Stange zählt mit 10 kg.
- Mehrere Gewichte in einem Satz, zum Beispiel 6 × 40 kg und 10 × 25 kg: im Training „Gewicht im selben Satz“. Zählt als ein Satz, alle Teile zählen für bewegtes Gewicht und Rekorde.
- Jede Änderung an einer Übung bleibt gespeichert: Satzart, Gewicht, Wiederholungen, Zahl der Sätze, Pause, Notiz, Reihenfolge, getauschte, neue und entfernte Übungen. Im Plan (`A.editItem`) gilt sie sofort, im Training mit dem Beenden (`syncPlan()`), auch für Übungen, die an dem Tag nicht trainiert wurden. Das Ende des Trainings zeigt, was gemerkt wurde, und kann den Plan zurücksetzen. Wird ein Training verworfen, fragt die App, ob die Änderungen am Plan bleiben sollen (`verwerfen()`). RPE gehört zum einzelnen Training und wird nicht übernommen. Haben alle Arbeitssätze dasselbe Gewicht und wurde alles geschafft, schlägt die App wie bisher mehr vor.
- Woher die Sätze beim nächsten Mal kommen, entscheidet `vorlage()`: Eine Übung im Plan trägt `saetze` (Art `type`, `w`, `r`, `drops`), `saetzeT` (Zeitpunkt) und `saetzeW` (Training, aus dem sie stammen). Ist das letzte Training an dieser Stelle gleich alt oder neuer, gilt der Verlauf, sonst der Plan. `edT` sagt, wann im Plan bearbeitet wurde: Geschah das während des Trainings, überschreibt das Training es nicht. Plan-Codes nehmen die Satzarten als siebten Wert mit („WNNF“, `artCode()`), Gewichte aus Trainings nie.
- Vergleich nach jedem Training und im Verlauf: jede Übung wird mit dem letzten Mal am selben Trainingstag des Plans verglichen, sonst mit dem letzten Training, in dem sie vorkam (`vergleich()`, `messen()`). Es zählt der beste Satz nach geschätztem Maximum. Mehr Gewicht im Zielbereich der Wiederholungen ist immer stärker. Bei gleichem besten Satz entscheiden die Sätze, die es beide Male gab. Aufwärmsätze zählen nicht, eine andere Zahl an Sätzen wird nur genannt.
- Im Training steht bei jedem erledigten Satz der Unterschied zum letzten Mal, zum Beispiel „+2,5 kg“ oder „−1 Wdh.“ (`satzDiff()`).
- Einzelnen Trainingstag teilen: im Plan beim Tag auf das Teilen-Symbol, dann „An Freund senden“ oder „Als Code teilen“. Der Rest des Plans geht nicht mit. Beim Empfänger wird daraus ein eigener Plan mit nur diesem Tag (`planPayload(id, dayId)`), das Format der Codes bleibt gleich. Den ganzen Plan teilt man über das Menü am Plan.
- Pausentimer (abschaltbar), Scheibenrechner, Maximalkraft
- „Satz fertig“ liegt im Training nie unter der Leiste: `gerPasst()` verkleinert dafür das Bild vom Gerät, zum Beispiel bei langen Namen oder auf kleinen Handys. Wer am Gerät einen Satz ohne Gewicht abhakt, wird einmal gefragt. „− Satz“ fragt nach, wenn nur noch erledigte Sätze da sind.
- Übungssuche (`exSuche()`): versteht Mehrzahl, „ue“ statt „ü“, Abkürzungen wie „KH“, einige englische Namen (`EXA`) und Muskeln.
- Ungespeichertes: „Meine Daten“ speichert beim Verlassen von selbst, „Profil bearbeiten“ fragt vorher (`meNeu()`, `profNeu()`).
- EISEN-Ton: Klang von zwei Hantelscheiben (`docs/ton/eisen.mp3`, selbst erzeugt, keine fremden Rechte), solange die App offen ist: am Ende von Pause und Timer, bei neuen Nachrichten von Freunden und beim Level-Aufstieg (`TON`, `ton()`). Ein Schalter in den Einstellungen (`sound`). Lädt die Datei nicht, kommt am Ende der Pause der alte Piepton. Vor dem ersten Antippen erlaubt kein Handy einer Web-App Töne
- Stoppuhr im Training: immer unten sichtbar, unabhängig von Übung und Pausentimer. Ein Tipp auf die Zeit zeigt sie im Vollbild, der nächste macht sie wieder klein. Zählt hoch oder als Timer herunter, zum Beispiel für Planks. Ihr Stand liegt nur auf dem Gerät unter `eisen.uhr`, nicht in Sicherungen.
- Startseite zeigt das nächste geplante Training, sonst „Training planen“. Ohne Planung startet man über „Jetzt trainieren“. Das Bild oben wechselt bei jedem Öffnen, nach einer Pause von mehr als einer Minute und beim Antippen (`MOTIVE`, `nextMotiv()`). Welches dran war, steht nur auf dem Gerät unter `eisen.motiv`.
- Trainings planen, in Apple oder Google Kalender eintragen, mit Freunden teilen. Jeder Termin wird einzeln angetippt, spätere Änderungen wandern nicht mit. Plan, Trainingstag und Name sind wählbar, die Farbe nur ohne Plan. Der Eintrag heißt wie der Trainingstag. Bei Tagen wie „Tag 1“ nennt er die am meisten trainierten Muskeln, bei leeren Tagen den Plan. In Apple und Google Kalender steht zum Beispiel „🏋️ Gym: Rücken“ ohne Farbe, weil Apple Farben nur je Kalender kennt.
- Dauer eines Trainings: Sätze mal „Minuten pro Satz“ aus den Einstellungen (`setMin`, Standard 5, vom Start eines Satzes bis zum Start des nächsten, mit Pause). Gilt für Startseite, Pläne und Termine, dort auf Viertelstunden aufgerundet. Kommende Termine mit berechneter Dauer (`minAuto`) folgen der Einstellung, selbst gewählte Dauern bleiben. Der Pausentimer ist davon unabhängig.
- „Mein Konto“ (`kontoSeite()`): Profil, Körperdaten, Messwerte und Anmeldung auf einer Seite, im Profil über den Stift oder hinter dem Zahnrad. Der eine Speichern-Knopf legt Körperdaten auf dem Gerät ab und schickt nur Name, Bio, Ziel und Erfahrung ans Konto, und nur, wenn sich daran etwas geändert hat. Ohne Netz gehen die Körperdaten trotzdem. Ohne Konto heißt die Seite „Meine Daten“ und enthält nur Körperdaten und Messwerte (`V.me`).
- „Meine Daten“ (Geburtstag, Geschlecht, Größe) und Körperentwicklung von Monat zu Monat
- Körperfett aus Umfängen (`fettAus()`): Formel der US-Marine aus Bauch, Hals und Größe, bei Frauen auch Hüfte, bei „Divers“ als Spanne. Steht beim Eintragen, unter „Meine Daten“, in der Einordnung und im Monatsvergleich als Schätzung. Sie wird nie gespeichert, ein selbst eingetragener Wert bleibt daneben stehen. Unter 18 oder wenn Angaben fehlen, gibt es keine Zahl.
- Überschriften in Fenstern brechen nur zwischen Wörtern um und werden kleiner, wenn ein Wort nicht passt (`sheet()`).
- Profil: oben das Foto über die ganze Breite mit dem Namen darauf (`profKopf()`), rechts auf dem Foto das Level als Hantelscheibe wie eine Medaille (`profMarke()`, führt zur Level-Seite, bei Freunden nur mit Freigabe), darunter nur das Wichtigste nebeneinander (`werte()`, `profAktuell()`): bewegtes Gewicht der Woche, verglichen mit demselben Stand der Vorwoche (`profWoche()`), und neuester Rekord. Darunter die Entwicklung als Kurve (`profEntw()`): Gewicht der letzten sechs Monate, sonst bewegtes Gewicht je Woche, dazu die Kraft gegenüber dem Vormonat. Ein Tipp öffnet die Einzelheiten. Abgemeldet steht dort noch „Anmelden“. Hier kommt nichts weiter dazu: Neue Einstellungen gehören hinter das Zahnrad oben rechts (`V.settings`, Zeilen aus anderen Blöcken über `EINST`), neue Funktionen unter „Mehr“. Die größte Verbesserung steht unter Verlauf > Übungen. Bei Freunden stehen Medaille und Werte genauso, soweit freigegeben. Wer ohne Gewichte trainiert, sieht Sätze. Liegt nur ein kleines Bild vor, steht es klein vor unscharfem Grund, ohne Bild sind Hanteln zu sehen. Bewusst ruhig: eine Fläche, eine Ausrichtung, wenige Größen. Kopf und Kontozeilen liefert der Konto-Block über `EISEN.profil()`.
- Konto mit E-Mail-Code und Freigabe durch den Betreiber, Profil mit Bild, Freunde, Pläne teilen, Konto selbst löschen
- Mehrere Konten auf einem Gerät: unter **Profil > Einstellungen > Konto wechseln** ein weiteres hinzufügen und mit einem Tipp wechseln, ohne neue Anmeldung. „Abmelden“ gilt nur für das aktive Konto. Jedes Konto hat eigene Trainings, Pläne, Körperdaten, Einstellungen, Freunde und Freigaben. Nach dem Abmelden sind die Trainings nicht zu sehen, bleiben aber auf dem Gerät.
- Trainings ohne Konto: Ein neu angelegtes Konto übernimmt sie, wenn es das einzige auf dem Gerät ist. Sonst, beim Anmelden mit einem vorhandenen Konto und beim Betreiber fragt die App, zu welchem sie gehören. Bis dahin steht der Hinweis auf der Startseite.
- Sicherung im Konto: fragt einmal, erst nach Zustimmung geht etwas hinaus. Danach gleicht die App nach Änderungen, beim Öffnen und beim Verlassen ab. Haben zwei Geräte etwas geändert, führt `abgleich()` beides zusammen, auch Gelöschtes. Nach „Passwort vergessen“ macht jedes Gerät weiter, das schon angemeldet war. Ein neues braucht den Wiederherstellungscode, den die App beim Einschalten und unter „Daten sichern“ zeigt. Ohne beides ist die Sicherung verloren. Kennt die Datenbank die neuen Regeln noch nicht, steht dort „wird gerade eingerichtet“.
- Benutzername ist Pflicht (`nameless()`, `takeWish()`): Der Wunschname aus der Anfrage wird nach der Freigabe von selbst eingetragen. Ist er vergeben oder fehlt er, fragt die Einrichtung bei jedem Öffnen danach, nur nicht im Training. Die Freunde-Seite öffnet erst mit Benutzernamen. Test: `server/tests/name.js`.
- Einrichtung nach dem Login (`V.setup`, `SCHRITT`, `offen()`): fragt nacheinander nur ab, was noch fehlt: Benutzername (Pflicht), Bild und Bio, Ziel, Körperdaten, Training, Plan, Erinnerungen und was Freunde sehen. Die Erinnerungen fehlen, solange Gerät oder Mail-Skript sie nicht können. Alles außer dem Namen lässt sich überspringen und wird beim nächsten Login wieder gefragt. Freigaben sind vorausgewählt an und gelten erst mit „Weiter“ oder „Fertig“, beim Überspringen bleiben sie, wie sie sind. Nach dem Schließen der App geht es am selben Schritt weiter (`eisen.einrichtung`), ein laufendes Training wird nicht unterbrochen. Unter **Profil > Einstellungen > Einrichtung** startet man sie von Hand.
- Tour (`TOUR`, `V.tour`): eine Funktion je Seite mit Beispielbild, kurzer Anleitung und Knopf zum Ausprobieren. Öffnet sich auf jedem Gerät einmal von selbst auf der Startseite, auch bei bestehenden Nutzern, aber nie vor der Einrichtung, im Training oder über einem Fenster (`tourStart()`). Wer etwas ausprobiert, setzt sie auf der Startseite fort. Danach steht sie unter **Profil > Einstellungen > So geht EISEN**. Stand je Gerät in `eisen.tour`, nicht in Sicherungen.
- Freunde-Seite (`V.friends`): oben die Suche nach dem Benutzernamen, der Knopf „Anfragen“ erscheint mit der Eingabe. Darunter, was auf eine Antwort wartet (Anfragen, Einladungen, Pläne), dann die bestätigten Freunde als Kacheln (`friendCard()`): ein Tipp aufs Foto öffnet das Profil, einer auf „Chat“ den Chat. Wer zuletzt geschrieben hat, steht vorn und ist bei ungerader Zahl breit. Unter dem Namen steht das nächste gemeinsame Training, sonst das letzte freigegebene, sonst die Bio (`freundStand()`), der grüne Punkt heißt online. Ohne Bild steht der Anfangsbuchstabe auf Blau, ein nur kleines Bild bleibt klein, weil es groß unscharf wäre. Ganz unten gesendete Anfragen. Prüft `server/tests/freunde.js`.
- Gesendete Freundschaftsanfragen lassen sich zurückziehen (`A.frWeg`). Eine abgelehnte darf der Absender beim Server nicht löschen, sie wird dann nur auf dem Gerät ausgeblendet (`eisen.zurueckgezogen`, je Konto), mit derselben Meldung. Eine Ablehnung bleibt so unsichtbar. Eine neue Anfrage hebt das auf.
- Freundesprofil: ein Tipp auf einen Freund zeigt alles, was dort freigegeben ist: Bild, Bio, Ziel, Erfahrung, Alter, Größe, Gewicht, Erfolge, Trainings des letzten Jahres, geplante Trainings und die aktiven Pläne. Gemeinsame Termine, bei denen eine Seite zugesagt hat, stehen dort immer, weil beide sie kennen. Oben wie das eigene Profil mit Level-Medaille, darunter „Chat“ und „Planen“ (der Freund ist schon ausgewählt), Woche und Rekord (`freundKopf()`). Dann `freundTraining()`: die nächsten drei geplanten Trainings, der Monat als Kalender (Tipp auf einen Tag öffnet das Training), bis zu vier Rekorde und die Pläne als Kacheln. Alle Rekorde und die Übungen eines Plans öffnen sich im Fenster (`freundFenster`). Die Medaille sitzt auch auf den Kacheln der Freunde-Seite. Woche, letztes Training und Verbesserung brauchen freigegebene Trainings, Rekorde freigegebene Erfolge. Fehlt etwas, fällt der Teil weg.
- Profilbild: ein Tipp zeigt es groß, beim eigenen auch zum Ändern. Im Konto liegt nur eine kleine Fassung (höchstens 160 Pixel, `PIC_MAX`), mehr lassen die Zugriffsregeln dort nicht zu. Die scharfe (bis 1024 Pixel und 66 KB, `BIG_MAX`) bleibt auf dem Gerät und geht verschlüsselt über Platz `_8` und, wenn sie größer ist, `_7` an Freunde, denen das Bild freigegeben ist (`syncBig()`, `openBig()`). Listen zeigen ebenfalls die scharfe. Liegt auf einem Gerät nur die kleine vor, bietet das Profil an, das Bild neu auszuwählen. Ein zweites eigenes Gerät holt sie sich von dort zurück, ohne freigegebenes Bild zeigt es die kleine. Für Pläne und Termine bleiben je Freund die Plätze `_0` bis `_6`.
- Zu- und Absagen: Nimmt jemand einen geschickten Termin an oder löscht ihn wieder, geht eine verschlüsselte Antwort über einen freien Platz unter `plans/` zurück (`antwort()`, `sendReplies()`, `zusage()`). Der Kalender zeigt „ist dabei“, „hat abgesagt“ oder „hat noch nicht geantwortet“. Vor dem Update angenommene Termine werden nachgeholt (`alteZusagen()`). Eine Zusage zählt bis zum Ende des Trainingstags.
- Profil eines Freundes: Verschickte Termine stehen dort sofort, denn sie kommen vom eigenen Gerät (`gemeinsam()`). Umrandet heißt, dieser Freund hat noch nicht geantwortet, gefüllt, er ist dabei, abgesagte fehlen. Der Text ist derselbe wie im eigenen Kalender (`mitTxt()`) und nennt alle Eingeladenen. Steht der Termin in den freigegebenen Terminen des Freundes, gilt er als zugesagt (`zusageAus()`). Im laufenden Monat nennt die Liste alles Kommende.
- Freigaben: unter **Profil > Einstellungen > Was Freunde sehen**, jede Angabe einzeln. Alles ist vorausgewählt an, hinaus geht es erst nach einer Bestätigung: in der Einrichtung oder im Fenster beim Öffnen (`shFragen()`), das auch bestehende Nutzer einmal sehen. `share_known` im verschlüsselten Profil merkt sich, worüber schon entschieden ist. Eine neue Angabe kommt in `ALLES` und `shareRows()`, dann fragt das Fenster alle von selbst nach ihr. „Schließen“ gibt nichts frei und fragt beim nächsten Öffnen wieder. Neue Trainings kommen nach dem Beenden von selbst dazu, offline beim nächsten Mal mit Internet. Geburtstag, Geschlecht, Notizen und Anstrengung sehen Freunde nie, Messwerte nur über „Meine Daten senden“ im Chat.
- Admin-Bereich unter **Profil > Einstellungen**: Anfragen zulassen oder ablehnen, Nutzer mit E-Mail und Benutzername sehen, Konten löschen, weitere Admins ernennen (nur der Betreiber)
- Chat zwischen bestätigten Freunden: über „Chat“ unter der Freunde-Kachel oder im Freundesprofil. Text, Pläne, einzelne Tage und Einladungen zum Training (Plus links). Annehmen, Ablehnen und Absagen stehen als Zeile im Verlauf („… hat angenommen“). Eigene Nachrichten lassen sich für beide löschen, ein noch offenes Angebot wird damit zurückgezogen. Wer einen Freund entfernt, löscht den Chat für beide. Auch über „An Freund senden“ Verschicktes steht dort.
- Einladung zum Training: Wer „Bin dabei“ tippt, hat es im Kalender. Mit „Andere Uhrzeit“ schlägt man eine neue Zeit vor, sie gilt erst nach der Zustimmung des anderen. Auch ein schon zugesagtes Training lässt sich so verschieben, bis zur Zustimmung gilt die alte Zeit.
- Eine Einladung nimmt die Übungen des eigenen Trainingstags mit (`p` in `terminPayload()`, `uebungen()`): Name, Muskel, Sätze, Wiederholungen, Pause, nie die Gewichte. Beim Freund liegen sie streng geprüft (`readUebungen()`, `okItems()`) als `items` am Termin, „Jetzt trainieren“ startet damit. Fehlende Übungen legt `exVon()` als eigene an. Erhaltene Übungen gehen nicht an Dritte weiter. Ältere Fassungen der App beachten `p` nicht.
- Zwei Arten von Trainings: Ein eigenes, das man nur weitergibt, bleibt beim Besitzer immer stehen, auch wenn der Freund ablehnt oder absagt. Ein gemeinsames (`zus`, in der Einladung `g: 1`) entsteht im Chat über „Training planen“ oder im Kalender über „Planen mit“. Ein Nein oder eine Absage (Kalender, „Absagen“) entfernt es bei beiden. Sind mehrere dabei, bleibt es für die übrigen stehen. Sagt der ab, der eingeladen hat, trägt seine Antwort `w: 1`. Ein eigenes Training bleibt dann beim Freund stehen, mit dem Hinweis auf die Absage. Ohne Kennzeichen gilt ein Training als eigenes. Der Besitzer kann einen Freund wieder ausladen (`w: 2`): Beim Freund verschwindet es, beim Besitzer bleibt es als eigenes stehen.
- Lesebestätigung im Chat: eine Hantelscheibe heißt gesendet, zwei grüne gelesen. In den Einstellungen abschaltbar, dann sieht man auch die der Freunde nicht.
- Nachrichten im Chat: Tippen oder Halten öffnet das Menü mit Emoji-Reaktionen, Antworten, Kopieren, Bearbeiten und Löschen. Nach links wischen antwortet mit Zitat, nach rechts geht es wie überall zurück.
- „Meine Daten senden“ (Plus im Chat): eine Karte mit dem Stand von jetzt aus Erfolgen, Trainings der Woche, Gewicht, Körperfett, Umfängen, Größe und Alter, auf Wunsch mit Veränderung zum letzten Wert aus einem früheren Monat. Vorausgewählt sind nur die Erfolge, die Vorschau zeigt genau das, was hinausgeht. Freigaben ändern sich dadurch nicht, in der Mitteilung stehen keine Werte. Code: `datenStand()`, `readDaten()`, `datenZeilen()`, Nachricht `k: 'daten'`. Ältere App-Fassungen zeigen die Karte nicht an.
- Sticker (Gesicht neben dem Plus im Chat): 120 bewegte Bilder von Kilo in sechs Gruppen. Ein Tipp öffnet die Vorschau, dort nimmt man einen von drei vorgeschlagenen Texten, schreibt einen eigenen (höchstens 40 Zeichen) oder lässt ihn weg. Die Bilder sind ohne Text, `stText()` zeichnet ihn darüber und wählt Größe und Zeilen. Verschickt werden nur Kennung und Text (`k: 'sticker'`, `st`, `x`). `readMsg()` verwirft unbekannte Kennungen, `stRein()` säubert und kürzt den Text; fehlt `x` (ältere Fassungen), gilt der erste Vorschlag. Reagieren, mit Zitat antworten und löschen geht wie bei Texten. Ältere App-Fassungen zeigen neue Sticker erst nach dem Update. Neuer Sticker: `kennung.webp` und `kennung-still.webp` (360 × 360, ohne Text, mit etwas Luft um die Figur) nach `docs/img/kilo/st/` und ein Eintrag in `STICKER_ART`. Bewegung, Ausdruck und Text müssen zusammenpassen
- Kilo, das blaue Maskottchen: läuft mit Stirnband und ernstem Blick in den fünf Bildern der Startseite herum (`MOTIVE`, mit demselben Licht gerendert wie die Hanteln). Zuerst steht das stille Bild da (`docs/img/kilo/start-….webp`), sobald die Bewegung geladen ist, übernimmt `start-…-lauf.webp` (`laufen()`), nicht bei „Bewegung reduzieren“ oder im Datensparmodus. Sonst kommt er dort vor, wo etwas passiert: in der Satzpause und beim Pausentimer, bei einem neuen Rekord (`rekJetzt()`), nach einer fertigen Übung und dem letzten Satz, nach dem Training, wenn ein Training geplant oder ein Plan angelegt ist, beim Eiweißziel, beim Laden, im Update-Fenster, in der Tour und auf leeren Seiten. Kurze Meldungen mit Kilo: `toast(text, bild)`, nie bei Fehlern. Nicht als Schmuck neben Überschriften oder Zahlen, das wirkte unruhig. `kilo(name)` baut das Bild, bei „Bewegung reduzieren“ oder wenn das bewegte Bild offline fehlt, kommt die stille Fassung.
- „Jetzt online“, „schreibt gerade …“ und „zuletzt online“ im Kopf des Chats, in den Einstellungen abschaltbar, dann sieht man es auch bei Freunden nicht.
- Mitteilungen verschwinden, sobald man das Zugehörige in der App geöffnet hat (`E.gesehen()`).
- Level (`punkte()`, `levelAus()`, Werte in `LV` und `RANG`): 100 Punkte für einen Trainingstag, 5 je Arbeitssatz (bis 30 am Tag), 25 je Rekord (bis 5 am Tag), 50 für jede weitere Trainingswoche in Folge. Zehn Ränge von Neuling bis Mythos (`RANG`) mit je 100 Leveln, danach geht es im nächsten bei Level 1 weiter, nach dem zehnten mit Mythos 2, 3 und so fort. In jedem Rang sieben Zwischenschritte von Roheisen bis Wolfram (`STUFE`, ab Level 1, 10, 25, 40, 55, 70, 85). Das erste Level im Rang braucht 101 Punkte, jedes weitere einen mehr, ein Rang also 15.050. Bei drei bis vier Trainings in der Woche sind das vier bis sechs Monate. Gerechnet wird mit dem Level über alle Ränge (`g`, 101 ist Level 1 im zweiten Rang), angezeigt mit `lvZahl(g)`, `lvRang(g)` und `lvStufe(g)`. Gezeigt wird es als Medaille aus einer Hantelscheibe (`lvScheibe(g)`): Zahl in der Mitte, Scheibe in der Farbe des Zwischenschritts, darum ein eigener Rahmen je Rang in dessen Farbe, vom rohen Eisenring bis zum goldenen Lorbeer mit Krone. Der helle Ring in der Rille ist der Weg zum nächsten Level. Rahmen und Scheiben sind in 3D gerendert und liegen in `docs/img/level/` (`r` Rahmen groß, `m` Rahmen klein, `s` Scheibe groß, `k` Scheibe klein, `loch` für noch nicht erreichte Ränge), Zahl und Schrift setzt die App. Die großen Rahmen lädt sie erst beim Ansehen, bis dahin steht der kleine da. Fehlt ein Bild, bleiben Kreise in denselben Farben. Eine Mitteilung gibt es nur bei neuer Scheibe oder neuem Rang. Gewicht zählt nicht, eine Pause kostet nichts. Nichts davon wird gespeichert, alles ergibt sich aus den Trainings, auch aus früheren. Wer `LV` oder die Stufen ändert, verschiebt deshalb die Level aller Nutzer. Zu sehen oben rechts im Bild der Startseite (`lvMarke()`, bewusst klein, ohne eigene Kachel), im Profil, auf der eigenen Seite (`V.level`, dort lassen sich mit Pfeilen, Wischen oder einem Tipp alle Scheiben aller Ränge ansehen, `UI.lvx`), am Ende des Trainings (`lvEnde()`) und bei einem Aufstieg in der Mitteilung „Erfolge“. Fürs Profilbild gibt es `lvMedaille()`, gut lesbar ab etwa 36 Pixeln: ohne Angabe das eigene Level mit Ring, `lvMedaille(g)` das eines Freundes, leer ohne Level. Freunde sehen nur die Zahl und den Rang, mit eigener Freigabe „Level“. Sie steht in `i`, damit auch ältere Fassungen sie beim Zurücknehmen löschen. Prüft `server/tests/level.js`.
- Kilos Muskeln (`muskeln()`): auf der Seite „Dein Kilo“ (Reiter „Muskeln“), kurz auf der Level-Seite und nach dem Training. Sechs Gruppen (Brust, Rücken, Schultern, Arme, Bauch, Beine) mit Stufen von 0 bis 5. Wo er wächst, sagen alle bisherigen Arbeitssätze je Gruppe (`KRAFT`: 10, 45, 140, 280, 560), wie stark er höchstens wird, sagt das Level über alle Ränge (`LV_KRAFT`: 10, 40, 100, 200, 400). Eine Gruppe darf dem Level eine Stufe voraus sein und bleibt höchstens drei dahinter. Eine Pause kostet nichts. Gespeichert werden die Stufen nicht, geteilt nur mit der Freigabe „Dein Kilo“. Das Bild setzt das Gerät zusammen (`kiloStark()`, `muFigur()`): `docs/img/kilo/figur/` enthält Bögen aus 4 × 4 Bildern derselben Bewegung, je Stufe für Körper (`r0` bis `r5`), Arme (`a…`) und Schultern (`h…`), den Kopf und in `maske.webp` die weichen Bereiche der Gruppen. `KB` sagt, wo ein Bogen im Bild liegt. Alle Teile haben dieselbe Bewegung, deshalb passt jede Mischung zusammen. Er soll weich und niedlich bleiben: runde Kissen statt harter Muskeln, freundlicher Mund, keine Zähne. Fehlen die Bilder offline, steht dort der normale Kilo. Prüft `server/tests/muskeln.js`.
- Kilo anziehen und umfärben (`V.kilo`): über „Mehr“, „Kilo anziehen“, oder ein Tipp auf ihn auf der Level-Seite. 19 Farben (`KILOFARBEN`) und Stofffarben (`STOFFE`) werden nach Level über alle Ränge frei, 12 Kleidungsstücke (`KILOZEUG`) kosten Münzen: zuerst einfache Farben, mit jedem geschafften Rang eine besondere Farbe, zuerst Gold bei Rang 2. Gesperrtes kann man anprobieren, gespeichert wird es nicht. Die Wahl steht in `S.settings.kilo` und ist mit in der Sicherung. Das Fell färbt `faerbe()` auf dem Gerät um, Kleidung ist weiß gerendert und wird mit der Stofffarbe multipliziert. Neues Teil: Bogen in `docs/img/kilo/figur/`, Lage in `KB` und `KLAGE`, Zeile in `KILOZEUG`. Wer einen Bogen ändert, erhöht die Zahl hinter `webp?` in `muLade()`, sonst zeigt der Cache den alten. Freunde sehen ihn im Profil unter „Kilo“ nur mit der Freigabe „Dein Kilo“. Was von Freunden, aus Codes oder Sicherungen kommt, prüft `kiloLook()` gegen die festen Listen. Prüft `server/tests/kleidung.js`.
- Münzen für Kilos Kleidung (`MUENZEN`, `muenzen()`, `kiloHat()`): Jedes Level bringt 10, auch jedes schon erreichte. Nur Spielmünzen, kein echtes Geld. Der Stand wird aus Level und Käufen gerechnet und nie gespeichert, sonst könnten mit mehreren Geräten oder nach gelöschten Trainings Münzen doppelt entstehen. Gespeichert werden nur die Käufe (`S.kaeufe`: Kennung, bezahlter Preis, Zeit), jedes Teil einmal, Sicherung und Geräte führen sie Eintrag für Eintrag zusammen. Reicht das Level nach gelöschten Trainings nicht mehr für die Käufe, steht dort 0 und die Teile bleiben. Preise stehen in `KILOZEUG` an sechster Stelle, eine Änderung gilt nur für neue Käufe. Was jemand bis zum 29.12.2026 nach Level frei hatte, gehört ihm weiter (`ALT`, viertes Feld in `KILOZEUG`, bei neuen Teilen 0). Kennungen nie ändern. Freunde sehen Münzen und Käufe nicht. Prüft `server/tests/muenzen.js`.
- Glocke oben auf den Hauptseiten mit der Seite „Neues“ (`V.glocke`): oben, was wartet (Anfragen, Einladungen, Nachrichten, für Admins neue Anmeldungen), darunter, was passiert ist (Zu- und Absagen, angenommene Anfragen, geänderte Rechte, angefordertes Passwort, Updates). Ein Tipp öffnet das Zugehörige. Die Zahl verschwindet, sobald man die Seite geöffnet hat. Einträge lassen sich einzeln oder alle löschen (`loesche()`), offene Anfragen und Einladungen bleiben dabei unter „Freunde“.
- Erinnerungen als Push-Mitteilung auf Android und iPhone. Die App fragt einmal beim Öffnen oder in der Einrichtung, mit der Erlaubnis ist alles an. Einzeln ausschalten unter **Profil > Einstellungen > Mitteilungen**, bewusst Ausgeschaltetes bleibt aus. „Vor dem Training“ (30 Minuten bis 3 Stunden), „Woche planen“ (Freitag bis Sonntag, nur wenn die nächste Woche leer ist) und „Erfolge“ gleich nach dem Training. Braucht ein Konto. Auf dem iPhone muss die App auf dem Home-Bildschirm liegen (ab iOS 16.4), Bild und Knopf zeigt nur Android.
- „Mehr“, der Knopf rechts unten in der Leiste (`A.alles`, Liste in `alles()`): alle Funktionen nach Gruppen, damit von jeder Seite höchstens zwei Tipps nötig sind. Er ist kein Reiter, die Markierung bewegt sich nicht. Jede neue Funktion bekommt dort eine Zeile und im Test `server/tests/wege.js` ein Ziel. Zurück führt auf die Hauptseite, von der man kam (`A.sub`). Mit drei Tipps bleiben nur Aktionen an einem einzelnen Plantag oder Eintrag
- Startseite: Kalorien unter den Knöpfen (`essHome()`), auch vor dem Einrichten
- Essen (`V.food`, Abschnitt „Essen“ im Skript): Tagebuch nach vier Mahlzeiten und Getränken mit Tagesziel, Eiweiß, Kohlenhydraten, Fett und den letzten sieben Tagen. Zu finden auf der Startseite und unter „Mehr“. Abschaltbar, das Tagebuch bleibt dann erhalten.
  - Suche in rund 7.100 Lebensmitteln, offline (`docs/data/lebensmittel.json`, `essSuchen()`, `ALIAS` für andere Wörter). Produkte sucht die App bei Open Food Facts, nur nach einem Tipp auf „Im Internet suchen“.
  - Barcode-Scanner (`A.fScan`, EAN und UPC) mit Eingabe der Nummer als Ersatz. Unbekannte Produkte trägt man einmal von der Packung ein, danach kennt sie das Gerät.
  - Kamera auf dem iPhone: iOS vergisst die Erlaubnis in Apps vom Home-Bildschirm beim Schließen, das lässt sich nicht ändern ([WebKit 327237](https://bugs.webkit.org/show_bug.cgi?id=327237)). Solange die App offen ist, behält `kamWeg()` den Zugriff zwischen zwei Scans und schaltet die Kamera über `mediaSession.setCameraActive` aus (ab iOS 18.4). Geht das nicht, endet der Zugriff wie überall sonst.
  - Getränke: eigener Abschnitt mit Litern am Tag, Mengen in ml, übliche Größen je Getränk (`GROESSEN`: Glas, Dose, Flasche, Tasse), ein Glas Wasser mit einem Tipp. Getränke landen von selbst dort, jede andere Mahlzeit ist wählbar.
  - Eigene Lebensmittel, Gerichte mit Zutaten und Portionen, zuletzt Gegessenes mit einem Tipp, Mahlzeit vom Vortag übernehmen.
  - Vorschlag fürs Tagesziel aus Körperdaten, Alltag und Trainings der letzten vier Wochen (`zielVorschlag()`). Unter 18 kein Ziel, bei Untergewicht kein Abzug, nie unter dem Grundumsatz und nie unter 1.200 kcal (`KMIN`).
- Wischen (letzter größerer Script-Block in `index.html`): nach rechts zurück auf jeder Seite mit Zurück-Pfeil, auch im Chat. Im Kalender, beim Essen, bei den Tagen im Plan und bei den Übungen im Training blättert Wischen stattdessen, zurück geht es dort vom linken Rand aus. Das Training verlässt man nie durch Wischen. Fenster schließen sich nach unten, das zählt wie das X. Auf Android führt auch die Zurück-Geste des Handys eine Ebene zurück, statt die App zu schließen.
- Nach links wegwischen: Plan-Vorlagen und Einträge in der Glocke. Kurz wischen zeigt „Löschen“, ganz durchziehen löscht sofort. Gelöschte Vorlagen bleiben auch nach Updates weg (`settings.tplWeg`, geht mit in die Sicherung) und kommen unter **Pläne > Plus > Vorlage aussuchen** zurück. Eigene Pläne bleiben unberührt. Mit der Maus steht bei Vorlagen ein Papierkorb.
- Tab-Wechsel: Die Markierung unten rollt als Langhantel zum gewählten Tab, der Inhalt kommt aus dieser Richtung herein. Glocke und Leiste stehen dabei still. Mit „Bewegung reduzieren“ am Handy entfällt die Bewegung.
- Als App installieren (`V.inst`): solange EISEN auf Android oder iPhone im Browser läuft, ein Hinweis auf der Startseite (ausblendbar), in den Einstellungen und in der Einrichtung. Bietet der Browser es auf Android an (`beforeinstallprompt`), genügt ein Knopf, sonst steht dort eine Anleitung je Browser. Safari kennt diesen Knopf nicht ([WebKit 193959](https://bugs.webkit.org/show_bug.cgi?id=193959)), auf dem iPhone zeigen deshalb Bilder die vier Schritte. Wer dort schon Daten hat, wird vorher ans Mitnehmen erinnert.
- Funktioniert offline und zeigt ein Fenster, wenn ein Update bereitsteht

## Aufbau des Codes

- `docs/index.html`: die ganze App in einer Datei und zugleich die Quelle. Es gibt keinen Build-Schritt.
- `docs/sw.js`: Offline-Betrieb. Neue oder geänderte Dateien in `FILES` eintragen und den Namen in `CACHE` hochzählen.
- `docs/img/`, `docs/icons/`, `docs/manifest.webmanifest`: Bilder, App-Symbole, PWA-Angaben. `docs/img/3d/` enthält die 3D-Einzelteile aus einem Blickwinkel, `stange()` und `geraet()` setzen sie nach den Maßen in `T3` zusammen. Neue Bilder brauchen neue Maße und einen neuen Cache-Namen in `sw.js`
- `docs/img/kilo/`: Figuren (500 × 500, die für Meldungen und Pause 300 × 300), Sticker (`st/`), je bewegt und still, die 16 alten Sticker mit Text (`s-…`, nur noch für Geräte vor dem Update, können später weg) und die Startbilder (`start-…`, bewegt `start-…-lauf`; deckend in der Farbe `--a`, bei neuer Farbe neu rendern). In `FILES` stehen nur die stillen Figuren und Startbilder, der Rest kommt beim ersten Anzeigen in den Cache
- `docs/data/lebensmittel.json`: Auszug aus dem Bundeslebensmittelschlüssel 4.0 (Max Rubner-Institut, CC BY 4.0, Namensnennung steht in der App). Neu bauen mit `server/lebensmittel.py`
- `docs/lib/zxing/`: Barcode-Leser zxing-wasm 3.1.9, unverändert, Lizenz liegt daneben. Er liegt bei, weil Safari keinen eigenen Leser hat, und wird erst beim Scannen geladen
- `server/Code.gs`, `server/appsscript.json`: Mail-Skript und seine Rechte
- `server/firestore.rules`: Zugriffsregeln der Datenbank
- `server/tests/`: Tests, Aufruf steht in der `README.md`. Lehnt der Emulator den Pfad `../firestore.rules` ab, die Regeldatei neben `firebase.json` kopieren und den Pfad dort anpassen, ohne das mitzucommitten.

### Worauf man achten muss

- Abstand oben: iOS zeichnet bei installierten Apps ab Version 26 den oberen Rand weich, tiefer als die Statusleiste (gemessen auf einem Handy mit 390 Punkten Breite: bis 82 bei 47). `--ob` sagt, ab wo oben etwas stehen darf, gesetzt über `html.weich`. Neue Köpfe und Fenster ganz oben beginnen mit `max(var(--st) + …px, var(--ob))`. Auf Android und im Browser ist `--ob` null. Prüft `server/tests/abstand.js`.
- Android zeigt Adressleiste und Browser-Symbol an Mitteilungen, solange EISEN nicht richtig installiert ist. Das kann nur Chrome (auf Samsung-Handys auch Samsung Internet), andere Browser legen Verknüpfungen an ([web.dev](https://web.dev/learn/pwa/installation)). Chrome und installierte App teilen sich den Speicher, ein anderer Browser hat einen eigenen. Geht beim Installieren die Erlaubnis für Mitteilungen verloren, fragt `pushFragen()` in der App noch einmal. Prüft `server/tests/installieren.js`.
- Knöpfe oben beginnen auf jeder Seite bei `--kn`, damit nichts springt. `render()` lässt die Leiste unten stehen und baut nur den Rest neu, `leiste()` setzt Markierung und Zahl. Die Bewegung beim Wechsel (`tabWechsel()`, Klasse `tw`) gilt einzelnen Teilen der Seite, nie `main` oder `.hero` als Ganzem, sonst wandert die Glocke mit. Prüft `server/tests/tabs.js`.
- Der Speicherschlüssel `eisen.v1` und sein Format müssen lesbar bleiben, sonst sind die Trainings der Nutzer weg. `eisen.v1` hält die Daten ohne Konto, `eisen.v1:<Kennung>` die eines Kontos, `eisen.daten` nennt das gerade geöffnete. Gewechselt wird nur über `oeffne()`, verschoben nur über `verschiebe()`: Es führt zusammen und löscht erst nach geprüfter Kopie. Ein Konto bekommt seine Daten erst nach der Zulassung (`zuordnen()`). Solange eine Zuordnung offen ist, geht nichts Neues an Freunde. Läuft nur die Anmeldung ab, bleiben die Trainings sichtbar.
- Aktive Pläne tragen `aktiv: 1`, wenn es mehrere sind. `activePlanId` nennt immer einen davon, denn ältere Fassungen kennen nur dieses Feld. Fragen nur über `aktivePlaene()`. Für Freunde stehen weitere aktive Pläne in `p[2]`, Übungen dort mit Namen statt Nummer. So löscht auch eine ältere Fassung auf einem zweiten Gerät sie beim Zurücknehmen mit.
- `ton` (Nummer in `TOENE`) und `icon` (Name in `PLANIC`) am Plan sind gespeichert: Reihenfolge und Namen nicht ändern, nur hinten ergänzen. Plan-Codes und freigegebene Pläne enthalten beides nicht. Termine speichern die Farbe als Nummer in `FARBEN`, auch dort nur hinten ergänzen.
- Im Satz stehen `w` und `r` für das erste Gewicht, weitere in `drops`. Auswertungen gehen deshalb über `parts()` oder `doneParts()`. `itemId` am Eintrag nennt die Stelle im Plan, `next` hält die Sätze samt offen gebliebenen. Alle drei fehlen in älteren Trainings.
- Essen liegt in `foods`, `dishes`, `eaten` und `diet`. `essenOk()` prüft alles beim Laden und fasst Tage nach einem Jahr zu Tagessummen zusammen. `eaten` hält die Nährwerte selbst, je 100 g oder bei `por: 1` je Portion. Getränke tragen `tr: 1` und stehen dabei unter `m: 3`, damit ältere Fassungen der App auf einem zweiten Gerät sie behalten.
- Open Food Facts erlaubt je Internetadresse etwa 15 Produktabfragen und 10 Suchen pro Minute. Deshalb nie beim Tippen suchen. Dort schreibt jeder mit, `readOff()` prüft daher jede Angabe. Beide Adressen stehen in der `Content-Security-Policy`.
- `eq` an einer Übung ist das selbst gewählte Gerät. Fehlt es, gilt die Erkennung am Namen.
- Sicherung: ein Dokument `sicher/<Konto>` mit `enc` (alle Daten, gepackt, höchstens 900.000 Zeichen), `k` (Schlüssel und Code, verschlüsselt mit dem Passwort) und `r` (Schlüssel, verschlüsselt mit dem Code). Der Stand je Gerät liegt unter `eisen.sicher`. Neue Felder in `S` gehören in `fresh()`, dann gleicht die Sicherung sie von selbst ab. Einträge in Listen brauchen eine feste `id`. Ist der Speicher leer, ohne dass jemand gelöscht hat, holt die App alles zurück, statt es im Konto zu löschen.
- Wischen drückt nur Knöpfe, die auf der Seite stehen (`data-a="back"`, `mon`, `fTag`, `dayTab`, `toEx`). Neue Unterseiten brauchen den Zurück-Pfeil und einen Eintrag in `SUB`. Fest verankerte Leisten müssen direkte Kinder von `main` oder `#app` sein, sonst springen sie beim Wischen. Was man selbst zieht, gehört in `EIGEN`. Weitere Listen zum Wegwischen baut `wegZeile()`, die Aktion am Knopf dahinter löscht. Neue Vorlagen in `TPL` brauchen eine eigene `id`, die sich nie ändert.
- Plan-Codes (`EISEN1:`) und Sicherungscodes (`EISENBACKUP1:`) müssen lesbar bleiben.
- Das Update-Fenster vergleicht Stil und Skript in `index.html` mit der veröffentlichten Fassung. Wandert Code in andere Dateien, muss es erweitert werden. `id="app"` und die `no-store`-Zeile in `sw.js` behalten.
- Trainingsverlauf, Alter, Größe und Gewicht verlassen das Gerät nur nach eigener Bestätigung für Freunde (vorausgewählt an, nie ohne Tipp des Nutzers) und verschlüsselt, oder wenn der Nutzer sie sichert, im Konto ebenfalls verschlüsselt und nur nach Zustimmung. Nichts davon stillschweigend erweitern: Was Freunde sehen, steht unter „Freigaben“ und in der Datenschutzerklärung.
- `eisen.session` hält nur das aktive Konto, die anderen warten in `eisen.konten` mit allem, was zu ihnen gehört (Anmeldung, Profil, Wunschname, offene Übertragung; `park()`, `enter()`). Beim Wechsel lädt die App neu, damit keine laufende Anfrage des alten Kontos beim neuen landet. Freigegebenes überträgt nur das aktive Konto, nach dem Zurückwechseln holt es auf. Neue Angaben je Konto müssen in `park()` und `enter()` mit.
- Platz `_9` unter `plans/` trägt je Freund das Bild und, durch `|` getrennt, gepackt alles andere Freigegebene (`syncShare()`, `trainingPayload()`). Im verschlüsselten Profil stehen `shares` (was) und `share_dev` (von welchem Gerät), damit ein zweites Gerät nichts überschreibt. Es darf nur entfernen (`shareOnly()`). Alles von Freunden läuft durch `readTraining()`.

### Tour aktuell halten

**Jede neue oder geänderte Funktion kommt auch in die Tour**, im selben Pull Request:

1. In `docs/index.html` in der Liste `TOUR` eine Seite ergänzen oder die vorhandene anpassen. Die Felder erklärt der Kommentar darüber. Bilder bestehen aus Bausteinen der App und erfundenen Beispielen, nie aus Daten des Nutzers.
2. Kleinigkeiten brauchen keine eigene Seite, dann nur den Text der passenden Seite prüfen. Die Tour soll kurz bleiben.
3. In `docs/neu.json` neben `id` und `text` die Kennung der Seite als `"tour"` eintragen. Gibt es keine passende Seite, das Feld weglassen.
4. `node server/tests/tour.js` prüft Kennungen, Textlängen und ob jede Seite auf alle Handygrößen passt.

Die ganze Tour öffnet sich deshalb nicht noch einmal: Wer sie kennt, erfährt Neues über die Glocke, ein Tipp auf den Eintrag zeigt mit `EISEN.tourAuf(id)` die einzelne Seite. Andere Fragen beim Öffnen der App warten auf `EISEN.tourDran()` (auch während des Ausprobierens, bis zum nächsten Öffnen) und kommen über `EISEN.nachTour()` danach. Tests nehmen Playwright über `server/tests/pw.js`, dort gilt die Tour als erledigt.

### Chat

- Je Richtung ein Dokument `chats/absender_empfänger` mit den letzten 300 Nachrichten (höchstens 40.000 Zeichen), gepackt und mit dem gemeinsamen Schlüssel beider Freunde verschlüsselt. Jeder schreibt nur in sein eigenes (`post()`, `schreib()`), gelesen wird über `readChat()`, das alles Fremde streng prüft. Pläne und Termine selbst liegen weiter unter `plans/`, `q` darin nennt die Nachricht dazu.
- Ohne eigenen Server gibt es keine stehende Verbindung: Ein offener Chat fragt alle 4 Sekunden nach, ohne Neues langsamer bis 20, ist der Freund online bis 6 (`holen()`). Sonst wird beim Öffnen der App und bei einer Mitteilung geladen. Die Zahl der neuen Nachrichten zählt jedes Gerät für sich (`eisen.gelesen`). Für die Lesebestätigung steht der Lesestand (`r`) verschlüsselt im eigenen Chat-Dokument, beim Ausschalten wird er dort gelöscht. „Angekommen“ gibt es nicht: Das wüsste die App erst, wenn der Freund sie öffnet.
- Antworten nennen nur die Kennung der Nachricht (`z`), das Zitat holt die App aus dem Verlauf. Ist das Original gelöscht, steht auch im Zitat nichts mehr. Reaktionen (`e`) stehen im Dokument dessen, der reagiert, erlaubt sind nur die Emojis aus `EMOJI`. Bearbeitete Nachrichten tragen `b: 1`.
- Online-Status: Jedes Schreiben ins eigene Chat-Dokument trägt `o` ein (1 App offen, 2 gerade verlassen, 3 schreibt gerade, nur wenn der Freund auch online ist), die Zeit dazu ist der Änderungszeitpunkt auf dem Server. `puls()` frischt ihn alle drei Minuten auf, nur in den zehn neuesten Chats mit Nachrichten. Das hält die Schreibzugriffe im kostenlosen Tarif klein (20.000 am Tag).
- Andere Uhrzeit: Der Eingeladene schickt einen Termin mit `v: 1` und der Kennung des Originals und merkt sich den Vorschlag in `S.angebote`. Eingetragen wird erst, wenn genau dazu eine Zusage kommt. Schlägt der Einladende etwas vor, ist das seine Einladung mit neuer Zeit. `schick()` ersetzt dabei ein älteres Angebot zum selben Termin.
- Mitteilungen: Wer sie einschaltet, legt je Freund den Push-Schlüssel des Geräts und ein eigenes Kennwort verschlüsselt in den Chat (`geraete()`). Der Absender verschlüsselt den Text damit für dieses Gerät (`pushSeal()`, RFC 8291), `pushChat_` im Mail-Skript prüft die Freundschaft und reicht ihn ungelesen weiter. `sw.js` erkennt am Kennwort, wer schreibt. Ein Gerät mit Chat (`c`) bleibt im Skript auch ohne Zeitpunkte angemeldet.
- Kennen die Zugriffsregeln bei Google `chats/` noch nicht, blendet die App den Chat aus. Sobald sie veröffentlicht sind, erscheint er von selbst.
- Nach „Passwort vergessen“ ist der bisherige Verlauf nicht mehr lesbar, weil sich der Schlüssel ändert.

### Erinnerungen

- Die App schreibt Text, Bild und Zeitpunkt jeder Mitteilung in den Cache `push-eisen` auf dem Gerät (`pushListe()`, `abgleichen()`) und schickt dem Mail-Skript nur Push-Adresse und Zeitpunkte. Das passiert sofort nach jedem `save()`, das etwas daran ändert, auch wenn die App gleich danach geschlossen wird (`keepalive`). Nach einem Fehler folgen drei weitere Versuche, und nach 12 Stunden wird auch ohne Änderung neu gemeldet.
- Ist ein Training zu kurzfristig für den eingestellten Vorlauf geplant, gilt der nächstkürzere (`VORLAUF`, zuletzt 15 Minuten).
- Jeder Eintrag in der Liste trägt das Konto (`u`). Wechselt man das Konto auf dem Gerät, bleiben die Erinnerungen der anderen angemeldeten Konten bestehen. Nachrichten kommen nur für das aktive Konto an.
- `remind()` im Mail-Skript läuft alle 5 Minuten und schickt fälligen Geräten eine **leere** Nachricht. `sw.js` sucht dazu den Text heraus. Jede Nachricht muss etwas anzeigen, sonst entzieht das iPhone die Erlaubnis.
- Neue Arten von Erinnerungen brauchen deshalb nur die App, nicht das Skript. Erinnert wird höchstens 60 Tage voraus, mit 30 Zeitpunkten je Gerät und 5 Geräten je Konto.
- Den Schlüssel gegenüber den Push-Diensten (VAPID) würfelt das Skript beim ersten Mal selbst. Er liegt unter `vapid` in den Skripteigenschaften und gehört nirgendwo anders hin. Läuft das Skript unter einem neuen Google-Projekt, entsteht ein neuer, und alle schalten die Erinnerungen neu ein.
- Einstellungen und zuletzt Übertragenes liegen je Gerät in `eisen.push`, nicht in Sicherungen. Abmelden schaltet alles aus und trägt das Gerät aus. Meldet sich dasselbe Konto wieder an, geht es von selbst weiter (`ruht`), bei einem anderen bleibt es aus.
- Andere Meldungen löst das Mail-Skript aus (`melde_()`): neue Anmeldung wartet (nur Admins), Freundschaftsanfrage und Zusage, Admin-Rechte geändert, neues Passwort angefordert, Update. Für jede eingeschaltete Art verschlüsselt das Gerät vorher eine Nachricht für sich selbst und hinterlegt sie (`fernListe()`). Das Skript reicht sie nur weiter, die Texte stehen in `sw.js` unter `ART`. Zu- oder Absage der eigenen Anmeldung kommt weiter als Mail.
- **Bei jeder Veröffentlichung von `docs/`** eine neue Kennung in `docs/neu.json` und in `NEU` in `index.html` eintragen (Datum und laufende Nummer) und in `neu.json` in einem Satz schreiben, was neu ist, höchstens 160 Zeichen. `remind()` sieht alle 5 Minuten nach und meldet jede neue Kennung sofort allen Geräten, die sie noch nicht haben. `node server/tests/neu.js` prüft das vor dem Veröffentlichen.
- Einschalten (`pushFragen()`, `fehlt()`, Entscheidungen je Konto in `eisen.push` unter `je`): Wer zugestimmt hat (`alles`), bekommt auch später dazugekommene Arten von selbst. Was unter `aus` steht, schaltet die App nie selbst ein. Ohne ein Antippen gibt kein Handy die Erlaubnis.
- Ton: Den Ton einer Mitteilung bestimmt das Handy, eine Web-App kann keinen mitschicken. Das steht so beim Schalter „EISEN-Ton“ und auf der Seite „Mitteilungen“. Dass jeder selbst etwas am Handy einstellen muss, ist nicht gewünscht, deshalb gibt es dafür keine Anleitung. Ist EISEN offen, fragt `sw.js` bei einer Nachricht die App (`klingt()`): Spielt sie den EISEN-Ton (`chatTon()`, höchstens alle 20 Sekunden je Freund), bleibt die Mitteilung still, sonst klingt sie wie immer. `silent` und `vibrate` zusammen lehnt der Browser ab.
- Glocke: Einträge liegen je Konto nur auf dem Gerät (`eisen.glocke`, höchstens 40 aus 30 Tagen), nicht in Sicherungen. Neue Ereignisse mit `EISEN.melde()` eintragen, Wartendes gehört in `EISEN.lage()`. Alle Texte dort sind roh und werden erst beim Anzeigen mit `esc()` behandelt.
- Optional nennt `docs/neu.json` unter `tour` eine Seite der Tour (a-z, 0-9, Bindestrich). Ein Tipp auf den Update-Eintrag öffnet sie mit `EISEN.tourAuf()`, wenn `EISEN.tourHat()` sie kennt.
- Kennt das eingefügte Mail-Skript die anderen Meldungen noch nicht, fehlen nur deren Schalter.
- Kennt das eingefügte Mail-Skript die Erinnerungen noch nicht, zeigt die Seite „werden gerade eingerichtet“ und schaltet sich danach von selbst frei.

## Änderungen am Server

Eingefügt ist bei Google der Stand vom 24.12.2026 (Mail-Skript Version 6 und Zugriffsregeln). Die Datenbank liegt in `eur3`, also in der EU.

Ein Push auf GitHub ändert **nur die App**. Mail-Skript und Regeln müssen von Hand bei Google eingefügt werden, angemeldet mit dem Google-Konto der App:

- **Regeln:** https://console.firebase.google.com/project/gym-app-bc6f4/firestore, Reiter „Regeln“, Inhalt von `server/firestore.rules` einfügen, veröffentlichen.
- **Mail-Skript:** https://script.google.com, Projekt „gym-app“, dort die Datei „Eisen5.gs“ ganz durch den Inhalt von `server/Code.gs` ersetzen. Die Platzhalter `FIREBASE_PROJEKT_ID` und `FIREBASE_API_KEY` durch die Werte aus `EISEN_CONFIG` in `docs/index.html` ersetzen. Danach „Bereitstellen“, „Bereitstellungen verwalten“, bestehende Bereitstellung bearbeiten, Version „Neue Version“. So bleibt die Adresse gleich. Bei einer ganz neuen Bereitstellung ändert sie sich und muss in `EISEN_CONFIG` eingetragen werden.

Die Angaben in `EISEN_CONFIG` (Web-Schlüssel, Projektname, Skript-Adresse) sind bei Firebase öffentlich vorgesehen und kein Geheimnis.

### Admin-Bereich

- Betreiber ist das EISEN-Konto mit der Adresse des Google-Kontos, unter dem das Mail-Skript läuft. Es wird nach dem E-Mail-Code von selbst zugelassen und hat alle Rechte. Umgezogen wird es, indem das Skript unter einem anderen Google-Konto läuft und in `EISEN_OWNER` dessen Adresse steht.
- Weitere Admins haben bei Firebase den Vermerk `admin` neben `approved`. Sie lassen zu, lehnen ab und löschen normale Nutzer. Admins ernennen, entlassen und löschen kann nur der Betreiber.
- Jede Anfrage prüft `server/Code.gs` neu. Die App blendet den Bereich nur ein oder aus und holt die Rechte dafür beim Öffnen des Profils neu (`rights()`). Ernennen und Entziehen verlangen das Passwort, Löschen nur eine Bestätigung.
- Das Skript vergleicht die Adresse genau, auch die Punkte in einer Gmail-Adresse. Die App zeigt den Eintrag auch bei anderer Schreibweise und erklärt dann, welches Konto gemeint ist.

### Im Betrieb

- Jede neue Anmeldung schickt eine Mail an das Postfach der App. Über den Link darin oder im Admin-Bereich lässt man zu oder lehnt ab. Abgelehnt heißt sofort gelöscht, ohne Antwort wird nach 7 Tagen gelöscht.
- Das kostenlose Mail-Limit liegt bei 100 Empfängern am Tag. Das Skript begrenzt Codes zusätzlich je Stunde und Tag (`PER_HOUR`, `PER_DAY`) und die Zahl offener Anfragen (`MAX_OPEN`).
- Der Code für ein neues Passwort hat 8 Stellen, der zum Bestätigen der E-Mail 6.
- Gelöschte Konten stehen als Vermerk unter `deleted/` in der Datenbank und bleiben gesperrt.
- Bild, Bio, Ziel, Erfahrung, Nachrichten, geteilte Pläne, Termine, die Sicherung im Konto und alles für Freunde Freigegebene sind auf dem Gerät verschlüsselt. Lesbar für den Betreiber sind E-Mail, Benutzername, Freundschaften und wer mit wem zuletzt wann geschrieben hat.
- Nach „Passwort vergessen“ müssen die verschlüsselten Angaben neu eingetragen werden. Freunde bestätigen danach einmal den neuen Schlüssel.
- Name und Kontakt des Betreibers stehen in der Datenschutzerklärung in `docs/index.html`. Bei einem neuen Betreiber dort ändern.

## Festgelegt

- Alles bleibt kostenlos. Kein Supabase, kein eigener Webspace, keine weiteren Registrierungen.
- Neue Konten werden einzeln zugelassen. Mindestalter für ein Konto ist 16.
- Suchmaschinen sollen die App nicht aufnehmen (`noindex`).
- Design: dunkel, Nachtblau, große Überschriften in Großbuchstaben, realistische Hantelbilder, wenig Worte. Kein Orange. Farben und Schriften stehen als Variablen am Anfang von `docs/index.html`.

## Noch offen

- EISEN-Ton auf einem echten iPhone und Android-Handy anhören
- Bebilderte Installationsanleitung auf einem echten iPhone in Safari mit den Schritten dort vergleichen
- „Als App installieren“ auf einem echten Android-Handy ausprobieren, auch ob Mitteilungen danach das Zeichen von EISEN tragen
- Tour auf einem echten iPhone und Android-Handy ausprobieren
- Meldungen über Freundschaften, Konto, Anmeldungen und Updates auf echten Handys ausprobieren
- Wischen auf einem echten iPhone und Android-Handy ausprobieren
- Barcode-Scanner auf einem echten iPhone und Android-Handy ausprobieren
- Chat und Mitteilungen auf zwei echten Handys ausprobieren
- Sticker und Kilo auf einem echten iPhone und Android-Handy ansehen
- Erinnerungen: eine Erinnerung vor dem Training auf einem echten iPhone abwarten, „Test senden“ auf einem Android-Handy ausprobieren („Test senden“ klappt auf dem iPhone)
- Kalendereintrag in der installierten iPhone-App ausprobieren
- Mit echten Konten ausprobieren: Ablehnen, Konto löschen, Freunde, Pläne teilen, Freigaben
- Sicherung im Konto mit echtem Konto ausprobieren, auch das Zurückholen auf einem zweiten Gerät
- Idee: Kalender-Abo, damit geplante Trainings von selbst erscheinen

## Verlauf

- 29.12.2026: Jedes Level bringt 10 Münzen, auch rückwirkend, damit kauft man Kilos Kleidung. Schon Freigeschaltetes bleibt. Neue Liste `kaeufe` in den Daten, neuer Test `server/tests/muenzen.js`. Keine Änderung bei Google nötig
- 29.12.2026: Kilos Kleidung sitzt besser: Hose, Gürtel und Armbänder liegen an, die Cap lässt die Augen frei. Keine Änderung bei Google nötig
- 29.12.2026: „Dein Kilo“ durchgesehen: Abstände auf der Level-Seite und nach dem Training. Keine Änderung bei Google nötig
- 29.12.2026: Kilo anziehen und umfärben: 19 Farben und 12 Kleidungsstücke, die mit dem Level frei werden, eigene Seite, Seite in der Tour, eigene Freigabe, damit Freunde ihn sehen, Datenschutztext ergänzt. Neuer Test `server/tests/kleidung.js`. Keine Änderung bei Google nötig
- 29.12.2026: Neue Medaillen für die Level, in 3D gerendert, mit eigenem Rahmen je Rang. Punkte, Namen und Farben unverändert. Keine Änderung bei Google nötig
- 29.12.2026: Kilo mit Muskeln neu geformt: weicher Plüsch mit freundlichem Gesicht statt harter Muskeln. Keine Änderung bei Google nötig
- 29.12.2026: Jede Änderung an einer Übung bleibt im Plan, auch die Satzart. Satzart, Gewicht, Wiederholungen und Notiz lassen sich direkt im Plan einstellen. Neuer Test `server/tests/satzart.js`. Keine Änderung bei Google nötig
- 29.12.2026: Durchgang durch die ganze App: Kilo hat auf der Startseite bei geplantem Training und auf „Training beendet“ mehr Platz (`.hero.bild`, `.ek .kilo`), Medaille im Profil auf kleinen Handys kleiner, Überschrift „Maximalkraft“ ohne Trennung, Tour-Text zu Kalorien stimmt wieder. Keine Änderung bei Google nötig
- 29.12.2026: Kilo bekommt Muskeln: Das Level bestimmt, wie stark er wird, die Trainings, an welchen Muskelgruppen. Neuer Test `server/tests/muskeln.js`. Keine Änderung bei Google nötig
- 29.12.2026: Der Stift im Profil neben dem Zahnrad öffnet wieder direkt „Mein Konto“. Keine Änderung bei Google nötig
- 29.12.2026: Entwicklung als Kurve direkt im Profil. „Mein Konto“ und „Meine Daten“ sind eine Seite (`kontoSeite()`) mit einem Speichern-Knopf, zu finden hinter dem Zahnrad. Was nur auf dem Gerät bleibt und was Freunde sehen, ist unverändert. Keine Änderung bei Google nötig
- 29.12.2026: 120 Sticker von Kilo statt 16, in Gruppen, mit Vorschau und vorgeschlagenem, eigenem oder ohne Text. Eigener Knopf neben dem Plus im Chat
- 29.12.2026: Seite eines Freundes neu geordnet, „Planen“ mit vorausgewähltem Freund, Rekorde und Pläne als Kacheln, Level-Medaille auf den Freunde-Kacheln. Keine Änderung bei Google nötig
- 29.12.2026: Profil auf das Wichtigste gekürzt: Level als Medaille auf dem Foto, Woche, Rekord und zwei Zeilen. Alle Einstellungen, Konto, Sicherung und Tour hinter dem Zahnrad oben rechts. Keine Änderung bei Google nötig
- 29.12.2026: Auf der Seite „Level“ alle Ränge und Scheiben durchblättern, auch noch nicht erreichte. Level als Medaille fürs Profilbild vorbereitet (`lvMedaille()`). Keine Änderung bei Google nötig
- 29.12.2026: Einstellungen sagen klar, dass der EISEN-Ton nur bei offener App automatisch kommt. Anleitung für den Mitteilungston auf Android entfernt. Keine Änderung bei Google nötig
- 29.12.2026: Vorlagen und Benachrichtigungen nach links wegwischen. Neuer Test `server/tests/wegwischen.js`. Keine Änderung bei Google nötig
- 29.12.2026: Zehn Ränge mit je 100 Leveln und sieben Zwischenschritten, Levels brauchen weniger Punkte. Bisherige Trainings zählen weiter, die Levelzahl steigt dadurch einmal. Keine Änderung bei Google nötig
- 29.12.2026: Freunde-Seite neu: große Kacheln mit Bild und Chat, Wartendes gesammelt darüber, Suche in einer Zeile. Neuer Test `server/tests/freunde.js`. Keine Änderung bei Google nötig
- 29.12.2026: EISEN-Ton bei Pause, Nachrichten und Level-Aufstieg, Anleitung für den Mitteilungston auf Android. Neuer Test `server/tests/ton.js`. Keine Änderung bei Google nötig
- 29.12.2026: Level als farbige Hantelscheibe mit Ring, auf der Startseite klein oben rechts statt neben den Kalorien. Keine Änderung bei Google nötig
- 29.12.2026: Freigaben für Freunde sind vorausgewählt an. Bestehende Nutzer bestätigen sie einmal in einem Fenster, neue Angaben melden sich dort von selbst. Neuer Test `server/tests/freigaben.js`. Keine Änderung bei Google nötig
- 29.12.2026: Alles mit höchstens zwei Tipps: Knopf „Mehr“ in der Leiste, Level und Kalorien nebeneinander auf der Startseite, Profil in drei Gruppen, Plan-Aktionen offen auf der Planseite. Kilo hat auf kleinen Handys genug Platz. Neuer Test `server/tests/wege.js`. Keine Änderung bei Google nötig
- 29.12.2026: Level mit Punkten und Rängen, eigene Freigabe für Freunde, Seite in der Tour, Datenschutztext ergänzt. Neuer Test `server/tests/level.js`. Keine Änderung bei Google nötig
- 28.12.2026: Kilo an mehr Stellen, an denen etwas passiert (Pause, Rekord, Übung geschafft, Planen, Eiweißziel, Laden, Update, leere Seiten). Keine Änderung bei Google nötig
- 28.12.2026: Kilo läuft in den Bildern der Startseite herum. Keine Änderung bei Google nötig
- 28.12.2026: Kilo auf der Startseite in die Hantelbilder gerendert statt davorgestellt, mit ernstem Blick und Stirnband. Keine Änderung bei Google nötig
- 28.12.2026: Kilo kleiner und nur noch, wo er etwas zeigt. Keine Änderung bei Google nötig
- 28.12.2026: Kilo auf allen Hauptseiten statt nur auf leeren Seiten. Keine Änderung bei Google nötig
- 27.12.2026: Maskottchen Kilo und 16 bewegte Sticker im Chat, Tour mit Begrüßung und Seite „Sticker“. Neuer Test `server/tests/sticker.js`. Keine Änderung bei Google nötig
- 27.12.2026: Hinweis zum Installieren auch auf dem iPhone, mit bebilderter Anleitung. Keine Änderung bei Google nötig
- 27.12.2026: „Als App installieren“ für Android, damit EISEN ohne Adressleiste läuft und Mitteilungen das eigene Zeichen tragen, mit Seite in der Tour und Schritt in der Einrichtung. Neuer Test `server/tests/installieren.js`. Keine Änderung bei Google nötig
- 24.12.2026: Beim Löschen des Kontos verschwindet auch die Liste zurückgezogener Anfragen vom Gerät. Keine Änderung bei Google nötig
- 24.12.2026: Bedienung nach Glocke und Tour noch einmal geprüft. Die Frage nach Mitteilungen wartet, solange jemand etwas aus der Tour ausprobiert. Keine Änderung bei Google nötig
- 24.12.2026: Tab-Wechsel ohne springende Knöpfe: Glocke, Zurück-Pfeil und Leiste stehen überall gleich, die Markierung unten ist eine rollende Langhantel. Neuer Test `server/tests/tabs.js`. Keine Änderung bei Google nötig
- 24.12.2026: Tour durch alle Funktionen, öffnet sich einmal bei allen und steht danach im Profil. Neuer Test `server/tests/tour.js`. Keine Änderung bei Google nötig
- 24.12.2026: Benachrichtigungen in der Glocke einzeln oder alle löschen. Keine Änderung bei Google nötig
- 24.12.2026: Glocke mit der Seite „Neues“. Mitteilungen sind nach einmaligem Erlauben alle an und einzeln ausschaltbar, Datenschutztext angepasst. Neuer Test `server/tests/glocke.js`. Keine Änderung bei Google nötig
- 24.12.2026: Neues Mail-Skript bei Google eingefügt (Version 6, wie in `server/Code.gs`, Datei `Eisen5.gs`). Die Meldungen über Freundschaften, Konto, Anmeldungen und Updates gelten damit
- 24.12.2026: Trainings ändern und nachtragen, „Heute geschafft“ auf der Startseite, Einladungen mit Übungen, Anfragen zurückziehen, „Abnehmen“ in der Einrichtung nur einmal, kurze Meldungen unten statt über der Überschrift. Keine Änderung bei Google nötig
- 24.12.2026: Bedienung der ganzen App in simulierten Durchläufen geprüft und Stolperstellen behoben. Neuer Test `server/tests/bedienung.js`. Keine Änderung bei Google nötig
- 24.12.2026: Trainings im Kalender mit Farbe und Icon ihres Plans, auch bei Freunden. Keine Änderung bei Google nötig
- 24.12.2026: Pläne als Kacheln nebeneinander, mit wählbarer Farbe und wählbarem Icon, „Tag 1“ entfällt bei Plänen mit nur einem Tag. Keine Änderung bei Google nötig
- 24.12.2026: Chat: Bei einer Antwort auf eine längere Nachricht lag der Knopf zum Verwerfen außerhalb des Bildschirms. Keine Änderung bei Google nötig
- 24.12.2026: Eigene Daten als Karte im Chat senden, Datenschutztext ergänzt. Neuer Test `server/tests/datenkarte.js`. Keine Änderung bei Google nötig
- 24.12.2026: Mitteilungen auch für Freundschaften, Konto, neue Anmeldungen (Admins) und jedes Update, einzeln abschaltbar. Neue Tests `server/tests/meldungen.js` und `neu.js`. Gilt erst, wenn das Mail-Skript neu bei Google eingefügt ist. Regeln unverändert
- 24.12.2026: „schreibt gerade …“ im Chat. Keine Änderung bei Google nötig
- 24.12.2026: Im Chat antworten, mit Emojis reagieren, Nachrichten bearbeiten und kopieren. Neuer Test `server/tests/nachrichten.js`. Keine Änderung bei Google nötig
- 24.12.2026: Erinnerungen vor dem Training gehen nicht mehr verloren, wenn die App gleich nach dem Planen geschlossen wird, das Training kurzfristig geplant ist oder das Konto gewechselt wird. Die Seite „Mitteilungen“ nennt die nächste Erinnerung. Neuer Test `server/tests/erinnerungwege.js`. Keine Änderung bei Google nötig
- 24.12.2026: Halsumfang und Hüfte bei den Messwerten, Körperfett als Schätzung, Überschriften in Fenstern ohne Trennung im Wort. Neuer Test `server/tests/koerperfett.js`. Keine Änderung bei Google nötig
- 24.12.2026: Mehrere Pläne können gleichzeitig aktiv sein. Freunde sehen mit der Freigabe alle aktiven. Neuer Test `server/tests/plaene.js`. Keine Änderung bei Google nötig
- 24.12.2026: Mehr Abstand oben auf dem iPhone, damit nichts unter der Weichzeichnung von iOS liegt. Neuer Test `server/tests/abstand.js`. Keine Änderung bei Google nötig
- 24.12.2026: Eingeladene Freunde wieder ausladen. Online-Status im Chat. Keine Änderung bei Google nötig
- 24.12.2026: Eigene und gemeinsame Trainings getrennt: „Planen mit“ im Kalender und „Training planen“ im Chat. Nur gemeinsame verschwinden bei einem Nein oder einer Absage bei beiden. Absagen geht von beiden Seiten
- 24.12.2026: Profil und Freundesprofil ruhiger: großes Foto, Name, eine Liste. Keine Änderung bei Google nötig
- 24.12.2026: Scanner fragt auf dem iPhone nicht mehr bei jedem Scan nach der Kamera, solange die App offen ist. Keine Änderung bei Google nötig
- 24.12.2026: Wischen zum Zurückgehen, Blättern und Schließen von Fenstern, Zurück-Geste auf Android. Neuer Test `server/tests/wischen.js`. Keine Änderung bei Google nötig
- 24.12.2026: Einladungen zum Training mit Vorschlag einer anderen Uhrzeit, ein Nein entfernt das Training bei beiden. Lesebestätigung mit Hantelscheiben. Gelesene Mitteilungen verschwinden. Neuer Test `server/tests/einladung.js`
- 24.12.2026: Getränke im Kalorientracker: eigener Abschnitt, Milliliter, übliche Größen, Säfte, Milch und Pflanzendrinks als Getränke erkannt. Keine Änderung bei Google nötig
- 24.12.2026: Profilbilder schärfer, auch in Listen und beim Zuschneiden. Das Profil sagt, wenn ein Bild nur klein vorliegt. Ein neues Bild wird sofort auf dem Gerät gemerkt. Keine Änderung bei Google nötig
- 24.12.2026: Bei Google eingefügt und veröffentlicht: Mail-Skript (Version 4, `setup` ausgeführt) und Zugriffsregeln, beide wie in `server/`. Damit gelten Erinnerungen, Chat, Sicherung im Konto und das Löschen durch Admins ohne Passwort. Standort der Datenbank: `eur3` (EU, mehrere Regionen)
- 23.12.2026: Trainings, Pläne, Körperdaten und Essen verschlüsselt im Konto sichern, mit Wiederherstellungscode. Neuer Test `server/tests/sicherung.js`. Gilt erst, wenn Zugriffsregeln und Mail-Skript neu bei Google eingefügt sind
- 23.12.2026: Profilbilder in guter Qualität, auch bei Freunden. Vorher eingetragene Bilder dafür einmal neu auswählen. Benutzername im Profil immer in einer Zeile. Keine Änderung bei Google nötig
- 23.12.2026: Sicherheitscheck der neuen Profil-Seiten. `server/tests/profil.js` prüft jetzt auch manipulierte Angaben von Freunden, überlange Texte sprengen das Layout nicht mehr
- 23.12.2026: Kalorientracker mit Suche, Barcode-Scanner, eigenen Gerichten und Tagesziel. Neuer Test `server/tests/essen.js`. Keine Änderung bei Google nötig
- 23.12.2026: Der Wunschname gehört zum Konto, das ihn eingegeben hat. Geteiltes und Nachrichten an frühere Freunde werden beim nächsten Laden gelöscht. Neues Konto nach einer abgelaufenen Anmeldung: Die App fragt, wohin die Trainings gehören. Neuer Test `server/tests/reste.js`. Keine Änderung bei Google nötig
- 23.12.2026: Chat zwischen Freunden mit Plänen, Einladungen, Zusagen und Mitteilungen. Neuer Test `server/tests/chat.js`. Erscheint erst, wenn Zugriffsregeln und Mail-Skript neu bei Google eingefügt sind
- 23.12.2026: Einrichtung nach dem Login fragt alle wichtigen Angaben und Einstellungen nacheinander ab. Neuer Test `server/tests/einrichtung.js`. Keine Änderung bei Google nötig
- 23.12.2026: Neue oder entzogene Admin-Rechte zeigt die App kurz nach dem Öffnen des Profils. Keine Änderung bei Google nötig
- 23.12.2026: Betreiber im Admin-Bereich nur mit bestätigter Adresse. Gilt erst, wenn das Mail-Skript das nächste Mal bei Google eingefügt wird
- 23.12.2026: Trainings, Pläne, Körperdaten und Einstellungen gehören zum Konto statt zum Gerät. Neuer Test `server/tests/daten.js`. Keine Änderung bei Google nötig
- 23.12.2026: Erinnerungen als Push-Mitteilung vor dem Training, zum Planen der Woche und bei Erfolgen. Neuer Test `server/tests/erinnerungen.js`. Gilt erst, wenn das Mail-Skript neu bei Google eingefügt ist
- 23.12.2026: Freundesprofil sieht aus wie das eigene Profil. Profilbild größer, mit mehr Abstand nach oben und per Tipp groß zu sehen. „Schnitt pro Woche“ ersetzt durch acht Wochen als Balken. Keine Änderung bei Google nötig
- 23.12.2026: Bild auf der Startseite wechselt zwischen fünf Motiven
- 23.12.2026: Profil-Seite neu: eigene Woche groß im Bild, darunter Rekord, letztes Training, Zuwachs und Gewicht. Neuer Test `server/tests/profil.js`. Keine Änderung bei Google nötig
- 23.12.2026: Benutzername ist Pflicht, auch für bestehende Konten ohne Namen. Keine Änderung bei Google nötig
- 23.12.2026: Profil eines Freundes und eigener Kalender zeigen bei gemeinsamen Trainings denselben Text, eine neue Zusage erscheint dort sofort
- 23.12.2026: Verschickte Trainings stehen auch ohne Antwort im Profil des Freundes, Zusagen zählen den ganzen Tag
- 23.12.2026: Admins löschen Nutzer ohne Passwort. Gilt erst, wenn das Mail-Skript das nächste Mal bei Google eingefügt wird
- 23.12.2026: Admin-Bereich erscheint auch bei anderer Schreibweise der Gmail-Adresse und sagt, welches Konto gemeint ist
- 23.12.2026: Zu- und Absagen zu geschickten Terminen, geplante Trainings im Freundesprofil mit eigener Freigabe. Keine Änderung bei Google nötig
- 23.12.2026: Zwischen mehreren Konten wechseln, ohne sich neu anzumelden. Neuer Test `server/tests/konten.js`. Keine Änderung bei Google nötig
- 23.12.2026: Freigaben für Freunde einzeln in den Einstellungen, Freundesprofil mit Erfolgen, Alter, Größe, Gewicht, Ziel und Erfahrung, Freunde-Seite mit Suche oben. Keine Änderung bei Google nötig
- 23.12.2026: Einzelnen Trainingstag teilen, an einen Freund oder als Code. Neuer Test `server/tests/teilen.js`. Keine Änderung bei Google nötig
- 23.12.2026: Freundesprofil mit Trainingstagen, Übungen, Gewichten und Plan, nur nach eigener Freigabe. Keine Änderung bei Google nötig
- 23.12.2026: Admin-Bereich in der App und im Mail-Skript. Neuer Test `server/tests/admin.js`
- 23.12.2026: Mail-Skript und Zugriffsregeln gehärtet, bei Google eingefügt und veröffentlicht. Neuer Test `server/tests/script.js`
- 23.12.2026: Trainingsdauer aus „Minuten pro Satz“, einstellbar, Standard 5
- 23.12.2026: Startseite zeigt nur geplante Trainings und schlägt keinen Plantag mehr vor
- 23.12.2026: Unterschied zum letzten Mal bei jedem Satz im Training (#24)
- 23.12.2026: Titel im privaten Kalender „🏋️ Gym: Rücken“ statt Farbpunkt und Planname
- 23.12.2026: Knöpfe neu: glatte Flächen, Hauptknopf als Langhantel, Plus und Minus als Scheiben (#22)
- 23.12.2026: Gewichte im Training und im Scheibenrechner in 3D (#21)
- 23.12.2026: Vergleich mit dem letzten Mal nach jedem Training (#20)
- 23.12.2026: Trainings-Bildschirm neu geordnet, Gewichtsanzeige passend zum Gerät (#19)
- 23.12.2026: Mehrere Gewichte in einem Satz, Änderungen im Training gelten fürs nächste Mal (#18)
- 23.12.2026: Stoppuhr und Timer im Vollbild (#17)
- 23.12.2026: Feste Stoppuhr mit Timer im Training (#16)
- 23.12.2026: Kalendereinträge mit Farbe, Planauswahl und eigenem Namen (#12)
- 23.12.2026: Übergabe angelegt. Dunkles Design in Nachtblau (#5), Anmeldung für alle (#6), Symbole in der Navigation (#7), Timer abschaltbar (#8), Trainings planen und Kalender (#9), Meine Daten und Entwicklung (#10), Sicherungen werden beim Laden streng geprüft, Abmelden gilt in allen Tabs, neue Schlüssel von Freunden müssen bestätigt werden (#11). Codes für ein neues Passwort dürfen in der App 6 oder 8 Stellen haben (#15)
- 22.12.2026: App veröffentlicht, Update-Fenster (#1), blaues Design (#2), Konten und Freunde (#3), Profil mit Bild (#4)
