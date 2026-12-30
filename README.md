# Grind

Offline-App (PWA), die dein Leben in einen Charakterbogen verwandelt. Alle Daten bleiben auf dem Gerät (localStorage), es gibt keinen Server und keine Kosten.

- `index.html`, `sw.js`, `manifest.webmanifest`, Icons: die App, wie GitHub Pages sie ausliefert
- `quelle/`: Quellteile, Build-Skript und Tests

## Update-Ablauf

1. `APP_VERSION` in `quelle/src/02_core.js` und in `sw.js` die Version und `CACHE` erhöhen.
2. Bauen: `cd quelle && mkdir -p dist && python3 build.py && cp dist/index.html ../index.html`. Der Build bricht ab, wenn zwei Funktionen denselben Namen haben oder eine Quelldatei nicht eingetragen ist.
3. Testen: `python3 test/test.py`. Erst hochladen, wenn „ALLES GRÜN“ dasteht. `python3 test/test.py schnell` lässt den Monatslauf weg.
4. Hochladen. Die App zeigt dann „Neue Version von Grind ist da.“

Einmalig für die Tests: `pip install playwright && playwright install chromium`.

## Tests (`quelle/test/`)

- `test.py`: alle Prüfungen. Wer einen Fehler behebt, ergänzt hier eine Prüfung (`t_name`), damit er nicht wiederkommt.
- `grindtest.py`: startet die gebaute App mit gestellter Uhr. Meldet auch Fehler, die die App in stillen `catch`-Blöcken verschluckt.
- `jahr.py`, `jahr.js`: spielt ein ganzes Jahr mit den echten App-Funktionen durch, für Fragen zur Balance. Geht mit einem Beispiel-Charakter oder mit `--backup datei.json`.

Backups enthalten persönliche Daten und gehören nicht in dieses öffentliche Repository.
