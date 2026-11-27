# Veröffentlichung über GitHub Pages

## Fertige Ausgabe erzeugen

```bash
node scripts/build-github-pages.mjs
```

Danach enthält `github-pages/` die komplette statische Website.

## Hochladen

1. Den **Inhalt** von `github-pages/` in das Stammverzeichnis eines GitHub-Repositories laden.
2. Im Repository **Settings → Pages** öffnen.
3. Unter **Build and deployment** die Option **Deploy from a branch** wählen.
4. Branch `main` und Ordner `/(root)` auswählen.
5. Speichern.

Die relativen Asset-Pfade unterstützen sowohl eine Benutzerseite als auch eine Projektseite unter `https://BENUTZERNAME.github.io/REPOSITORY/`.
