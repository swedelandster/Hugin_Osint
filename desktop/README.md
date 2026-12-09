# Hugin OSINT desktop

Electron wrapper for the single-file app.

```bash
cd desktop
npm install
npm start
```

Build installers (AppImage/deb, NSIS, DMG):

```bash
npm run dist
```

- `npm start`/`npm run dist` first copy the local build, then `sync-app` fetches the newest `Hugin.html` from GitHub (override with `HUGIN_APP_URL`, skip with `npm run sync-app -- --local`). If GitHub is unreachable, the local build is used.
- `.hugin` files (JSON backups) are associated with the app; opening one asks the app to restore it.
- Two update paths in packaged builds: the app file (`Hugin.html`) is checked against `hugin-version.json` and atomically replaced after confirmation; the desktop shell itself updates via `electron-updater` against GitHub Releases for `swedelandster/Hugin_Osint` (asks before download, installs on restart).
- Publish desktop releases with `npm run dist -- --publish always` (needs `GH_TOKEN`).
- Code signing is not configured in the repo – Windows/macOS builds are unsigned unless the build machine provides `CSC_LINK` / `CSC_KEY_PASSWORD`.
- `copy-app.js` copies the current `Hugin.html` and icons into `desktop/` before start/build.
