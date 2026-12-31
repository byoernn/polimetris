# Polimetris – Architektur

Stand: 25.12.2026 · Status: abgenommen · Gliederung: arc42 · Schreibregeln: [schreibregeln.md](schreibregeln.md)

Dieses Dokument beschreibt Aufbau und Technik von Polimetris. Regeln und Bedienung beschreibt [spiel.md](spiel.md). Die mathematischen Grundlagen beweist [BEWEIS.md](../BEWEIS.md).

## 1. Einführung und Ziele

### Aufgabe

Polimetris ist ein Fallblock-Puzzle im Browser. Die Steine sind Polyominos der Größe 4 bis 8. Das Spiel erzeugt alle Steine einer Größe selbst. Es erkennt gleiche Formen über einen kanonischen Matrix-Hash. Eine Pfadsuche findet alle erreichbaren Ablageorte. Eine Vorberechnung prüft vor jeder Partie, ob das Feld spielbar ist.

### Qualitätsziele

| Priorität | Ziel | Bedeutung |
| --- | --- | --- |
| 1 | Korrektheit | Erzeugung, Vergleich, Drehen und Vorberechnung sind bewiesen. Tests prüfen jede Aussage gegen den echten Code. |
| 2 | Ein Regelwerk | Alle Größen folgen denselben Regeln. Sonderregeln für einzelne Größen darf es nicht geben. |
| 3 | Privatsphäre und Offline | Das Spiel lädt nichts von fremden Servern, sendet ohne eingeschaltete Diagnose keine Daten und läuft nach dem ersten Laden offline. |
| 4 | Reaktionszeit | Ein Spielstart dauert bei jeder Größe höchstens 150 ms. Die Pfadsuche braucht höchstens 3 ms pro Stein. |
| 5 | Bedienbarkeit auf dem Handy | Eine Hand reicht. Ein Daumenweg von etwa 150 px schiebt einen Stein über die ganze Feldbreite. |

### Beteiligte

| Wer | Erwartung |
| --- | --- |
| Inhaber (byoernn) | Entscheidet über Regeln, Veröffentlichung und Freigaben. |
| Spielende | Spielen ohne Anmeldung, ohne Werbung, auf Handy und Desktop. |
| TrueGames-App | Listet Polimetris im Katalog und liest den Fortschritt, wenn vorhanden. |

## 2. Randbedingungen

- Das Spiel besteht nur aus statischen Dateien. Es gibt keinen Server, keinen Build-Schritt und kein Framework.
- Auslieferung als Static Assets eines Cloudflare Workers unter `polimetris.byoernn.workers.dev`. Der TrueGames-Katalog verlangt eine eigene Origin je Spiel.
- Alle Pfade sind relativ. So läuft das Spiel unter jedem Unterpfad und jeder Domain.
- Alle Schriften, Icons und Daten liegen im Repo. Externe Quellen darf es nicht geben.
- Alle Schlüssel in `localStorage` beginnen mit `polimetris.`. Einzige Ausnahme ist `truegames.progress`.
- TrueGames-Vorgaben: keine Werbung, keine Käufe, kein Tracking, keine Demo-Sperren. Altersfreigabe: USK 0.
- Sprachen: Deutsch und Englisch, Rückfall Deutsch.
- Das Spiel darf nicht von TrueGames abhängen.

## 3. Kontextabgrenzung

| Nachbar | Schnittstelle | Richtung |
| --- | --- | --- |
| Browser | HTML, Canvas 2D, Web Audio API, Web Worker, Service Worker, `localStorage`, Fullscreen API, Vibration API | Spiel nutzt |
| Cloudflare Worker `polimetris` | liefert dieselben Dateien als Static Assets unter eigener Origin; `cloudflare/index-route.js` liefert `index.html` für `/` | Spiel wird geladen |
| TrueGames-App | liest `localStorage['truegames.progress']` (Format v1); Spiel ruft `window.TrueGames?.event({type:'achievement', id})` auf | Spiel schreibt, App liest |
| TrueGames-App, Diagnose | Bei laufender Diagnose gibt das Spiel seine Einträge mit `window.TrueGames.postMessage` an die App (Diagnose-Standard von `truegames-core`, ab App 0.5.0) | Spiel schreibt, App sendet auf Wunsch der Person |
| Claude-Artefakt | `window.claude.hot.snapshot` sichert Einstellungen und Partie bei einem Neuladen | optional |

Nicht Teil des Systems: Anmeldung, Online-Partien, Bestenlisten über Geräte hinweg, Analyse-Dienste. Der Worker liefert Dateien aus und leitet `POST /api/v1/diag` per Service Binding `DIAG` an den Collector `truegames-diag` weiter.

## 4. Lösungsstrategie

