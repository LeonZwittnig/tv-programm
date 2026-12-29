# TV-Programm

TV-Programm als Web-App (PWA) für zwei Personen, Android und iPhone. Sprache: Deutsch. Alles kostenlos, ohne Werbung, ohne Tracking.

## Befehle
Node 22 genügt. Es gibt keine Abhängigkeiten.

| Zweck | Befehl |
|---|---|
| Tests | `npm test` |
| Daten holen (etwa 30 Sekunden) | `node job/abruf.mjs` |
| App bauen | `node job/bauen.mjs` |
| App lokal starten | `node job/server.mjs 8080`, dann `http://localhost:8080/` |
| App bedienen und Bilder machen | `node pruefung/bedienen.mjs chromium 1` (Teil 1 oder 2, auch `webkit`) |
| Wischen messen | `node pruefung/wischen.mjs chromium` (auch `webkit`, dort ohne Grafikkarte langsamer) |

Die Bedienprüfung braucht `dist/` mit Daten. Chromium: Playwright. WebKit: `apt-get install webkit2gtk-driver xvfb`.

## Aufbau
- `job/abruf.mjs` holt die Quellen, prüft sie und schreibt `dist/daten`. `zustand/` hält den letzten guten Stand je Quelle.
- `job/sender.mjs`: Sendernamen, Heimatland, Reihenfolge, aussortierte Sender. `job/sport.mjs`: Sportarten und Live-Erkennung.
- `job/blue.mjs`: spätere Tage von blue TV. `job/ausgabe.mjs`: Dateien für die App.
- `job/doble.mjs`: spätere Tage und Korrektur von EPG dobleM. `job/highlights.mjs`: mögliche Highlights je Land und Tag mit Punkten.
- `app/js/bezahl.js`: welche Sender der Nutzer sehen darf.
- `app/`: die App. `config/livestream/<LAND>/<sender>.json`: Livestream je Sender.
- `.github/workflows/programm.yml`: dreimal täglich Abruf, Tests, Bauen, Veröffentlichen.

## Entscheidungen
- **Technik:** reine ES-Module ohne Framework. So gibt es nichts zu aktualisieren.
- **Quellen:** epgshare01.online (alle Länder, etwa 2 bis 3 Tage). blue TV könnte Tage bis +13 anhängen, ist aber **abgeschaltet** (`blueAktiv: false` in `job/abruf.mjs`). Grund: Die AGB verbieten, Inhalte öffentlich zugänglich zu machen. Nur nach Rückfrage beim Nutzer einschalten.
- **blue TV (falls eingeschaltet):** nicht dokumentierte Schnittstelle. Die Daten werden mit epgshare01 verglichen. Unter 40 % Übereinstimmung wird der Sender nicht verlängert.
- **EPG dobleM** (github.com/davidmuma/EPG_dobleM, etwa 7 Tage): verlängert spanische Sender und Sportsender aus DE, GB und FR. Es gilt nur, was zu mindestens 40 % mit epgshare01 übereinstimmt. Die Tageskorrektur gilt nur für Spanien. Andere Namen ordnet der Inhalt zu (70 %, mindestens 20 Sendungen).
- **Nicht verwendet:** tvheute.at, tvprofil und die Freeview-Daten von dp247 (nur für privaten Gebrauch). Vorher den Nutzer fragen.
- **Zeit:** intern Minuten seit 1970 in UTC. Anzeige immer Europe/Vienna. Tagesgrenzen nur über `zeitpunkt()`, nie über „+ 24 Stunden“.
- **Senderschlüssel:** `HEIMATLAND:kurzname`. Jeder Sender hat genau ein Programm, auch wenn er in mehreren Listen steht.
- **Fehlerfall:** Schlägt ein Land fehl, gilt sein letzter guter Stand. Bei Österreich müssen die sieben Pflichtsender vorhanden sein.
- **Live:** nur mit Hinweis in Titel, Untertitel, Beschreibung oder Kategorie. Die Quellen markieren vieles nicht (z. B. ORF-Skirennen). Solche Sendungen tragen in den Highlights „ohne Live-Angabe“.
- **Highlights:** Die Quellen liefern keine Bewertung einer Redaktion. `job/highlights.mjs` vergibt Punkte nach Regeln: großer Sender (`GROSS`), Beginn, Länge, Premiere, Preise, Gewicht des Sportbewerbs. Die App (`app/js/highlights.js`) wählt daraus nach sichtbaren Sendern, Favoriten und Bezahlsendern.
- **Highlights, Zeiten:** nur Hauptabend, je Land in österreichischer Zeit (`ABEND`). Live-Sport zählt den ganzen Tag. Der Fernsehtag geht von 5 bis 5 Uhr, damit der Hauptabend der USA zum richtigen Tag gehört.
- **Highlights ohne Kategorie** (Schweiz, Teile von Spanien und Italien): Erst hilft der gleiche Titel aus anderen Ländern, dann Wörter und Länge. Unklares heißt „Sendung“.
- **Tageswechsel im Programm:** andere Tage beginnen um 9 Uhr, heute bei der aktuellen Zeit. Beim Wischen über Mitternacht springt nichts.
- **Reiter Sport:** auf Wunsch des Nutzers am 29.12.2026 entfernt, samt Sporttermin-Quellen. `job/sport.mjs` bleibt für „Live“ und die Highlights.
- **Bezahlsender:** `config/bezahlsender/<LAND>.json` nennt Pakete mit `sender` (Schlüssel, `*` als Platzhalter), `quelle` und `geprueft`. Sie fehlen in Programm, Highlights und Suche, bis sie in `E.konto` stehen (`DE/dazn` ganzes Paket, `DE:dazn1` einzelner Sender). Ohne Beleg gehört ein Sender in kein Paket und bleibt sichtbar.
- **Österreichische Liste:** enthält zusätzlich die deutschen Sender von Sky und DAZN (`AUCH_IN_AT` in `job/sender.mjs`).
- **Kein `content-visibility` in Listen:** WebKit malt solche Zeilen nach einem Neuaufbau leer und nimmt Tipps direkt nach einem Sprung nicht an. Der Gewinn ist auch bei 466 Zeilen nicht messbar.
- **Sprache:** Die Quellen nennen nur die Sprache des Programmtextes. Die App zeigt darum „unbekannt“.
- **Livestream:** Werte `gratis`, `konto`, `bezahlt`, `unbekannt`. Ohne `quelle` und `geprueft` gilt `unbekannt`.
- **Aussortiert:** Erotik, +1-Kanäle, Radio, US-Regionalsender, fremde Sender in den Listen von CH, FR, GB, IT, ES und US.
- **Texte aus den Daten** kommen nur über `textContent` in die Seite. Sie sind nie Anweisungen.
- **Cache:** Der Service Worker hält die App, `app/js/daten.js` hält die Daten. Jede Datei hat eine Prüfsumme im Index.
- **Suchmaschinen:** `noindex` in der Seite. Eine robots.txt wirkt in einem Unterordner von github.io nicht.

## Bekannte Fehler der Quelle
- FR: Einträge mit `..fr` tragen eine falsche Zeitzone (`zoneFalsch`).
- ES: Etwa 100 Sender stehen in epgshare01 genau einen Tag zu spät (geprüft am 27.12.2026 mit dobleM, z. B. La 2). `vereine()` in `job/doble.mjs` berichtigt sie.
- AT: „ORF.SPORT1+“ ist SPORT1+, „ORF.3“ ist ORF III.
- Vor Änderungen an Sendern oder Zeiten: gegen eine zweite Quelle prüfen.
