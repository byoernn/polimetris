# Polimetris

**Spielen:** https://byoernn.github.io/polimetris/

Ein Fallblock-Puzzle mit Polyominos der Größe 4 bis 8. Größe 4 ergibt die sieben Tetrominos.

- **Erzeugung:** Ab dem Monomino wird jede Form um ein Nachbarfeld erweitert. Duplikate werden über einen kanonischen Matrix-Hash erkannt: der kleinste Hash aller 4 Drehlagen bei „einseitig“, aller 8 Lagen bei „frei“.
- **Vergleich:** Ein Werkzeug zeigt, ob zwei Formen gleich, orientierungsgleich (gedreht) oder kongruent (auch gespiegelt) sind.
- **Pfadsuche:** Eine Breitensuche über (Lage, x, y), mit Wandsprüngen beim Drehen, findet alle erreichbaren Ablageorte. Sie treibt den Hinweis und den Autopiloten an.
- **Spielbarkeit:** Vor dem Start wird jeder Stein im leeren Feld geprüft (Startplatz, Breite, Höhe, alle Spalten, alle Drehlagen, Linien-Garantie).
- **Ein Regelwerk für alle Größen:** Nichts ist für eine Größe gesondert geregelt; deshalb gelten die Beweise für jede Größe.
- **Drehen nach dem Prinzip von Tetris:** Jeder Stein dreht sich in einer festen Box (wie im Super Rotation System), ohne zu wandern. Das Ausweichen an Wänden folgt einer Regel, die nur von der Boxgröße abhängt.
- **Fairer Beutel:** Hat ein Stein keinen Ablageort mehr, wird er gegen einen spielbaren getauscht.

Sprachen: Deutsch und Englisch. Die Sprache folgt dem Browser (Rückfall Deutsch) und lässt sich in den Einstellungen wählen.

Keine Werbung, keine Käufe, kein Tracking, keine externen Quellen.

## Dateien

| Datei | Zweck |
| --- | --- |
| `index.html` | Oberfläche (HTML, CSS, JS, Übersetzungstabelle `I18N`) |
| `engine.js` | Spiellogik ohne DOM: Erzeugung, Hashing, Züge, Pfadsuche, Vorberechnung |
| `data.js` | Vorberechnete Daten (von `tools/precompute.js` erzeugt): freie Formen n = 4–8 und Prüfergebnis der Standardfelder |
| `worker.js` | Prüft eigene Feldgrößen im Hintergrund, damit die Seite bedienbar bleibt |
| `tools/precompute.js` | Erzeugt `data.js` neu: `node tools/precompute.js` |
| `BEWEIS.md` | Mathematische Beweise und ihre Grenzen |
| `tests/run.js` | Tests gegen `engine.js` (OEIS, Redelmeier, Reihen-Garantie, Abgleich von `data.js`, Simulation) |
| `tests/ERGEBNIS.md` | Letztes Testergebnis |
| `manifest.json` | PWA-Manifest (Vollbild, Hochformat, Icons) |
| `sw.js` | Service Worker für den Offline-Betrieb |
| `icons/` | App-Icons 192/512, maskable, Apple-Touch, Favicon |
| `store/` | Katalogbilder: 5 Screenshots (1080 × 1920) und Cover (1920 × 1080) |
| `fonts/` | Inter und Chakra Petch (SIL Open Font License, siehe `OFL-*.txt`) |

## Tests

```sh
node tests/run.js          # vollständig (einige Minuten), schreibt tests/ERGEBNIS.md
node tests/run.js --quick  # etwa 20 Sekunden
```

## Bedienung auf dem Handy

„Spielen“ öffnet einen Vollbildmodus. Auf dem Feld: wischen verschiebt (etwa 150 px Daumenweg für die ganze Feldbreite), tippen dreht, schnell nach unten wischen lässt fallen, nach oben wischen hält. Darunter liegen Knöpfe für beide Daumen, oben ein Pause-Knopf. Die Zurück-Geste pausiert und verlässt den Vollbildmodus.

## Lokal starten

Der Service Worker braucht http(s), nicht `file://`:

```sh
python3 -m http.server 8000
# http://localhost:8000
```

## Neue Version ausliefern

Bei jeder Dateiänderung `VERSION` in `sw.js` hochzählen (z. B. `polimetris-v2`), sonst behalten installierte Clients die alten Dateien.