- **Erzeugung durch Anwachsen:** Jede Form der Größe n + 1 entsteht aus einer Form der Größe n plus einer Nachbarzelle. Der kanonische Matrix-Hash entfernt Duplikate.
- **Hash als Identität:** Zwei Formen sind gleich, wenn ihre kanonischen Hashes gleich sind. Die Gruppe C₄ ergibt den Steinsatz „einseitig“, die Gruppe D₄ den Steinsatz „frei“.
- **Drehbox nach dem Prinzip des Super Rotation System (SRS):** Jeder Stein dreht in einer festen k × k-Box. Ausweichschritte hängen nur von k und der Richtung ab.
- **Breitensuche über Zustände:** Die Pfadsuche erkundet alle Zustände (Lage, x, y). Sie liefert Ablageorte und den kürzesten Weg.
- **Vorberechnen statt Rechnen beim Start:** `tools/precompute.js` schreibt Formen und Prüfergebnisse der Standardfelder nach `data.js`. Andere Felder prüft `worker.js` im Hintergrund.
- **Beweis und Test gekoppelt:** Jeder Satz in `BEWEIS.md` hat Prüfungen in `tests/run.js`. Die Tests rechnen ohne `data.js` und vergleichen.
- **Effekte ohne Dateien:** Animation auf Canvas, Klänge per Web Audio API. Das hält das Spiel klein und offline-fähig.

## 5. Bausteinsicht

| Baustein | Datei | Aufgabe |
| --- | --- | --- |
| Engine | `engine.js` | Spiellogik ohne DOM: Geometrie, Matrix-Hash, Erzeugung, Steinsatz, Züge, Drehbox, Pfadsuche, Bewertung, Vorberechnung. Läuft im Browser, im Worker und in Node. |
| Vorberechnete Daten | `data.js` | Freie Formen n = 4 bis 8 als Matrix-Hashes und Prüfergebnisse der Standardfelder, 21 KB. Erzeugt von `tools/precompute.js`. |
| Designs | `styles.js` | Zeichnet Steine, Schacht und Hintergrund je Design; `shape()` bildet den Umriss einer Form, `shards()` die Bruchstücke beim Abräumen. Exportiert `PolyStyles`. |
| Prüf-Worker | `worker.js` | Führt die Vorberechnung für eigene Feldgrößen aus und meldet den Fortschritt. |
| Seite | `index.html` | HTML und CSS, ohne Skript im HTML. |
| Oberfläche | `game.js` | Partie, Zeichnen, Ton, Eingabe, Ansichten, siehe Tabelle unten. |
| Sprachkataloge | `i18n/de.json`, `i18n/en.json` | Alle Texte für Spielende, auch Erfolge, Stufen und Statistiken. Je Sprache dieselben Schlüssel. |
| Service Worker | `sw.js` | Prüft alle Dateien einer Version mit ihrem Fingerabdruck, hält sie im Cache und liefert immer zuerst aus dem Cache, auch die Seite selbst. |
| Manifest | `manifest.json` | Name, Icons, Vollbild, Hochformat, Store-Screenshots. |
| Vorberechner | `tools/precompute.js` | Schreibt `data.js` neu. |
| Fingerabdrücke | `tools/sw-hashes.mjs` | Schreibt und prüft die Fingerabdrücke in `sw.js` und vergleicht sie mit der Live-Adresse. Unveränderte Kopie aus `truegames-core` 0.11.0. |
| Testsuite | `tests/run.js` | Prüft Engine und `data.js`, schreibt `tests/ERGEBNIS.md`. |
| Browsertests | `tests/browser.js` | Prüft Oberfläche, Sprachen, Pause, Spielende, gesicherte Partie, Handy, Offline-Start und Diagnose mit Playwright. |
| Module aus dem Kern | `vendor/truegames-core/` | Unveränderte Kopie von `createDiag()`, `redact()`, `saveFile()`, `openFile()` und `createNavigation()` aus `truegames-core` 0.14.0. Siehe `vendor/truegames-core/README.md`. |
| Medien | `icons/`, `fonts/`, `store/` | App-Icons, Schriften (OFL), Katalogbilder. `tools/media.js` erzeugt Icons und Katalogbilder aus dem Spiel. |

### Teile von `game.js`

| Teil | Aufgabe |
| --- | --- |
| `I18N`, `t(key, params)` | lädt die Sprachkataloge und setzt Texte ein |
| Spielschleife `loop`, `frame` | `loop` fängt Fehler ab und pausiert nach 30 Fehlern in Folge; `frame`: Fallen, Landeverzögerung, Autopilot, Abräum-Phase |
| `lock`, `clearDone` | Stein ablegen, Punkte und Kombo zählen, Reihen entfernen |
| `setStyle`, `world`, `layers`, `sprite` | Design wechseln; Hintergrund, Schacht, Stapel und Steine fertig gezeichnet vorhalten |
| `draw` | Feld, Geist, Hinweis-Pfad und Abräum-Animation zeichnen |
| `fx` | Funken, Schriftzug und XP-Staub; Staub auf eigener Ebene `#fxc` über der ganzen Seite |
| `snd` | Klänge per Web Audio API |
| Gesten und Tasten | Touch auf `#well`, Tastatur über `KEYS`; `press`, `release`: gehaltene Tasten mit einem Timer je Finger oder Taste |
| `settle` | Landeverzögerung zurücksetzen und Züge mit Bodenkontakt zählen |
| `fit` | Zellgröße; Platz für gehaltenen Stein und Vorschau im Vollbild |
| `saveGame`, `savedGame`, `loadGame` | Partie sichern, prüfen und fortsetzen |
| `setView`, `route` | Ansichten Startseite, Partie, Erfolge, Labor; `body[data-view]` blendet Teile mit `data-v` ein |
| `enterDay`, `leaveDay`, `dayEnd` | Tagespartie öffnen, verlassen, werten; `base` merkt sich so lange die eigene Auswahl |
| `sprAt`, `pileDraw`, `layers` | Vorrat gezeichneter Formen; der Stapel zeichnet nur den neuen Stein nach |
| `drawShards` | Bruchstücke, nach Farbe und Deckkraft gebündelt |
| `startNav`, `navi` | Navigation aus dem Kern: Startseite → Ansicht oder Partie; „Zurück“ nimmt das oberste weg |
| `holdBack` | fängt „Zurück“ in der Partie ab: laufende Partie pausieren, sonst zur Startseite |
| `saveOut`, `saveIn` | Spielstand als Datei sichern und laden |
| `demo` | fallende Steine im Kopf der Startseite |
| Fortschritt | Erfolge, Stufen, Sterne, Statistiken, `truegames.progress` |
| Diagnose | `diag`, `diagStart`, `diagStop`, `diagUi`, `dlog`, `dmetric`: Schalter, Band, Messwerte |
| Katalog, Vergleich, Vorberechnungs-Anzeige | weitere Bereiche der Seite |

