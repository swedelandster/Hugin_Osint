#!/usr/bin/env node
/* Static checks for Hugin.html - no dependencies, no browser.
   Catches the regressions we actually hit: stray CSS rendered as text,
   preset options without handlers, duplicate presets, missing translations,
   version/changelog drift, and broken JS syntax. */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const os = require('os');

const FILE = path.join(__dirname, '..', 'Hugin.html');
const LANGS = ['en']; /* v9.571: English only */
const app = fs.readFileSync(FILE, 'utf8');

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL  ' + msg); };
const pass = (msg) => console.log('ok    ' + msg);

function stripBlocks(html) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
}

/* 1. No CSS may leak into markup as visible text (v9.490 regression). */
(function cssLeak() {
  const markup = stripBlocks(app);
  const leaks = [];
  for (const m of markup.matchAll(/[^\n<>]{0,40}(?:^|\s)(?:#[a-zA-Z][\w-]*|\.[a-zA-Z][\w-]*)\s*\{[^}]{0,200}\}/g)) {
    const txt = m[0].trim();
    if (/!important|background|color:|display:|margin|padding|font-/.test(txt)) leaks.push(txt.slice(0, 80));
  }
  if (leaks.length) fail('CSS text leaked into markup: ' + leaks.slice(0, 3).join(' | '));
  else pass('no CSS text outside style tags');
})();

/* 2. Style blocks are balanced and there is no unclosed tag. */
(function cssBalance() {
  const blocks = [...app.matchAll(/\n[ \t]*<style[^>]*>([\s\S]*?)\n[ \t]*<\/style>/g)].map((m) => m[1]);
  const bad = blocks.map((c, i) => (c.split('{').length === c.split('}').length ? -1 : i)).filter((i) => i >= 0);
  if (bad.length) fail('unbalanced CSS braces in style block(s): ' + bad.join(','));
  else pass('CSS braces balanced (' + blocks.length + ' blocks)');
  /* only line-anchored tags count: <style> also appears inside JS strings and changelog text */
  const open = (app.match(/\n[ \t]*<style\b/g) || []).length;
  const close = (app.match(/\n[ \t]*<\/style>/g) || []).length;
  if (open !== close) fail('style tag count mismatch: ' + open + ' open / ' + close + ' close');
})();

/* 3. Every inline script block parses. */
(function jsSyntax() {
  const blocks = [...app.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  let bad = 0;
  blocks.forEach((b, i) => {
    if (!b.trim()) return;
    const tmp = path.join(os.tmpdir(), 'hugin-check-' + process.pid + '-' + i + '.js');
    fs.writeFileSync(tmp, b);
    try { execFileSync('node', ['--check', tmp], { stdio: 'pipe' }); } catch (e) {
      bad++; fail('JS syntax error in block ' + i + ': ' + String(e.stderr).slice(0, 160));
    } finally { fs.unlinkSync(tmp); }
  });
  if (!bad) pass('JS syntax valid (' + blocks.length + ' blocks)');
})();

/* 4. Preset options match handleCategoryPreset switch cases. */
(function presets() {
  const selStart = app.indexOf('<select id="dork-preset-category"');
  const selEnd = app.indexOf('</select>', selStart);
  if (selStart < 0 || selEnd < 0) return fail('preset select not found');
  const sel = app.slice(selStart, selEnd);
  const values = [...sel.matchAll(/<option\s+value="([^"]+)"/g)].map((m) => m[1]).filter(Boolean);
  const keys = [...sel.matchAll(/<option\s+value="([^"]+)"[^>]*data-key="([^"]+)"/g)].map((m) => m[2]);
  const groups = [...sel.matchAll(/data-group-key="([^"]+)"/g)].map((m) => m[1]);

  const swStart = app.indexOf('switch(val) {');
  const swEnd = app.indexOf('\n            }\n            updateDork();', swStart);
  if (swStart < 0 || swEnd < 0) return fail('preset switch not found');
  const cases = [...app.slice(swStart, swEnd).matchAll(/case '([^']+)':/g)].map((m) => m[1]);

  const missing = values.filter((v) => !cases.includes(v));
  const extra = cases.filter((v) => !values.includes(v));
  if (missing.length) fail('preset options without handler: ' + missing.slice(0, 8).join(', '));
  if (extra.length) fail('handlers without preset option: ' + extra.slice(0, 8).join(', '));
  const dupV = values.filter((v, i) => values.indexOf(v) !== i);
  const dupK = keys.filter((k, i) => keys.indexOf(k) !== i);
  if (dupV.length) fail('duplicate preset values: ' + [...new Set(dupV)].join(', '));
  if (dupK.length) fail('duplicate preset data-keys: ' + [...new Set(dupK)].join(', '));
  if (!missing.length && !extra.length && !dupV.length && !dupK.length) {
    pass('presets consistent (' + groups.length + ' categories / ' + values.length + ' presets)');
  }
})();

/* 5. Preset badge in the markup matches the real counts. */
(function badge() {
  const selStart = app.indexOf('<select id="dork-preset-category"');
  const selEnd = app.indexOf('</select>', selStart);
  const sel = app.slice(selStart, selEnd);
  const cats = (sel.match(/<optgroup/g) || []).length;
  const count = [...sel.matchAll(/<option\s+value="([^"]+)"/g)].filter((m) => m[1]).length;
  const start = app.indexOf('id="od-preset-count"');
  const snippet = start < 0 ? '' : app.slice(start, app.indexOf('</span></span>', start) + 14);
  const nums = [...snippet.matchAll(/>\s*(\d+)\s*</g)].map((m) => Number(m[1]));
  const shownCats = nums.length ? nums[0] : null;
  const shownCount = nums.length > 1 ? nums[1] : null;
  if (shownCats !== cats || shownCount !== count) {
    fail('preset badge shows ' + shownCats + '/' + shownCount + ' but DOM has ' + cats + '/' + count);
  } else pass('preset badge matches DOM (' + cats + '/' + count + ')');
})();

/* 6. Every preset option key resolves in English. */
(function presetI18n() {
  const selStart = app.indexOf('<select id="dork-preset-category"');
  const selEnd = app.indexOf('</select>', selStart);
  const keys = [...app.slice(selStart, selEnd).matchAll(/data-key="([^"]+)"/g)].map((m) => m[1]);
  const missing = keys.filter((k) => LANGS.some((l) => app.indexOf('"' + k + '"') < 0));
  if (missing.length) fail('preset keys absent from file: ' + [...new Set(missing)].slice(0, 8).join(', '));
  else pass('preset keys present (' + keys.length + ')');
})();

/* 7. Version triplet agrees and the top changelog entry matches. */
(function version() {
  const title = (app.match(/<title>Hugin v([\d.]+)<\/title>/) || [])[1];
  const meta = (app.match(/<meta name="version" content="([\d.]+)">/) || [])[1];
  const konst = (app.match(/const HUGIN_VERSION = '([\d.]+)';/) || [])[1];
  const ver = title || meta; /* the tab title may show no version */
  if (!ver || (title && title !== meta) || meta !== konst) fail('version mismatch: title=' + title + ' meta=' + meta + ' const=' + konst);
  else pass('version consistent (v' + ver + ')');

  const rootPkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  const desktopPkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'desktop', 'package.json'), 'utf8'));
  const norm = (v) => String(v).replace(/^v/, '').replace(/(\.\d+)\.0+$/, '$1');
  if (norm(rootPkg.version) !== ver || norm(desktopPkg.version) !== ver) {
    fail('package version drift: root=' + rootPkg.version + ' desktop=' + desktopPkg.version + ' app=' + ver);
  } else pass('package versions agree with app (root + desktop)');

  const clStart = app.indexOf('const OD_CHANGELOG = {');
  const clEnd = app.indexOf('\n};', clStart);
  if (clStart < 0 || clEnd < 0) return fail('changelog object not found');
  const raw = app.slice(app.indexOf('{', clStart), clEnd + 2);
  let data;
  try { data = JSON.parse(raw.replace(/,(\s*[\]}])/g, '$1')); } catch (e) { return fail('changelog not parseable: ' + e.message); }
  LANGS.forEach((l) => {
    if (!Array.isArray(data[l]) || !data[l].length) return fail('changelog missing language ' + l);
    if (data[l][0].v !== ver) fail('changelog top entry for ' + l + ' is v' + data[l][0].v + ', expected v' + ver);
  });
  if (LANGS.every((l) => data[l] && data[l][0] && data[l][0].v === ver)) pass('changelog top entry matches version (English only)');
})();

