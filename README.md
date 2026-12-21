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
| `BEWEIS.md` | Mathematische Beweise und ihre Grenzen |
| `tests/run.js` | Tests gegen `engine.js` (OEIS, Redelmeier, Reihen-Garantie, Simulation) |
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