### Schnittstelle von `engine.js`

`engine.js` exportiert `PolyEngine` (Browser, Worker) beziehungsweise `module.exports` (Node). Wichtige Funktionen:

| Funktion | Aufgabe |
| --- | --- |
| `gen(n)` | alle freien n-Polyominos |
| `hash(cells)`, `fromHash(h)`, `canon(cells, free)` | Matrix-Hash, Rückweg, kanonischer Schlüssel |
| `build(n, mode)` | Steinsatz mit Drehlagen, Box und Farben |
| `turn`, `fits`, `grounded`, `spawnAt` | Züge und Regeln |
| `search(E, s)`, `plan(G, s)` | Pfadsuche und bester Ablageort |
| `analyze(n, W, H, mode, onProgress)` | Vorberechnung; nutzt `data.js`, wenn vorhanden |
| `useData(d)` | `data.js` an- oder abschalten (Tests) |

## 6. Laufzeitsicht

### Spielstart

1. Die Seite lädt `data.js`, dann `engine.js`, dann `game.js`.
2. Das Skript lädt `i18n/de.json` und `i18n/en.json`. Wenn das nicht gelingt, zeigt die Überlagerung den Fehler, und das Spiel startet nicht.
3. `setup()` zeigt „Rechne …“ und baut mit `build(n, mode)` den Steinsatz aus den Hashes in `data.js`.
4. `precheck()` sucht das Prüfergebnis in `data.js`.
5. Wenn das Feld ein Standardfeld ist, liegt das Ergebnis sofort vor.
6. Wenn das Feld kein Standardfeld ist, rechnet `worker.js`. Das Ergebnis des letzten eigenen Felds bleibt gespeichert. Die Überlagerung zeigt den Fortschritt in Prozent.
7. Wenn der Worker nicht startet, rechnet die Seite selbst.
8. Wenn das Feld spielbar ist, erstellt das Spiel eine neue Partie. Sonst bleibt die gesicherte Partie unberührt. Wenn eine gesicherte Partie passt, lädt es diese.
9. Die Startseite zeigt „Bereit“, „Partie gesichert“ oder „Nicht spielbar“.

Ein neuer Aufruf von `setup()` verwirft das Ergebnis eines älteren Aufrufs über eine laufende Nummer.

### Prüfungen der Vorberechnung

Für jeden Stein startet eine Breitensuche im leeren Feld. Das Feld ist spielbar, wenn alle Prüfungen bestehen:

| Nr. | Prüfung |
| --- | --- |
| c1 | Jeder Stein hat Platz am Startort. |
| c2 | Breite ≥ größte Ausdehnung eines Steins. |
| c3 | Höhe ≥ 2 · größte Ausdehnung + 2. |
| c4 | Jeder Stein erreicht jede Spalte. |
| c5 | Jeder Stein kann in jeder seiner Drehlagen landen. |
| c6 | Jeder gerade Stein des Steinsatzes erreicht senkrecht jede Spalte (Reihen-Garantie, Satz 4). |

### Stein ablegen

1. Wenn der Stein 500 ms aufliegt oder der Sofort-Fall ihn absetzt, schreibt `lock()` ihn ins Feld.
2. `lock()` sucht volle Reihen.
3. Wenn keine Reihe voll ist, setzt `lock()` die Kombo zurück, spielt den Landeklang und holt den nächsten Stein.
4. Wenn Reihen voll sind, zählt `lock()` Punkte und Kombo sofort, setzt `G.clr` und startet Funken, Schriftzug, XP-Staub, Klang und Vibration.
5. Die Spielschleife zählt die Zeit der Abräum-Phase. Eingaben sind in dieser Zeit gesperrt.
6. Nach 460 ms entfernt `clearDone()` die Reihen und holt den nächsten Stein.

Die angezeigte Punktzahl ist `G.score` minus die Punkte des Staubs, der noch fliegt.

### Neue Version

1. Der Inhaber pusht nach `main`. Workers Builds liefert die neuen Dateien aus.
2. Der Browser lädt `sw.js` neu, beim Öffnen und höchstens einmal pro Stunde bei der Rückkehr zum Spiel.
3. Weil `VERSION` neu ist, lädt der neue Service Worker alle Dateien am HTTP-Cache vorbei. Er vergleicht jede Datei mit ihrem Fingerabdruck in `HASHES` und versucht es bis zu dreimal. Wenn alle passen, legt er sie in einen neuen Cache und wartet. Wenn eine nicht passt, bleibt die alte Version aktiv. Der Browser versucht es bei der nächsten Suche erneut.
4. Die Startseite zeigt „Neue Version verfügbar“.
5. Wenn die Person „Aktualisieren“ tippt oder alle Fenster des Spiels schließt, übernimmt der neue Service Worker. Er löscht alte `polimetris-`-Caches.

