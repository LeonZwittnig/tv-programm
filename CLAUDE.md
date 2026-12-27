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
- `job/doble.mjs`: spätere Tage und Korrektur von EPG dobleM. `job/termine.mjs`: Sporttermine ohne Sender. `job/termine-wiki.mjs`: welche Wikipedia-Seiten und wie sie zu lesen sind. `job/wikitext.mjs`: Tabellen und Spielkästen.
- `app/js/bezahl.js`: welche Sender der Nutzer sehen darf.
- `app/`: die App. `config/livestream/<LAND>/<sender>.json`: Livestream je Sender.
- `.github/workflows/programm.yml`: dreimal täglich Abruf, Tests, Bauen, Veröffentlichen.

## Entscheidungen
- **Technik:** reine ES-Module ohne Framework. So gibt es nichts zu aktualisieren.
- **Quellen:** epgshare01.online (alle Länder, etwa 2 bis 3 Tage). blue TV könnte Tage bis +13 anhängen, ist aber **abgeschaltet** (`blueAktiv: false` in `job/abruf.mjs`). Grund: Die AGB verbieten, Inhalte öffentlich zugänglich zu machen. Nur nach Rückfrage beim Nutzer einschalten.
- **blue TV (falls eingeschaltet):** nicht dokumentierte Schnittstelle. Die Daten werden mit epgshare01 verglichen. Unter 40 % Übereinstimmung wird der Sender nicht verlängert.
- **EPG dobleM** (github.com/davidmuma/EPG_dobleM, etwa 7 Tage): verlängert spanische Sender und Sportsender aus DE, GB und FR. Es gilt nur, was zu mindestens 40 % mit epgshare01 übereinstimmt. Die Tageskorrektur gilt nur für Spanien. Andere Namen ordnet der Inhalt zu (70 %, mindestens 20 Sendungen).
- **Sporttermine:** openfootball (CC0), sportstimes/f1 (MIT), US-Spielpläne von epgshare01, englische Wikipedia (CC BY-SA 4.0, Nennung in den Einstellungen ist Pflicht). Bis zu 370 Tage. Termine nennen nie einen Sender. Ohne Uhrzeit in der Quelle steht „offen“. Jede Quelle hat ihren eigenen Stand in `zustand/termine-*.json.gz`. Bricht eine Quelle um mehr als 60 % ein, gilt der alte Stand.
- **Wikipedia:** eine Sammelabfrage für alle Seiten, höchstens alle 20 Stunden. Bei HTTP 429 wartet der Abruf wie verlangt. Neue Seite: Eintrag in `SEITEN`.
- **Kalender im Sport:** Strich = Termin, Sender offen. Bei weniger als 70 % der Sender mit Daten sind die Termine von Anfang an offen.
- **Nicht verwendet:** tvheute.at, tvprofil und die Freeview-Daten von dp247 (nur für privaten Gebrauch). Vorher den Nutzer fragen.
- **Zeit:** intern Minuten seit 1970 in UTC. Anzeige immer Europe/Vienna. Tagesgrenzen nur über `zeitpunkt()`, nie über „+ 24 Stunden“.
- **Senderschlüssel:** `HEIMATLAND:kurzname`. Jeder Sender hat genau ein Programm, auch wenn er in mehreren Listen steht.
- **Fehlerfall:** Schlägt ein Land fehl, gilt sein letzter guter Stand. Bei Österreich müssen die sieben Pflichtsender vorhanden sein.
- **Live:** nur mit Hinweis in Titel, Untertitel, Beschreibung oder Kategorie. Die Quellen markieren vieles nicht (z. B. ORF-Skirennen).
- **Sportarten:** `sportwahl` (gewählt), `sportfav` (Favoriten), `sportaus` (ausgeblendet, geht vor). Ein neuer Favorit wird gleich gewählt. Neue Sportarten sind sichtbar, aber nicht gewählt.
- **Bezahlsender:** `config/bezahlsender/<LAND>.json` nennt Pakete mit `sender` (Schlüssel, `*` als Platzhalter), `quelle` und `geprueft`. Sie fehlen in Programm, Sport und Suche, bis sie in `E.konto` stehen (`DE/dazn` ganzes Paket, `DE:dazn1` einzelner Sender). Ohne Beleg gehört ein Sender in kein Paket und bleibt sichtbar.
- **Österreichische Liste:** enthält zusätzlich die deutschen Sender von Sky und DAZN (`AUCH_IN_AT` in `job/sender.mjs`).
- **Reiter Sport:** zeigt zuerst das Land aus den Einstellungen (nur sichtbare Sender). „Andere Länder“ ist zugeklappt. Ein voller Punkt im Kalender heißt live im eigenen Land, ein Ring live nur in anderen Ländern.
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
