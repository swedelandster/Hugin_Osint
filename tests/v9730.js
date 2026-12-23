/* v9.730 follow-up batch: keyboard shortcut overview, case autosave/undo/CSV
   polish, watchlist pause + quiet hours, and hidden-tab timer guards. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
const shell = fs.readFileSync(path.join(ROOT, 'src', 'shell.html'), 'utf8');
const readSrc = (p) => fs.readFileSync(path.join(ROOT, 'src', p), 'utf8');

/* Static wiring checks. */
assert.ok(shell.indexOf('id="od-shortcuts-btn"') >= 0 && shell.indexOf('id="od-shortcuts-modal"') >= 0, 'shortcut overview footer button and modal present');
assert.ok(shell.indexOf('role="dialog" aria-modal="true" aria-labelledby="od-shortcuts-title"') >= 0, 'shortcut modal has dialog semantics');
assert.ok(/id="od-shortcuts-btn"[\s\S]{0,120}/.test(shell) && shell.indexOf('Alt+` / Meta+Tab') >= 0 &&
  shell.indexOf('Alt+Space') >= 0 && shell.indexOf('Meta+Arrows') >= 0 && shell.indexOf('Ctrl+Alt+Left/Right') >= 0,
  'shortcut overview lists real desktop shortcuts');
assert.ok(html.indexOf('window.odShortcutsOpen = odShortcutsOpen') >= 0 && html.indexOf('window.odShortcutsClose = odShortcutsClose') >= 0, 'shortcut modal helpers in build');
assert.ok(html.indexOf('role="status" aria-live="polite">Autosave on</span>') >= 0 || /id="hc-save-status"[^>]*role="status"[^>]*aria-live="polite"/.test(html), 'case autosave status is a live region');
assert.ok(html.indexOf('window.odWatchIsQuiet') >= 0 && html.indexOf('window.odWatchSettingsSave') >= 0 && html.indexOf('data-watch-pause') >= 0, 'watchlist pause and quiet helpers in build');
assert.ok(html.indexOf('id="od-watch-quiet-on"') >= 0 && html.indexOf('id="od-watch-quiet-start"') >= 0 && html.indexOf('id="od-watch-quiet-end"') >= 0, 'watchlist quiet-hour controls in build');