Bis dahin läuft die alte Version vollständig weiter. Eine Partie bleibt gesichert.

### Tag und Release

`.github/workflows/release.yml` läuft nach jedem Push auf `main`, der `version.txt` ändert. Die Action führt `tests/betrieb.js` aus und legt dann Tag `vX.Y.Z` und GitHub-Release mit dem Abschnitt aus `CHANGELOG.md` an. Den Deploy macht weiter Workers Builds.

### Spielstand als Datei

Die Datei ist JSON: `{ app: 'polimetris', v: 1, version, date, data }`. `data` enthält die Einträge `progress`, `best`, `settings`, `lang`, `game` und `daily` aus dem Speicher (Schlüssel ohne `polimetris.`). Beim Laden prüft `saveIn` Kennung, Formatversion und Größe, ersetzt die Einträge und lädt die Seite neu. Der Start prüft jeden Wert wie sonst auch. Wenn sich das Format ändert, zähle `SAVE_V` hoch und lies alte Dateien weiter.

## 7. Verteilungssicht

| Ort | Inhalt |
| --- | --- |
| GitHub `byoernn/polimetris`, Branch `main` | Quelltext, Doku, Tests |
| Cloudflare Worker `https://polimetris.byoernn.workers.dev/` | ausgelieferte Seite unter eigener Origin; Konfiguration in `wrangler.toml`, ausgeschlossene Dateien in `.assetsignore` |
| Gerät der spielenden Person | Cache des Service Workers, `localStorage` |
| Claude-Artefakt | Kopie von `index.html`, `game.js`, `engine.js`, `data.js`, `worker.js`, `sw.js`, `i18n/`, `vendor/` und Medien zur Vorschau |

Cloudflare installiert den Worker mit Workers Builds: Jeder Push auf `main` startet `npx wrangler deploy` auf den Rechnern von Cloudflare. Der Build nutzt das Build-Token der TrueGames-Spiele. Der Collector `truegames-diag` führt `polimetris` in `SERVICES` (truegames-core 0.7.5).

Der Worker nutzt `html_handling = "none"`. So liefert er `index.html` ohne Weiterleitung aus, und der Service Worker startet offline. `.assetsignore` schließt Doku, Tests, Werkzeuge und `*.md` von der Auslieferung aus.

## 8. Querschnittliche Konzepte

### Speicher

| Schlüssel | Inhalt |
| --- | --- |
| `polimetris.lang` | gewählte Sprache |
| `polimetris.settings` | Größe, Steinsatz, Feld (auch schmal), Optionen Hinweis (`hintBy`: selbst gewählt), fairer Beutel, Ton, Design |
| `polimetris.best` | Bestwert je Schlüssel `n-steinsatz-BxH`, zum Beispiel `5-einseitig-12x24`, bei der Mischung `4+5-einseitig-12x24` |
| `polimetris.game` | gesicherte eigene Partie, Format v1, höchstens eine |
| `polimetris.daily` | offene Tagespartie, gleiches Format mit Datum `day` und Stand des Zufalls `rs` |
| `polimetris.check` | Ergebnis der Vorberechnung für das letzte eigene Feld |
| `polimetris.progress` | Statistiken, Erfolge, gespielte Größen, meiste Reihen je Größenmenge (`goal`), Tagespartie (`day`: letzter Tag, Serie, längste Serie, bestes Ergebnis) |
| `truegames.diag.v1` | Puffer der laufenden Diagnose, höchstens 400 KB, vom Diagnose-Modul verwaltet |
| `truegames.progress` | Fortschrittsdatei v1 für TrueGames: `v`, `updatedAt`, `xp`, `level`, `levelTitle`, `achievements`, `stats`; alle Titel als `{de, en}` |

### Partie sichern

`saveGame()` schreibt die Partie nach jedem Stein, nach „Halten“, bei Pause und bei `pagehide`. `end()` löscht sie. Nur eine gestartete Partie überschreibt den Speicherplatz.

- Gesichert sind Feld, Steinnummer je Zelle (`I`, fehlt bei Ständen vor 1.20.0), fallender Stein, gehaltener Stein, Vorschau, Beutel, Punkte, Reihen, Level, Kombo und Zähler. Dazu kommt, ob Hinweis oder Autopilot liefen.
- In der Abräum-Phase sichert das Spiel die vollen Reihen. Nach dem Laden beginnt die Phase von vorn.
- `sig` ist eine Prüfsumme über den Steinsatz. Wenn sich die Reihenfolge der Steine in `engine.js` ändert, passt sie nicht mehr.
- Zwei Fenster teilen sich den Speicher. `SEEN` hält den Text der Partie, den dieses Fenster zuletzt gelesen oder geschrieben hat. Hat ein anderes Fenster geschrieben (`foreign`), schreibt `saveGame` nicht. Das Spiel lädt neu und bietet die neuere Partie an. Hat das andere Fenster die Partie gelöscht, geht es hier weiter.
- `savedGame()` prüft Version, Größe, Steinsatz, Feld, `sig` und alle Werte. Wenn etwas nicht passt, startet das Spiel mit „Bereit“.

