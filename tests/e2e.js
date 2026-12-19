#!/usr/bin/env node
/* Browser checks for Hugin.html. Starts its own static server, then verifies
   the things only a real DOM can prove: no runtime errors, no CSS rendered as
   text, the loader colour ramp, and the diagnostics panel result.
   Skips cleanly (exit 0) when Playwright or its browser is not installed. */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.HUGIN_TEST_PORT || 8791);
let NEWER = '9.999';
try {
  const _cur = (fs.readFileSync(path.join(ROOT, 'Hugin.html'), 'utf8').match(/const HUGIN_VERSION = '([\d.]+)';/) || [])[1];
  if (_cur) { const _p = _cur.split('.'); NEWER = _p[0] + '.' + (Number(_p[1]) + 1); }
} catch (e) { }

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  console.log('skip  playwright not installed (npm i -D playwright && npx playwright install chromium)');
  process.exit(0);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'Hugin.html';
      if (rel === '__version.json') {
        const body = JSON.stringify({ v: NEWER, url: 'http://127.0.0.1:' + PORT + '/Hugin.html', note: 'e2e' });
        res.writeHead(200, { 'Content-Type': MIME['.json'] });
        return res.end(body);
      }
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); return res.end('not found');
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

let failures = 0;
const fail = (m) => { failures++; console.error('FAIL  ' + m); };
const pass = (m) => console.log('ok    ' + m);