/* 7b. GitHub version register + download path. */
(function githubUpdate() {
  let reg = null;
  try { reg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'hugin-version.json'), 'utf8')); }
  catch (e) { fail('hugin-version.json missing or invalid: ' + e.message); }
  const title = (app.match(/<title>Hugin v([\d.]+)<\/title>/) || [])[1] || (app.match(/<meta name="version" content="([\d.]+)">/) || [])[1];
  if (reg) {
    if (reg.v !== title) fail('version register v=' + reg.v + ' but app is v' + title);
    if (!/^https:\/\/raw\.githubusercontent\.com\/swedelandster\/Hugin_Osint\/main\/Hugin\.html$/.test(reg.url || '')) fail('version register URL is not the canonical raw Hugin.html');
    if (reg.v === title && reg.url) pass('version register matches app (' + reg.v + ')');
  }
  const urlEl = app.indexOf('id="od-ver-reg-url"');
  const defaultUrl = urlEl >= 0 ? (app.slice(urlEl, urlEl + 1200).match(/data-od-default-url="([^"]+)"/) || [])[1] : null;
  if (!defaultUrl || defaultUrl.indexOf('swedelandster/Hugin_Osint/main/hugin-version.json') < 0) fail('version register default URL is not the GitHub repo');
  else pass('version register default URL points to GitHub repo');
  const hasFetch = app.indexOf('window.verRegFetch = verRegFetch') >= 0;
  const hasDl = app.indexOf('window.verRegDownload = verRegDownload') >= 0;
  if (!hasFetch || !hasDl) fail('version check/download functions missing');
  else pass('version check and download functions wired');
  const vrStart = app.indexOf('id="od-ver-reg-url"');
  const vrEnd = app.indexOf('id="upd-progress-wrap"', vrStart);
  const vr = vrStart >= 0 && vrEnd > vrStart ? app.slice(vrStart, vrEnd) : '';
  if (/[\u2705\u23f3\u{1F504}\u{2B07}]/u.test(vr)) fail('version register still uses coloured emoji status icons');
  else pass('version register uses no coloured emoji status icons');

  const badgeAt = app.indexOf('id="od-ver-logo-badge"');
  if (badgeAt < 0) fail('logo version badge missing');
  else {
    const badge = app.slice(badgeAt, badgeAt + 800);
    if (!/class="od-ver-logo-badge"/.test(badge)) fail('logo version badge has no style class');
    else if (!/data-key="ver-logo-badge"/.test(badge)) fail('logo version badge has no translation key');
    else if (!/data-key-title="upd-title"/.test(badge)) fail('logo version badge has no translated tooltip');
    else if (!/onclick="odOpenUpdateModule\(\)"/.test(badge)) fail('logo version badge does not open the update module');
    else pass('logo version badge wired inside logo frame');
  }
  const badgeKeyAt = app.indexOf('"ver-logo-badge":');
  if (badgeKeyAt < 0) fail('logo version badge translation missing');
  else {
    const lineEnd = app.indexOf('\n', badgeKeyAt);
    const line = app.slice(badgeKeyAt, lineEnd < 0 ? undefined : lineEnd);
    const missing = LANGS.filter((l) => line.indexOf('"' + l + '"') < 0 && !(l === 'en' && /"ver-logo-badge":\s*"/.test(line)));
    if (missing.length) fail('logo version badge translations missing: ' + missing.join(', '));
    else pass('logo version badge translated (English only)');
  }
  if (app.indexOf("var badge = document.getElementById('od-ver-logo-badge')") < 0) fail('logo version badge is never toggled by the version check');
  else pass('logo version badge follows version check result');
})();