### Datenschutz

Das Spiel nutzt keine Cookies und keine fremden Server. Alle Daten bleiben auf dem Gerät. Die einzige Ausnahme ist die eingeschaltete Diagnose:

- Unter `*.workers.dev` sendet das Spiel die Einträge selbst, siehe Abschnitt „Diagnose“.
- In der TrueGames-App gehen die Einträge auch an die App. Die App sendet sie, wenn die Person dort „An Diagnose senden“ tippt.

Der Worker gibt dem Collector einen täglich wechselnden Hash der IP-Adresse für die Ratenbegrenzung. Die IP-Adresse selbst gibt er nicht weiter. Den Text für Spielende enthält der Schlüssel `privacy` in den Sprachkatalogen.

### Diagnose

Polimetris folgt dem Diagnose-Standard von `truegames-core` (`docs/diagnose.md`). Das Datenmodell ist OpenTelemetry, das Format OTLP/HTTP-JSON mit LogRecords.

- Die Diagnose ist standardmäßig aus. Die Person schaltet sie mit der Option „Diagnose“ ein, oder mit `?diag=1` in der Adresse und einer Rückfrage.
- Solange sie läuft, zeigt das Spiel oben das Band „Diagnose aktiv · Lauf-ID“ mit „Datei speichern“ und „Beenden“. Die Lauf-ID wird nie abgeschnitten.
- Nach 24 Stunden schaltet sich die Diagnose selbst aus. Nach einem Neuladen läuft sie mit derselben Lauf-ID weiter.
- Wenn das Spiel unter `*.workers.dev` läuft, sendet `createDiag()` bei laufender Diagnose alle 10 s an `/api/v1/diag`. Unter anderen Adressen läuft es mit `endpoint: null` und sendet nichts selbst.
- „Datei speichern“ lädt die Datei `truegames-diag-polimetris-<Lauf-ID>.json` herunter. In der TrueGames-App ab Version 2 geht die Datei mit `saveFile()` an die App. In App-Version 1 gehen die Einträge als `diag` an `window.TrueGames`, dort gibt das Modul neue Einträge auch alle 10 s an die App.

Resource: `service.name` = `polimetris`, `service.version` = `APP_VERSION` aus `game.js`, `truegames.run`, `truegames.core.version`, `browser.language`.

| Eintrag | Inhalt |
| --- | --- |
| `diag.start` | Start, Browsertyp |
| `js.error`, `js.rejection`, `console.error`, `console.warn` | Fehler und Warnungen, vom Modul erfasst und geschwärzt |
| Messwert `page.load`, `page.ttfb` | Ladezeiten der Seite |
| `game.config`, `game.setup` | Größe, Steinsatz, Feld, Ergebnis der Vorberechnung |
| Messwert `game.setup` | Zeit für Steinsatz und Vorberechnung in ms |
| Messwert `game.precheck` | Rechenzeit der Vorberechnung in ms, nur bei eigenen Feldern |
| Messwert `ai.think`, `ai.think.max` | mittlere und längste Zeit der Pfadsuche pro Stein in ms, am Ende einer Partie |
| `game.over` | Größe, Steinsatz |

Punkte, Anzahl der Steine, Bestwerte und Erfolge kommen nicht in die Diagnose. Den Eintrag `loop.error` schreibt das Spiel höchstens 5 Mal, wenn ein Bild einen Fehler auslöst.

### Sicherheit

- Die Content-Security-Policy erlaubt nur eigene Skripte aus Dateien und keine fremden Server. Sie steht als Meta-Element in `index.html`.
- `_headers` setzt sie auch als HTTP-Header, dazu `frame-ancestors 'none'`, `nosniff` und `no-referrer`. Darum lässt sich das Spiel nicht in fremde Seiten einbetten.
- Für `/` setzt `cloudflare/index-route.js` dieselben Werte. `tests/betrieb.js` vergleicht beide.

### Sprachen

Alle Texte für Spielende stehen in `i18n/de.json` und `i18n/en.json`. Im Code stehen keine Texte für Spielende. Die Schlüssel `ach_*`, `tier_*` und `stat_*` enthalten Erfolge, Stufen und Statistiken. `locale` und `dateLocale` legen das Zahlen- und Datumsformat fest.

Das Spiel lädt beim Start alle Kataloge aus `LANGS`. `truegames.progress` braucht die Titel in allen Sprachen. `t(key, params)` ersetzt Platzhalter wie `{n}`. Wenn ein Schlüssel fehlt, nimmt `t` den deutschen Text. Elemente mit `data-i` bekommen ihren Text beim Sprachwechsel. Das Attribut `lang` von `<html>` folgt der Sprache.

So fügst du eine Sprache hinzu:

1. Kopiere `i18n/de.json` nach `i18n/<code>.json`, zum Beispiel `i18n/fr.json`.
2. Übersetze alle Werte. Ändere die Schlüssel nicht.
3. Ergänze den Code in `LANGS` in `game.js`.
4. Ergänze im Auswahlfeld `#lang` eine Option.
5. Ergänze die Datei in `FILES` in `sw.js` und zähle die Version hoch.
6. Führe `node tools/sw-hashes.mjs` aus.

