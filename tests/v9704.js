/* v9.704: screenshot search/OCR, portfolio report, watch browser diff, dork linter,
   GLEIF chain to graph, bulk sanctions screening and RDAP history. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9704: skipped (playwright not installed)'); return; }
  const { BrowserBridge } = require('../desktop/browser-bridge');
  const site = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end('<!doctype html><title>Watch Site</title><body><h1>Watch target</h1><p>hello</p></body>'); });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const siteUrl = 'http://127.0.0.1:' + site.address().port + '/';
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hugin-9704-'));
  const bridge = new BrowserBridge({ port: 0, headless: true, profileDir: profile, allowlist: ['127.0.0.1'] });
  const info = await bridge.start();
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  try {
    await page.addInitScript(({ port, token }) => { try { localStorage.setItem('hugin_bridge_url', 'http://127.0.0.1:' + port); localStorage.setItem('hugin_bridge_token', token); } catch (e) {} }, { port: info.port, token: info.token });
    await page.goto('file://' + FILE);
    await page.waitForTimeout(6500);

    const r = await page.evaluate(async (u) => {
      const out = {};
      out.lint = window.odDorkLint('site:example.com after:2025-01-01 before:2024-01-01 allinurl:x site:example.com -site:example.com');
      out.lintClean = window.odDorkLint('site:example.com filetype:pdf');

      try { huginCaseCapture('Google', 'alpha finding', 'value alpha.com', '', true); } catch (e) {}
      out.portfolio = window.huginCasePortfolioHtml();

      const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const bin = atob(png), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const rec1 = await window.odShotAdd(new File([new Blob([arr], { type: 'image/png' })], 'one.png', { type: 'image/png' }), 'https://src.example', 'vanished evidence note');
      const rec2 = await window.odShotAdd(new File([new Blob([arr], { type: 'image/png' })], 'two.png', { type: 'image/png' }), 'https://src.example', 'other note');
      out.shotRec = !!(rec1 && rec1.id);
      out.shotHit = window.odShotSearch('vanished');
      out.shotMiss = window.odShotSearch('zznotfound');
      window.odShotSearch('');
      out.shotHasOcrField = ('ocr' in rec1);

      try { localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [{ id: 'n1', name: 'Ivan Petrov', type: 'person' }], edges: [] })); } catch (e) {}
      const ta = document.getElementById('od-sanctions-list'); if (ta) ta.value = 'Ivan Petrov, Russia\nJane Doe, US\n';
      out.sanctions = window.odSanctionsScreenAll();
      out.sanctionsOut = (document.getElementById('od-sanctions-out') || {}).textContent || '';
      out.sanctionsBtn = !!document.querySelector('button[onclick="odSanctionsScreenAll()"]');

      window.__odOwnLastChain = { nodes: [{ lei: 'L1', name: 'Alpha Holding' }, { lei: 'L2', name: 'Beta Subsidiary' }], edges: [{ from: 'Alpha Holding', to: 'L2' }] };
      out.ownAdded = window.odOwnershipToGraph();
      out.ownBtn = !!document.querySelector('button[onclick="odOwnershipToGraph()"]');
      out.rdapHistFn = typeof window.odRdapHistory;
      out.rdapHist = window.odRdapHistory('domain:example.com');

      localStorage.setItem('hugin_deep_watch_v1', JSON.stringify([{ id: 'wtest', url: u, interval: 0, lastHash: '', state: '', lastRun: 0 }]));
      const s1 = await window.odDeepWatchShot('wtest');
      const s2 = await window.odDeepWatchShot('wtest');
      await window.odDeepWatchShotDiff('wtest');
      const ov = document.getElementById('od-watch-shot-diff');
      out.watch = { s1: s1 && s1.shotState, s2: s2 && s2.shotState, prev: !!(s2 && s2.prevShotId), last: !!(s2 && s2.lastShotId), diffImgs: ov ? ov.querySelectorAll('img').length : 0 };
      return out;
    }, siteUrl);
    assert.ok(r.lint.length >= 4 && r.lint.some((x) => /after:.*later than before:/.test(x)), 'lint flags date range');
    assert.deepStrictEqual(r.lintClean, [], 'lint clean dork has no warnings');
    assert.ok(/Search findings/.test(r.portfolio) && /Summary:/.test(r.portfolio), 'portfolio report html');
    assert.ok(r.shotRec && r.shotHit === 1 && r.shotMiss === 0 && r.shotHasOcrField, 'screenshot search and OCR field');
    assert.ok(r.sanctions && r.sanctions.hits >= 1 && /Ivan Petrov/.test(r.sanctionsOut) && r.sanctionsBtn, 'bulk sanctions screening');
    assert.ok(r.ownAdded && r.ownAdded.nodes === 2 && r.ownAdded.edges === 1 && r.ownBtn, 'GLEIF chain to graph');
    assert.strictEqual(r.rdapHistFn, 'function');
    assert.deepStrictEqual(r.watch, { s1: 'first', s2: 'same', prev: true, last: true, diffImgs: 2 });
    assert.deepStrictEqual(pageErrors, []);
    console.log('ok    v9704: lint, screenshot search, portfolio report, bulk sanctions, GLEIF graph, RDAP history, watch diff');
  } finally {
    await browser.close();
    await bridge.stop();
    site.close();
  }
})().catch((e) => { console.error('fail  v9704: ' + (e && e.stack || e)); process.exit(1); });