/* 8. Required offline assets are inlined and nothing loads from a CDN. */
(function offline() {
  const ext = [...app.matchAll(/<(?:script|link)[^>]+(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
  if (ext.length) fail('external load resources: ' + ext.slice(0, 3).join(', '));
  else pass('no external load resources');
  const libs = { 'Chart.js': 'Chart.js', 'Cytoscape': 'cytoscape', 'Inter font': 'hugin-local-fonts' };
  const missing = Object.entries(libs).filter(([n, needle]) => app.indexOf(needle) < 0).map(([n]) => n);
  if (missing.length) fail('missing inlined asset: ' + missing.join(', '));
  else pass('inlined libraries and fonts present');
})();

/* 9. Diagnostics section exists and is inside the Om tab, not a tab of its own. */
(function diagnostics() {
  if (app.indexOf('id="diag-section"') < 0) fail('diagnostics section missing');
  else pass('diagnostics section present');
  if (/data-key="tab-diag"/.test(app)) fail('diagnostics still has its own top-menu tab');
  const aboutStart = app.indexOf('<section id="om-tab"');
  const aboutEnd = app.indexOf('</section> <!-- om-tab end -->', aboutStart);
  const diagAt = app.indexOf('id="diag-section"');
  if (aboutStart < 0 || aboutEnd < 0 || diagAt < aboutStart || diagAt > aboutEnd) fail('diagnostics is not inside the Om tab');
  else pass('diagnostics lives inside Om');
})();

/* 10. Loader keeps the progress-colour contract. */
(function loader() {
  const om = /class="od-bs-om"/.test(app);
  if (om) fail('loader still renders the removed Om button');
  else pass('loader has no Om button');
  const checks = {
    'ring gradient defs': 'odbsRingGrad',
    'ring colour helper': 'odRingApply',
    'colour lock': 'odRingLock',
    'blue base': /--hud:\s*#22d3ee/
  };
  const missing = Object.entries(checks).filter(([n, needle]) => needle instanceof RegExp ? !needle.test(app) : app.indexOf(needle) < 0).map(([n]) => n);
  if (missing.length) fail('loader contract missing: ' + missing.join(', '));
  else pass('loader colour contract present');
})();

/* 11. Standard import/export surface exists for every format we emit. */
(function standardFormats() {
  const fns = ['huginCaseExportStix','huginCaseExportMisp','huginCaseExportGraphml','huginCaseExportCsv','huginCaseImportStandard','huginCasePdfReport'];
  const missing = fns.filter((f) => app.indexOf('window.' + f) < 0);
  if (missing.length) fail('missing format function: ' + missing.join(', '));
  else pass('standard import/export functions present (' + fns.length + ')');
  const ui = ['hc-std-import','huginCaseImportStandard(event)','huginCasePdfReport()'];
  const missingUi = ui.filter((needle) => app.indexOf(needle) < 0);
  if (missingUi.length) fail('format UI missing: ' + missingUi.join(', '));
  else pass('standard import/export buttons wired');
})();

/* 12. Trust and time-attestation surfaces exist (offline-capable fallbacks). */
(function trustAndTime() {
  const fns = ['huginTrustPin','huginTrustClear','huginTrustExport','huginTrustImport','huginTrustRemoveExternal','huginTrustStatus',
               'huginExternalTime','huginTimeAttestationManual','huginTimeAttestationFile','huginTimeAttestationImport'];
  const missing = fns.filter((f) => app.indexOf('window.' + f) < 0);
  if (missing.length) fail('missing trust/time function: ' + missing.join(', '));
  else pass('trust + time functions present (' + fns.length + ')');
  const ui = ['hc-trust-import','hc-time-import','huginTimeAttestationManual()','huginTrustExport()'];
  const missingUi = ui.filter((n) => app.indexOf(n) < 0);
  if (missingUi.length) fail('trust/time UI missing: ' + missingUi.join(', '));
  else pass('trust + time buttons wired');
  if (app.indexOf('EXTTRUSTK') < 0) fail('external trust registry missing');
  else pass('external fingerprint registry present');
})();

/* 13. Vault safety: irreversible-password warning + encrypted backup surface. */
(function vaultSafety() {
  const fns = ['odVaultBackupExport', 'odVaultBackupImport'];
  const missing = fns.filter((f) => app.indexOf('window.' + f) < 0);
  if (missing.length) fail('missing vault backup function: ' + missing.join(', '));
  else pass('vault backup functions present');
  const ui = ['od-keys-vault-backup', 'od-keys-vault-restore', 'od-vault-restore-file'];
  const missingUi = ui.filter((n) => app.indexOf(n) < 0);
  if (missingUi.length) fail('vault backup UI missing: ' + missingUi.join(', '));
  else pass('vault backup buttons wired');
  if (app.indexOf('vault-enable-warn') < 0 || app.indexOf('hugin-vault-backup') < 0) fail('vault warning or backup format missing');
  else pass('vault enable warning + backup format present');
})();

/* 14. IOC pivot + DNSViz engine + DNSSEC surface (v9.526). */
(function iocPivotSurface() {
  if (app.indexOf('data-engine="dnsviz"') < 0) fail('DNSViz engine button missing');
  else pass('DNSViz engine button present');
  if (app.indexOf('dnsviz: `https://dnsviz.net/d/') < 0) fail('DNSViz engine URL missing');
  else pass('DNSViz engine URL wired');
  if (app.indexOf('DNSSEC:\\nAD (validated by resolver)') < 0) fail('DNSSEC status block missing in DNS lookup');
  else pass('DNSSEC status block wired into DNS lookup');
  const ioc = ['id="od-ioc-input"', 'function odIocPivotRun', 'function odIocClassify', 'window.odIocPivotRun'];
  const missingIoc = ioc.filter((n) => app.indexOf(n) < 0);
  if (missingIoc.length) fail('IOC pivot surface missing: ' + missingIoc.join(', '));
  else pass('IOC pivot card, classifier and runner present');
  const links = ['https://github.com/pyupio/socialscan', 'https://github.com/kaan-44/DeadTrap', 'socialscan:', 'deadtrap:'];
  const missingLinks = links.filter((n) => app.indexOf(n) < 0);
  if (missingLinks.length) fail('Social Scan / Dead Trap links missing: ' + missingLinks.join(', '));
  else pass('Social Scan and Dead Trap links present');
  const iocKeys = ['ioc-title', 'ioc-desc', 'ioc-run', 'ioc-t-ip', 'ioc-t-domain', 'ioc-t-email', 'ioc-t-hash', 'ioc-t-phone', 'bc-opt-socialscan', 'bc-opt-deadtrap'];
  const badKeys = iocKeys.filter((k) => {
    const m = app.match(new RegExp("'" + k + "': \\{[^}]*\\}"));
    return !m || m[0].indexOf('en:') < 0;
  });
  if (badKeys.length) fail('IOC translations incomplete: ' + badKeys.join(', '));
  else pass('IOC translations present in English');
})();

/* 8. Key-free in-app OSINT tools (IP / CVE / certificate transparency). */
(function keyFreeOsintTools() {
  const cards = ['od-ipintel-card', 'od-cve-card', 'od-ct-card', 'od-asn-card', 'od-lei-card', 'od-osv-card'];
  const badCards = cards.filter((id) => (app.split('id="' + id + '"').length - 1) !== 1);
  if (badCards.length) fail('OSINT tool card IDs missing or duplicated: ' + badCards.join(', '));
  else pass('OSINT tool cards present (IP, CVE, CT, ASN, LEI)');

  const surface = ['function odIpIntel', 'function odCveLookup', 'function odCtSubdomains', 'function odAsnLookup', 'function odLeiLookup', 'function odOsvLookup', 'window.odIpIntel', 'window.odCveLookup', 'window.odCtSubdomains', 'window.odAsnLookup', 'window.odLeiLookup', 'window.odOsvLookup'];
  const missingSurface = surface.filter((n) => app.indexOf(n) < 0);
  if (missingSurface.length) fail('OSINT tool handlers missing: ' + missingSurface.join(', '));
  else pass('OSINT tool handlers present');

  const endpoints = ['https://internetdb.shodan.io/', 'https://ipwho.is/', 'https://cveawg.mitre.org/api/cve/', 'https://services.nvd.nist.gov/rest/json/cves/2.0', 'https://crt.sh/?q=', 'https://api.certspotter.com/', 'https://api.osv.dev/', 'https://api.first.org/data/v1/epss', 'https://vulnerability.circl.lu/', 'https://stat.ripe.net/data/', 'https://api.gleif.org/api/v1/lei-records'];
  const missingEndpoints = endpoints.filter((n) => app.indexOf(n) < 0);
  if (missingEndpoints.length) fail('OSINT tool endpoints missing: ' + missingEndpoints.join(', '));
  else pass('OSINT tool endpoints wired');

  if (app.indexOf('data-od-tool-group="intel"') < 0) fail('OSINT tool group button missing');
  else pass('OSINT tool group button present');

  const keys = ['tgrp-intel', 'ipintel-heading', 'ipintel-hint', 'ipintel-label', 'ipintel-ph', 'ipintel-btn', 'cve-heading', 'cve-hint', 'cve-label', 'cve-ph', 'cve-btn', 'ct-heading', 'ct-hint', 'ct-label', 'ct-ph', 'ct-btn', 'ct-count', 'ct-more', 'ct-fallback', 'osv-heading', 'osv-hint', 'osv-label', 'osv-ph', 'osv-btn', 'osv-more', 'asn-heading', 'asn-hint', 'asn-label', 'asn-ph', 'asn-btn', 'lei-heading', 'lei-hint', 'lei-label', 'lei-ph', 'lei-btn', 'lei-count', 'tool-need-input', 'tool-bad-input', 'tool-loading', 'tool-error', 'tool-none'];
  const badKeys = keys.filter((k) => (app.split('"' + k + '":').length - 1) !== LANGS.length);
  if (badKeys.length) fail('OSINT tool translations not in English: ' + badKeys.join(', '));
  else pass('OSINT tool translations present in English');
})();

/* 9. Overpass card: expanded templates and CSV / GeoJSON export. */
(function overpassExports() {
  const tplKeys = ['pharmacy', 'school', 'university', 'bank', 'fuel', 'supermarket', 'railway', 'bus', 'library', 'museum', 'worship', 'fire'];
  const missingTpl = tplKeys.filter((k) => app.indexOf('data-key="gt-overpass-tpl-' + k + '"') < 0);
  if (missingTpl.length) fail('Overpass template options missing: ' + missingTpl.join(', '));
  else pass('Overpass templates expanded (' + (8 + tplKeys.length) + ')');

  const surface = ['function gtOverpassExportCSV', 'function gtOverpassExportGeoJSON', 'window.gtOverpassExportCSV', 'window.gtOverpassExportGeoJSON', 'function gtOverpassRows'];
  const missingSurface = surface.filter((n) => app.indexOf(n) < 0);
  if (missingSurface.length) fail('Overpass export handlers missing: ' + missingSurface.join(', '));
  else pass('Overpass CSV/GeoJSON export handlers present');

  const buttons = ['data-key="gt-overpass-export-csv"', 'data-key="gt-overpass-export-json"'];
  const missingButtons = buttons.filter((n) => app.indexOf(n) < 0);
  if (missingButtons.length) fail('Overpass export buttons missing');
  else pass('Overpass export buttons wired');

  const keys = ['gt-overpass-export-csv', 'gt-overpass-export-json', 'gt-overpass-export-empty', 'gt-overpass-export-done']
    .concat(tplKeys.map((k) => 'gt-overpass-tpl-' + k));
  const badKeys = keys.filter((k) => (app.split('"' + k + '":').length - 1) !== LANGS.length);
  if (badKeys.length) fail('Overpass translations not in English: ' + badKeys.join(', '));
  else pass('Overpass translations present in English');
})();

/* 10. Engine category select-all button. */
(function engineCategorySelect() {
  const surface = ['id="eng-cat-select"', 'id="eng-cat-all-btn"', 'function odSelectEngineCategory', 'function odUpdateEngineCatBtn', 'window.odSelectEngineCategory', 'window.odUpdateEngineCatBtn', 'onchange="odUpdateEngineCatBtn()"'];
  const missing = surface.filter((n) => app.indexOf(n) < 0);
  if (missing.length) fail('Engine category selector missing: ' + missing.join(', '));
  else pass('Engine category selector and select-all button present');

  const keys = ['eng-cat-none', 'btn-engine-cat-all'];
  const badKeys = keys.filter((k) => (app.split('"' + k + '":').length - 1) !== LANGS.length);
  if (badKeys.length) fail('Engine category translations not in English: ' + badKeys.join(', '));
  else pass('Engine category translations present in English');

  if (/\.eng-cat-all\.all\{[^}]*#4ade80/.test(app) && /\.eng-cat-all\.none\{[^}]*#f87171/.test(app)) pass('Engine category button has green all / red none states');
  else fail('Engine category button colour states missing');
})();

/* 11. Guide buttons open the embedded quickguide instead of missing files. */
(function guideButtons() {
  const missing = ['HUGIN_Python_Installation.html', 'HUGIN_Quickguide_Server.html'].filter((n) => app.indexOf(n) >= 0);
  if (missing.length) fail('links to missing guide files: ' + missing.join(', '));
  else pass('no links to missing guide files');

  const surface = ["odOpenServerGuide('python')", 'onclick="odOpenServerGuide()"', 'id="od-py-start"'];
  const absent = surface.filter((n) => app.indexOf(n) < 0);
  if (absent.length) fail('embedded guide entry points missing: ' + absent.join(', '));
  else pass('footer/doc guide buttons open the embedded quickguide');

  const aboutStart = app.indexOf('function openAboutModal');
  const aboutEnd = app.indexOf('function closeAboutModal');
  const aboutFn = aboutStart >= 0 && aboutEnd > aboutStart ? app.slice(aboutStart, aboutEnd) : '';
  if (!aboutFn) fail('openAboutModal not found');
  else if (aboutFn.indexOf('runUpdateCheck') >= 0) fail('Documentation button still starts an update check');
  else pass('Documentation button opens the panel without starting an update check');
})();

/* 12. Global Hack Map lite: ransomware map + KEV + CVE/EPSS + malicious packages. */
(function threatMap() {
  if ((app.split('id="od-threatmap-card"').length - 1) !== 1) fail('threat map card missing or duplicated');
  else pass('threat map card present');

  const surface = ['function odThreatMapRun', 'function odThreatMapClear', 'window.odThreatMapRun', 'window.odThreatMapClear', 'TM_CENTROIDS'];
  const missing = surface.filter((n) => app.indexOf(n) < 0);
  if (missing.length) fail('threat map handlers missing: ' + missing.join(', '));
  else pass('threat map handlers present');

  const endpoints = ['https://raw.githubusercontent.com/aboutcode-org/aboutcode-mirror-kev/', 'https://ransom.privtools.eu/assets/recent.json', 'https://api.first.org/data/v1/epss', 'https://api.github.com/advisories'];
  const missingEndpoints = endpoints.filter((n) => app.indexOf(n) < 0);
  if (missingEndpoints.length) fail('threat map endpoints missing: ' + missingEndpoints.join(', '));
  else pass('threat map endpoints wired');

  const keys = ['tm-heading', 'tm-hint', 'tm-window', 'tm-window-7', 'tm-window-30', 'tm-window-90', 'tm-run', 'tm-clear', 'tm-loading', 'tm-done', 'tm-partial', 'tm-ransom', 'tm-days', 'tm-countries', 'tm-groups', 'tm-map', 'tm-total', 'tm-new', 'tm-ransom-use', 'tm-cve', 'tm-packages', 'tm-unknown-country'];
  const badKeys = keys.filter((k) => (app.split('"' + k + '":').length - 1) !== LANGS.length);
  if (badKeys.length) fail('threat map translations not in English: ' + badKeys.join(', '));
  else pass('threat map translations present in English');
})();

/* 13. Generic "send to case" button on tool outputs. */
(function sendToCase() {
  const surface = ['od-case-send-btn', 'huginCaseCapture', 'pre[id$="-out"]'];
  const missing = surface.filter((n) => app.indexOf(n) < 0);
  if (missing.length) fail('generic send-to-case missing: ' + missing.join(', '));
  else pass('generic send-to-case button for tool outputs');
})();

/* 14. RDAP tool, output exports and batch send. */
(function remainingTools() {
  if ((app.split('id="od-rdap-card"').length - 1) !== 1) fail('RDAP card missing or duplicated');
  else pass('RDAP card present');

  const surface = ['function odRdapLookup', 'window.odRdapLookup', 'https://rdap.org/', 'od-case-csv-btn', 'od-case-json-btn', 'huginCaseSendAll', '"sendAll":', '"sendAllDone":'];
  const missing = surface.filter((n) => app.indexOf(n) < 0);
  if (missing.length) fail('RDAP/export/batch-send missing: ' + missing.join(', '));
  else pass('RDAP lookup, CSV/JSON export and batch send present');

  const keys = ['rdap-heading', 'rdap-hint', 'rdap-label', 'rdap-ph', 'rdap-btn', 'tm-sector', 'tm-country-filter', 'tm-latest'];
  const badKeys = keys.filter((k) => (app.split('"' + k + '":').length - 1) !== LANGS.length);
  if (badKeys.length) fail('RDAP/threat-map translations not in English: ' + badKeys.join(', '));
  else pass('RDAP and threat-map filter translations present in English');
})();

/* 15. Input placeholders must be English - no Danish leftovers. */
(function englishPlaceholders() {
  const words = Buffer.from('ZnggZi5la3MuIGVsbGVyIG9nIHRpbCBmcmEgc2tyaXYgc8O4ZyBpbmR0YXN0IHZhbGdmcmkgdmFsZ2ZyaXQgZ2VtIG5hdm4gbsO4Z2xlIGtpbGRlciB2w6ZsZyBla3NlbXBlbCBiaWxsZWRlIGZpbHRyw6lyIGVuaGVkZXI=', 'base64').toString('utf8').split(' ');
  const danish = new RegExp('[\\u00e6\\u00f8\\u00e5\\u00c6\\u00d8\\u00c5]|\\b(?:' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i');
  const bad = [];
  for (const m of app.matchAll(/placeholder="([^"]*)"/g)) {
    if (danish.test(m[1]) && !bad.includes(m[1])) bad.push(m[1]);
  }
  if (bad.length) fail('non-English input placeholders: ' + bad.slice(0, 5).join(' | '));
  else pass('all input placeholders are English');
})();

/* 16. Visible markup text must be English - no Danish leftovers. */
(function englishMarkup() {
  const markup = stripBlocks(app);
  const words = Buffer.from('ZnggZi5la3MuIGVsbGVyIHPDuGcgc2tyaXYgaW5kdGFzdCB2w6ZsZyBuw7hnbGUga2lsZGVyIGZpbHRyw6lyIGVrc2VtcGVs', 'base64').toString('utf8').split(' ');
  const danish = new RegExp('[\\u00e6\\u00f8\\u00e5\\u00c6\\u00d8\\u00c5]|\\b(?:' + words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'i');
  const bad = [];
  for (const m of markup.matchAll(/>([^<>]+)</g)) {
    const t = m[1].trim();
    if (t && danish.test(t) && !bad.includes(t)) bad.push(t);
  }
  for (const m of markup.matchAll(/(placeholder|title|aria-label|alt|label|value)="([^"]*)"/g)) {
    if (danish.test(m[2]) && !bad.includes(m[2])) bad.push(m[2]);
  }
  if (bad.length) fail('non-English markup text: ' + bad.slice(0, 5).join(' | '));
  else pass('all visible markup text is English');
})();

console.log('');
if (failures) { console.error(failures + ' static check(s) failed'); process.exit(1); }
console.log('all static checks passed');
