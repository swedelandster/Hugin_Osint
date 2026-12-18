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

- Automatic helper server: on launch the wrapper extracts the embedded `hugin-holehe-server.py` (v5.4) from `Hugin.html` into the Electron user-data folder, finds Python 3 (`python3`/common macOS paths, `py -3`/`python` on Windows, or `HUGIN_PYTHON`), starts it with `--quiet` on 127.0.0.1:8666/8667 and stops it on quit. An already running helper (worker or control server) is reused and left running. Set `HUGIN_NO_HELPER=1` to disable, `HUGIN_DESKTOP_DEBUG=1` for lifecycle logs, and `HUGIN_PORT`/`HUGIN_CTRL_PORT` to override ports.
- Browser bridge (optional, for the AI agent's browser_fetch tool): the wrapper starts a local Playwright bridge on 127.0.0.1:8668 (`HUGIN_NO_BROWSER_BRIDGE=1` disables it, `HUGIN_BROWSER_PORT` changes the port). Install the browser once with `npx playwright install chromium` after `npm install`. The bridge only accepts http/https URLs, is bound to localhost, keeps a persistent profile in `~/.hugin-browser` (`HUGIN_BROWSER_PROFILE` overrides it) and can restrict domains with `HUGIN_BROWSER_ALLOW=example.com,other.org` or an `allowlist.json` in the profile folder.