### Barrierefreiheit und Bewegung

- Wenn das System „Bewegung reduzieren“ meldet, ist die Abräum-Animation kurz und ohne Partikel. Die Startseite steht dann still.
- Pause und Ergebnis meldet das Element `#say` an Vorleseprogramme. Die Spielknöpfe reagieren auch auf Enter.
- Knöpfe ohne Text haben `aria-label`. Die Effekt-Ebene `#fxc` hat `aria-hidden`.

### Fehlerbehandlung

- Wenn der Worker fehlt oder abbricht, rechnet die Seite die Vorberechnung selbst.
- Wenn `localStorage` fehlt oder voll ist, läuft das Spiel ohne Speichern weiter.
- Wenn die Sprachkataloge nach 15 s nicht da sind, zeigt die Startseite den Fehler und einen Knopf zum Neuladen.
- Wenn die Web Audio API fehlt, bleibt das Spiel stumm.

### Zufall

Eigene Partien nutzen `Math.random()`. Die Tagespartie nutzt mulberry32 mit einem Startwert aus dem Datum (`daySeed`). So entsteht dieselbe Folge auf jedem Gerät ohne Server. Die Tests nutzen den Generator mulberry32 mit festen Startwerten. So ist jeder Testlauf gleich.

## 9. Architekturentscheidungen