/* Hidden-tab optimization guards in source and build. */
const uiTick = readSrc('js/16-hugin-ui.js');
const desktop = readSrc('js/main/40-odDesktop.js');
const collab = readSrc('js/main/44-odCollab.js');
const agent = readSrc('js/main/29-v9505.js');
const apiop = readSrc('js/main/79-odApiOps.js');
const liveWatch = readSrc('js/main/30-v9509.js');
const output = readSrc('js/main/05-resetOutputState.js');
assert.ok(uiTick.indexOf('function tick(){if(document.hidden)return;') >= 0, 'uptime tick skips hidden tab');
assert.ok(/function tickClock\(\) \{\s*if \(document\.hidden\) return;/.test(desktop), 'desktop clock skips hidden tab');
assert.ok(collab.indexOf('if (!document.hidden) announcePresence();') >= 0 && collab.indexOf('if (document.hidden) return;') >= 0, 'collaboration timers skip hidden tab');
assert.ok(agent.indexOf("setInterval(function () { if (!document.hidden) checkTasks(); }, 30000)") >= 0, 'agent task interval skips hidden tab');
assert.ok(apiop.indexOf('if (document.hidden) return;') >= 0 && apiop.indexOf('schedulerCheck()') >= 0, 'backup scheduler skips hidden tab');
assert.ok(liveWatch.indexOf("if (!document.hidden && els('od-live-card')") >= 0 && liveWatch.indexOf('if(!document.hidden&&typeof window.odWatchCheckAll') >= 0, 'live layers and watchlist checks skip hidden tab');
assert.ok(output.indexOf('if(document.hidden) return;') >= 0 && output.indexOf('tickerStop()') >= 0 && output.indexOf('tickerStart()') >= 0, 'preset ticker stops while hidden and resumes');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9730: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const caseRec = {
          id: 'case_ux2', title: 'Follow-up case', status: 'open', priority: 'normal', summary: '', owner: '',
          createdAt: now, updatedAt: now, notes: [], links: [], comments: [], custody: [], snapshots: [], tasks: [],
          findings: [{
            id: 'f_seed', title: 'Seed finding', value: 'seed.example', description: 'Seed description', source: 'Seed',
            type: 'domain', confidence: 'high', status: 'verified', tags: ['seed'], relations: [{ to: 'f_target', type: 'confirms' }],
            evidence: [], createdAt: now, updatedAt: now
          }]
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [caseRec] }));
        localStorage.setItem('od-case-active', 'case_ux2');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_ux2' }));
        localStorage.removeItem('od_watchlist_v1');
        localStorage.removeItem('od_watchlist_settings_v1');
        Element.prototype.requestFullscreen = function () { return Promise.reject(new Error('blocked')); };
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odShortcutsOpen === 'function' && typeof window.huginCaseField === 'function' &&
      typeof window.odWatchCheck === 'function' && typeof window.odFullscreenEnter === 'function', null, { timeout: 20000 });
    await page.evaluate(() => {
      const b = document.getElementById('od-bootscreen'); if (b) b.remove();
      window.odAsk = async () => true;
      window.odEncAsk = async () => null;
    });
    await page.waitForTimeout(650);

    /* 1. Keyboard shortcut overview: footer and ? open, focus trap, Esc returns focus. */
    const btnOrder = await page.evaluate(() => {
      const b = document.getElementById('od-shortcuts-btn');
      const about = document.getElementById('om-open-btn');
      const m = document.getElementById('od-shortcuts-modal');
      return { afterAbout: !!(b && about && b.previousElementSibling === about), hidden: m.hidden };
    });
    assert.ok(btnOrder.afterAbout && btnOrder.hidden, 'shortcut button follows About in footer and modal starts hidden');

    await page.click('#od-shortcuts-btn');
    await page.waitForTimeout(70);
    const scOpen = await page.evaluate(() => {
      const m = document.getElementById('od-shortcuts-modal');
      const inner = m.querySelector('.od-sc-inner');
      const title = document.getElementById('od-shortcuts-title');
      return {
        hidden: m.hidden, focused: document.activeElement === inner, overflow: document.body.style.overflow,
        role: inner.getAttribute('role'), modal: inner.getAttribute('aria-modal'),
        labelled: inner.getAttribute('aria-labelledby') === 'od-shortcuts-title' && !!title && title.textContent.trim().length > 0
      };
    });
    assert.deepStrictEqual(scOpen, { hidden: false, focused: true, overflow: 'hidden', role: 'dialog', modal: 'true', labelled: true }, 'shortcut modal dialog semantics and initial focus: ' + JSON.stringify(scOpen));

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    const scTrap = await page.evaluate(() => {
      const m = document.getElementById('od-shortcuts-modal');
      return { inside: !!document.activeElement.closest('#od-shortcuts-modal'), id: document.activeElement.id };
    });
    assert.ok(scTrap.inside && scTrap.id === 'od-shortcuts-close', 'focus remains trapped in the shortcut dialog');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(60);
    const scClosed = await page.evaluate(() => ({
      hidden: document.getElementById('od-shortcuts-modal').hidden,
      returnFocus: document.activeElement.id,
      overflow: document.body.style.overflow
    }));
    assert.deepStrictEqual(scClosed, { hidden: true, returnFocus: 'od-shortcuts-btn', overflow: '' }, 'Escape closes and returns focus to footer trigger');

    await page.keyboard.press('?');
    await page.waitForTimeout(50);
    assert.strictEqual(await page.evaluate(() => document.getElementById('od-shortcuts-modal').hidden), false, '? opens shortcut overview');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);

    const scInput = await page.evaluate(async () => {
      const inp = document.createElement('input');
      document.body.appendChild(inp);
      inp.focus();
      inp.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true }));
      const openedInInput = !document.getElementById('od-shortcuts-modal').hidden;
      inp.remove();
      window.odPalOpen();
      await new Promise((r) => setTimeout(r, 40));
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true, cancelable: true }));
      const openedInPalette = !document.getElementById('od-shortcuts-modal').hidden;
      window.odPalClose();
      return { openedInInput, openedInPalette };
    });
    assert.deepStrictEqual(scInput, { openedInInput: false, openedInPalette: false }, '? is ignored in inputs and while the palette is open');

    /* 2. Shortcut Escape inside fullscreen closes the dialog first. */
    await page.evaluate(() => window.odFullscreenEnter());
    await page.waitForFunction(() => window.odFullscreenIsActive());
    await page.keyboard.press('?');
    await page.waitForFunction(() => !document.getElementById('od-shortcuts-modal').hidden);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('od-shortcuts-modal').hidden);
    assert.strictEqual(await page.evaluate(() => window.odFullscreenIsActive()), true, 'closing shortcut overview does not exit fullscreen');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.odFullscreenIsActive());

    /* 3. Case autosave status, coalesced undo/redo, CSV description and relations. */
    await page.evaluate(() => { try { odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]')); } catch (e) {} });
    await page.waitForTimeout(450);
    const caseRes = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const first = document.querySelector('[data-hc-id]');
      if (first) first.click();
      await wait(120);
      const caseSummary = () => (((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases) || [])[0] || {}).summary;
      const statusEl = document.getElementById('hc-save-status');
      const undoBtn = document.getElementById('hc-undo');
      const redoBtn = document.getElementById('hc-redo');
      const out = {};
      out.live = { role: statusEl && statusEl.getAttribute('role'), aria: statusEl && statusEl.getAttribute('aria-live') };
      out.initialDisabled = { undo: undoBtn.disabled, redo: redoBtn.disabled };
      huginCaseField('summary', 'first');
      huginCaseField('summary', 'second');
      out.afterEdit = { summary: caseSummary(), status: statusEl.textContent, undoDisabled: undoBtn.disabled, redoDisabled: redoBtn.disabled };
      huginCaseUndo();
      out.afterUndo = { summary: caseSummary(), status: statusEl.textContent, undoDisabled: undoBtn.disabled, redoDisabled: redoBtn.disabled };
      huginCaseRedo();
      out.afterRedo = { summary: caseSummary(), status: statusEl.textContent, undoDisabled: undoBtn.disabled, redoDisabled: redoBtn.disabled };

      const captured = [];
      const OrigBlob = window.Blob;
      window.Blob = function (parts, opts) { try { captured.push(String(parts[0])); } catch (e) {} return new OrigBlob(parts, opts); };
      await window.huginCaseExportCsv();
      window.Blob = OrigBlob;
      const csv = captured.find((t) => t.indexOf('case_id,case_title') === 0) || '';
      out.csv = {
        header: /^case_id,case_title,finding_id,type,title,value,description,source,confidence,status,tags,relations,evidence_sha256,created_at/.test(csv),
        description: csv.indexOf('Seed description') >= 0,
        relation: csv.indexOf('confirms:f_target') >= 0
      };

      const csvIn = 'case_id,case_title,finding_id,type,title,value,description,source,confidence,status,tags,relations,evidence_sha256,created_at\n'
        + 'case_ux2,Follow-up case,f_imp1,domain,Imported one,one.example,Desc one,CSV,high,verified,tag1|tag2,confirms:f_imp2,,2026-12-01T00:00:00Z\n'
        + 'case_ux2,Follow-up case,f_imp2,ip,Imported two,203.0.113.5,Desc two,CSV,medium,unverified,tag3,related:f_imp1,,2026-12-01T00:00:00Z\n';
      const file = new File([csvIn], 'import.csv', { type: 'text/csv' });
      await window.huginCaseImportStandard({ target: { files: [file], value: '' } });
      await wait(80);
      const c = JSON.parse(localStorage.getItem('hugin_case_management_v1')).cases[0];
      const one = (c.findings || []).find((f) => f.title === 'Imported one');
      const two = (c.findings || []).find((f) => f.title === 'Imported two');
      const impEl = document.getElementById('hc-std-import-status');
      out.import = {
        oneDesc: one && one.description, oneTags: one && one.tags,
        oneRel: one && one.relations && one.relations[0] && one.relations[0].type,
        oneTargetOk: !!(one && one.relations && one.relations[0] && two && one.relations[0].to === two.id),
        twoTargetOk: !!(two && two.relations && two.relations[0] && one && two.relations[0].to === one.id),
        statusText: impEl && impEl.textContent, statusError: impEl && impEl.classList.contains('is-error')
      };

      const bad = new File(['{"foo":1}'], 'bad.json', { type: 'application/json' });
      await window.huginCaseImportStandard({ target: { files: [bad], value: '' } });
      await wait(40);
      out.bad = { text: impEl && impEl.textContent, error: impEl && impEl.classList.contains('is-error') };
      return out;
    });
    assert.deepStrictEqual(caseRes.live, { role: 'status', aria: 'polite' }, 'autosave status is live');
    assert.deepStrictEqual(caseRes.initialDisabled, { undo: true, redo: true }, 'undo/redo start disabled');
    assert.ok(caseRes.afterEdit.summary === 'second' && /^Saved · /.test(caseRes.afterEdit.status) && !caseRes.afterEdit.undoDisabled, 'field edit saves and updates status: ' + JSON.stringify(caseRes.afterEdit));
    assert.ok(caseRes.afterUndo.summary === '' && /^Undone · Saved /.test(caseRes.afterUndo.status) && caseRes.afterUndo.undoDisabled && !caseRes.afterUndo.redoDisabled, 'coalesced edit undo restores before both changes: ' + JSON.stringify(caseRes.afterUndo));
    assert.ok(caseRes.afterRedo.summary === 'second' && /^Redone · Saved /.test(caseRes.afterRedo.status) && !caseRes.afterRedo.undoDisabled && caseRes.afterRedo.redoDisabled, 'redo reapplies coalesced value: ' + JSON.stringify(caseRes.afterRedo));
    assert.ok(caseRes.csv.header && caseRes.csv.description && caseRes.csv.relation, 'CSV export carries description and relations: ' + JSON.stringify(caseRes.csv));
    assert.ok(caseRes.import.oneDesc === 'Desc one' && caseRes.import.oneTags.indexOf('tag1') >= 0 && caseRes.import.oneTags.indexOf('tag2') >= 0 &&
      caseRes.import.oneRel === 'confirms' && caseRes.import.oneTargetOk && caseRes.import.twoTargetOk, 'CSV import keeps description, tags and resolves relations: ' + JSON.stringify(caseRes.import));
    assert.ok(/^Imported CSV · 2 findings from import\.csv$/.test(caseRes.import.statusText) && !caseRes.import.statusError, 'successful CSV import reports inline status: ' + JSON.stringify(caseRes.import));
    assert.ok(/^Import failed/.test(caseRes.bad.text) && caseRes.bad.error, 'failed import reports inline error');

    /* 4. Watchlist pause, quiet hours, and notification suppression while checks continue. */
    const watchRes = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      const now = Date.now();
      localStorage.setItem('od_watchlist_v1', JSON.stringify([
        { id: 'w_paused', query: 'https://paused.example/page', engine: 'url', interval: 0, notify: true, webhook: '', caseId: '', nextAt: now - 1000, lastHash: 'old', state: '', lastRun: 0, paused: true },
        { id: 'w_active', query: 'https://active.example/page', engine: 'url', interval: 0, notify: true, webhook: '', caseId: '', nextAt: now - 1000, lastHash: 'old', state: '', lastRun: 0 }
      ]));
      window.odWatchRender();
      const card = document.getElementById('od-watch-card');
      out.controls = !!card && !!document.getElementById('od-watch-quiet-on') && !!document.getElementById('od-watch-quiet-start') &&
        !!document.getElementById('od-watch-quiet-end') && !!document.getElementById('od-watch-quiet-status');
      out.pausedBadge = !!document.querySelector('.od-watch-item .od-watch-paused');
      out.pauseBtn = document.querySelector('[data-watch-pause="w_active"]');
      out.pauseBefore = out.pauseBtn && out.pauseBtn.textContent.trim();

      /* Paused watches are skipped by the scheduled check loop. */
      let fetches = 0;
      const realFetch = window.fetch;
      window.fetch = async (u, opts) => { fetches++; return { ok: true, headers: { get: () => 'text/plain' }, text: async () => 'changed-' + fetches }; };
      const pausedOnly = [{ id: 'w_only_paused', query: 'https://paused-only.example', engine: 'url', interval: 0, notify: true, webhook: '', caseId: '', nextAt: Date.now() - 1000, lastHash: 'old', state: '', lastRun: 0, paused: true }];
      localStorage.setItem('od_watchlist_v1', JSON.stringify(pausedOnly));
      await window.odWatchCheckAll();
      out.skippedPaused = fetches === 0;

      /* Pause toggle in the UI persists and flips label/aria state. */
      localStorage.setItem('od_watchlist_v1', JSON.stringify([
        { id: 'w_active', query: 'https://active.example/page', engine: 'url', interval: 0, notify: true, webhook: '', caseId: '', nextAt: Date.now() - 1000, lastHash: 'old', state: '', lastRun: 0 }
      ]));
      window.odWatchRender();
      document.querySelector('[data-watch-pause="w_active"]').click();
      await wait(20);
      const afterPause = JSON.parse(localStorage.getItem('od_watchlist_v1'))[0];
      const btnPaused = document.querySelector('[data-watch-pause="w_active"]');
      out.pauseToggle = { stored: !!afterPause.paused, label: btnPaused && btnPaused.textContent.trim(), pressed: btnPaused && btnPaused.getAttribute('aria-pressed'), badge: !!document.querySelector('.od-watch-item .od-watch-paused') };
      btnPaused.click();
      await wait(20);
      out.resumeToggle = { stored: !!JSON.parse(localStorage.getItem('od_watchlist_v1'))[0].paused, pressed: document.querySelector('[data-watch-pause="w_active"]').getAttribute('aria-pressed') };

      /* Quiet hours helper and settings UI. */
      window.odWatchSettingsSave({ quietEnabled: true, quietStart: '22:00', quietEnd: '07:00' });
      out.quietSettings = { stored: JSON.parse(localStorage.getItem('od_watchlist_settings_v1')), checkbox: document.getElementById('od-watch-quiet-on').checked, start: document.getElementById('od-watch-quiet-start').value, end: document.getElementById('od-watch-quiet-end').value, status: document.getElementById('od-watch-quiet-status').textContent };
      out.quiet = {
        night: window.odWatchIsQuiet(new Date(2026, 0, 15, 23, 0)),
        early: window.odWatchIsQuiet(new Date(2026, 0, 15, 6, 59)),
        morning: window.odWatchIsQuiet(new Date(2026, 0, 15, 7, 0)),
        noon: window.odWatchIsQuiet(new Date(2026, 0, 15, 12, 0))
      };
      window.odWatchSettingsSave({ quietEnabled: true, quietStart: '09:00', quietEnd: '17:00' });
      out.quietDay = { inside: window.odWatchIsQuiet(new Date(2026, 0, 15, 10, 0)), outside: window.odWatchIsQuiet(new Date(2026, 0, 15, 18, 0)) };
      window.odWatchSettingsSave({ quietEnabled: false });

      /* Notification dispatch suppression while quiet; capture and webhook continue. */
      const m = new Date();
      const mins = m.getHours() * 60 + m.getMinutes();
      const pad = (x) => String(x).padStart(2, '0');
      const hhmm = (x) => pad(Math.floor(x / 60) % 24) + ':' + pad(x % 60);
      window.odWatchSettingsSave({ quietEnabled: true, quietStart: hhmm(mins + 1440 - 30), quietEnd: hhmm(mins + 30) });

      const notifCalls = [];
      function FakeNotif(title, opts) { notifCalls.push({ title, opts }); }
      FakeNotif.permission = 'granted';
      FakeNotif.requestPermission = () => Promise.resolve('granted');
      window.Notification = FakeNotif;
      const deskCalls = [];
      window.huginDesktop = Object.assign({}, window.huginDesktop || {}, { notify: function (title, body) { deskCalls.push({ title, body }); } });
      const captures = [];
      const origCapture = window.huginWatchCaptureChange;
      window.huginWatchCaptureChange = async function (x, meta) { captures.push({ id: x.id, kind: meta.kind, current: meta.currentContent }); return { ok: true, findingId: 'f_cap', evidenceId: 'e_cap', evidenceHash: 'h_cap', caseTitle: 'Quiet case' }; };

      fetches = 0;
      const webhookCalls = [];
      window.fetch = async (u, opts) => {
        fetches++;
        if (String(u).indexOf('webhook.example') >= 0) { webhookCalls.push({ url: String(u), method: opts && opts.method, body: opts && opts.body }); return { ok: true, headers: { get: () => 'application/json' }, text: async () => '{}' }; }
        return { ok: true, headers: { get: () => 'text/plain' }, text: async () => 'quiet-change' };
      };
      localStorage.setItem('od_watchlist_v1', JSON.stringify([
        { id: 'w_quiet', query: 'https://quiet.example/page', engine: 'url', interval: 0, notify: true, webhook: 'https://webhook.example/hook', caseId: 'case_ux2', nextAt: Date.now() - 1000, lastHash: 'old', state: '', lastRun: 0 }
      ]));
      window.odWatchRender();
      await window.odWatchCheck('w_quiet');
      const quietWatch = JSON.parse(localStorage.getItem('od_watchlist_v1'))[0];
      out.quietDispatch = {
        state: quietWatch.state, capture: captures.length, hasCapture: !!(quietWatch.capture && quietWatch.capture.findingId === 'f_cap'),
        webhooks: webhookCalls.length, notifications: notifCalls.length, desktop: deskCalls.length
      };

      window.odWatchSettingsSave({ quietEnabled: false });
      localStorage.setItem('od_watchlist_v1', JSON.stringify([
        { id: 'w_loud', query: 'https://loud.example/page', engine: 'url', interval: 0, notify: true, webhook: 'https://webhook.example/hook', caseId: '', nextAt: Date.now() - 1000, lastHash: 'old', state: '', lastRun: 0 }
      ]));
      window.odWatchRender();
      await window.odWatchCheck('w_loud');
      out.loudDispatch = { notifications: notifCalls.length, desktop: deskCalls.length, webhooks: webhookCalls.length };

      window.huginWatchCaptureChange = origCapture;
      window.fetch = realFetch;
      return out;
    });
    assert.ok(watchRes.controls && watchRes.pausedBadge && watchRes.pauseBefore === 'Pause', 'watchlist pause and quiet controls render');
    assert.strictEqual(watchRes.skippedPaused, true, 'paused watch is skipped by scheduled checks');
    assert.ok(watchRes.pauseToggle.stored && watchRes.pauseToggle.label === 'Resume' && watchRes.pauseToggle.pressed === 'true' && watchRes.pauseToggle.badge, 'pause button persists and updates UI: ' + JSON.stringify(watchRes.pauseToggle));
    assert.deepStrictEqual(watchRes.resumeToggle, { stored: false, pressed: 'false' }, 'resume button clears paused state');
    assert.ok(watchRes.quietSettings.stored.quietEnabled === true && watchRes.quietSettings.stored.quietStart === '22:00' && watchRes.quietSettings.stored.quietEnd === '07:00' &&
      watchRes.quietSettings.checkbox && watchRes.quietSettings.start === '22:00' && watchRes.quietSettings.end === '07:00' && /Quiet hours/.test(watchRes.quietSettings.status), 'quiet settings persist and update controls: ' + JSON.stringify(watchRes.quietSettings));
    assert.deepStrictEqual(watchRes.quiet, { night: true, early: true, morning: false, noon: false }, 'overnight quiet range works: ' + JSON.stringify(watchRes.quiet));
    assert.deepStrictEqual(watchRes.quietDay, { inside: true, outside: false }, 'same-day quiet range works');
    assert.deepStrictEqual(watchRes.quietDispatch, { state: 'changed', capture: 1, hasCapture: true, webhooks: 1, notifications: 0, desktop: 0 }, 'quiet hours suppress notifications but keep capture and webhook: ' + JSON.stringify(watchRes.quietDispatch));
    assert.deepStrictEqual(watchRes.loudDispatch, { notifications: 1, desktop: 1, webhooks: 2 }, 'notifications resume outside quiet hours: ' + JSON.stringify(watchRes.loudDispatch));

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9730: shortcuts, case autosave/undo/CSV, watchlist pause/quiet hours and hidden-tab guards');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9730: ' + (e && e.stack || e)); process.exit(1); });
