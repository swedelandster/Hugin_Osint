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
- Auto-update is only active in packaged builds and when `HUGIN_UPDATE_URL` points to a generic provider.
- `copy-app.js` copies the current `Hugin.html` and icons into `desktop/` before start/build.