| Datum | Entscheidung | Begründung | Verworfen |
| --- | --- | --- | --- |
| 21.12.2026 | Statische Seite ohne Build | einfach zu hosten, offline-fähig, keine Abhängigkeiten | Framework mit Build-Schritt |
| 21.12.2026 | Größen 4 bis 8 | Größen 1 bis 3 haben keine spielerische Tiefe | Größen ab 1 |
| 21.12.2026 | Drehbox nach SRS | Stein wandert beim Drehen nicht | Drehen um den Schwerpunkt mit Abrunden (Stein wanderte nach links) |
| 21.12.2026 | Ein Regelwerk für alle Größen | nur so gelten die Beweise für jede Größe | Gewichtung im Beutel für Größe 6 bis 8; eigene Ausweichtabellen je Stein |
| 21.12.2026 | Vorberechnung in `data.js`, Worker für eigene Felder | Spielstart bei n = 8 von 3,2 s auf 0,12 s | alles beim Start rechnen |
| 21.12.2026 | Abräum-Phase 460 ms mit Haltephase 120 ms | volle Reihe ist sichtbar, Spiel bleibt flüssig | sofort entfernen; 760 ms (zu lang) |
| 21.12.2026 | Punkte für Reihen 100 · k² · Level, Kombo nach Tetris | eine Formel für bis zu 8 Reihen | Tetris-Tabelle 100/300/500/800 (endet bei 4 Reihen) |
| 21.12.2026 | Klänge per Web Audio API | keine Dateien, offline | Audiodateien |
| 22.12.2026 | Doku nach arc42 und TrueGames-Schreibregeln | gemeinsamer Standard aller TrueGames-Repos | freie README |
| 22.12.2026 | Texte in `i18n/de.json` und `i18n/en.json`, Kommentare auf Deutsch | TrueGames-Schreibregeln, Abschnitt 5 | Tabelle `I18N` im Code |
| 22.12.2026 | Eigene Origin als Cloudflare Worker mit Static Assets (PR #1) | TrueGames-Katalog verlangt eigene Origin je Spiel; GitHub Pages teilt den Speicher mit anderen Spielen | nur GitHub Pages |
| 22.12.2026 | Diagnose mit Datei-Export und Weg über die TrueGames-App, Modul als Kopie im Repo | keine fremden Server im Browser | Modul von fremdem Server laden |
| 22.12.2026 | Route `/api/v1/diag` im Worker, Versand alle 10 s nur unter `*.workers.dev` | eigener Worker vorhanden; GitHub Pages hat keine Route | Versand auch von GitHub Pages (Collector nimmt keine Browser-Origins an) |
| 23.12.2026 | Genau eine gesicherte Partie in `localStorage` | einfach und klein; Neuladen verliert nichts | eine Partie je Größe |
| 24.12.2026 | Startseite, Erfolge und Labor als Ansichten in `index.html` | Einstieg ohne Lehrtext, gemeinsamer Code ohne Build-Schritt | eigene HTML-Datei für das Labor |
| 24.12.2026 | Schmales Feld n + 1 als Wahl für alle Größen | mehr volle Reihen bei Größe 6 bis 8 ohne Sonderregel | Eingriff in den Beutel, eigene Regeln für große Steine |
| 24.12.2026 | Seite zuerst aus dem Cache, Wechsel auf Wunsch der Person | Start bei hängendem Netz; Seite und Skripte passen immer zusammen | Seite zuerst aus dem Netz |
| 25.12.2026 | 3 wählbare Designs, Standard Glas | eigenes Aussehen; der bisherige Look bleibt als „Klassisch“ | nur ein neues Design; Keramik; Glas mit Bleiruten |
| 25.12.2026 | Rätsel mit Polyominos als eigenes Spiel „Polimetris Puzzles“ | andere Spielidee, eigene mathematische Grundlage | Tagesaufgabe in Polimetris |
| 25.12.2026 | Mischung 4+5 als Bereich `lo` bis `n` in der Engine, Feld nach der größten Größe | Beweise gelten für jede Größenmenge, keine Sonderregel | eigenes Feld oder eigener Beutel für die Mischung |
| 25.12.2026 | Tagespartie mit 50 Steinen, Startwert aus dem Datum, Größe je Wochentag | Ziel für jeden Tag ohne Server und ohne neue Regeln | Bestenliste mit Server; Rätsel (siehe Polimetris Puzzles) |
| 25.12.2026 | Sterne mit gleichen Zielen für alle Größen | Ziele über Wochen ohne Sonderregel | eigene Ziele je Größe |
| 25.12.2026 | Hinweis nur in den ersten 3 Partien an | er nimmt sonst die wichtigste Entscheidung ab | immer an, immer aus |
| 25.12.2026 | Schriftzug beim Abräumen bleibt klein und durchsichtig | er soll das Spiel nicht überlagern (Inhaber) | volle Deckkraft |
| 25.12.2026 | Fingerabdruck je Datei im Service Worker | alte und neue Dateien dürfen sich nie mischen; gemeinsame Vorlage aus `truegames-core` (E26) | `addAll` ohne Prüfung; Dateinamen mit Version |
| 26.12.2026 | Spielstand als eine JSON-Datei, Laden ersetzt alles | Umzug auf ein neues Gerät ohne Konto; einfach und ohne widersprüchliche Stände | Zusammenführen einzelner Werte; Speichern im Konto |
| 26.12.2026 | Navigation, Dateien und Diagnose als Kopie aus `truegames-core` | alle Spiele verhalten sich gleich | eigener Code für den Verlauf (bis 1.23.4) |
| 26.12.2026 | Tag und Release legt eine GitHub-Action an, wenn `version.txt` eine neue Version nennt | Schema aller TrueGames-Repos | Tags von Hand |
| 26.12.2026 | Verlauf des Browsers: höchstens Startseite plus eine Ansicht | „Zurück“ im Menü muss das Spiel verlassen, sonst fragt die TrueGames-App nicht nach | Links mit `#`: jeder Klick legt einen Eintrag an |
| 25.12.2026 | GitHub Pages abgeschaltet | eine Adresse, ein Speicher | Weiterleitung von der alten Adresse |

## 10. Qualitätsanforderungen

| Szenario | Prüfung |
| --- | --- |
| Die Erzeugung liefert jede Form genau einmal. | Anzahlen n = 1 bis 10 gegen OEIS A000105, A000988, A001168; unabhängige Zählung nach Redelmeier |
| Gleiche Formen haben gleiche Hashes. | Zufällige Drehungen, Spiegelungen und Verschiebungen; Rückweg `fromHash` |
| Auf jedem geprüften Feld lassen sich Reihen füllen. | Satz 4 und 5 mit zufälligen Profilen |
| Die Vorberechnung lehnt zu kleine Felder ab. | Breite = Ausdehnung − 1, Höhe = 2 · Ausdehnung + 1 |
| Drehen wandert nicht. | 4 Drehungen führen zurück; Abweichung höchstens 0,5 Zellen; Tetrominos wie SRS |
| Alle Größen folgen einem Regelwerk. | keine Sonderwerte; Spiegelsymmetrie im Steinsatz „frei“ |
| `data.js` stimmt. | Neuberechnung ohne `data.js`, Vergleich Form für Form und Zahl für Zahl |
| Das Spiel bleibt spielbar. | Simulation mit Autopilot je Größe |
| Oberfläche, Offline, Pause, gesicherte Partie, Steuerung mit Touch, Startseite, Vollbild, Diagnose, Tagespartie, Sterne, Hinweis | `tests/browser.js` mit Playwright, 140 Prüfungen |
| Versionen, Cache-Liste, Fingerabdrücke, Header, Worker-Route | `tests/betrieb.js`, 12 Prüfungen |

Stand der Testsuite: 208 Prüfungen, alle bestanden ([tests/ERGEBNIS.md](../tests/ERGEBNIS.md)).

So führst du die Tests aus:

1. Führe `node tests/run.js --quick` aus (etwa 20 s).
2. Führe vor einer Veröffentlichung `node tests/run.js` aus (einige Minuten). Der Lauf schreibt `tests/ERGEBNIS.md`.
3. Führe nach jeder Änderung an ausgelieferten Dateien `node tools/sw-hashes.mjs` und danach `node tests/betrieb.js` aus.
4. Wenn du `index.html`, `game.js`, `sw.js`, `i18n/` oder `vendor/` änderst, führe `node tests/browser.js` aus (etwa 1 min). Einzelne Teile startest du mit `basis`, `partie`, `handy`, `steuerung`, `start`, `betrieb`, `design`, `ziele` oder `sicherung`. Der Test startet einen eigenen Webserver und braucht das Paket `playwright` mit Chromium.

## 11. Risiken und technische Schulden

| Risiko | Gegenmaßnahme |
| --- | --- |
| Eine Änderung an `engine.js` macht `data.js` ungültig. | Tests vergleichen `data.js` mit einer Neuberechnung. Führe nach jeder Änderung `node tools/precompute.js` aus. |
| Eine Versionsnummer bleibt alt, Geräte behalten alte Dateien. | `tests/betrieb.js` vergleicht `version.txt`, `game.js`, `sw.js`, `index.html` und `CHANGELOG.md`. Den Vergleich mit der ausgelieferten Version machst du selbst. |
| Cloudflare verteilt neue Dateien nicht überall gleichzeitig. | `sw.js` prüft jede Datei mit ihrem Fingerabdruck. |
| Liefert der Server eine Datei nicht bytegleich aus, installiert sich keine neue Version mehr. | `tests/betrieb.js` prüft die Werte im Repo. Nach einer Veröffentlichung vergleicht `node tools/sw-hashes.mjs --live <Adresse>` die ausgelieferten Dateien. |
| Größen 6 bis 8 sind sehr schwer. | Beobachten. Eine Sonderregel darf es nicht geben. Siehe offene Punkte in [README.md](README.md). |
| Eigene große Felder bei n = 8 brauchen einige Sekunden. | Die Prüfung läuft im Worker. Die Seite bleibt bedienbar. |
| `game.js` ist groß (etwa 48 KB in einer Datei). | Vorschlag: Oberfläche bei Bedarf in Module teilen. |
| Wenn die Sprachkataloge nicht laden, startet das Spiel nicht. Das betrifft auch das Öffnen als Datei (`file://`). | Der Service Worker hält die Kataloge im Cache. Starte lokal immer mit einem Webserver. |
| Die Kopie der Module aus dem Kern veraltet, wenn `truegames-core` sich ändert. | Version und Commit stehen in `vendor/truegames-core/README.md`. Vergleiche bei neuen Kernversionen. |

## 12. Glossar

| Begriff | Bedeutung |
| --- | --- |
| Abräum-Phase | Zeit von 460 ms nach dem Ablegen, in der volle Reihen sichtbar bleiben, aufblitzen und verschwinden |
| Ablageort | Lage und Position, an der ein Stein landen kann |
| Ausdehnung | größere Seite des kleinsten Rechtecks um einen Stein |
| Ausweichschritt | Verschiebung, die das Spiel probiert, wenn eine Drehung scheitert (engl. wall kick) |
| Beutel | Folge, die jeden Stein des Steinsatzes einmal enthält |
| Diagnose | Freiwilliges Erfassen technischer Einträge zur Fehlersuche, standardmäßig aus |
| Design | Aussehen von Steinen, Schacht und Hintergrund: Glas, Holz oder Klassisch |
| Größenmenge | Die Größen, aus denen der Steinsatz einer Partie besteht, zum Beispiel {4} oder {4, 5} |
| Mischung | Größenmenge mit mehr als einer Größe |
| Drehbox | k × k-Quadrat, in dem ein Stein dreht; k = Ausdehnung |
| Fairer Beutel | Option: Ein Stein ohne Ablageort wird gegen einen spielbaren getauscht |
| Fülleffizienz | gelöschte Reihen · Breite ÷ gesetzte Zellen, in der Simulation |
| Fingerabdruck | die ersten 16 Zeichen des SHA-256-Werts einer Datei; ändert sich mit jeder Änderung am Inhalt |
| Gesicherte Partie | laufende Partie, die das Spiel im Browser speichert und nach dem Öffnen fortsetzen kann |
| Kanonischer Schlüssel | kleinster Matrix-Hash aller erlaubten Lagen einer Form |
| Kombo | Zähler für Steine in Folge, die Reihen löschen; startet bei 0 |
| Kongruent | gleich bis auf Verschiebung, Drehung und Spiegelung |
| Lauf-ID | zufällige Kennung aus 10 Zeichen für einen Diagnoselauf (`truegames.run`) |
| LogRecord | ein Eintrag nach dem Log-Datenmodell von OpenTelemetry |
| Matrix-Hash | Text `B×H:HEX` aus Breite, Höhe und Bitmatrix einer normierten Form |
| OpenTelemetry (OTel) | offener Standard für Diagnosedaten; OTLP ist sein Übertragungsformat |
| Orientierungsgleich | gleich bis auf Verschiebung und Drehung |
| Partie | ein Spiel vom Start bis „Spiel vorbei“ |
| Pfadsuche | Breitensuche über alle Zustände eines Steins |
| Polyomino | n Zellen im Gitter, über Kanten zusammenhängend |
| Progressive Web App (PWA) | Webseite, die sich installieren lässt und offline läuft |
| Service Worker | Skript des Browsers, das Dateien im Cache hält |
| Sofort-Fall | Stein fällt in einem Schritt ganz nach unten (engl. hard drop) |
| Schmales Feld | Feld mit Breite n + 1 und der Höhe des Standardfelds |
| Standardfeld | Feld mit Breite max(10, 2n + 2) und Höhe 2 · Breite |
| Serie | Tage in Folge mit einer beendeten Tagespartie |
| Stern | Ziel je Größenmenge: 1, 4 oder 10 Reihen in einer Partie |
| Steinsatz | alle Steine einer Größe: „einseitig“ (C₄) oder „frei“ (D₄) |
| Super Rotation System (SRS) | Drehsystem der Tetris-Richtlinie mit fester Drehbox |
| Tagespartie | Partie mit höchstens 50 Steinen und fester Steinfolge je Datum, für alle gleich |
| Vorberechnung | Prüfung, ob ein Feld spielbar ist (c1 bis c6) |
| Web Worker | Skript, das neben der Seite rechnet, ohne sie zu blockieren |
| XP-Staub | Lichtpunkte, die beim Abräumen zur Punkteanzeige fliegen |
| Zustand | Lage, x und y eines Steins |
