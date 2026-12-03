# Hugin OSINT Engine

Single-file OSINT app. `Hugin.html` runs offline in a browser: no CDN, all libraries and fonts inlined. The file is **built from `src/`** but stays fully portable — you can still copy just `Hugin.html` anywhere and open it.

## Run

Open `Hugin.html` directly, or serve the folder:

```bash
python3 -m http.server 8765
# http://127.0.0.1:8765/Hugin.html
```

## Develop

The source of truth is `src/`; `Hugin.html` is the build output.

```bash
npm run build        # reassemble src/ -> Hugin.html (byte-exact)
npm run sync         # re-extract Hugin.html -> src/ (after editing the HTML directly)
node build.js --check  # verify Hugin.html matches src/ byte-for-byte
```

Workflow: edit files in `src/`, then `npm run build`. If you hotfix `Hugin.html` directly (or run `horus-bump.js`), run `npm run sync` afterwards so `src/` stays in step. `npm test` fails if the two drift apart.

| Path | Contents |
|---|---|
| `src/shell.html` | HTML skeleton with `<!--HUGIN-BUILD:n-->` slots |
| `src/manifest.json` | slot order, original tags, file lists |
| `src/styles/` | the 12 CSS blocks, one file each |
| `src/js/` | app modules (tips, case management, entity map, …) |
| `src/js/main/` | the main app script split into 26 named parts |
| `src/vendor/` | Chart.js, Cytoscape, fcose + deps, embedded fonts |
| `tools/extract.js` | lossless HTML → src extractor (`npm run sync`) |
| `build.js` | src → HTML assembler (`npm run build`) |

## Test

```bash
npm install          # only needed for the browser tests
npm test             # build consistency + static checks + Playwright end-to-end
npm run test:static  # fast, no dependencies or browser
```

`tests/static.js` needs only Node: CSS that leaked into markup, brace balance, JS syntax, preset option/handler parity, badge counts, preset i18n keys, version/changelog agreement, offline assets, diagnostics placement, loader colour contract, standard import/export surface.

`tests/e2e.js` starts its own server and drives Chromium: boot without runtime errors, no CSS rendered as text, loader colour ramp (red → amber → green), diagnostics result, evidence hashing + custody chain + snapshots, STIX/MISP/GraphML/CSV round-trip, PDF report, and the mobile loader fitting the viewport. It skips (exit 0) when Playwright or Chromium is missing.

## Version bump

```bash
node horus-bump.js Hugin.html 9.493 "dansk changelog" "english" "deutsch" "español" "中文" "русский"
```

Updates `<title>`, `<meta name="version">` and `OPENDORK_VERSION`, prepends a changelog entry for all six languages, and verifies JS syntax.

## Structure

| Path | Purpose |
|---|---|
| `Hugin.html` | the whole app (UI, i18n, libs, fonts) — build output, still portable on its own |
| `src/` | editable source: shell, styles, js modules, vendor libs |
| `build.js` / `tools/extract.js` | assemble / extract between `src/` and `Hugin.html` |
| `tests/` | static + browser regression tests |
| `horus-bump.js` | version + changelog helper (run `npm run sync` after) |
| `.commandcode/design/` | design tokens for the loader surface |
