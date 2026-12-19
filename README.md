# Hugin OSINT – local-first OSINT workbench

![Hugin OSINT - raven, globe and network](docs/hugin-osint-wallpaper.jpg)

local-first OSINT workbench in a single HTML file. `Hugin.html` runs offline in a browser: no CDN, all libraries and fonts inlined. The file is **built from `src/`** but stays fully portable — you can still copy just `Hugin.html` anywhere and open it.

## Features

- **Dork generator** — operators (`site:`, `filetype:`, `inurl:`, exclusions, OR), target parameters, batch mode and a sandbox that confirms URLs before opening. Keyword-driven tips follow the text live using 76 concept dictionaries (cloud, code, databases, vulnerabilities, identity, finance, government, network/IoT, transport …) with prefix and phrase matching and generic `intitle:`/`intext:`/`inurl:` refinements.
- **228 engines (223 direct sources + 5 SearX instances) + 6 API search sources** (Brave, Tavily, Exa, Serper, You.com, Kagi) — 12 colour-coded categories with API/URL/LINK badges, a key badge for engines that need an account, select-all per category, and dead-source marking from the scheduled liveness check. A **plugin system** adds your own search engines to the wall, custom lookup tools (open a templated URL or fetch a response with GET/POST, headers and body templates) and custom JavaScript/CSS code snippets targeted at a chosen module without editing `Hugin.html`; plugins are validated, stored locally and imported/exported as JSON.
- **1347 presets / 47 categories** — preset finder with search, risk and engine filters, favourites, recents, preset packs that carry risk/engine metadata, six curated quick packs, plus last-verified dates and dead-engine marks refreshed by CI (`tools/check-presets.js`). Serious coverage now includes whistleblower support, journalist safety and legal aid, verification and disinformation research, international fact-checking, sanctions and debarment lists, development-bank procurement, national corporate registers, parliaments, research indexes and digital archives.
- **AI agent** — DeepSeek, OpenAI, Anthropic, OpenRouter, Groq, Ollama and custom endpoints; 15 tools incl. `fetch_url` and `web_search` (Brave/Tavily/Exa); streaming replies; per-call approval; saved history; token budget and daily cap; usage/cost meter; prompt library; scheduled tasks with browser notification/webhook; chat export (.md/.json) and automatic retries on 429/timeout. Approve and Approve all approval buttons are green.
- **Case management** — findings, notes, sources, snapshots, SHA-256 custody chain, a chronological timeline, case merging with de-duplication, tasks with a todo/doing/done board, report templates with redaction/exhibit numbers, bulk CSV/JSON import, endpoint sync, retention/GDPR tools, signing key trust, PDF reports and STIX/MISP/GraphML/CSV exchange. Playbooks add target-type one-click checklists with auto-capture, and the provenance Evidence Library stores captured outputs with SHA-256, filtering, verification, attach/copy/delete/export and an Evidence button on tool outputs.
- **Paste & Triage + demo case** — a local inbox in the top bar (Ctrl+Shift+V outside text fields or the command palette) extracts and deduplicates domains, IPv4/IPv6, emails, URLs, MD5/SHA-1/SHA-256 hashes, CVEs and BTC/ETH addresses as you paste; tick items or groups and add them to the active case (auto-creating a Triage inbox when none exists), add deduplicated entities to the graph, copy selected values or clear. The Cases empty state and palette also offer **Try a demo case**, a fictional seeded investigation (`case_demo_northwind`) with notes, links, findings, SHA-256 text evidence, a valid custody chain, snapshot and timeline entries that leaves existing cases untouched.
- **Collaboration** — a team icon in the top bar (just before the Hugin OS button, with the standard tooltip) opens the Collaboration panel, organized into five tabs: **Overview** (summary stats, identity/profile photo, live presence and My tasks), **Team** (Owner/Editor/Viewer roster, add/remove members, Delete member, Report member with owner Resolve/Delete, Leave team and owner Transfer ownership, plus owner-only Delete team), **Case** (owner assignment, per-case access roles, case export, version history with restore and per-case pending-sync state), **Comments** (`@Name` mentions, unread badge, file attachments up to 512 KB, edit and delete) and **Sync & log** (workspace endpoint, E2E AES-GCM passphrase, invite link generation/join, helper workspace, merge conflicts with Keep mine / Keep remote / Merge values, CSV/JSON activity audit exports and member filter). Viewers are read-only and blocked from case edits; each tab can run as a different active user; remote presence and soft editing lock work through the helper server, and mentions/reports/task assignments raise collaboration notifications. Field-level case merge, reports, shared plugins and My Tab resources travel through endpoint sync or `.hugin-collab.json` export/import; an offline dirty queue keeps pending changes, shows per-case sync indicators and retries automatically when back online.
- **Entity graph** — people, domains, IPs, emails and organisations; SVG or Cytoscape layouts, Cypher export, Neo4j/Memgraph sync, GraphML and one-click auto-extraction of entities from cases. A Graph pivot card and node right-click menu add type-aware lookups, generated dorks sent to the generator and one-click expansion with related entities from node notes and active-case findings. **Batch enrich** selects graph entities and runs key-free lookups with live per-entity results: IP geo + Shodan InternetDB, domain RDAP + DNS-over-HTTPS, email MX/SPF/DMARC and organisation GLEIF LEI; private/reserved values and offline runs stay local, and results can be written to entity notes, saved to a case with SHA-256 evidence and custody, or copied as a report.
- **Encryption** — optional AES-256-GCM + PBKDF2-SHA-256 (150,000 iterations) on every text export, automatic decryption on import, and an encrypted API-key vault.
- **App lock** — password-encrypts case data; 10-minute idle and hidden-tab auto-lock, best-effort lock on close, key rotation, KDF metadata (PBKDF2-SHA-256/150k), optional clipboard auto-clear and full backup/restore from the API tab.
- **Geo & live layers** — IP/domain lookup, interactive Esri/OSM map, keyless live layers (USGS earthquakes, NASA EONET wildfires/severe weather), TfL London and Caltrans California CCTV, OpenSky flights via CORS proxy, live ISS, a 1h/24h/7d time window, per-case saved layers, marker clustering, GeoJSON export, chronolocation calculators (sun/shadow, tide, distance/bearing) and an OSIRIS dashboard launcher.
- **Network/OSINT lookups** — keyless IP Intelligence (Shodan InternetDB + ipwho.is), ASN/BGP (RIPEstat), Certificate Transparency (crt.sh + Cert Spotter fallback), RDAP/WHOIS (rdap.org), CVE Lookup (MITRE + NVD/EPSS/KEV enrichment), LEI (GLEIF), OSV package vulnerabilities, email-header analysis, DNS-over-HTTPS resolver comparison, GLEIF ownership chains, favicon MMH3/SHA-256 hashing, e-mail/domain posture (SPF, DMARC, DKIM, BIMI, MTA-STS, DNSSEC), subdomain takeover review, historical weather and daylight, HTTP header and redirect inspection, OpenPGP key lookup, Bitcoin address activity, and a Global Hack Map lite (ransomware.live/CISA KEV/NVD+EPSS/GitHub advisories) on Leaflet. Local tools cover PDF metadata, Office document inspection (tracked changes, comments, hidden sheets, macros, external links), file type/entropy, video metadata, QR/barcodes, perceptual image hashes, image redaction, LSB steganalysis, native-browser OCR and screenshot-archive search, local sanctions screening and ZIP evidence bundles. Tool outputs can be sent to case/graph and exported as CSV/JSON.
- **Active network scanner** — in Network & domain, backed by the embedded local helper server (`hugin-holehe-server.py` v5.4 with `/net_ports`, `/net_banner`, `/net_ftp`, `/net_sftp` and `/collab/workspace` + `/collab/presence`): TCP port scan with presets and custom ranges, banner grabbing (raw/HTTP/TLS/FTP/SSH/SMTP with TLS details), and an FTP/SFTP browser (SFTP requires `pip install paramiko`). Browsers cannot open raw TCP sockets, so start the helper server on `127.0.0.1:8666`.
- **Local helper server & automation** — a status card (Tools → Local & advanced tools) shows live state, installed tool capabilities and the shared server URL, with dependency pills on the tools that need it. Start/Stop Server toggles, Copy start command and `.sh`/`.bat` launcher downloads make it easy to run; helper server v5.4 adds `--port`, `--control-port`, `--status`, `--version`, `--quiet`, `HUGIN_PORT`/`HUGIN_CTRL_PORT`, working `/start`/`/stop` control endpoints (a manual `/stop` is respected by the watchdog) and optional built-in collaboration workspace/presence storage. In the desktop app the helper server starts and stops automatically.
- **Image analysis** — local C2PA/EXIF/AI-signature/ELA checks, nothing uploaded.
- **Deep OSINT Lab** — EXIF GPS on a local map with `geo:` handoff, reverse IP and analytics/tag IDs, a full DNS-over-HTTPS overview (DMARC, MTA-STS, TLS-RPT, BIMI, DKIM, DNSSEC), a local tech fingerprint, offline phone parsing, per-engine dork translation (Bing/Yandex/Baidu/DDG), snapshot capture with line diffs and page-change alerts, and local TF-IDF/n-gram case similarity (explicitly not neural embeddings).
- **Mobile, accessibility & PWA** — single-column layout below 900 px with a horizontally scrollable tab bar, skip link, keyboard tabs and focus traps, reduced-motion support, and an installable PWA with offline caching when served over http(s).
- **Performance** — CSS is minified at build time, Leaflet is bundled locally, and Chart.js/Cytoscape are only executed when their tabs are opened.
- **Quality** — CI runs visual regression baselines across 14 views, a full axe WCAG 2.0/2.1/2.2 A/AA audit on every tab in light, dark and mobile mode plus the About modal and command palette, preset-domain and inline-SVG health checks, plugin API regression tests and performance budgets (size, DOMContentLoaded, load, JS heap).
- **Desktop** — an Electron wrapper in `desktop/` opens the same app, associates `.hugin` backups, restores them directly, supports optional auto-update and automatically extracts, starts and stops the embedded local helper server (Python 3 detected; `HUGIN_NO_HELPER=1` disables it; an already running helper is reused).
- **Desktop mode** — optional Windows 7-style shell with a floating, customisable dock, a Start menu (Ctrl+Esc or the Windows key) with app/function search and running-window buttons, Aero-glass windows for every tab and block, Aero Snap (half-screen/maximize), a window switcher (Alt+`), a notification centre with unread badge, desktop widgets (time, cases, open windows), glass-styled icons, shortcuts, categories/folders, a Recycle Bin, an Explorer window and virtual desktops. The dock has no tray, clock or Start orb – just your apps, window buttons and Show desktop. Every module inside a window is re-skinned as a native Win7 application (light Aero surfaces, Segoe UI, classic controls and scrollbars), native alert/confirm/prompt calls become Win7 dialogs, and the normal tab UI is one click away. Hugin OS adds window-management polish (Alt+F4, Win-key shortcuts, title-bar system menu), window session restore, a lock screen and desktop multi-select, arrange, rename and properties. The desktop background is the embedded Hugin OSINT key art (raven and globe), so no external assets are needed; right-click the desktop to personalise how it adapts (fit by default, fill, stretch, center, tile or hidden), its transparency, your own wallpaper image, the accent colour, comfort modes and themes.
- **General EULA & first-run acceptance (v9.713)** - a general English End User License Agreement overlay is shown on first start until accepted, stored locally as `hugin_eula_v1` with version and timestamp, and can be reopened from About → Terms & EULA. It covers lawful use, local-law responsibility, result verification, third-party services, local data, no warranty and limitation of liability.
- **Court & offender records presets (v9.712)** - new 47th preset category with NSOPW + official sex offender registries for all 50 states, DC and five territories, plus dorks for CourtListener opinions, DOJ indictments, BOP inmates, convictions/sentencing, criminal complaints, plea agreements, FBI Wanted, US Marshals and INTERPOL Red Notices. Preset badge and health data now show 1347 presets / 47 categories.
- **Fallback & label bug fixes (v9.711)** - fixed remaining Danish fallback labels in vault restore, image frequency, updater state list and global search history; translated the remaining Danish property, tender and parliament preset labels; renamed the case diagnostics helper and cleaned the last language-switcher comment.
- **Final Danish cleanup & single latest PDF (v9.710)** - the last Danish UI fallbacks, comments, identifiers, exported fields and embedded helper messages are English (renamed language module, encryption fields, history backup file and case functions); test guards are encoded; only the current `Hugin_features_EN.pdf` is kept and `tools/features-pdf.js` writes just that file.
- **Hub badges, deep-links & cleanup (v9.709)** - every hub summary shows a tool-count badge (with accessible label, updated when dynamic tools appear). `#tool=<card-id>` deep-links (e.g. `#tool=od-dns-card`, `#tool=od-bridge-card`, `#tool=od-ocrsearch-card`) switch tab, open the hub, pick the sub-tab and flash the tool; the command palette also searches hub tools and opens them on Enter/click. Removed retired RDAP/timestamp/Tools-masonry code and CSS, and added a seeded-data Chart.js resize regression test for hidden hub panels.
- **Hub-aware filter & English-only runtime text (v9.708)** - the tab filter searches every hub sub-tab and member panel (try `Shodan` or `DMARC`), opens the matching hub, selects and highlights the matching sub-tab and shows matching vs total tools without overwriting the remembered tab. All generated JS text is now English as well: timestamp decoder headers/notes/statuses, dashboard reports, API/vault prompts, geo validation, image analysis, tool statistics, case self-test and in-app docs.
- **Hub cards & duplicate cleanup (v9.707)** - crowded tabs are consolidated into fewer hub cards with accessible sub-tabs (arrow keys, Home/End, saved last sub-tab): Network 6 hubs, Images 4, Geo 3 beside the always-visible shared map, Tools 4 with the group filter, Identity 2, Cases 3, Graph 3, Dashboard 3 and Generator 2; the Desktop browser bridge becomes a Desktop bridge sub-tab in API & Proxy. Duplicates are merged: one RDAP/WHOIS tool plus DNS records, the Unix converter folds into the OSINT Timestamp Decoder with a Unix (s) column, Visualping and Watchlist share one monitoring panel, GLEIF ownership sits inside LEI lookup with synced input, OCR archive search lives inside the Screenshot archive card, and the external domain-check list drops the duplicate ICANN WHOIS entry.
- **Tab order (v9.706)** - the top menu follows the investigation flow: Dork Generator, Geo Location, Network, Images, Identity, Graph, Cases, AI Agent, API & Proxy, My Pins, then Quick Tools and Dashboard at the end; Alt+1–12 follow the same order.
- **Usability batch (v9.705)** - dork autofix, helper-backed Traceroute tab, graph undo/redo + snapshots/diff + year filter, case Kanban board & calendar, case links with reasons, AI agent Plan first mode, and multiple My Tab workspaces with own columns.
- **Archive search, portfolio report, watch diff, linter and more (v9.704)** - screenshot archive search with native OCR text, print-ready portfolio report across cases, watchlist browser screenshots with side-by-side diff, dork linter, GLEIF ownership chain to graph, bulk sanctions screening of cases/graph, and local RDAP history with change detection.
- **Bridge UI, case Q&A and graph highlights (v9.703)** - a browser-bridge card in API & Proxy (status, domain allowlist, open visible browser), agent tools query_cases and add_case_tag, and graph shortest-path/cluster highlighting with clear and PNG/SVG export.
- **Uniform green action buttons (v9.702)** - primary, success, search-CTA, encryption-dialog confirm, desktop-dialog OK and the task/report/import action buttons share one green style in light and dark theme.
- **Graph & case tools (v9.701)** - graph tools card with entity-type filter, shortest path and connected-component clusters; Related cases scored by shared tags, findings, links and title words; one timeline across all cases with CSV/ICS export; and a New case target in the send-to bus.
- **Cross-app tools (v9.700)** - a shared send-to bus (any tool output can go to Geo or the Dork Generator, also via `window.odSendTo`), a global target context (`odCtx`) in the Case tab, a Dashboard activity timeline with JSON export, graph merge-duplicates, and case bulk actions (status/tag/delete) with saved views. The desktop wrapper can also start an optional Playwright browser bridge on 127.0.0.1:8668, giving the AI agent a real browser (`browser_fetch` with click/type/wait actions) with a http/https-only URL guard, a persistent profile (logins survive restarts), console/failed-request capture, screenshot capture into the screenshot archive and an optional domain allowlist.
- **Monitoring** — save dork searches with an engine and interval; each check compares a SHA-256 hash and flags “Changed!” (browser notification optional).
- **Offline & i18n** — one portable HTML file with Chart.js, Cytoscape, fcose and Leaflet bundled (no CDN). English only: every translation dictionary and fallback is English, and the other languages and the flag picker have been removed. Light theme by default with an explicit dark theme preserved, and a modern rounded preloader.

The in-app **Documentation** tab contains a complete feature overview plus a per-module reference in English, including a dedicated Collaboration & local helper section; the full feature list is also distributed as `Hugin_features_EN.txt` and `Hugin_features_EN.pdf`.

The interface (v9.699) uses a compact top bar with a single-row tab strip, the Basic/Advanced toggle and Start/Stop Server button in the header (on screens up to 900 px wide those controls move to their own row under the tab strip so they never cover the tabs, and the search-engine header wraps cleanly), per-tab tool filtering on tool-catalogue tabs with Expand all / Collapse all, one primary action per card with grouped Copy/Export menus, 8px rounded workspace cards, larger readable controls and guided empty states for My Pins, AI Agent, Connection Graph and Case Management. The Documentation modal is centered on the page and expands sections downward without moving, and in light theme pastel-colored text is darkened for readable contrast, including category presets.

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

Workflow: edit files in `src/`, then `npm run build`. If you hotfix `Hugin.html` directly (or run `Hugin-bump.js`), run `npm run sync` afterwards so `src/` stays in step. `npm test` fails if the two drift apart.

| Path | Contents |
|---|---|
| `src/shell.html` | HTML skeleton with `<!--HUGIN-BUILD:n-->` slots |
| `src/manifest.json` | slot order, original tags, file lists |
| `src/styles/` | the CSS blocks, one file each |
| `src/js/` | app modules (tips, case management, entity map, …) |
| `src/js/main/` | the main app script split into 52 named parts |
| `src/vendor/` | Chart.js, Cytoscape, fcose + deps, embedded fonts |
| `tools/extract.js` | lossless HTML → src extractor (`npm run sync`) |
| `build.js` | src → HTML assembler (`npm run build`) |

## Test

```bash
npm install          # only needed for the browser tests
npm test             # build check + static + e2e + data health + plugin API + full a11y audit + feature tests
npm run test:static  # fast, no dependencies or browser
```

`tests/static.js` needs only Node: CSS that leaked into markup, brace balance, JS syntax, preset option/handler parity, badge counts, preset i18n keys, version/changelog agreement, offline assets, diagnostics placement, loader colour contract, standard import/export surface.

`tests/e2e.js` starts its own server and drives Chromium: boot without runtime errors, no CSS rendered as text, loader colour ramp (red → amber → green), diagnostics result, evidence hashing + custody chain + snapshots, STIX/MISP/GraphML/CSV round-trip, PDF report, and the mobile loader fitting the viewport. It skips (exit 0) when Playwright or Chromium is missing.

`tests/datahealth.js` resolves every preset host through DNS-over-HTTPS (NXDOMAIN fails) and checks all inline SVG path data in a browser. `tests/plugins.js` covers the snippet library, per-plugin storage, events, timers and cleanup. `tests/a11y-audit.js` runs axe WCAG 2.0/2.1/2.2 A/AA on all 12 tabs in light, dark and mobile mode plus the About modal and command palette, including focus-trap and focus-return checks.

`tests/agent.js` covers tool approval + the Anthropic adapter. `tests/v9510.js` covers SSE streaming, chat persistence, token budget, 429 retry, lock defaults and engine-health badges. `tests/liveosint.js` covers the Geo live layers and the OSIRIS launcher (providers stubbed).

## Version bump

```bash
node Hugin-bump.js Hugin.html 9.629 "English changelog entry ..."
```

Updates `<title>`, `<meta name="version">` and `HUGIN_VERSION`, prepends a changelog entry for each language present in `OD_CHANGELOG` (English only today), and verifies JS syntax. Run `npm run sync` afterwards, or `node build.js --check` to confirm `src/` already matches.

## Structure

| Path | Purpose |
|---|---|
| `Hugin.html` | the whole app (UI, i18n, libs, fonts) — build output, still portable on its own |
| `src/` | editable source: shell, styles, js modules, vendor libs |
| `build.js` / `tools/extract.js` | assemble / extract between `src/` and `Hugin.html` |
| `tests/` | static + browser regression tests |
| `Hugin-bump.js` | version + changelog helper (run `npm run sync` after) |
