/* v9.714: source packs with health, case dossier, URL monitoring, local search + Ollama, new playbooks. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(/id="od-preset-count"[\s\S]{0,220}>1360</.test(html) && html.indexOf('Custom source packs') >= 0, 'custom source packs and 1377 presets in build');
assert.ok(html.indexOf('hugin-source-pack') >= 0 && html.indexOf('huginCaseDossier') >= 0 && html.indexOf('huginLocalSearch') >= 0, 'v9.714 helpers in build');
assert.ok(html.indexOf('Person / public record') >= 0 && html.indexOf('Court / offender records') >= 0 && html.indexOf('Company &amp; ownership') >= 0, 'new playbook types in build');
assert.ok(html.indexOf('od-watch-notify') >= 0 && html.indexOf('Changed since last') >= 0, 'URL monitoring controls in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9714: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const c = {
          id: 'case_t1', title: 'Operation Needle', status: 'open', priority: 'high', owner: 'Analyst',
          summary: 'Investigate needle marker in registry records.', tags: ['needle', 'court'],
          createdAt: '2026-12-18T09:00:00.000Z', updatedAt: '2026-12-18T14:00:00.000Z',
          notes: [{ text: 'Note about needle evidence and court records.', createdAt: '2026-12-18T10:00:00.000Z' }],
          links: [{ title: 'Court source', url: 'https://courtlistener.com/opinion/123' }],
          findings: [{
            id: 'f1', type: 'document', title: 'Registry finding', value: 'needle-value',
            description: 'Public court record mentions needle-value.', source: 'https://justice.gov/case',
            confidence: 'high', status: 'verified', tags: ['court'], createdAt: '2026-12-18T11:00:00.000Z',
            evidence: [{ id: 'e1', kind: 'finding', sha256: 'abc123def4567890abc123def4567890', capturedAt: '2026-12-18T11:05:00.000Z' }]
          }],
          custody: [{ seq: 1, ts: '2026-12-18T12:00:00.000Z', action: 'case.create', detail: 'created', hash: 'chainhash1' }],
          snapshots: [{ id: 'sn1', createdAt: '2026-12-18T13:00:00.000Z', sha256: 'snapshothash1', size: 1234 }]
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: '2026-12-19T00:00:00.000Z' }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [c] }));
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_t1' }));
        localStorage.setItem('od-case-active', 'case_t1');
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({
          version: 1,
          nodes: [
            { id: 'n1', name: 'needle-value', type: 'domain', notes: 'Graph needle note' },
            { id: 'n2', name: 'Public court record', type: 'document', notes: 'Linked by case text' }
          ],
          edges: [{ id: 'ed1', from: 'n1', to: 'n2', label: 'mentions' }]
        }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({
          items: [{
            id: 'ev1', title: 'Needle evidence', tool: 'TestTool', engine: 'TestTool', url: 'https://example.gov/needle',
            capturedAt: '2026-12-18T14:00:00.000Z', sha256: 'evhash1234567890', size: 100,
            text: 'Evidence text with needle marker', kind: 'tool-output', caseId: 'case_t1'
          }]
        }));
        ['hugin_playbooks_v1', 'hugin_source_packs_v1', 'od_watchlist_v1', 'od_agent_cfg_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odSourcePackCheck === 'function' && typeof window.huginLocalSearch === 'function' && typeof window.huginCaseDossier === 'function' && !!document.getElementById('od-source-pack-row') && !!document.getElementById('od-watch-card'), null, { timeout: 20000 });
    await page.evaluate(() => { window.odEncAsk = async () => null; });

    /* ---------- 1. presets + custom source packs with health metadata ---------- */
    await page.evaluate(() => {
      window.fetch = async (u) => {
        const url = String(u);
        if (url.indexOf('second.example') >= 0) return { ok: false, status: 503, body: { cancel() {} } };
        return { ok: true, status: 200, body: { cancel() {} } };
      };
    });
    const packs = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id);
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      const sel = $('dork-preset-category');
      out.base = {
        groups: sel.querySelectorAll('optgroup').length,
        options: sel.querySelectorAll('option[value]:not([value=""])').length,
        badge: $('od-preset-count') ? $('od-preset-count').textContent.trim() : '',
        offense: sel.querySelectorAll('optgroup[data-group-key="grp-offender"] option').length
      };
      out.newPresets = ['off-us-pacer', 'off-us-ice', 'off-us-namus', 'off-intl-eu-wanted', 'off-uk-police-wanted'].every((v) => !!sel.querySelector('option[value="' + v + '"]'));
      sel.value = 'off-us-pacer'; sel.dispatchEvent(new Event('change', { bubbles: true }));
      out.pacerSite = $('dork-site') ? $('dork-site').value : '';
      sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true }));

      const added = window.odSourcePackAdd('Example Registry', 'https://registry.example/search');
      out.added = added;
      out.rowExists = !!$('od-source-pack-row') && !!$('od-src-check');
      out.option = !!sel.querySelector('optgroup[data-group-key="grp-custom"] option[value="src_' + (added && added.id) + '"]');
      out.healthBefore = added && added.health && added.health.state;
      const checked = await window.odSourcePackCheck(added.id);
      out.healthAfter = checked && checked.health && checked.health.state;
      out.optionHealth = (sel.querySelector('option[value="src_' + added.id + '"]') || { getAttribute: () => null }).getAttribute('data-health');

      const pack0 = window.odSourcePackExport();
      out.export0 = { type: pack0.type, total: pack0.health.total, ok: pack0.health.ok, state: pack0.health.state, itemHealth: pack0.sources[0].health.state };

      const imp = window.odSourcePackImportData({
        type: 'hugin-source-pack', version: 1, sources: [
          { label: 'Second Source', url: 'https://second.example/data', health: { state: 'error', checkedAt: '2026-12-19T01:02:03.000Z', httpStatus: 503, error: 'HTTP 503' } },
          { label: 'Third Source', url: 'https://third.example/list' }
        ]
      });
      out.imported = imp;
      const list = window.odSourcePackList();
      out.listCount = list.length;
      const sec = list.find((s) => s.url === 'https://second.example/data');
      const third = list.find((s) => s.url === 'https://third.example/list');
      out.importHealth = { second: sec && sec.health.state, secondCode: sec && sec.health.httpStatus, third: third && third.health.state, thirdChecked: third && third.health.checkedAt, thirdHost: third && third.host };
      const pack1 = window.odSourcePackExport();
      out.export1 = pack1.health;

      sel.value = 'src_' + added.id; sel.dispatchEvent(new Event('change', { bubbles: true }));
      out.customSite = $('dork-site') ? $('dork-site').value : '';
      out.emptyGroup = sel.querySelectorAll('optgroup[data-group-key="grp-custom"]').length;

      $('od-src-label').value = 'Fourth Source'; $('od-src-url').value = 'https://fourth.example/records';
      $('od-src-add').click();
      await wait(80);
      out.addedViaUi = window.odSourcePackList().length;

      await window.odSourcePackCheckAll();
      out.afterCheckAll = window.odSourcePackHealthSummary();
      out.optionsAfter = sel.querySelectorAll('option[value]:not([value=""])').length;
      out.groupsAfter = sel.querySelectorAll('optgroup').length;
      out.statusText = $('od-source-pack-status') ? $('od-source-pack-status').textContent : '';
      return out;
    });
    assert.strictEqual(packs.base.groups, 47, '47 preset categories before custom sources');
    assert.strictEqual(packs.base.options, 1360, '1360 preset options before custom sources');
    assert.ok(/47\s*\/\s*1360/.test(packs.base.badge.replace(/\s+/g, '')), 'badge shows 47/1360: ' + packs.base.badge);
    assert.strictEqual(packs.base.offense, 72, 'court category has 72 presets');
    assert.ok(packs.newPresets, 'new registry/court presets exist');
    assert.strictEqual(packs.pacerSite, 'pacer.uscourts.gov', 'new PACER preset fills site field');
    assert.ok(packs.added && packs.added.url === 'https://registry.example/search' && packs.added.host === 'registry.example', 'custom source added');
    assert.ok(packs.rowExists, 'source pack controls injected');
    assert.ok(packs.option, 'custom source option added under Custom sources');
    assert.strictEqual(packs.healthBefore, 'unverified', 'new source gets health metadata automatically');
    assert.strictEqual(packs.healthAfter, 'ok', 'health check marks source OK');
    assert.strictEqual(packs.optionHealth, 'ok', 'option carries health state');
    assert.deepStrictEqual({ type: packs.export0.type, total: packs.export0.total, ok: packs.export0.ok, state: packs.export0.state, itemHealth: packs.export0.itemHealth }, { type: 'hugin-source-pack', total: 1, ok: 1, state: 'ok', itemHealth: 'ok' }, 'export includes generated health metadata');
    assert.strictEqual(packs.imported, 2, 'two sources imported from pack data');
    assert.deepStrictEqual(packs.importHealth, { second: 'error', secondCode: 503, third: 'unverified', thirdChecked: null, thirdHost: 'third.example' }, 'import normalizes health metadata');
    assert.deepStrictEqual({ total: packs.export1.total, ok: packs.export1.ok, error: packs.export1.error, unverified: packs.export1.unverified, state: packs.export1.state }, { total: 3, ok: 1, error: 1, unverified: 1, state: 'error' }, 'pack health summary aggregates states');
    assert.strictEqual(packs.customSite, 'registry.example', 'selecting a custom source fills the site field');
    assert.strictEqual(packs.emptyGroup, 1, 'one custom sources group');
    assert.strictEqual(packs.addedViaUi, 4, 'source added through UI');
    assert.deepStrictEqual({ total: packs.afterCheckAll.total, ok: packs.afterCheckAll.ok, error: packs.afterCheckAll.error, unverified: packs.afterCheckAll.unverified }, { total: 4, ok: 3, error: 1, unverified: 0 }, 'Check health updates all sources');
    assert.strictEqual(packs.optionsAfter, 1381, 'custom source options count toward preset total');
    assert.strictEqual(packs.groupsAfter, 48, 'custom sources group counts as a category');
    assert.ok(/Health check complete: 3 OK, 1 failed/.test(packs.statusText), 'health check status message: ' + packs.statusText);
    console.log('ok    v9714: registry presets + custom source pack import/export with health metadata');

    /* ---------- file import through hidden input ---------- */
    const filePack = { type: 'hugin-source-pack', version: 1, sources: [{ label: 'File Source', url: 'https://file.example/registry', health: { state: 'ok', checkedAt: '2026-12-19T02:00:00.000Z', httpStatus: 200 } }] };
    await page.setInputFiles('#od-src-file', { name: 'pack.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(filePack)) });
    await page.waitForFunction(() => window.odSourcePackList().length === 5, null, { timeout: 5000 });
    const fileImport = await page.evaluate(() => { const s = window.odSourcePackList().find((x) => x.url === 'https://file.example/registry'); return { count: window.odSourcePackList().length, health: s && s.health.state, checked: s && s.health.checkedAt }; });
    assert.deepStrictEqual(fileImport, { count: 5, health: 'ok', checked: '2026-12-19T02:00:00.000Z' }, 'source pack JSON file imported with health');
    console.log('ok    v9714: source pack JSON file import');

    /* ---------- runtime stubs for the remaining local features ---------- */
    await page.evaluate(() => {
      window.__fetchLog = []; window.__webhooks = []; window.__notified = []; window.__ollamaReq = null; window.__watchContent = '';
      try {
        function FakeNotify(title, opts) { window.__notified.push({ title: title, body: opts && opts.body }); }
        FakeNotify.permission = 'granted'; FakeNotify.requestPermission = async () => 'granted';
        Object.defineProperty(window, 'Notification', { value: FakeNotify, configurable: true, writable: true });
      } catch (e) { window.__notifyStubErr = String(e); }
      window.fetch = async function (u, opts) {
        const url = String(u); window.__fetchLog.push(url);
        if (url.indexOf('127.0.0.1:11434') >= 0 || url.indexOf('localhost:11434') >= 0) {
          window.__ollamaReq = { url: url, body: JSON.parse((opts && opts.body) || '{}') };
          return { ok: true, status: 200, json: async () => ({ response: 'Local answer: Needle evidence confirmed.' }) };
        }
        if (url.indexOf('hooks.example') >= 0) { window.__webhooks.push(JSON.parse((opts && opts.body) || '{}')); return { ok: true, status: 204, headers: { get: () => '' }, text: async () => '' }; }
        if (url.indexOf('second.example') >= 0) return { ok: false, status: 503, body: { cancel() {} } };
        if (url.indexOf('watch.example') >= 0) { const c = window.__watchContent || ''; return { ok: true, status: 200, headers: { get: () => 'text/html; charset=utf-8' }, text: async () => c }; }
        if (url.indexOf('registry.example') >= 0 || url.indexOf('third.example') >= 0 || url.indexOf('fourth.example') >= 0 || url.indexOf('file.example') >= 0) return { ok: true, status: 200, body: { cancel() {} } };
        return { ok: true, status: 200, headers: { get: () => '' }, text: async () => '', json: async () => ({}) };
      };
      const p = document.getElementById('api-proxy-url'); if (p) p.value = '';
    });

    /* ---------- 5 + 2. new playbooks and case dossier ---------- */
    const caseOut = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(450);
      const pbCard = $('od-pb-card'); if (pbCard) pbCard.open = true;
      const typeSel = $('od-pb-type'), target = $('od-pb-target');
      const out = {
        types: window.huginPlaybookTypes(),
        labels: Array.from(typeSel.options).map((o) => ({ value: o.value, label: o.textContent.trim() })),
        dossierButton: !!$('hc-dossier-btn')
      };
      typeSel.value = 'court'; typeSel.dispatchEvent(new Event('change', { bubbles: true }));
      target.value = 'Needle Subject';
      $('od-pb-run').click(); await wait(700);
      let runs = []; try { runs = JSON.parse(localStorage.getItem('hugin_playbooks_v1') || '{}').runs || []; } catch (e) {}
      const run = runs[0] || {};
      out.run = { type: run.type, label: run.label, target: run.target, steps: (run.steps || []).length, titles: (run.steps || []).map((s) => s.title), nsopw: (run.steps || []).some((s) => /nsopw/i.test(decodeURIComponent(s.url || ''))) };
      const dossier = window.huginCaseDossierHtml();
      out.html = dossier;
      const ov = window.huginCaseDossier();
      out.overlay = !!ov && !!$('hc-dossier-overlay') && !!$('od-dossier-frame') && !!$('od-dossier-print') && !!$('od-dossier-download') && !!$('od-dossier-close');
      out.frameHas = /Operation Needle/.test(($('od-dossier-frame') || {}).srcdoc || '');
      return out;
    });
    assert.strictEqual(caseOut.types.length, 8, '8 playbook types');
    for (const v of ['person', 'court', 'company']) assert.ok(caseOut.types.indexOf(v) >= 0, 'playbook type present: ' + v);
    const labels = Object.fromEntries(caseOut.labels.map((x) => [x.value, x.label]));
    assert.strictEqual(labels.person, 'Person / public record');
    assert.strictEqual(labels.court, 'Court / offender records');
    assert.strictEqual(labels.company, 'Company & ownership');
    assert.ok(caseOut.dossierButton, 'Dossier button in case toolbar');
    assert.deepStrictEqual({ type: caseOut.run.type, label: caseOut.run.label, target: caseOut.run.target, steps: caseOut.run.steps, nsopw: caseOut.run.nsopw }, { type: 'court', label: 'Court / offender records', target: 'Needle Subject', steps: 6, nsopw: true }, 'court playbook runs with 6 steps');
    const dh = caseOut.html;
    for (const needle of [
      'Operation Needle', 'Registry finding', 'needle-value', 'https://justice.gov/case', 'high', 'court',
      'Note about needle evidence', 'https://courtlistener.com/opinion/123', 'Needle evidence', 'evhash1234567890',
      'Court / offender records', 'needle-value', 'Public court record', 'mentions', 'chainhash1', 'snapshothash1',
      'Monitoring', 'CASE DOSSIER'
    ]) assert.ok(dh.indexOf(needle) >= 0, 'dossier contains ' + needle);
    assert.ok(/<style>[\s\S]*@media print/.test(dh), 'dossier print styles included');
    assert.ok(caseOut.overlay && caseOut.frameHas, 'dossier preview modal renders');
    console.log('ok    v9714: new playbooks + print-ready case dossier with findings, notes, graph, evidence, sources and chain');

    await page.evaluate(() => {
      window.__encAsked = [];
      window.odEncAsk = async (mode, name) => { window.__encAsked.push({ mode: mode, name: name }); return null; };
    });
    await page.click('#od-dossier-download');
    await page.waitForTimeout(80);
    const dl = await page.evaluate(() => window.__encAsked[0] || null);
    assert.deepStrictEqual(dl, { mode: 'export', name: 'hugin-dossier-case_t1.html' }, 'dossier download passes print-ready HTML + filename to export guard');
    await page.click('#od-dossier-close');
    assert.ok(!(await page.evaluate(() => !!document.getElementById('hc-dossier-overlay'))), 'dossier modal closes');
    console.log('ok    v9714: dossier download and close');

    /* ---------- 3. URL monitoring: hash diff, changed-since-last, notification + webhook ---------- */
    const watch = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      $('od-watch-query').value = 'https://watch.example/court/page';
      $('od-watch-webhook').value = 'https://hooks.example/notify';
      const notify = $('od-watch-notify'); if (notify) notify.checked = true;
      $('od-watch-add').click(); await wait(80);
      let list = []; try { list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]'); } catch (e) {}
      const w = list[0] || {};
      out.stored = { engine: w.engine, webhook: w.webhook, notify: w.notify, query: w.query };
      out.notifyStubErr = window.__notifyStubErr || '';
      window.__watchContent = 'Court docket line one\nStatus: pending\n';
      await window.odWatchCheck(w.id); await wait(40);
      list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      out.first = { state: list[0].state, hash: list[0].lastHash, content: list[0].lastContent };
      await window.odWatchCheck(w.id); await wait(40);
      list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      out.same = { state: list[0].state, hash: list[0].lastHash, changedAt: list[0].lastChangedAt || 0 };
      window.__watchContent = 'Court docket line one\nStatus: changed needle updated\nNew hearing: 2027-01-10\n';
      await window.odWatchCheck(w.id); await wait(80);
      list = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      const cw = list[0];
      out.changed = { state: cw.state, hash: cw.lastHash, prevHash: cw.prevContent ? cw.lastHash !== out.first.hash : false, lastChangedAt: cw.lastChangedAt || 0, prev: cw.prevContent || '', current: cw.lastContent || '', webhook: cw.webhook };
      const item = document.querySelector('.od-watch-item');
      out.uiState = item ? (item.querySelector('.od-watch-state') || {}).textContent : '';
      out.uiSmall = item ? (item.querySelector('small') || {}).textContent : '';
      const diffBtn = document.querySelector('[data-watch-diff]');
      out.diffBtn = !!diffBtn;
      if (diffBtn) diffBtn.click(); await wait(60);
      const modal = document.querySelector('.od-wdiff-modal');
      out.diff = modal ? { stat: (modal.querySelector('.od-wdiff-stat') || {}).textContent || '', adds: modal.querySelectorAll('.od-wdiff-add').length, dels: modal.querySelectorAll('.od-wdiff-del').length, text: modal.textContent.indexOf('New hearing') >= 0 } : null;
      out.webhooks = window.__webhooks.slice();
      out.notified = window.__notified.slice();
      return out;
    });
    assert.deepStrictEqual(watch.stored, { engine: 'url', webhook: 'https://hooks.example/notify', notify: true, query: 'https://watch.example/court/page' }, 'URL watch stored as url with webhook + notify');
    assert.strictEqual(watch.first.state, 'first', 'first check marks first');
    assert.strictEqual(watch.same.state, 'same', 'unchanged content stays same');
    assert.strictEqual(watch.changed.state, 'changed', 'changed page hash marks changed');
    assert.ok(watch.changed.lastHash !== watch.first.hash && watch.changed.lastChangedAt > 0, 'changed hash and lastChangedAt stored');
    assert.ok(watch.changed.prev.indexOf('pending') >= 0 && watch.changed.current.indexOf('New hearing') >= 0, 'previous/current content stored for diff');
    assert.ok(/Changed since last/.test(watch.uiState), 'UI shows Changed since last: ' + watch.uiState);
    assert.ok(/changed /.test(watch.uiSmall), 'UI shows changed timestamp: ' + watch.uiSmall);
    assert.ok(watch.diffBtn && watch.diff && watch.diff.adds >= 2 && watch.diff.text, 'diff modal shows added lines: ' + JSON.stringify(watch.diff));
    assert.strictEqual(watch.webhooks.length, 1, 'webhook posted once on change');
    assert.ok(watch.webhooks[0].state === 'changed' && watch.webhooks[0].previousHash === watch.first.hash && watch.webhooks[0].currentHash === watch.changed.hash && watch.webhooks[0].url === 'https://watch.example/court/page', 'webhook payload has hashes and URL');
    assert.ok(watch.notified.length === 1 && /watch\.example/.test(watch.notified[0].body || ''), 'browser notification fired on change: ' + JSON.stringify(watch.notified) + ' ' + watch.notifyStubErr);
    console.log('ok    v9714: URL change tracking with hash diff, changed-since-last, notification and webhook');

    /* ---------- 4. local search across cases/evidence + optional local Ollama ---------- */
    const search = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      const res = window.huginLocalSearch('needle');
      out.total = res.total;
      out.types = Array.from(new Set(res.results.map((r) => r.type)));
      out.allResults = res.results.map((r) => r.type + ': ' + r.title + ' :: ' + r.snippet.slice(0, 80));
      out.pbRuns = (() => { try { return (JSON.parse(localStorage.getItem('hugin_playbooks_v1') || '{}').runs || []).map((r) => r.type + '/' + r.target + '/' + r.label); } catch (e) { return ['ERR']; } })();
      out.hasCase = res.results.some((r) => r.type === 'Case' && r.caseId === 'case_t1');
      out.hasEvidence = res.results.some((r) => r.type === 'Evidence');
      out.hasGraph = res.results.some((r) => r.type === 'Graph entity' && /needle-value/.test(r.title));
      out.hasPlaybook = res.results.some((r) => r.type === 'Playbook');
      out.hasWatch = res.results.some((r) => r.type === 'Watchlist');
      out.snippets = res.results.every((r) => typeof r.snippet === 'string' && r.snippet.length > 0);
      $('od-ls-q').value = 'needle'; $('od-ls-run').click(); await wait(60);
      out.uiStatus = $('od-ls-status').textContent;
      out.uiItems = document.querySelectorAll('#od-ls-results .od-ls-item').length;
      out.uiOpenCase = !!document.querySelector('#od-ls-results [data-ls-case="case_t1"]');
      const ans = await window.huginLocalAsk('What does the needle evidence show?');
      out.answer = ans;
      out.askStatus = $('od-ls-status') ? $('od-ls-status').textContent : '';
      out.fetchLogAll = window.__fetchLog.slice();
      out.req = window.__ollamaReq && { url: window.__ollamaReq.url, model: window.__ollamaReq.body.model, prompt: window.__ollamaReq.body.prompt };
      out.aiBox = (document.querySelector('.od-ls-ai') || {}).textContent || '';
      localStorage.setItem('od_agent_cfg_v1', JSON.stringify({ provider: 'openai', base: 'https://api.openai.com/v1', model: 'gpt-4o-mini' }));
      window.__ollamaReq = null;
      await window.huginLocalAsk('needle');
      out.remoteCfg = window.__ollamaReq && { url: window.__ollamaReq.url, model: window.__ollamaReq.body.model };
      localStorage.setItem('od_agent_cfg_v1', JSON.stringify({ provider: 'ollama', base: 'http://localhost:11434/v1', model: 'mistral' }));
      window.__ollamaReq = null;
      await window.huginLocalAsk('needle');
      out.localCfg = window.__ollamaReq && { url: window.__ollamaReq.url, model: window.__ollamaReq.body.model };
      out.fetchLog = window.__fetchLog.filter((u) => /11434|openai|anthropic/.test(u));
      return out;
    });
    assert.ok(search.total >= 4, 'local search returns matches: ' + search.total);
    for (const t of ['Case', 'Evidence', 'Graph entity', 'Playbook', 'Watchlist']) assert.ok(search.types.indexOf(t) >= 0, 'search finds ' + t + ' (got ' + search.types.join(',') + ') results=' + JSON.stringify(search.allResults) + ' runs=' + JSON.stringify(search.pbRuns));
    assert.ok(search.hasCase && search.hasEvidence && search.hasGraph && search.hasPlaybook && search.hasWatch && search.snippets, 'search result details');
    assert.ok(/local match/.test(search.uiStatus) && search.uiItems >= 4 && search.uiOpenCase, 'local search UI renders results + open case');
    assert.strictEqual(search.answer, 'Local answer: Needle evidence confirmed.', 'local answer: status=' + search.askStatus + ' req=' + JSON.stringify(search.req) + ' log=' + JSON.stringify(search.fetchLogAll));
    assert.ok(search.req && search.req.url === 'http://127.0.0.1:11434/api/generate' && search.req.model === 'llama3.1', 'default local Ollama request: ' + JSON.stringify(search.req));
    assert.ok(/Operation Needle|Needle Subject|Needle evidence/.test(search.req.prompt) && /Question: What does/.test(search.req.prompt), 'prompt includes local snippets and question');
    assert.ok(/Local answer/.test(search.aiBox), 'local AI answer rendered');
    assert.deepStrictEqual(search.remoteCfg, { url: 'http://127.0.0.1:11434/api/generate', model: 'llama3.1' }, 'remote AI config cannot redirect local ask');
    assert.deepStrictEqual(search.localCfg, { url: 'http://localhost:11434/api/generate', model: 'mistral' }, 'local Ollama config honored');
    assert.ok(search.fetchLog.every((u) => /11434/.test(u)) && search.fetchLog.length === 3, 'no data sent to remote AI endpoints: ' + search.fetchLog.join(','));
    console.log('ok    v9714: local case/evidence search and local-only Ollama question answering');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9714: all five v9.714 feature checks passed');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9714: ' + (e && e.stack || e)); process.exit(1); });