## Weitere Sprache hinzufügen

In `index.html` im Objekt `I18N` einen Block mit allen Schlüsseln aus `de` ergänzen (z. B. `fr:{…}`) und im Auswahlfeld `#lang` eine Option hinzufügen.

## Speicher

Alle Daten liegen in `localStorage` unter dem Präfix `polimetris.`:
`polimetris.lang`, `polimetris.settings`, `polimetris.best` (Bestwerte je Größe, Steinsatz und Feld) und `polimetris.progress` (Statistiken und Erfolge).

## Erfolge und TrueGames

Das Spiel hat 11 Erfolge, 5 Stufen (nach gelöschten Reihen) und 6 Statistiken. Spiele mit Autopilot zählen nicht.

Nach jedem Speichern schreibt es zusätzlich `localStorage['truegames.progress']` im Format v1 (`v`, `updatedAt`, `xp`, `level`, `levelTitle`, `achievements`, `stats`, alle Titel als `{de, en}`). Gesperrte Erfolge stehen mit `unlockedAt: null` in der Liste. Beim Freischalten ruft es `window.TrueGames?.event({type:'achievement', id})` auf; ohne TrueGames passiert dabei nichts. Das Spiel hängt nicht von TrueGames ab.

## Veröffentlichen mit GitHub Pages

Settings → Pages → Source: „Deploy from a branch“, Branch `main`, Ordner `/ (root)`. Alle Pfade sind relativ, deshalb läuft das Spiel auch unter `https://<user>.github.io/polimetris/` und später auf einer eigenen Subdomain.

## Vorberechnung im Programm

Alles, was nicht vom Spielverlauf abhängt, steht fest in `data.js`: die 529 freien Formen für n = 4–8 als Matrix-Hashes und das Ergebnis der Spielbarkeitsprüfung (Breitensuche für jeden Stein im leeren Feld) für das Standardfeld jeder Größe in beiden Modi. Ein Spielstart braucht deshalb für jede Größe nur noch wenige Millisekunden (vorher bis zu 3 s bei n = 8). Die Tests rechnen alles ohne `data.js` neu und vergleichen. Wer Engine-Regeln ändert, führt danach `node tools/precompute.js` aus, sonst schlagen die Tests fehl.

Im Spiel selbst rechnet nur noch die Pfadsuche für den fallenden Stein (Zielvorschau und Autopilot). Sie hängt von der aktuellen Belegung ab und lässt sich nicht vorberechnen, braucht aber bei jeder Größe nur etwa 1–3 ms pro Stein.

## Punkte

Wie in den offiziellen Tetris-Regeln bringt ein Stein selbst keine Punkte, nur die Art, wie er landet:

| Aktion | Punkte |
|---|---|
| Schneller Fall (pro Feld) | 1 |
| Sofort-Fall (pro Feld) | 2 |
| k Reihen auf einmal | 100 · k² · Level |
| Kombo (jeder weitere Stein in Folge, der Reihen abräumt) | 50 · Kombo · Level |

Der Kombo-Bonus entspricht den Tetris-Regeln: Der erste Abräumer startet die Kombo (0), jeder direkt folgende Stein, der wieder Reihen abräumt, erhöht sie um 1; ein Stein ohne Reihe setzt sie zurück. Tetris zahlt 100 / 300 / 500 / 800 für 1 bis 4 Reihen. Polimetris nimmt k², weil bei n bis 8 bis zu 8 Reihen auf einmal möglich sind und die Formel für alle Größen gleich bleiben soll. Volle Reihen leuchten kurz auf und zerfallen, ihr „XP-Staub“ fliegt zur Punkteanzeige, die beim Ankommen hochzählt. Mit „Bewegung reduzieren“ im System ist das Ausblenden kurz und ohne Partikel.

## Ton

Alle Klänge werden zur Laufzeit mit der Web Audio API erzeugt (keine Audiodateien, funktioniert offline): Verschieben, Drehen, Landen, Sofort-Fall, Halten, Abräumen (aufsteigende Tonfolge, eine Note pro Reihe, bei Kombo jeweils einen Ton höher), Staub an der Punkteanzeige, Levelaufstieg und Spielende. Schalter: 🔊 in der Leiste über dem Feld oder „Ton“ bei den Optionen, gespeichert in `polimetris.settings`. Beim Autopilot bleiben Bewegungsgeräusche stumm.