(async () => {
  const server = await serve();
  let browser;
  try {
    browser = await chromium.launch();
  } catch (e) {
    server.close();
    console.log('skip  chromium not installed (npx playwright install chromium)');
    process.exit(0);
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  try {
    await page.goto('http://127.0.0.1:' + PORT + '/Hugin.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);

    /* 1. App boots without a runtime exception. */
    const runtime = await page.evaluate(() => (window.__odErrors || []).slice(0, 5));
    if (pageErrors.length) fail('page error: ' + pageErrors[0]);
    if (runtime.length) fail('runtime error logged: ' + JSON.stringify(runtime[0]).slice(0, 160));
    if (!pageErrors.length && !runtime.length) pass('app boots without runtime errors');

    /* 2. No CSS is rendered as text anywhere in the document. */
    const leak = await page.evaluate(() => {
      const txt = document.body.innerText || '';
      const m = txt.match(/[^\s]{0,40}\{[^}\n]{5,120}\}/g) || [];
      return m.filter((s) => /!important|background|display:|margin|font-/.test(s)).slice(0, 3);
    });
    if (leak.length) fail('CSS text rendered on page: ' + leak.join(' | '));
    else pass('no CSS text rendered on page');

    /* 3. Loader: blue chrome, no Om button, ring colour ramps red -> green. */
    const loader = await page.evaluate(() => {
      const screen = document.getElementById('od-bootscreen');
      if (!screen) return { missing: true };
      const before = { om: !!document.querySelector('.od-bs-om'), hud: getComputedStyle(screen).getPropertyValue('--hud').trim() };
      return before;
    });
    if (loader.missing) fail('boot screen element missing');
    else {
      if (loader.om) fail('loader still renders the Om button');
      else pass('loader has no Om button');
      if (loader.hud !== '#22d3ee' && loader.hud !== '#0e7490') fail('loader base colour is ' + loader.hud + ', expected #22d3ee (dark) or #0e7490 (light)');
      else pass('loader base colour matches the active theme');
    }

    const ramp = await page.evaluate(async () => {
      /* the app's own health check also writes progress; stop it so the ramp is deterministic */
      window.updIsRunning = false;
      if (window.clearInterval) {
        const highest = setInterval(() => {}, 999999);
        for (let i = 1; i <= highest; i++) clearInterval(i);
      }
      if (typeof window.odBootForceClose === 'function') { try { window.odBootForceClose(); } catch (e) {} }
      window.odBootOverlayOn = true;
      const out = [];
      for (const pct of [0, 25, 50, 75, 100]) {
        if (window.odRingLock) window.odRingLock(false);
        if (window.odRingApply) window.odRingApply(pct, true);
        if (window.odBootCardUpdate) window.odBootCardUpdate(pct);
        await new Promise((r) => setTimeout(r, 40));
        const s = document.getElementById('od-bootscreen');
        out.push(getComputedStyle(s).getPropertyValue('--ring').trim());
      }
      if (window.odRingLock) window.odRingLock(true);
      return out;
    });

    /* 3b. GitHub version register can fetch a newer version and start a download. */
    const vr = await page.evaluate(async () => {
      const el = document.getElementById('od-ver-reg-url');
      el.value = 'http://127.0.0.1:' + location.port + '/__version.json';
      await window.verRegFetch();
      const dl = document.getElementById('od-ver-download');
      const get = document.getElementById('od-ver-get');
      const badge = document.getElementById('od-ver-logo-badge');
      const lang = (document.getElementById('languageSelect') || {}).value || 'da';
      const expected = (typeof translations !== 'undefined' && translations[lang] && translations[lang]['ver-logo-badge']) || '';
      return {
        shown: !!dl && getComputedStyle(dl).display !== 'none',
        ver: dl ? dl.getAttribute('data-ver') : null,
        href: get ? get.getAttribute('href') : null,
        status: (document.getElementById('od-ver-reg-status') || {}).textContent || '',
        badgeShown: !!badge && getComputedStyle(badge).display !== 'none',
        badgeText: badge ? String(badge.textContent || '').trim() : '',
        badgeExpected: expected,
        badgeInLogo: !!(badge && badge.closest && badge.closest('.od-logo-wrap')),
        badgeInsideFrame: (() => {
          const logo = document.getElementById('od-logo-img');
          if (!badge || !logo) return false;
          const b = badge.getBoundingClientRect(), l = logo.getBoundingClientRect();
          /* the top-left logo is hidden in v9.695, so the badge lives directly in the top bar */
          if (!l.width || !l.height) {
            const tb = (document.querySelector('.topbar') || document.body).getBoundingClientRect();
            return b.width > 0 && b.height > 0 && b.left >= tb.left - 0.5 && b.right <= tb.right + 0.5 && b.top >= tb.top - 0.5 && b.bottom <= tb.bottom + 0.5;
          }
          return b.left >= l.left - 0.5 && b.right <= l.right + 0.5 && b.top >= l.top - 0.5 && b.bottom <= l.bottom + 0.5;
        })(),
        badgeClick: badge ? String(badge.getAttribute('onclick') || '') : ''
      };
    });
    if (!vr.shown || vr.ver !== NEWER || !/Hugin\.html/.test(vr.href || '')) fail('version register did not detect the newer build: ' + JSON.stringify(vr));
    else pass('version register detects newer GitHub build (v' + vr.ver + ')');
    if (!vr.badgeShown || !vr.badgeInLogo || !vr.badgeInsideFrame) fail('logo version badge is not visible inside the logo frame: ' + JSON.stringify(vr));
    else if (!vr.badgeText || vr.badgeText !== vr.badgeExpected) fail('logo version badge text is not the active-language reminder: ' + JSON.stringify(vr));
    else if (vr.badgeClick.indexOf('odOpenUpdateModule') < 0) fail('logo version badge does not open the update module');
    else pass('logo version badge shows "' + vr.badgeText + '" and opens updates');
    let dlStatus = '';
    try {
      dlStatus = await page.evaluate(async () => {
        /* headless Chromium cannot show a save dialog – force the download fallback */
        const real = window.showSaveFilePicker;
        window.showSaveFilePicker = undefined;
        try { await window.verRegDownload(); }
        finally { window.showSaveFilePicker = real; }
        return (document.getElementById('od-ver-reg-status') || {}).textContent || '';
      });
    } catch (e) {
      fail('version download threw: ' + String(e.message || e).slice(0, 120));
    }
    if (dlStatus && dlStatus.indexOf('Hugin-v' + NEWER + '.html') < 0) fail('version download status did not name the file: ' + dlStatus.slice(0, 120));
    else if (dlStatus) pass('version download starts with versioned filename (Hugin-v' + NEWER + '.html)');
    const saveOver = await page.evaluate(async () => {
      const real = window.showSaveFilePicker;
      let written = null, closed = false;
      window.showSaveFilePicker = async () => ({ name: 'Hugin.html', createWritable: async () => ({ write: async (b) => { written = b; }, close: async () => { closed = true; } }) });
      let st = '';
      try { await window.verRegDownload(); st = (document.getElementById('od-ver-reg-status') || {}).textContent || ''; }
      finally { window.showSaveFilePicker = real; }
      return { wrote: !!written, size: written ? written.size : 0, closed, status: st };
    });
    if (!saveOver.wrote || saveOver.size < 10000 || !saveOver.closed || saveOver.status.indexOf('Hugin.html') < 0) fail('save-over-current-file failed: ' + JSON.stringify(saveOver));
    else pass('version download can overwrite the current file');
    await page.evaluate(() => {
      localStorage.removeItem('od-ver-reg-url');
      localStorage.removeItem('od-ver-reg-cache');
      localStorage.removeItem('od-ver-reg-checked-at');
      const el = document.getElementById('od-ver-reg-url');
      if (el) el.value = el.getAttribute('data-od-default-url') || '';
    });

    /* 4. Diagnostics runs and reports no failing check. */
    const diag = await page.evaluate(async () => {
      if (typeof window.odSysDiagRun !== 'function') return { missing: true };
      const res = window.odSysDiagRun();
      await new Promise((r) => setTimeout(r, 50));
      const sum = document.getElementById('od-diag-summary');
      return { fail: res.rows.filter((r) => r.status !== 'ok'), summary: sum ? sum.textContent.replace(/\s+/g, ' ').trim() : '' };
    });
    if (diag.missing) fail('odSysDiagRun missing');
    else if (diag.fail.length) fail('diagnostics reports ' + diag.fail.length + ' problem(s): ' + diag.fail.map((r) => r.name + '=' + r.status).join(', '));
    else pass('diagnostics: ' + diag.summary.slice(0, 60));

    /* 5. Case engine: finding + hash + custody + signed export still work. */
    const evidence = await page.evaluate(async () => {
      const out = {};
      try {
        await window.huginCaseNew();
        const f = (id) => document.getElementById(id);
        f('hc-finding-title').value = 'e2e fund';
        f('hc-finding-type').value = 'domain';
        f('hc-finding-value').value = 'example.com';
        f('hc-finding-source').value = 'https://example.com';
        f('hc-finding-confidence').value = 'high';
        f('hc-finding-status').value = 'verified';
        f('hc-finding-tags').value = 'e2e';
        f('hc-finding-desc').value = 'test';
        await window.huginFindingAdd();
        await window.huginCaseSnapshot();
        await new Promise((r) => setTimeout(r, 60));
        const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
        const c = (db.cases || [])[0] || {};
        out.findings = (c.findings || []).length;
        out.evidence = ((c.findings || [])[0] || {}).evidence ? c.findings[0].evidence.length : 0;
        out.sha = ((c.findings || [])[0] || {}).evidence ? (c.findings[0].evidence[0].sha256 || '').length : 0;
        out.custody = (c.custody || []).length;
        out.snapshots = (c.snapshots || []).length;
        if (typeof window.huginCustodyVerify === 'function') out.chain = (await window.huginCustodyVerify(c)).ok;
        else out.chain = 'n/a';
      } catch (e) { out.error = String(e && e.message || e); }
      return out;
    });
    if (evidence.error) fail('case engine threw: ' + evidence.error);
    else if (evidence.findings !== 1 || evidence.evidence < 1 || evidence.sha !== 64) fail('finding/evidence hashing broken: ' + JSON.stringify(evidence));
    else if (evidence.custody < 2 || evidence.snapshots !== 1) fail('custody/snapshot broken: ' + JSON.stringify(evidence));
    else if (evidence.chain !== true) fail('custody chain did not verify: ' + JSON.stringify(evidence));
    else pass('case engine: hash, custody chain and snapshot ok');

    /* 5b. Vault: irreversible-password warning, encrypted backup, restore on a clean store. */
    const vault = await page.evaluate(async () => {
      const out = {};
      const f = (id) => document.getElementById(id);
      localStorage.removeItem('hugin_keys_vault_v1');
      localStorage.removeItem('hugin_keys_vault_meta_v1');
      if (f('api-key-virustotal')) f('api-key-virustotal').value = 'VT-TEST-123';
      const origConfirm = window.confirm, origPrompt = window.prompt;

      /* declining the warning must abort */
      const seen = [];
      window.confirm = (m) => { seen.push(m); return false; };
      window.prompt = () => 'vaultpass123';
      await window.odVaultEnable();
      out.warnFirst = /IKKE gendannes|cannot be recovered|NICHT wiederhergestellt|NO se puede recuperar|无法恢复|НЕВОЗМОЖНО/i.test(seen[0] || '');
      out.declineAborts = !window.odVaultEnabled();

      /* accept warning + backup offer */
      let answers = [true, true];
      window.confirm = () => (answers.length ? answers.shift() : true);
      const prompts = ['vaultpass123', 'vaultpass123'];
      window.prompt = () => prompts.shift();
      const captured = [];
      const OrigBlob = window.Blob;
      window.Blob = function (parts, o) { try { captured.push(String(parts[0])); } catch (e) {} return new OrigBlob(parts, o); };
      await window.odVaultEnable();
      window.Blob = OrigBlob;
      out.enabled = window.odVaultEnabled();
      const text = captured.find((t) => /"hugin-vault-backup"/.test(t));
      out.backupEncrypted = !!text && !text.includes('VT-TEST-123');

      /* wipe (new machine) and restore */
      localStorage.removeItem('hugin_keys_vault_v1');
      localStorage.removeItem('hugin_keys_vault_meta_v1');
      window.prompt = () => 'vaultpass123';
      window.confirm = () => true;
      const mk = (t) => { const fi = new File([t], 'b.json'); const dt = new DataTransfer(); dt.items.add(fi); return { target: { files: dt.files, value: '' } }; };
      await window.odVaultBackupImport(mk(text));
      await new Promise((r) => setTimeout(r, 60));
      out.restored = window.odVaultEnabled() && f('api-key-virustotal') && f('api-key-virustotal').value === 'VT-TEST-123';

      /* wrong password and bad file must not destroy the vault */
      const before = localStorage.getItem('hugin_keys_vault_v1');
      window.prompt = () => 'wrongpass999';
      await window.odVaultBackupImport(mk(text));
      out.wrongPwSafe = localStorage.getItem('hugin_keys_vault_v1') === before;
      await window.odVaultBackupImport(mk('{"type":"nope"}'));
      out.badFileSafe = localStorage.getItem('hugin_keys_vault_v1') === before;

      /* clean up so later tests see no vault */
      window.odVaultLock('silent');
      localStorage.removeItem('hugin_keys_vault_v1');
      localStorage.removeItem('hugin_keys_vault_meta_v1');
      window.odVaultSync();
      window.confirm = origConfirm; window.prompt = origPrompt;
      return out;
    });
    if (!vault.warnFirst || !vault.declineAborts) fail('vault enable warning missing or ignored: ' + JSON.stringify(vault));
    else if (!vault.enabled || !vault.backupEncrypted) fail('vault backup missing or not encrypted: ' + JSON.stringify(vault));
    else if (!vault.restored) fail('vault restore on clean store failed: ' + JSON.stringify(vault));
    else if (!vault.wrongPwSafe || !vault.badFileSafe) fail('bad restore input damaged the vault: ' + JSON.stringify(vault));
    else pass('vault: warning, encrypted backup, clean restore, bad input rejected');

    /* 5c. Governance: custody actor, retention expiry, GDPR anonymize + purge. */
    const gov = await page.evaluate(async () => {
      const out = {};
      const f = (id) => document.getElementById(id);
      const db = () => JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
      await window.huginCaseNew();
      window.huginCaseField('owner', 'Alice');
      await new Promise((r) => setTimeout(r, 60));
      f('hc-finding-title').value = 'Gov fund'; f('hc-finding-type').value = 'ip'; f('hc-finding-value').value = '9.9.9.9';
      f('hc-finding-desc').value = 'personal data';
      await window.huginFindingAdd();
      await new Promise((r) => setTimeout(r, 60));
      out.actorInCustody = (db().custody || []).some((e) => e.actor === 'Alice');
      out.chainOk = (await window.huginCustodyVerify(db())).ok;
      window.huginActorSet('Bob');
      out.actorStored = window.huginActorGet() === 'Bob';
      window.huginRetentionSet(30);
      out.retentionDays = window.huginRetentionDays();
      const st = JSON.parse(localStorage.getItem('hugin_case_management_v1'));
      st.cases[0].updatedAt = new Date(Date.now() - 40 * 86400000).toISOString();
      localStorage.setItem('hugin_case_management_v1', JSON.stringify(st));
      window.huginCaseReload();
      out.expiredList = window.huginRetentionList().length;
      window.confirm = () => true;
      await window.huginCaseAnonymize(db().id);
      await new Promise((r) => setTimeout(r, 60));
      const c2 = db();
      out.anonymized = c2.owner === '' && (c2.findings[0] || {}).description === '' && !!c2.anonymizedAt;
      out.anonChainOk = (await window.huginCustodyVerify(c2)).ok;
      await window.huginCasePurge(c2.id);
      await new Promise((r) => setTimeout(r, 40));
      out.purged = !JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases.some((x) => x.id === c2.id);
      window.huginRetentionSet(0);
      return out;
    });
    if (!gov.actorInCustody || !gov.chainOk) fail('custody actor missing or chain broken: ' + JSON.stringify(gov));
    else if (!gov.actorStored || gov.retentionDays !== 30 || gov.expiredList !== 1) fail('actor/retention broken: ' + JSON.stringify(gov));
    else if (!gov.anonymized || !gov.anonChainOk) fail('GDPR anonymize broken: ' + JSON.stringify(gov));
    else if (!gov.purged) fail('GDPR purge broken: ' + JSON.stringify(gov));
    else pass('governance: custody actor, retention, anonymize + purge ok');

    /* 6a. Signing key can be exported, and an external fingerprint can be registered. */
    const trust = await page.evaluate(async () => {
      const out = {};
      const captured = [];
      const OrigBlob = window.Blob;
      window.Blob = function (parts, o) { try { captured.push(String(parts[0])); } catch (e) {} return new OrigBlob(parts, o); };
      await window.huginCaseNew();
      await window.huginTrustExport();
      window.Blob = OrigBlob;
      const text = captured.find((t) => /"hugin-signing-key"/.test(t));
      out.exported = !!text;
      const doc = JSON.parse(text || '{}');
      out.fingerprintOk = typeof doc.fingerprint === 'string' && doc.fingerprint.length === 64;
      out.signed = !!doc.integrity;

      localStorage.removeItem('hugin_case_trusted_key_v1');
      localStorage.removeItem('hugin_case_external_trust_v1');
      window.prompt = () => 'Recipient';
      const mk = (n, t) => { const f = new File([t], n); const dt = new DataTransfer(); dt.items.add(f); return { target: { files: dt.files, value: '' } }; };
      await window.huginTrustImport(mk('k.json', text));
      await new Promise((r) => setTimeout(r, 50));
      out.registered = window.huginExternalTrustList().length;
      out.statusExternal = window.huginTrustStatus(doc.fingerprint).state;
      out.statusUnknown = window.huginTrustStatus('f'.repeat(64)).state;

      /* a forged key file must be rejected */
      const forged = JSON.parse(text);
      forged.fingerprint = 'a'.repeat(64);
      await window.huginTrustImport(mk('forged.json', JSON.stringify(forged)));
      await new Promise((r) => setTimeout(r, 50));
      out.rejectedForged = window.huginExternalTrustList().length === 1;
      return out;
    });
    if (!trust.exported || !trust.fingerprintOk || !trust.signed) fail('signing key export broken: ' + JSON.stringify(trust));
    else if (trust.registered !== 1 || trust.statusExternal !== 'match' || trust.statusUnknown !== 'none') fail('external trust registry broken: ' + JSON.stringify(trust));
    else if (!trust.rejectedForged) fail('forged key file was accepted');
    else pass('signing key export + external fingerprint trust ok');

    /* 6b. Time attestation: manual entry, signed file, idempotent import, tamper rejection. */
    const timed = await page.evaluate(async () => {
      const out = {};
      const db = () => JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
      const seq = ['TSA receipt 42', '2026-12-03T10:00:00Z'];
      window.prompt = () => seq.shift();
      await window.huginCaseNew();
      await window.huginTimeAttestationManual();
      await new Promise((r) => setTimeout(r, 50));
      out.created = (db().timeAttestations || []).length;

      const captured = [];
      const OrigBlob = window.Blob;
      window.Blob = function (parts, o) { try { captured.push(String(parts[0])); } catch (e) {} return new OrigBlob(parts, o); };
      await window.huginTimeAttestationFile();
      window.Blob = OrigBlob;
      const text = captured.find((t) => /"hugin-time-attestation"/.test(t));
      out.fileOk = !!text;
      const doc = JSON.parse(text || '{}');
      out.fileSigned = !!doc.integrity;

      const wipe = () => { const st = JSON.parse(localStorage.getItem('hugin_case_management_v1')); st.cases[0].timeAttestations = []; localStorage.setItem('hugin_case_management_v1', JSON.stringify(st)); };
      const mk = (n, t) => { const f = new File([t], n); const dt = new DataTransfer(); dt.items.add(f); return { target: { files: dt.files, value: '' } }; };
      wipe();
      await window.huginTimeAttestationImport(mk('t.json', text));
      await new Promise((r) => setTimeout(r, 50));
      out.restored = (db().timeAttestations || []).length;
      out.flags = !!(db().timeAttestations[0] || {}).verifiedAt;

      /* importing the same file again must not duplicate */
      await window.huginTimeAttestationImport(mk('t.json', text));
      await new Promise((r) => setTimeout(r, 50));
      out.idempotent = (db().timeAttestations || []).length === out.restored;

      /* tampered timestamp must be rejected */
      const bad = JSON.parse(text);
      bad.attestations[0].ts = '2030-01-01T00:00:00Z';
      wipe();
      await window.huginTimeAttestationImport(mk('bad.json', JSON.stringify(bad)));
      await new Promise((r) => setTimeout(r, 50));
      out.tamperRejected = (db().timeAttestations || []).length === 0;
      return out;
    });
    if (!timed.created || !timed.fileOk || !timed.fileSigned) fail('time attestation creation/export broken: ' + JSON.stringify(timed));
    else if (timed.restored !== 1 || !timed.flags) fail('time attestation import broken: ' + JSON.stringify(timed));
    else if (!timed.idempotent) fail('re-importing an attestation duplicated it');
    else if (!timed.tamperRejected) fail('tampered time attestation was accepted');
    else pass('time attestation: manual entry, signed file, idempotent import, tamper rejected');

    /* 6. Standard formats round-trip: export -> import into a new case. */
    const roundtrip = await page.evaluate(async () => {
      const out = {};
      await window.huginCaseNew();
      const f = (id) => document.getElementById(id);
      f('hc-finding-title').value = 'Roundtrip host';
      f('hc-finding-type').value = 'ip';
      f('hc-finding-value').value = '198.51.100.7';
      f('hc-finding-source').value = 'https://example.org';
      f('hc-finding-confidence').value = 'high';
      f('hc-finding-status').value = 'verified';
      f('hc-finding-tags').value = 'rt';
      f('hc-finding-desc').value = 'rt';
      await window.huginFindingAdd();
      await new Promise((r) => setTimeout(r, 60));

      const captured = [];
      const OrigBlob = window.Blob;
      window.Blob = function (parts, opts) { try { captured.push(String(parts[0])); } catch (e) {} return new OrigBlob(parts, opts); };
      await window.huginCaseExportStix();
      await window.huginCaseExportGraphml();
      await window.huginCaseExportCsv();
      await window.huginCaseExportMisp();
      window.Blob = OrigBlob;
      out.manifests = captured.filter((t) => /"integrity"/.test(t)).length;
      out.formats = ['bundle', '<graphml', 'case_id,case_title', '"Event"'].map((needle) => captured.some((t) => t.indexOf(needle) >= 0));

      const text = {
        stix: captured.find((t) => /"type":\s*"bundle"/.test(t)),
        graphml: captured.find((t) => /<graphml/i.test(t)),
        csv: captured.find((t) => /^case_id,case_title/.test(t)),
        misp: captured.find((t) => /"Event"/.test(t))
      };
      await window.huginCaseNew();
      const mk = (n, t) => { const file = new File([t], n); const dt = new DataTransfer(); dt.items.add(file); return { target: { files: dt.files, value: '' } }; };
      for (const k of ['stix', 'misp', 'graphml', 'csv']) await window.huginCaseImportStandard(mk('x.' + k, text[k]));
      await new Promise((r) => setTimeout(r, 80));
      const c = JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
      out.imported = (c.findings || []).length;
      out.keptValue = (c.findings || []).some((x) => x.value === '198.51.100.7');
      out.keptTags = (c.findings || []).some((x) => (x.tags || []).indexOf('rt') >= 0);
      out.relations = (c.findings || []).reduce((a, x) => a + (x.relations || []).length, 0);
      return out;
    });
    if (roundtrip.manifests !== 4) fail('expected 4 signed manifests, got ' + roundtrip.manifests);
    else if (roundtrip.formats.some((v) => !v)) fail('export missing a format: ' + JSON.stringify(roundtrip.formats));
    else if (roundtrip.imported < 4 || !roundtrip.keptValue) fail('import round-trip lost data: ' + JSON.stringify(roundtrip));
    else pass('formats round-trip (4 exported / ' + roundtrip.imported + ' imported, tags+relations kept)');

    /* 7. PDF report builds with a hash manifest and custody chain. */
    const pdf = await page.evaluate(async () => {
      await window.huginCasePdfReport();
      await new Promise((r) => setTimeout(r, 300));
      const fr = [...document.querySelectorAll('iframe')].find((x) => (x.srcdoc || '').length > 500);
      if (!fr) return { missing: true };
      const html = fr.srcdoc;
      return { sha: /SHA-256/.test(html), custody: /K\u00e6de|Chain of custody|custody/i.test(html), findings: /Roundtrip host|finding/i.test(html), len: html.length };
    });
    if (pdf.missing) fail('PDF report frame was not created');
    else if (!pdf.sha || !pdf.custody) fail('PDF report missing manifest or custody: ' + JSON.stringify(pdf));
    else pass('PDF report builds (' + pdf.len + ' bytes, manifest + custody present)');

    /* 5c2. Misplaced Quick Tools now live in Network / Identity tabs. */
    const moved = await page.evaluate(() => {
      const has = (tab, id) => !!document.querySelector('#' + tab + ' #' + id);
      return {
        net: has('bc-net-tab', 'rep-target') && has('bc-net-tab', 'dns-input') && has('bc-net-tab', 'url-analyzer-input'),
        id: has('bc-id-tab', 'od-soc-card') && has('bc-id-tab', 'od-eml-card'),
        gone: !document.querySelector('#tools-tab #dns-input') && !document.querySelector('#tools-tab #od-soc-card'),
        nav: !document.querySelector('#od-tool-nav [data-od-tool-group="net"]') && !document.querySelector('#od-tool-nav [data-od-tool-group="id"]')
      };
    });
    if (!(moved.net && moved.id && moved.gone && moved.nav)) fail('Quick Tools move incomplete: ' + JSON.stringify(moved));
    else pass('Quick Tools: network and identity tools moved to their tabs');

    /* 5c3. IOC pivot classifies a selector and links the matching engines. */
    const ioc = await page.evaluate(async () => {
      const tab = document.querySelector('li[data-key="tab-bc-net"]');
      if (!tab) return { skip: true };
      tab.click();
      await new Promise((r) => setTimeout(r, 1200));
      const inp = document.getElementById('od-ioc-input');
      const run = document.querySelector('#bc-net-tab button[onclick="odIocPivotRun()"]');
      if (!inp || !run) return { skip: true, missing: true };
      inp.value = 'example.com';
      run.click();
      await new Promise((r) => setTimeout(r, 250));
      const out = document.getElementById('od-ioc-out');
      const links = out ? Array.from(out.querySelectorAll('a[href]')).map((a) => a.href) : [];
      const type = out && out.querySelector('b') ? out.querySelector('b').textContent : '';
      return {
        n: links.length,
        crt: links.some((h) => h.indexOf('crt.sh') >= 0),
        dnsviz: links.some((h) => h.indexOf('dnsviz.net/d/example.com') >= 0),
        type: type
      };
    });
    if (ioc.skip) { if (ioc.missing) fail('IOC pivot card not reachable in the Network tab'); }
    else if (ioc.n > 0 && ioc.crt && ioc.dnsviz) pass('IOC pivot: selector classified and engines linked (' + ioc.type + ')');
    else fail('IOC pivot output incomplete: ' + JSON.stringify(ioc));

    /* 5d. Quick Tools hubs: switching a sub-tab keeps the other hubs in place. */
    const qt = await page.evaluate(async () => {
      const tools = document.querySelector('li[data-key="tab-tools"]');
      if (!tools) return { skip: true };
      tools.click();
      await new Promise((r) => setTimeout(r, 1400));
      const textHub = document.getElementById('od-hub-tools-text');
      const hashHub = document.getElementById('od-hub-tools-hash');
      if (!textHub || !hashHub) return { skip: true };
      textHub.open = true; hashHub.open = true;
      const tabs = [...textHub.querySelectorAll('.od-hub-tab')];
      const orderBefore = [...document.getElementById('od-tools-hubs').children].map((x) => x.id).join(',');
      tabs[tabs.findIndex((t) => /RegEx/.test(t.textContent))].click();
      await new Promise((r) => setTimeout(r, 220));
      const rx = document.getElementById('od-regex-card');
      const rxShown = !!rx && !rx.closest('.od-hub-panel').hidden && rx.getBoundingClientRect().height > 0;
      const orderAfter = [...document.getElementById('od-tools-hubs').children].map((x) => x.id).join(',');
      return { orderOk: orderBefore === orderAfter, rxShown };
    });
    if (qt.skip) pass('Quick Tools hubs: skipped (not present)');
    else if (!qt.orderOk || !qt.rxShown) fail('Quick Tools hub switching hid the active card or reordered hubs: ' + JSON.stringify(qt));
    else pass('Quick Tools hubs: sub-tab switching shows the active card and keeps hub order');

    /* 5e. Hub sub-tabs expose one active tabpanel and open the active member card. */
    const indep = await page.evaluate(async () => {
      const hub = document.getElementById('od-hub-tools-text');
      if (!hub) return { skip: true };
      const tabs = [...hub.querySelectorAll('.od-hub-tab')];
      const snap = [];
      for (let i = 0; i < Math.min(2, tabs.length); i++) {
        tabs[i].click();
        await new Promise((r) => setTimeout(r, 160));
        const panels = [...hub.querySelectorAll('.od-hub-panel')];
        const openPanels = panels.filter((p) => !p.hidden).length;
        const selected = tabs.filter((t) => t.getAttribute('aria-selected') === 'true').length;
        const active = panels.find((p) => !p.hidden);
        const member = active && active.querySelector('details.card');
        snap.push({ openPanels, selected, memberOpen: !!member && member.open, kbd: tabs[i].tabIndex === 0 });
      }
      return { snap };
    });
    if (!indep.skip && indep.snap.length === 2 && indep.snap.every((x) => x.openPanels === 1 && x.selected === 1 && x.memberOpen && x.kbd)) pass('Quick Tools hub sub-tabs: one active panel, ARIA selected and open member body');
    else if (!indep.skip) fail('Quick Tools hub sub-tabs broken: ' + JSON.stringify(indep.snap));

    /* 5f. Top-menu tooltip portal: opaque, on top, clamped, native tip hidden (v9.529). */
    let tipState = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        const prev = document.querySelector('[data-od-tip-portal]');
        if (prev) prev.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, cancelable: true, view: window, relatedTarget: null }));
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => {
        document.querySelector('#om-open-btn').dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true, view: window }));
      });
      await page.waitForTimeout(700);
      tipState = await page.evaluate(() => {
      const t = document.getElementById('od-tip-portal');
      if (!t) return { missing: true };
      const cs = getComputedStyle(t);
      const r = t.getBoundingClientRect();
      const src = document.querySelector('[data-od-tip-portal]');
      const bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
      const parts = bg ? bg[1].split(',').map((x) => Number(x.trim())) : [];
      const opaque = parts.length < 4 || parts[3] === 1;
      return {
        opacity: Number(cs.opacity),
        z: Number(cs.zIndex),
        opaque,
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
        nativeAfter: src ? getComputedStyle(src, '::after').display : 'missing'
      };
      });
      if (tipState.missing || tipState.opacity > 0.9) break;
      await page.waitForTimeout(500);
      tipState = await page.evaluate(() => {
        const t = document.getElementById('od-tip-portal');
        if (!t) return { missing: true };
        const cs = getComputedStyle(t);
        const r = t.getBoundingClientRect();
        const src = document.querySelector('[data-od-tip-portal]');
        const bg = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
        const parts = bg ? bg[1].split(',').map((x) => Number(x.trim())) : [];
        const opaque = parts.length < 4 || parts[3] === 1;
        return { opacity: Number(cs.opacity), z: Number(cs.zIndex), opaque, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, nativeAfter: src ? getComputedStyle(src, '::after').display : 'missing' };
      });
      if (tipState.missing || tipState.opacity > 0.9) break;
    }
    if (tipState.missing) fail('top-menu tooltip portal missing');
    else if (!(tipState.opacity > 0.9 && tipState.z >= 9999 && tipState.opaque && tipState.inside && tipState.nativeAfter === 'none')) fail('top-menu tooltip portal is not opaque/on top/clamped: ' + JSON.stringify(tipState));
    else pass('top-menu tooltip portal: opaque, on top and clamped inside the viewport');
    await page.evaluate(() => {
      const src = document.querySelector('[data-od-tip-portal]');
      if (src) src.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, cancelable: true, view: window }));
    });
    await page.waitForTimeout(300);
    const tipGone = await page.evaluate(() => {
      const p = document.getElementById('od-tip-portal');
      return { ok: !document.querySelector('[data-od-tip-portal]') && Number(getComputedStyle(p).opacity) === 0, src: !!document.querySelector('[data-od-tip-portal]'), opacity: p ? getComputedStyle(p).opacity : null };
    });
    if (tipGone.ok) pass('top-menu tooltip portal hides when the pointer leaves');
    else fail('top-menu tooltip portal stays visible after mouse leave: ' + JSON.stringify(tipGone));

    /* 5d. New key-free OSINT tools: cards reachable in their tabs and canned results render. */
    const osint = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const show = (sel) => { const t = document.querySelector(sel); if (t) t.click(); };
      show('li[data-key="tab-bc-net"]');
      await sleep(400);
      const ids = ['od-cve-card', 'od-threatmap-card'];
      const cards = ids.map((id) => {
        const el = document.getElementById(id);
        return el ? { id, visible: !!document.querySelector('#bc-net-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' } : { id, missing: true };
      });
      show('li[data-key="tab-bc-id"]');
      await sleep(300);
      const leiEl = document.getElementById('od-lei-card');
      cards.push(leiEl ? { id: 'od-lei-card', visible: !!document.querySelector('#bc-id-tab #od-lei-card') && !leiEl.hasAttribute('data-od-hidden') && getComputedStyle(leiEl).display !== 'none' } : { id: 'od-lei-card', missing: true });
      const movedIds = ['od-ipintel-card', 'od-ct-card', 'od-asn-card'];
      const moved = movedIds.map((id) => {
        const el = document.getElementById(id);
        return { id, inNetTab: !!document.querySelector('#bc-net-tab #' + id), grouped: el ? el.hasAttribute('data-od-tool-group') : null };
      });
      show('li[data-key="tab-bc-net"]');
      await sleep(400);
      moved.forEach((m) => {
        const el = document.getElementById(m.id);
        if (el) { const p = el.closest('.od-hub-panel'); const hub = p && p.closest('.od-hub'); if (hub) hub.open = true; const tb = hub && hub.querySelector('.od-hub-tab[aria-controls="' + p.id + '"]'); if (tb) tb.click(); }
        m.visible = el ? (!el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' && el.offsetHeight > 0) : false;
      });
      await sleep(100);
      const fns = ['odIpIntel', 'odCveLookup', 'odCtSubdomains', 'odAsnLookup', 'odLeiLookup'].every((n) => typeof window[n] === 'function');
      const realFetch = window.odFetch;
      window.odFetch = async (url) => {
        let body = {};
        if (url.indexOf('internetdb') >= 0) body = { ports: [80, 443], hostnames: ['h.test'], vulns: ['CVE-2020-0001'] };
        else if (url.indexOf('ipwho.is') >= 0) body = { success: true, city: 'Testby', country: 'Danmark', country_code: 'DK', connection: { asn: 12345, org: 'Test Org' }, timezone: { id: 'Europe/Copenhagen', utc: '+01:00' } };
        else if (url.indexOf('cveawg') >= 0) body = { cveMetadata: { state: 'PUBLISHED', datePublished: '2020-01-01T00:00:00.000Z' }, containers: { cna: { descriptions: [{ lang: 'en', value: 'Canned description' }], metrics: [{ cvssV3_1: { baseScore: 9.8, baseSeverity: 'CRITICAL', vectorString: 'CVSS:3.1/AV:N' } }], problemTypes: [{ descriptions: [{ cweId: 'CWE-79' }] }], references: [{ url: 'https://example.test/ref' }] } } };
        else if (url.indexOf('services.nvd.nist.gov') >= 0) body = { vulnerabilities: [{ cve: { id: 'CVE-2020-0001', vulnStatus: 'Analyzed', published: '2020-01-01T00:00:00.000', descriptions: [{ lang: 'en', value: 'Canned NVD description' }], metrics: { cvssMetricV31: [{ cvssData: { version: '3.1', baseScore: 9.8, baseSeverity: 'CRITICAL', vectorString: 'CVSS:3.1/AV:N' } }] }, weaknesses: [{ description: [{ value: 'CWE-79' }] }], references: [{ url: 'https://example.test/nvd' }], cisaExploitAdd: '2022-01-01', cisaVulnerabilityName: 'Canned KEV' } }] };
        else if (url.indexOf('crt.sh') >= 0) body = [{ name_value: 'a.example.com\n*.b.example.com' }, { name_value: 'example.com' }];
        else if (url.indexOf('prefix-overview') >= 0) body = { status: 'ok', data: { resource: '8.8.8.0/24', announced: true, asns: [{ asn: 15169, holder: 'Google LLC' }], block: { resource: '8.0.0.0/8', desc: 'Administered by ARIN' }, related_prefixes: ['8.0.0.0/9'] } };
        else if (url.indexOf('as-overview') >= 0) body = { status: 'ok', data: { type: 'as', resource: '15169', holder: 'GOOGLE - Google LLC', announced: true, block: { resource: '13312-15359', desc: 'Assigned by ARIN' } } };
        else if (url.indexOf('asn-neighbours') >= 0) body = { status: 'ok', data: { neighbour_counts: { left: 1, right: 2, unique: 3 }, neighbours: [{ asn: 3356, type: 'left', power: 10 }] } };
        else if (url.indexOf('gleif.org') >= 0) body = { meta: { pagination: { total: 1 } }, data: [{ id: 'HWUPKR0MPOU8FGXBT394', attributes: { lei: 'HWUPKR0MPOU8FGXBT394', entity: { legalName: { name: 'Apple Inc.', language: 'en' }, status: 'ACTIVE', jurisdiction: 'US-CA', legalForm: { id: 'H1UM', other: null }, legalAddress: { addressLines: ['1 Apple Park Way'], city: 'Cupertino', region: 'US-CA', country: 'US', postalCode: '95014' }, registeredAs: '806592' }, registration: { status: 'ISSUED', lastUpdateDate: '2026-03-03T16:34:33Z' } } }] };
        else if (url.indexOf('raw.githubusercontent.com') >= 0) body = { catalogVersion: '2026.12.04', vulnerabilities: [{ cveID: 'CVE-2026-0001', vendorProject: 'Acme', product: 'Router', dateAdded: new Date().toISOString().slice(0, 10), knownRansomwareCampaignUse: 'Known' }, { cveID: 'CVE-2020-0002', vendorProject: 'Old', product: 'Thing', dateAdded: '2020-01-01', knownRansomwareCampaignUse: 'Unknown' }] };
        else if (url.indexOf('ransom.privtools.eu') >= 0) body = [
          { post_title: 'A Corp', group_name: "<a href='/group/alpha/'>Alpha</a>", discovered: new Date().toISOString(), country: 'US', activity: 'Technology' },
          { post_title: 'B GmbH', group_name: 'Beta', discovered: new Date().toISOString(), country: 'DE', activity: 'Manufacturing' },
          { post_title: 'Old Victim', group_name: 'Gamma', discovered: '2020-01-01T00:00:00Z', country: 'FR', activity: 'Retail' }
        ];
        else if (url.indexOf('api.first.org') >= 0) body = { data: [{ cve: 'CVE-2020-0001', epss: '0.42', percentile: '0.9' }] };
        else if (url.indexOf('api.github.com/advisories') >= 0) body = [{ ghsa_id: 'GHSA-test-0000', summary: 'Malicious package test', severity: 'critical', published_at: '2026-12-01T00:00:00Z' }];
        else if (url.indexOf('api.osv.dev') >= 0) body = { vulns: [{ id: 'GHSA-test-0001', aliases: ['CVE-2020-0001'], summary: 'Canned OSV vuln', database_specific: { severity: 'HIGH' }, affected: [{ ranges: [{ events: [{ introduced: '0' }, { fixed: '1.2.3' }] }] }], references: [{ url: 'https://example.test/osv' }], modified: '2026-01-01T00:00:00Z' }] };
        else if (url.indexOf('rdap.org') >= 0) body = { ldhName: 'EXAMPLE.COM', status: ['active'], events: [{ eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' }, { eventAction: 'expiration', eventDate: '2027-08-13T04:00:00Z' }, { eventAction: 'last changed', eventDate: '2026-08-14T07:01:38Z' }], nameservers: [{ ldhName: 'A.IANA-SERVERS.NET' }, { ldhName: 'B.IANA-SERVERS.NET' }], secureDNS: { delegationSigned: true }, entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'Example Registrar']]] }] };
        return { ok: true, status: 200, json: async () => body };
      };
      document.getElementById('od-ipintel-input').value = '8.8.8.8';
      document.getElementById('od-cve-input').value = 'CVE-2020-0001';
      document.getElementById('od-ct-input').value = 'example.com';
      document.getElementById('od-asn-input').value = '8.8.8.8';
      document.getElementById('od-lei-input').value = 'Apple Inc.';
      document.getElementById('od-osv-input').value = 'npm:lodash@4.17.20';
      document.getElementById('od-rdap-input').value = 'example.com';
      await window.odIpIntel();
      await window.odCveLookup();
      await window.odCtSubdomains();
      await window.odAsnLookup();
      await window.odLeiLookup();
      await window.odOsvLookup();
      await window.odRdapLookup();
      await window.odThreatMapRun();
      document.getElementById('od-threatmap-sector').value = 'Technology';
      await window.odThreatMapRun();
      const tmSector = document.getElementById('od-threatmap-out').textContent;
      document.getElementById('od-threatmap-sector').value = '';
      await window.odThreatMapRun();
      window.odFetch = realFetch;
      return {
        cards,
        moved,
        fns,
        ip: document.getElementById('od-ipintel-out').textContent,
        cve: document.getElementById('od-cve-out').textContent,
        ct: document.getElementById('od-ct-out').textContent,
        asn: document.getElementById('od-asn-out').textContent,
        lei: document.getElementById('od-lei-out').textContent,
        osv: document.getElementById('od-osv-out').textContent,
        rdap: document.getElementById('od-rdap-out').textContent,
        tmSector,
        tm: document.getElementById('od-threatmap-out').textContent,
        tmMarkers: document.querySelectorAll('#od-threatmap-map .leaflet-interactive').length
      };
    });
    const osintOk = osint.fns && osint.cards.every((c) => c.visible)
      && osint.moved.every((m) => m.inNetTab && m.grouped === false && m.visible)
      && osint.ip.indexOf('ASN: AS12345') >= 0 && osint.ip.indexOf('Ports: 80, 443') >= 0
      && osint.cve.indexOf('CVSS: 9.8 CRITICAL') >= 0 && osint.cve.indexOf('Canned description') >= 0 && osint.cve.indexOf('CISA KEV: Canned KEV') >= 0
      && osint.ct.indexOf('a.example.com') >= 0 && osint.ct.indexOf('b.example.com') >= 0
      && osint.asn.indexOf('Prefix: 8.8.8.0/24 (announced)') >= 0 && osint.asn.indexOf('Holder: GOOGLE - Google LLC') >= 0 && osint.asn.indexOf('Neighbours: 3 unique') >= 0 && osint.asn.indexOf('power 10') >= 0
      && osint.lei.indexOf('Apple Inc.') >= 0 && osint.lei.indexOf('LEI: HWUPKR0MPOU8FGXBT394') >= 0 && osint.lei.indexOf('Jurisdiction: US-CA') >= 0 && osint.lei.indexOf('Address: 1 Apple Park Way, 95014 Cupertino US-CA US') >= 0;

    /* 5d-1. Generic send-to-case button on tool outputs. */
    const sendCase = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const pre = document.getElementById('od-ipintel-out');
      const row = pre ? pre.previousElementSibling : null;
      const btn = row ? row.querySelector('.od-case-send-btn') : null;
      const hasGraph = !!(row && row.querySelector('.od-case-graph-btn'));
      const hasCopy = !!(row && row.querySelector('.od-case-copy-btn'));
      const files = [];
      const realDl = window.gtDownload;
      window.gtDownload = (name, content, mime) => files.push({ name, content, mime });
      const total = document.querySelectorAll('.od-case-send-btn').length;
      const KEY = 'hugin_case_management_v1', ACT = 'od-case-active';
      const prev = localStorage.getItem(KEY), prevAct = localStorage.getItem(ACT);
      const count = () => ((JSON.parse(localStorage.getItem(KEY) || '{}').cases) || []).reduce((a, c) => a + ((c.findings || []).length), 0);
      const before = count();
      if (btn) btn.click();
      const csvBtn = row ? row.querySelector('.od-case-csv-btn') : null;
      const jsonBtn = row ? row.querySelector('.od-case-json-btn') : null;
      if (csvBtn) csvBtn.click();
      if (jsonBtn) jsonBtn.click();
      window.gtDownload = realDl;
      await sleep(1500);
      const after = count();
      if (prev === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, prev);
      if (prevAct === null) localStorage.removeItem(ACT); else localStorage.setItem(ACT, prevAct);
      return { hasBtn: !!btn, hasGraph, hasCopy, total, before, after, files: files.map((f) => ({ name: f.name, mime: f.mime, head: f.content.slice(0, 90) })), text: pre ? pre.textContent.slice(0, 60) : '' };
    });
    const expOk = sendCase.files && sendCase.files.length === 2 && /\.csv$/.test(sendCase.files[0].name) && sendCase.files[0].head.indexOf('line') === 0 && /\.json$/.test(sendCase.files[1].name) && sendCase.files[1].head.indexOf('"tool"') >= 0;
    if (!sendCase.hasBtn || !sendCase.hasGraph || !sendCase.hasCopy || !expOk || sendCase.total < 20 || !(sendCase.after > sendCase.before)) fail('generic send-to-case failed: ' + JSON.stringify(sendCase));
    else pass('generic action row on tool outputs: case, graph, copy, CSV and JSON (' + sendCase.total + ' outputs)');

    /* 5d-1b. Batch send every filled output to the active case. */
    const batchSend = await page.evaluate(async () => {
      const KEY = 'hugin_case_management_v1', ACT = 'od-case-active';
      const prev = localStorage.getItem(KEY), prevAct = localStorage.getItem(ACT);
      const count = () => ((JSON.parse(localStorage.getItem(KEY) || '{}').cases) || []).reduce((a, c) => a + ((c.findings || []).length), 0);
      const before = count();
      const fn = typeof window.huginCaseSendAll === 'function';
      const sent = fn ? window.huginCaseSendAll() : 0;
      const after = count();
      if (prev === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, prev);
      if (prevAct === null) localStorage.removeItem(ACT); else localStorage.setItem(ACT, prevAct);
      return { fn, sent, before, after };
    });
    if (!batchSend.fn || batchSend.sent < 2 || batchSend.after < batchSend.before + batchSend.sent) fail('batch send-all failed: ' + JSON.stringify(batchSend));
    else pass('batch send-all adds every filled output to the case (' + batchSend.sent + ')');
    if (!osintOk) fail('new OSINT tools did not render canned results: ' + JSON.stringify(osint).slice(0, 600));
    else pass('new OSINT tools: group reachable, cards visible, canned results rendered');

    /* 5d-1c. Second wave: email headers, DoH, ownership chain, local files and packs. */
    const wave2 = await page.evaluate(async () => {
      const show = (sel) => { const t = document.querySelector(sel); if (t) t.click(); };
      show('li[data-key="tab-bc-net"]');
      await new Promise((r) => setTimeout(r, 300));
      const visible = ['od-emlhdr-card', 'od-doh-card', 'od-favicon-card'].map((id) => {
        const el = document.getElementById(id);
        return { id, ok: !!el && !!document.querySelector('#bc-net-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' };
      });
      show('li[data-key="tab-bc-id"]');
      await new Promise((r) => setTimeout(r, 200));
      const ownEl = document.getElementById('od-own-card');
      visible.push({ id: 'od-own-card', ok: !!ownEl && !!document.querySelector('#bc-id-tab #od-own-card') && !ownEl.hasAttribute('data-od-hidden') && getComputedStyle(ownEl).display !== 'none' });
      show('li[data-key="tab-bc-img"]');
      await new Promise((r) => setTimeout(r, 300));
      const fileVisible = ['od-pdfmeta-card', 'od-imghash-card', 'od-redact-card', 'od-ocr-card'].map((id) => {
        const el = document.getElementById(id);
        return { id, ok: !!el && !!document.querySelector('#bc-img-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' };
      });
      document.getElementById('od-emlhdr-input').value = 'From: Alice <alice@example.com>\nTo: bob@example.org\nSubject: Test\nDate: Tue, 09 Dec 2026 10:00:00 +0000\nMessage-ID: <abc@example.com>\nReturn-Path: <bounce@mailer.example.net>\nAuthentication-Results: mx.example.org; spf=pass; dkim=fail header.d=example.com; dmarc=pass\nReceived: from mail.example.net ([203.0.113.5]) by mx.example.org; Tue, 09 Dec 2026 10:00:05 +0000\nReceived: from localhost (192.0.2.9) by mail.example.net; Tue, 09 Dec 2026 09:59:58 +0000\nDKIM-Signature: v=1; a=rsa-sha256; d=example.com; s=sel1; bh=x; b=y';
      window.odEmailHeaderAnalyze();
      const email = document.getElementById('od-emlhdr-out').textContent;
      const rec = (name, id) => ({ id, attributes: { entity: { legalName: { name }, status: 'ACTIVE', jurisdiction: 'DE', legalAddress: { country: 'DE' } } } });
      const realFetch = window.odFetch;
      window.odFetch = async (url) => {
        let body = {};
        if (url.indexOf('dns.google') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 1, TTL: 300, data: '93.184.216.34' }] };
        else if (url.indexOf('cloudflare-dns.com') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 1, TTL: 60, data: '93.184.216.34' }] };
        else if (url.indexOf('api.gleif.org') >= 0) {
          if (url.indexOf('/direct-children') >= 0) body = { meta: { pagination: { total: 1 } }, data: [rec('Child GmbH', 'CHILDLEI000000000000')] };
          else if (url.indexOf('/ultimate-parent-relationship') >= 0 || url.indexOf('/direct-parent-relationship') >= 0) {
            body = url.indexOf('HWUPKR0MPOU8FGXBT394') >= 0
              ? { data: { attributes: { relationship: { endNode: { id: 'PARENTLEI00000000000' } } } } }
              : { data: { attributes: { relationship: {} } } };
          } else if (url.indexOf('/lei-records/HWUPKR0MPOU8FGXBT394') >= 0) body = { data: rec('Test Group AG', 'HWUPKR0MPOU8FGXBT394') };
          else if (url.indexOf('/lei-records/PARENTLEI') >= 0) body = { data: rec('Test Holdings SE', 'PARENTLEI00000000000') };
          else body = { data: [rec('Test Group AG', 'HWUPKR0MPOU8FGXBT394')] };
        }
        return { ok: true, status: 200, json: async () => body };
      };
      document.getElementById('od-doh-input').value = 'example.com';
      document.getElementById('od-doh-type').value = 'A';
      await window.odDohCompare();
      const doh = document.getElementById('od-doh-out').textContent;
      document.getElementById('od-own-input').value = 'Test Group AG';
      await window.odOwnershipChain();
      const own = document.getElementById('od-own-out').textContent;
      window.odFetch = realFetch;
      const pk = document.getElementById('od-curated-pack');
      pk.value = 'patents'; window.odCuratedPackApply(pk);
      const pack = {
        site: document.getElementById('dork-site').value,
        intext: document.getElementById('dork-intext').value,
        keyword: document.getElementById('dork-keywords').value
      };
      const mk = () => { const c = document.createElement('canvas'); c.width = 300; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#234'; x.fillRect(0, 0, 300, 200); x.fillStyle = '#fff'; x.fillText('secret', 90, 100); return c; };
      const blob = await new Promise((res) => mk().toBlob(res, 'image/png'));
      const file = new File([blob], 'r.png', { type: 'image/png' });
      const dt = new DataTransfer(); dt.items.add(file);
      const imgInput = document.getElementById('od-imghash-input');
      imgInput.files = dt.files;
      await window.odImageHash(imgInput);
      const hashes = document.getElementById('od-imghash-out').textContent;
      const pdf = '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj\n4 0 obj << /Title (Hugin Title) /Author (Hugin Author) /CreationDate (D:20260101120000Z) >> endobj\ntrailer << /Root 1 0 R /Info 4 0 R >>\n%%EOF\n';
      const pf = new File([pdf], 'test.pdf', { type: 'application/pdf' });
      const pdt = new DataTransfer(); pdt.items.add(pf);
      const pin = document.getElementById('od-pdfmeta-input'); pin.files = pdt.files;
      await window.odPdfMeta(pin);
      const pdfOut = document.getElementById('od-pdfmeta-out').textContent;
      const counts = {
        cats: document.querySelectorAll('#dork-preset-category optgroup').length,
        presets: document.querySelectorAll('#dork-preset-category option[value]:not([value=""])').length,
        badge: document.getElementById('od-preset-count').textContent
      };
      return { visible, fileVisible, email, doh, own, pack, hashes, pdfOut, counts };
    });
    const wave2Cards = wave2.visible.concat(wave2.fileVisible).every((x) => x.ok);
    const wave2Ok = wave2Cards
      && wave2.email.indexOf('SPF: pass') >= 0 && wave2.email.indexOf('DKIM: fail') >= 0 && wave2.email.indexOf('IP 203.0.113.5') >= 0 && wave2.email.indexOf('Return-Path') >= 0
      && wave2.doh.indexOf('resolvers agree') >= 0 && wave2.doh.indexOf('93.184.216.34') >= 0 && wave2.doh.indexOf('DNSSEC validated') >= 0
      && wave2.own.indexOf('Test Group AG') >= 0 && wave2.own.indexOf('Test Holdings SE') >= 0 && wave2.own.indexOf('Child GmbH') >= 0
      && wave2.pack.site === 'patents.google.com' && wave2.pack.intext === 'Assignee'
      && wave2.hashes.indexOf('dHash:') >= 0 && wave2.hashes.indexOf('pHash:') >= 0 && wave2.hashes.indexOf('SHA-256:') >= 0
      && wave2.pdfOut.indexOf('Title: Hugin Title') >= 0 && wave2.pdfOut.indexOf('PDF version: 1.4') >= 0 && wave2.pdfOut.indexOf('SHA-256:') >= 0
      && wave2.counts.cats === 46 && wave2.counts.presets >= 1238 && wave2.counts.badge.indexOf('46') >= 0;
    if (!wave2Ok) fail('second wave tools failed: ' + JSON.stringify(wave2).slice(0, 900));
    else pass('second wave tools: email headers, DoH, ownership chain, hashes, PDF and quick packs');

    /* 5d-1d. Third wave: posture, takeover, weather, headers, Office, files,
       video/QR fallbacks, PGP/BTC, archive search, LSB, sanctions and bundles. */
    const wave3 = await page.evaluate(async () => {
      const show = (sel) => { const t = document.querySelector(sel); if (t) t.click(); };
      show('li[data-key="tab-bc-net"]');
      await new Promise((r) => setTimeout(r, 300));
      const intelCards = ['od-posture-card', 'od-takeover-card', 'od-http-card'].map((id) => {
        const el = document.getElementById(id);
        return { id, ok: !!el && !!document.querySelector('#bc-net-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' };
      });
      show('li[data-key="geo-tab"]');
      await new Promise((r) => setTimeout(r, 200));
      const wEl = document.getElementById('od-weather-card');
      intelCards.push({ id: 'od-weather-card', ok: !!wEl && !!document.querySelector('#geo-tab #od-weather-card') && !wEl.hasAttribute('data-od-hidden') && getComputedStyle(wEl).display !== 'none' });
      show('li[data-key="tab-bc-id"]');
      await new Promise((r) => setTimeout(r, 200));
      ['od-pgp-card', 'od-btc-card', 'od-sanctions-card'].forEach((id) => {
        const el = document.getElementById(id);
        intelCards.push({ id, ok: !!el && !!document.querySelector('#bc-id-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' });
      });
      show('li[data-key="tab-bc-img"]');
      await new Promise((r) => setTimeout(r, 300));
      const fileCards = ['od-ooxml-card', 'od-filetype-card', 'od-vidmeta-card', 'od-qr-card', 'od-ocrsearch-card', 'od-steg-card'].map((id) => {
        const el = document.getElementById(id);
        return { id, ok: !!el && !!document.querySelector('#bc-img-tab #' + id) && !el.hasAttribute('data-od-hidden') && getComputedStyle(el).display !== 'none' };
      });
      show('li[data-key="tab-case"]');
      await new Promise((r) => setTimeout(r, 200));
      const bEl = document.getElementById('od-bundle-card');
      fileCards.push({ id: 'od-bundle-card', ok: !!bEl && !!document.querySelector('#case-tab #od-bundle-card') && !bEl.hasAttribute('data-od-hidden') && getComputedStyle(bEl).display !== 'none' });
      const realFetch = window.odFetch;
      window.odFetch = async (url) => {
        const u = decodeURIComponent(String(url));
        let body = { Status: 0, AD: true, Answer: [] };
        if (u.indexOf('dns.google') >= 0 || u.indexOf('cloudflare-dns.com') >= 0) {
          if (u.indexOf('name=_dmarc.example.com') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 16, data: '"v=DMARC1; p=reject; sp=reject; pct=100; rua=mailto:d@example.com"' }] };
          else if (u.indexOf('name=default._bimi.example.com') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 16, data: '"v=BIMI1; l=https://example.com/logo.svg"' }] };
          else if (u.indexOf('name=_mta-sts.example.com') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 16, data: '"v=STSv1; id=20260101"' }] };
          else if (u.indexOf('name=default._domainkey.example.com') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 16, data: '"v=DKIM1; k=rsa; p=AAAABBBBCCCC"' }] };
          else if (u.indexOf('name=example.com&type=TXT') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 16, data: '"v=spf1 include:_spf.example.com -all"' }] };
          else if (u.indexOf('name=example.com&type=A') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 1, data: '93.184.216.34' }] };
          else if (u.indexOf('name=blog.example.com&type=CNAME') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 5, data: 'blog.github.io.' }] };
          else if (u.indexOf('name=status.example.com&type=CNAME') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 5, data: 'status.herokuapp.com.' }] };
          else if (u.indexOf('name=blog.github.io&type=A') >= 0) body = { Status: 0, AD: true, Answer: [{ type: 1, data: '185.199.108.153' }] };
          else if (u.indexOf('name=status.herokuapp.com&type=A') >= 0) body = { Status: 3, AD: true, Answer: [] };
        } else if (u.indexOf('archive-api.open-meteo.com') >= 0) {
          body = {
            timezone: 'Europe/Copenhagen',
            daily: { time: ['2024-01-01'], temperature_2m_max: [5], temperature_2m_min: [0], precipitation_sum: [1.2], rain_sum: [1.1], snowfall_sum: [0], wind_speed_10m_max: [12], weather_code: [3], sunrise: ['2024-01-01T08:00'], sunset: ['2024-01-01T16:00'] },
            hourly: { time: ['2024-01-01T12:00'], temperature_2m: [3.5], precipitation: [0.2], cloud_cover: [80], wind_speed_10m: [10], weather_code: [3] }
          };
        } else if (u.indexOf('api.microlink.io') >= 0) {
          body = {
            status: 'success', statusCode: 200,
            redirects: [{ statusCode: 301, url: 'http://example.com/' }, { statusCode: 200, url: 'https://example.com/' }],
            headers: { 'strict-transport-security': 'max-age=31536000', 'content-security-policy': "default-src 'self'", 'set-cookie': ['session=abc; Secure; HttpOnly; SameSite=Lax'] },
            data: { url: 'https://example.com/' }
          };
        } else if (u.indexOf('mempool.space') >= 0) {
          if (u.indexOf('/txs') >= 0) body = [{ txid: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789', fee: 2500, status: { block_time: 1700000000 } }];
          else body = { chain_stats: { funded_txo_sum: 100000000, spent_txo_sum: 50000000, funded_txo_count: 3, spent_txo_count: 2, tx_count: 4 }, mempool_stats: { tx_count: 1 } };
        }
        return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
      };
      document.getElementById('od-posture-input').value = 'example.com';
      document.getElementById('od-posture-selectors').value = 'default,google';
      await window.odPostureRun();
      const posture = document.getElementById('od-posture-out').textContent;
      document.getElementById('od-takeover-domain').value = '';
      document.getElementById('od-takeover-input').value = 'blog.example.com\nstatus.example.com';
      await window.odTakeoverRun();
      const takeover = document.getElementById('od-takeover-out').textContent;
      document.getElementById('od-weather-lat').value = '55.6761';
      document.getElementById('od-weather-lon').value = '12.5683';
      document.getElementById('od-weather-date').value = '2024-01-01';
      document.getElementById('od-weather-time').value = '12:00';
      await window.odWeatherRun();
      const weather = document.getElementById('od-weather-out').textContent;
      document.getElementById('od-http-input').value = 'https://example.com';
      await window.odHttpRun();
      const http = document.getElementById('od-http-out').textContent;
      const text = 'hello world\nhttps://example.com/path\nme@example.com\n';
      const file = new File([text], 'note.txt', { type: 'text/plain' });
      const dt = new DataTransfer(); dt.items.add(file);
      const fi = document.getElementById('od-filetype-input'); fi.files = dt.files;
      await window.odFileTypeAnalyze(fi);
      const filetype = document.getElementById('od-filetype-out').textContent;
      const mk = () => { const c = document.createElement('canvas'); c.width = 120; c.height = 90; const x = c.getContext('2d'); x.fillStyle = '#123'; x.fillRect(0, 0, 120, 90); x.fillStyle = '#fff'; x.fillText('HUGIN', 30, 50); return c; };
      const blob = await new Promise((res) => mk().toBlob(res, 'image/png'));
      const imgFile = new File([blob], 'steg.png', { type: 'image/png' });
      const idt = new DataTransfer(); idt.items.add(imgFile);
      const si = document.getElementById('od-steg-input'); si.files = idt.files;
      await window.odStegRun(si);
      const steg = document.getElementById('od-steg-out').textContent;
      document.getElementById('od-sanctions-list').value = 'Name,Country\nVladimir Putin,RU\nJohn Doe,US';
      document.getElementById('od-sanctions-name').value = 'Vladimir Putin';
      window.odSanctionsRun();
      const sanctions = document.getElementById('od-sanctions-out').textContent;
      document.getElementById('od-btc-input').value = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
      await window.odBtcRun();
      const btc = document.getElementById('od-btc-out').textContent;
      const enc = (s) => new TextEncoder().encode(s);
      const zip = window.odZipStore([
        { name: 'docProps/core.xml', data: enc('<cp:coreProperties xmlns:cp="x" xmlns:dc="y"><dc:title>Test Doc</dc:title><dc:creator>Alice</dc:creator><cp:lastModifiedBy>Bob</cp:lastModifiedBy><cp:revision>7</cp:revision></cp:coreProperties>') },
        { name: 'docProps/app.xml', data: enc('<Properties xmlns="p"><Application>Microsoft Office Word</Application><AppVersion>16.0</AppVersion><Company>Acme</Company></Properties>') },
        { name: 'word/document.xml', data: enc('<w:document xmlns:w="w"><w:body><w:ins>a</w:ins><w:ins>b</w:ins><w:del>c</w:del></w:body></w:document>') },
        { name: 'word/comments.xml', data: enc('<w:comments xmlns:w="w"><w:comment>note</w:comment></w:comments>') },
        { name: 'xl/workbook.xml', data: enc('<workbook xmlns="x"><sheets><sheet name="Visible" state="visible"/><sheet name="Hidden" state="hidden"/></sheets></workbook>') },
        { name: 'ppt/slides/slide1.xml', data: enc('<p:sld xmlns:p="p" show="0"></p:sld>') },
        { name: 'word/_rels/document.xml.rels', data: enc('<Relationships xmlns="r"><Relationship Id="rId1" Target="https://example.com/x" TargetMode="External"/></Relationships>') },
        { name: 'word/vbaProject.bin', data: enc('MZfake') },
        { name: 'word/embeddings/oleObject1.bin', data: enc('OLE') }
      ]);
      const docx = new File([zip], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      const odt = new DataTransfer(); odt.items.add(docx);
      const oi = document.getElementById('od-ooxml-input'); oi.files = odt.files;
      await window.odOoxmlInspect(oi);
      const ooxml = document.getElementById('od-ooxml-out').textContent;
      window.odFetch = realFetch;
      const realActive = window.huginCaseActive;
      window.huginCaseActive = () => ({ id: 'case_test', title: 'Test case', findings: [] });
      const blobs = [], realCO = URL.createObjectURL, realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = (b) => { blobs.push(b); return 'blob:test'; };
      HTMLAnchorElement.prototype.click = function () {};
      await window.odBundleRun();
      URL.createObjectURL = realCO; HTMLAnchorElement.prototype.click = realClick; window.huginCaseActive = realActive;
      let bundleText = '';
      if (blobs[0]) bundleText = new TextDecoder('latin1').decode(new Uint8Array(await blobs[0].arrayBuffer()));
      const bundle = document.getElementById('od-bundle-out').textContent;
      return { intelCards, fileCards, posture, takeover, weather, http, filetype, steg, sanctions, btc, ooxml, bundle, bundleText, qr: typeof window.odQrDecode === 'function', pgp: typeof window.odPgpRun === 'function', vid: typeof window.odVideoInspect === 'function', ocr: typeof window.odOcrSearchRun === 'function' };
    });
    const wave3Cards = wave3.intelCards.concat(wave3.fileCards).every((x) => x.ok);
    const wave3Ok = wave3Cards
      && wave3.posture.indexOf('SPF: v=spf1') >= 0 && wave3.posture.indexOf('DMARC: v=DMARC1') >= 0 && wave3.posture.indexOf('DKIM selector "default": present') >= 0
      && wave3.posture.indexOf('BIMI: present') >= 0 && wave3.posture.indexOf('MTA-STS: v=STSv1') >= 0 && wave3.posture.indexOf('Posture score: 9/9') >= 0 && wave3.posture.indexOf('grade A') >= 0
      && wave3.takeover.indexOf('[GitHub Pages]') >= 0 && wave3.takeover.indexOf('HIGH: dangling CNAME to Heroku') >= 0
      && wave3.weather.indexOf('Temperature: 0 to 5 °C') >= 0 && wave3.weather.indexOf('Conditions: Overcast') >= 0 && wave3.weather.indexOf('Sunrise: 2024-01-01 08:00') >= 0
      && wave3.http.indexOf('Status: 200') >= 0 && wave3.http.indexOf('present  strict-transport-security') >= 0 && wave3.http.indexOf('Secure, HttpOnly, SameSite=Lax') >= 0
      && wave3.filetype.indexOf('Detected: Plain text') >= 0 && wave3.filetype.indexOf('Shannon entropy:') >= 0 && wave3.filetype.indexOf('https://example.com/path') >= 0 && wave3.filetype.indexOf('me@example.com') >= 0
      && wave3.ooxml.indexOf('Title: Test Doc') >= 0 && wave3.ooxml.indexOf('Author: Alice') >= 0 && wave3.ooxml.indexOf('Last modified by: Bob') >= 0
      && wave3.ooxml.indexOf('Tracked insertions: 2 · deletions: 1') >= 0 && wave3.ooxml.indexOf('Comments: 1') >= 0
      && wave3.ooxml.indexOf('Hidden sheets: Hidden (hidden)') >= 0 && wave3.ooxml.indexOf('Hidden slides: slide1') >= 0
      && wave3.ooxml.indexOf('External links: 1') >= 0 && wave3.ooxml.indexOf('https://example.com/x') >= 0 && wave3.ooxml.indexOf('Contains VBA macros') >= 0
      && wave3.steg.indexOf('LSB ones:') >= 0 && wave3.steg.indexOf('Chi-square p-value:') >= 0
      && wave3.sanctions.indexOf('100%  Vladimir Putin') >= 0 && wave3.sanctions.indexOf('Local, deterministic matching only') >= 0
      && wave3.btc.indexOf('Balance: 0.50000000 BTC') >= 0 && wave3.btc.indexOf('Recent transactions:') >= 0
      && wave3.bundleText.indexOf('case.json') >= 0 && wave3.bundleText.indexOf('manifest.json') >= 0 && wave3.bundle.indexOf('Bundle ready') >= 0
      && wave3.qr && wave3.pgp && wave3.vid && wave3.ocr;
    if (!wave3Ok) fail('third wave tools failed: ' + JSON.stringify(wave3).slice(0, 1200));
    else pass('third wave tools: posture, takeover, weather, headers, Office, files, LSB, sanctions, BTC and bundles');

    /* 5d-2. OSV package lookup and EPSS enrichment of the CVE card. */
    const osvOk = osint.osv && osint.osv.indexOf('Package: npm:lodash@4.17.20') >= 0 && osint.osv.indexOf('GHSA-test-0001') >= 0
      && osint.osv.indexOf('CVE-2020-0001') >= 0 && osint.osv.indexOf('Fixed: 1.2.3') >= 0
      && osint.osv.indexOf('HIGH') >= 0 && osint.osv.indexOf('https://example.test/osv') >= 0;
    if (!osvOk) fail('OSV lookup failed: ' + JSON.stringify((osint.osv || '').slice(0, 300)));
    else pass('OSV package lookup: vulns, aliases, severity, fixed version and references');
    const rdapOk = osint.rdap && osint.rdap.indexOf('Domain: EXAMPLE.COM') >= 0 && osint.rdap.indexOf('Registrar: Example Registrar') >= 0
      && osint.rdap.indexOf('Registered: 1995-08-14') >= 0 && osint.rdap.indexOf('Expires: 2027-08-13') >= 0
      && osint.rdap.indexOf('Nameservers (2)') >= 0 && osint.rdap.indexOf('DNSSEC: signed') >= 0;
    if (!rdapOk) fail('RDAP lookup failed: ' + JSON.stringify((osint.rdap || '').slice(0, 300)));
    else pass('RDAP lookup: domain, registrar, dates, nameservers and DNSSEC');
    if (osint.tmSector.indexOf('US 1') < 0 || osint.tmSector.indexOf('DE 1') >= 0) fail('threat map sector filter failed: ' + (osint.tmSector || '').slice(0, 300));
    else pass('threat map sector filter narrows the list');
    if (osint.cve.indexOf('EPSS: 42.0%') < 0) fail('CVE card missing EPSS enrichment');
    else pass('CVE card shows EPSS probability');

    /* 5d-2. Threat map (lite): ransomware map, KEV, CVE/EPSS and malicious packages. */
    const tmOk = osint.tm
      && (osint.tm.indexOf('Ransomware-krav') >= 0 || osint.tm.indexOf('Ransomware claims') >= 0 || osint.tm.indexOf('Ransomware-Ansprüche') >= 0 || osint.tm.indexOf('Reclamaciones de ransomware') >= 0 || osint.tm.indexOf('勒索软件声明') >= 0 || osint.tm.indexOf('Ransomware-') >= 0) && osint.tm.indexOf('US 1') >= 0 && osint.tm.indexOf('DE 1') >= 0
      && osint.tm.indexOf('Old Victim') < 0
      && osint.tm.indexOf('CISA KEV (2026.12.04)') >= 0 && osint.tm.indexOf('CVE-2026-0001') >= 0
      && osint.tm.indexOf('CVSS 9.8') >= 0 && osint.tm.indexOf('EPSS 42.0%') >= 0
      && osint.tm.indexOf('GHSA-test-0000') >= 0 && osint.tm.indexOf('Malicious package test') >= 0
      && osint.tmMarkers > 0;
    if (!tmOk) fail('threat map did not render canned results: ' + JSON.stringify({ tm: (osint.tm || '').slice(0, 500), markers: osint.tmMarkers }));
    else pass('threat map: ransomware countries on map, KEV, CVE/EPSS and malicious packages');

    /* 5d-3. Certificate Transparency falls back to Cert Spotter when crt.sh fails. */
    const ctFallback = await page.evaluate(async () => {
      const real = window.odFetch;
      window.odFetch = async (url) => {
        if (url.indexOf('crt.sh') >= 0) throw new TypeError('Failed to fetch');
        if (url.indexOf('certspotter') >= 0) return { ok: true, status: 200, json: async () => [{ dns_names: ['x.example.com', '*.y.example.com'] }] };
        return { ok: true, status: 200, json: async () => ({}) };
      };
      document.getElementById('od-ct-input').value = 'example.com';
      await window.odCtSubdomains();
      window.odFetch = real;
      return document.getElementById('od-ct-out').textContent;
    });
    if (ctFallback.indexOf('Cert Spotter') < 0 || ctFallback.indexOf('x.example.com') < 0 || ctFallback.indexOf('y.example.com') < 0) fail('CT fallback failed: ' + ctFallback.slice(0, 300));
    else pass('Certificate Transparency falls back to Cert Spotter when crt.sh fails');

    /* 5e. Overpass card: templates, CSV and GeoJSON export. */
    const overpass = await page.evaluate(() => {
      const select = document.getElementById('gt-overpass-tpl');
      const options = select ? [...select.options].map((o) => o.value) : [];
      const fns = ['gtOverpassExportCSV', 'gtOverpassExportGeoJSON'].every((n) => typeof window[n] === 'function');
      const captured = [];
      const realDownload = window.gtDownload;
      window.gtDownload = (name, content, mime) => captured.push({ name, content, mime });
      window.gtOverpassLastElements = [
        { type: 'node', id: 101, lat: 55.6761, lon: 12.5683, tags: { name: 'Test Pub', amenity: 'pub', 'addr:street': 'Test Street', 'addr:housenumber': '1', 'addr:city': 'Copenhagen' } },
        { type: 'way', id: 202, center: { lat: 55.68, lon: 12.57 }, tags: { name: 'Test Cafe', amenity: 'cafe' } },
        { type: 'node', id: 303, tags: { name: 'No Coordinates' } }
      ];
      window.gtOverpassExportCSV();
      const csvStatus = (document.getElementById('gt-overpass-status') || {}).textContent || '';
      window.gtOverpassExportGeoJSON();
      const geojsonStatus = (document.getElementById('gt-overpass-status') || {}).textContent || '';
      window.gtDownload = realDownload;
      let geo = null;
      try { geo = JSON.parse(captured[1].content); } catch (e) {}
      return {
        options,
        fns,
        captured: captured.map((c) => ({ name: c.name, mime: c.mime })),
        csv: captured[0] ? captured[0].content : '',
        csvStatus,
        geo,
        geojsonStatus
      };
    });
    const overpassOk = overpass.fns
      && overpass.options.length === 20
      && overpass.options.indexOf('amenity=pharmacy') >= 0
      && overpass.options.indexOf('amenity=fire_station') >= 0
      && overpass.captured.length === 2
      && overpass.captured[0].name.endsWith('.csv') && overpass.captured[1].name.endsWith('.geojson')
      && overpass.csv.indexOf('name,type,id,lat,lon,address') >= 0
      && overpass.csv.indexOf('"Test Pub","node","101","55.6761","12.5683","Test Street 1 Copenhagen"') >= 0
      && overpass.csv.indexOf('No Coordinates') >= 0
      && overpass.geo && overpass.geo.type === 'FeatureCollection' && overpass.geo.features.length === 2
      && overpass.geo.features[0].geometry.coordinates[0] === 12.5683
      && overpass.geo.features[0].geometry.coordinates[1] === 55.6761
      && overpass.geo.features[0].properties.name === 'Test Pub'
      && overpass.geo.features[1].properties.osm_type === 'way'
      && overpass.csvStatus.indexOf('3') >= 0 && overpass.geojsonStatus.indexOf('2') >= 0;
    if (!overpassOk) fail('Overpass templates/exports failed: ' + JSON.stringify(overpass).slice(0, 700));
    else pass('Overpass card: 20 templates, CSV and GeoJSON exports render canned results');

    /* 5f. Engine category select-all: green when all, red when none. */
    const engCat = await page.evaluate(() => {
      const collapse = document.getElementById('eng-collapse');
      if (collapse && collapse.hasAttribute('hidden') && typeof toggleEngineWall === 'function') toggleEngineWall();
      if (typeof clearEngineSelection === 'function') clearEngineSelection();
      const sel = document.getElementById('eng-cat-select');
      const btn = document.getElementById('eng-cat-all-btn');
      if (!sel || !btn) return { missing: true };
      sel.value = 'cyber';
      if (typeof odUpdateEngineCatBtn === 'function') odUpdateEngineCatBtn();
      const initial = btn.className;
      const optColor = (sel.querySelector('option[value=\"cyber\"]') || {}).style ? sel.querySelector('option[value=\"cyber\"]').style.color : '';
      const selOn = sel.classList.contains('od-cat-on') && sel.style.getPropertyValue('--eng-cat-color') !== '';
      if (typeof odSelectEngineCategory === 'function') odSelectEngineCategory();
      const cyber = [...document.querySelectorAll('#search-engine-list .engine-btn.cat-cyber')];
      const allSelected = cyber.length > 0 && cyber.every((b) => b.getAttribute('aria-pressed') === 'true');
      const green = btn.classList.contains('all');
      const count = document.getElementById('eng-count').textContent;
      if (typeof odSelectEngineCategory === 'function') odSelectEngineCategory();
      const noneSelected = cyber.every((b) => b.getAttribute('aria-pressed') === 'false');
      const red = btn.classList.contains('none');
      if (typeof clearEngineSelection === 'function') clearEngineSelection();
      sel.value = '';
      if (typeof odUpdateEngineCatBtn === 'function') odUpdateEngineCatBtn();
      const resetOn = sel.classList.contains('od-cat-on');
      return { missing: false, n: cyber.length, initial, allSelected, green, count, noneSelected, red, optColor, selOn, resetOn };
    });
    const engCatOk = !engCat.missing && engCat.n > 0 && engCat.allSelected && engCat.green && engCat.noneSelected && engCat.red && /\d+\/\d+/.test(engCat.count) && !!engCat.optColor && engCat.selOn && engCat.resetOn === false;
    if (!engCatOk) fail('engine category select-all failed: ' + JSON.stringify(engCat).slice(0, 500));
    else pass('engine category select-all: ' + engCat.n + ' cyber engines, category colour, green when all / red when none');

    /* 5g. Documentation button opens the panel without starting an update check. */
    const docBtn = await page.evaluate(async () => {
      const btn = document.querySelector('footer button[onclick="openAboutModal()"]');
      if (!btn) return { missing: true };
      btn.click();
      await new Promise((r) => setTimeout(r, 400));
      const m = document.getElementById('od-om-modal');
      const bs = document.getElementById('od-bootscreen');
      const out = {
        open: !!(m && m.classList.contains('od-open')),
        visible: !!(m && m.offsetHeight),
        boot: !!(bs && bs.offsetHeight),
        running: typeof updIsRunning !== 'undefined' && updIsRunning
      };
      if (typeof closeAboutModal === 'function') closeAboutModal();
      return out;
    });
    const docBtnOk = !docBtn.missing && docBtn.open && docBtn.visible && !docBtn.boot && !docBtn.running;
    if (!docBtnOk) fail('Documentation button failed: ' + JSON.stringify(docBtn));
    else pass('Documentation button opens the panel immediately, no update overlay');

    /* 6. Mobile viewport keeps the loader inside the frame. */
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto('http://127.0.0.1:' + PORT + '/Hugin.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await mobile.waitForTimeout(1500);
    const fits = await mobile.evaluate(() => {
      const box = document.querySelector('#od-bootscreen .od-bs-box');
      if (!box) return { missing: true };
      const b = box.getBoundingClientRect();
      const over = [...document.querySelectorAll('#od-bootscreen .obc-name, #od-bootscreen .od-bs-badge')]
        .filter((el) => el.getBoundingClientRect().right > b.right + 1).length;
      return { w: Math.round(b.width), vw: innerWidth, over };
    });
    await mobile.close();
    if (fits.missing) fail('mobile loader box missing');
    else if (fits.w > fits.vw || fits.over > 0) fail('mobile loader overflows: ' + JSON.stringify(fits));
    else pass('mobile loader fits (' + fits.w + 'px within ' + fits.vw + 'px)');
  } catch (e) {
    fail('e2e run threw: ' + String(e && e.message || e).slice(0, 200));
  } finally {
    await browser.close();
    server.close();
  }

  console.log('');
  if (failures) { console.error(failures + ' browser check(s) failed'); process.exit(1); }
  console.log('all browser checks passed');
})();
