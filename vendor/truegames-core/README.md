# Kopie aus truegames-core

Stand: 26.12.2026 · Status: abgenommen

Diese Dateien stammen unverändert aus dem Repo `byoernn/truegames-core`, Version 0.13.1, Commit `13a34be`. Polimetris lädt nichts von fremden Servern. Darum liegen die genutzten Module als Kopie hier.

| Datei | Inhalt |
| --- | --- |
| `src/client/diag.js` | `createDiag()`: Diagnose im Browser |
| `src/client/files.js` | `saveFile()`, `openFile()`: Datei speichern und öffnen, ab App-Version 2 über die TrueGames-App |
| `src/client/navigation.js` | `createNavigation()`: Verlauf des Browsers und Zurück-Taste |
| `src/shared/diag.js` | Datenmodell, Schwärzung mit `redact()` |
| `src/shared/engine.js`, `rng.js`, `names.js` | nur für `CORE_VERSION`, von `diag.js` importiert |

So aktualisierst du die Kopie:

1. Kopiere die 7 Dateien aus `truegames-core/src/` an dieselben Pfade hier.
2. Trage Version und Commit oben ein.
3. Zähle die Version hoch und führe `node tools/sw-hashes.mjs` aus.

Diese Dateien darfst du hier nicht ändern. Änderungen gehören nach `truegames-core`.
