# Grind

Offline-App (PWA), die dein Leben in einen Charakterbogen verwandelt. Alle Daten bleiben auf dem Gerät (localStorage), es gibt keinen Server und keine Kosten.

- `index.html`, `sw.js`, `manifest.webmanifest`, Icons: die App, wie GitHub Pages sie ausliefert
- `quelle/`: Quellteile und Build-Skript (`python3 quelle/build.py` erzeugt `index.html`)

Update-Ablauf: `APP_VERSION` in `quelle/src/02_core.js` und `CACHE` in `sw.js` erhöhen, bauen, hochladen. Die App zeigt dann „Neue Version von Grind ist da.“
