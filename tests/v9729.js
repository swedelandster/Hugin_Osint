/* v9.729: UX batch – helper-server terminology, one primary action per leaf card, inline busy state,
   Preset Finder active filter chips with one-click clear, and case-list pending-review badge. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');
const shell = fs.readFileSync(path.join(ROOT, 'src', 'shell.html'), 'utf8');
const txt = fs.readFileSync(path.join(ROOT, 'Hugin_features_EN.txt'), 'utf8');

assert.ok(/<h3>Helper server<\/h3>/.test(shell) && shell.indexOf('id="od-helpersrv-card"') >= 0, 'Tools helper server card uses helper server terminology');
assert.ok(shell.indexOf('require the helper server') >= 0 && shell.indexOf('Data-soc-key="tools-hint"') < 0, 'helper server dependency wording present');
assert.ok(shell.indexOf('Check helper server</button>') >= 0 && shell.indexOf('Download helper server</button>') >= 0, 'holehe helper server buttons use helper server wording');
assert.ok(shell.indexOf('Active network scanner (helper server)') >= 0 && shell.indexOf('Restart helper server</button>') >= 0 && shell.indexOf('Tries local AI upscaling via the helper server first') >= 0, 'scanner, restart and upscaling copy updated');
assert.ok(shell.indexOf('Local helper server') < 0 && shell.indexOf('local helper server') < 0 && shell.indexOf('Check server</button>') < 0 && shell.indexOf('Download server file</button>') < 0, 'old visible helper wording removed from shell');
assert.ok(html.indexOf('Collaboration & helper server') >= 0 && html.indexOf('Helper server v5.4') >= 0, 'in-app docs use helper server naming');
assert.ok(txt.indexOf('Helper Server & Automation') >= 0 && txt.indexOf('Collaboration & helper server') >= 0, 'feature list uses helper server naming');
assert.ok(txt.indexOf('59. UX Batch') >= 0 && /\(v9\.729\)/.test(txt), 'feature list documents v9.729');
assert.ok(html.indexOf('id="od-pf-active"') >= 0 && html.indexOf('.od-pf-active[hidden]') >= 0 && html.indexOf('.hc-review-badge') >= 0 && html.indexOf('.od-busy') >= 0, 'v9.729 markup and styles in build');
assert.ok(html.indexOf('window.odBusy = odBusy') >= 0 && html.indexOf('window.huginCasePendingReviewCount=pendingReviewCount') >= 0, 'busy and pending-review helpers in build');
assert.ok(html.indexOf('id="od-ver-check"') >= 0 && html.indexOf('onclick="verRegFetch(this)"') >= 0 &&
  html.indexOf('id="od-upd-run"') >= 0 && html.indexOf('onclick="runUpdateCheck(true, this)"') >= 0 &&
  html.indexOf('id="od-srv-restart"') >= 0 && html.indexOf('onclick="odSrvRestart(this)"') >= 0 &&
  html.indexOf('onclick="odSrvScriptUpdate(this)"') >= 0 && html.indexOf('onclick="verRegDownload(this)"') >= 0, 'busy wiring markup present');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9729: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const caseRec = {
          id: 'case_ux', title: 'UX Review Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: 'Pending review badge test.', tags: ['ux'],
          createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-02T09:00:00Z',
          notes: [{ id: 'n1', text: 'Review finding verification source.', createdAt: '2026-12-01T09:00:00Z' }],
          links: [], comments: [], custody: [], snapshots: [], tasks: [],
          findings: [{
            id: 'rf1', title: 'Pending finding', value: 'pending.example', description: 'Needs review.', source: 'Test', type: 'domain',
            confidence: 'high', status: 'unverified', tags: ['ux'], relations: [], evidence: [], review: { history: [] },
            createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z'
          }]
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [caseRec] }));
        localStorage.setItem('od-case-active', 'case_ux');
        localStorage.removeItem('hugin_local_rag_index_v1');
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odBusy === 'function' && typeof window.huginCasePendingReviewCount === 'function' &&
      typeof window.odRagBuild === 'function' && typeof window.odCaseReviewSave === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(700);

    /* 1. One primary action per leaf card across every tab. */
    const primary = await page.evaluate(() => {
      document.querySelectorAll('details').forEach((d) => { d.open = true; });
      const bad = [];
      let leaf = 0;
      document.querySelectorAll('.card').forEach((card) => {
        if (card.querySelector('.card')) return;
        leaf++;
        const prim = [...card.querySelectorAll('.btn-primary')].map((b) => (b.id || b.textContent || '').trim().slice(0, 40));
        if (prim.length > 1) bad.push({ id: card.id || '', title: (card.querySelector('h3,h4,summary') ? card.querySelector('h3,h4,summary').textContent : '').trim().slice(0, 50), prim });
      });
      return { leaf, bad };
    });
    assert.ok(primary.leaf > 80, 'leaf cards present: ' + primary.leaf);
    assert.deepStrictEqual(primary.bad, [], 'leaf cards with multiple primary buttons: ' + JSON.stringify(primary.bad));
    const explicit = await page.evaluate(() => {
      const cls = (id) => { const b = document.getElementById(id); return b ? b.className : ''; };
      return {
        dorkCheck: /\bbtn-primary\b/.test(cls('od-claim-run')), claimCheck: /\bbtn-secondary\b/.test(cls('od-cc-run')),
        ocrRun: /\bbtn-primary\b/.test(cls('od-vidocr-run')), ocrSend: /\bbtn-secondary\b/.test(cls('od-ocrent-send')),
        ragBuild: /\bbtn-primary\b/.test(cls('od-rag-build')), ragAsk: /\bbtn-secondary\b/.test(cls('od-rag-ask')),
        aiSend: /\bbtn-primary\b/.test(cls('ai-send')), aiTask: /\bbtn-secondary\b/.test(cls('ai-task-add')),
        cmShow: /\bbtn-primary\b/.test(cls('od-cm-show')), cmPlay: /\bbtn-secondary\b/.test(cls('od-cm-play'))
      };
    });
    assert.ok(Object.values(explicit).every(Boolean), 'expected primary/secondary roles: ' + JSON.stringify(explicit));

    /* 2. Inline busy helper restores label, disabled state and aria-busy. */
    const busy = await page.evaluate(() => {
      const b = document.createElement('button');
      b.className = 'btn btn-primary btn-sm';
      b.innerHTML = '<span>Run check</span>';
      document.body.appendChild(b);
      window.odBusy(b, true, 'Checking…');
      const on = { text: b.textContent, disabled: b.disabled, aria: b.getAttribute('aria-busy'), cls: b.classList.contains('od-busy') };
      window.odBusy(b, false);
      const off = { html: b.innerHTML, disabled: b.disabled, aria: b.getAttribute('aria-busy'), cls: b.classList.contains('od-busy') };
      b.disabled = true; window.odBusy(b, true, 'Wait…'); window.odBusy(b, false);
      const keepDisabled = b.disabled;
      b.remove();
      return { on, off, keepDisabled };
    });
    assert.ok(busy.on.text === 'Checking…' && busy.on.disabled && busy.on.aria === 'true' && busy.on.cls, 'busy state applied: ' + JSON.stringify(busy.on));
    assert.ok(busy.off.html === '<span>Run check</span>' && busy.off.disabled === false && busy.off.aria === null && !busy.off.cls, 'busy state restored: ' + JSON.stringify(busy.off));
    assert.strictEqual(busy.keepDisabled, true, 'busy helper preserves an originally disabled button');

    /* 3. Real async control uses the inline busy state (Local RAG build). */
    const ragBusy = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-api"]').click(); await wait(180);
      const card = $('od-rag-card'); if (card) card.open = true;
      const btn = $('od-rag-build');
      const orig = window.fetch;
      window.fetch = () => new Promise((res) => setTimeout(() => res({ ok: false, json: async () => ({}) }), 160));
      const p = window.odRagBuild();
      await wait(35);
      const during = { text: btn.textContent, disabled: btn.disabled, aria: btn.getAttribute('aria-busy'), cls: btn.classList.contains('od-busy') };
      await p;
      const after = { text: btn.textContent, disabled: btn.disabled, aria: btn.getAttribute('aria-busy'), cls: btn.classList.contains('od-busy') };
      window.fetch = orig;
      return { during, after };
    });
    assert.ok(ragBusy.during.text === 'Building…' && ragBusy.during.disabled && ragBusy.during.aria === 'true' && ragBusy.during.cls, 'RAG build shows inline busy state: ' + JSON.stringify(ragBusy.during));
    assert.ok(ragBusy.after.text === 'Build local index' && !ragBusy.after.disabled && ragBusy.after.aria === null && !ragBusy.after.cls, 'RAG build restores button: ' + JSON.stringify(ragBusy.after));

    /* 4. Preset Finder active filter chips, per-filter remove and clear all. */
    const pf = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-gen"]').click(); await wait(200);
      const card = $('od-presets-card'); if (card) card.open = true;
      const s = $('od-pf-search'), risk = $('od-pf-risk'), eng = $('od-pf-engine'), fav = $('od-pf-fav'), nw = $('od-pf-new');
      const active = $('od-pf-active');
      const initialHidden = active.hidden && getComputedStyle(active).display === 'none';
      s.value = 'shodan'; s.dispatchEvent(new Event('input', { bubbles: true }));
      risk.value = 'high'; risk.dispatchEvent(new Event('change', { bubbles: true }));
      const engOpt = [...eng.options].find((o) => o.value);
      eng.value = engOpt ? engOpt.value : ''; eng.dispatchEvent(new Event('change', { bubbles: true }));
      const tag = document.querySelector('#od-pf-tags [data-pf-tag="court"]'); if (tag) tag.click();
      fav.click(); nw.click();
      await wait(60);
      const chips = [...active.querySelectorAll('[data-pf-remove]')].map((b) => b.getAttribute('data-pf-remove'));
      const shown = !active.hidden && getComputedStyle(active).display !== 'none' && chips.length >= 5 && !!active.querySelector('[data-pf-clear-filters]');
      // Remove a single chip: search only.
      active.querySelector('[data-pf-remove="q"]').click(); await wait(40);
      const afterRemoveQ = { search: s.value, stillRisk: risk.value, hasQ: !!active.querySelector('[data-pf-remove="q"]'), chips: active.querySelectorAll('[data-pf-remove]').length };
      // Clear all filters in one click.
      active.querySelector('[data-pf-clear-filters]').click(); await wait(60);
      const cleared = {
        search: s.value, risk: risk.value, engine: eng.value,
        fav: fav.getAttribute('aria-pressed'), nw: nw.getAttribute('aria-pressed'),
        tagsOn: [...document.querySelectorAll('#od-pf-tags [data-pf-tag]')].filter((b) => b.getAttribute('aria-pressed') === 'true').length,
        hidden: active.hidden, display: getComputedStyle(active).display, chips: active.querySelectorAll('.od-pf-chip').length
      };
      // Re-apply and verify one-click Clear from a two-filter state too.
      s.value = 'leak'; s.dispatchEvent(new Event('input', { bubbles: true }));
      risk.value = 'low'; risk.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(40);
      const refilled = active.querySelectorAll('[data-pf-remove]').length;
      active.querySelector('[data-pf-clear-filters]').click(); await wait(40);
      const reCleared = active.hidden && s.value === '' && risk.value === '';
      return { initialHidden, shown, chips, afterRemoveQ, cleared, refilled, reCleared };
    });
    assert.ok(pf.initialHidden, 'active filter bar starts hidden when no filters are set');
    assert.ok(pf.shown, 'active filter chips shown: ' + JSON.stringify(pf.chips));
    assert.ok(pf.chips.includes('q') && pf.chips.includes('risk') && pf.chips.includes('engine') && pf.chips.includes('tag:court') && pf.chips.includes('fav') && pf.chips.includes('new'), 'all filter types appear as chips: ' + JSON.stringify(pf.chips));
    assert.ok(pf.afterRemoveQ.search === '' && pf.afterRemoveQ.stillRisk === 'high' && !pf.afterRemoveQ.hasQ && pf.afterRemoveQ.chips >= 4, 'removing one chip only clears its filter: ' + JSON.stringify(pf.afterRemoveQ));
    assert.ok(pf.cleared.search === '' && pf.cleared.risk === '' && pf.cleared.engine === '' && pf.cleared.fav === 'false' && pf.cleared.nw === 'false' && pf.cleared.tagsOn === 0 && pf.cleared.hidden && pf.cleared.display === 'none' && pf.cleared.chips === 0, 'Clear filters resets all controls and hides bar: ' + JSON.stringify(pf.cleared));
    assert.ok(pf.refilled === 2 && pf.reCleared, 'Clear filters works on a second filter combination');

    /* 5. Case-list review badge: appears on request, clears on cancel and on saved review. */
    const badge = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const li = document.querySelector('li[data-case-tab]'); if (li) li.click(); await wait(260);
      const card = $('od-case-review-card'); if (card) card.open = true;
      $('od-cr-reviewer').value = 'Alice';
      const q = () => {
        const b = document.querySelector('#hc-list [data-hc-review-pending]');
        return b ? { n: b.getAttribute('data-hc-review-pending'), text: b.textContent.trim(), title: b.getAttribute('title') } : null;
      };
      const initial = q();
      document.querySelector('[data-cr-request="rf1"]').click(); await wait(90);
      const requested = q();
      const apiCount = window.huginCasePendingReviewCount(window.huginCaseGet ? window.huginCaseGet('case_ux') : null);
      // Cancel the request -> badge disappears.
      document.querySelector('[data-cr-request="rf1"]').click(); await wait(90);
      const cancelled = q();
      // Request again, then save a review verdict -> badge clears.
      document.querySelector('[data-cr-request="rf1"]').click(); await wait(90);
      const requestedAgain = q();
      const item = document.querySelector('#od-cr-list [data-cr-id="rf1"]');
      const sel = item ? item.querySelector('[data-cr-field="status"]') : null;
      if (sel) { sel.value = 'verified'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      const save = item ? item.querySelector('[data-cr-save]') : null; if (save) save.click(); await wait(100);
      const saved = q();
      const list = window.odCaseReviewList();
      const row = list.filter((r) => r.id === 'rf1')[0] || {};
      return { initial, requested, apiCount, cancelled, requestedAgain, saved, row: { requested: row.requested, status: row.status } };
    });
    assert.strictEqual(badge.initial, null, 'no badge before a review request');
    assert.ok(badge.requested && badge.requested.n === '1' && /Review pending: 1/.test(badge.requested.text), 'badge appears after review request: ' + JSON.stringify(badge.requested));
    assert.strictEqual(badge.cancelled, null, 'badge clears after request cancellation');
    assert.ok(badge.requestedAgain && badge.requestedAgain.n === '1', 'badge returns on a new review request');
    assert.strictEqual(badge.saved, null, 'badge clears after review save');
    assert.strictEqual(badge.row.requested, false, 'review.save clears requested flag');
    assert.strictEqual(badge.row.status, 'verified', 'review save stores verdict');

    /* 6. Busy states for helper server actions and version registry/update check. */
    const extraBusy = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const deferred = () => { let resolve, reject; const promise = new Promise((res, rej) => { resolve = res; reject = rej; }); return { promise, resolve, reject }; };
      const state = (b) => ({ text: b.textContent.replace(/\s+/g, ' ').trim(), disabled: b.disabled, aria: b.getAttribute('aria-busy'), busy: b.classList.contains('od-busy') });
      const polls = [];
      const oldFetch = window.fetch, oldHelper = window.odHelperFetch, oldPing = window.odHolehePing;
      window.odHolehePing = function () {};
      window.odHelperFetch = function (url) { const d = deferred(); polls.push({ url: String(url), d }); return d.promise; };
      const sbtn = $('od-srv-script-update');
      sbtn.disabled = false;
      const pUpd = window.odSrvScriptUpdate();
      const updDuring = state(sbtn);
      polls[0].d.resolve({ json: async () => ({ ok: true }) });
      await wait(25);
      const updAfterOk = state(sbtn);
      const updCalls = polls.map((p) => p.url.replace(/^https?:\/\/[^/]+/, ''));
      polls[1].d.resolve({ json: async () => ({ ok: true }) });
      await pUpd;
      const updSettled = state(sbtn);
      sbtn.disabled = false;
      const pFail = window.odSrvScriptUpdate();
      polls[2].d.resolve({ json: async () => ({ ok: false, error: 'simulated' }) });
      await pFail;
      const updAfterFail = state(sbtn);
      sbtn.disabled = false;
      const rbtn = $('od-srv-restart');
      const pRestart = window.odSrvRestart();
      const restartDuring = state(rbtn);
      polls[3].d.resolve({ json: async () => ({ ok: true }) });
      await pRestart;
      const restartAfter = state(rbtn);
      const box = $('od-srv-autostart');
      box.disabled = false; box.checked = false;
      const pAuto = window.odSrvAutostartToggle(true);
      const autoDuring = { disabled: box.disabled, aria: box.getAttribute('aria-busy'), msg: ($('od-srv-autostart-msg') || {}).textContent };
      polls[4].d.resolve({ json: async () => ({ ok: true, enabled: true, message: 'Autostart enabled.' }) });
      await pAuto;
      const autoAfter = { disabled: box.disabled, aria: box.getAttribute('aria-busy'), checked: box.checked, msg: ($('od-srv-autostart-msg') || {}).textContent };
      window.odHelperFetch = oldHelper; window.odHolehePing = oldPing;

      const vbtn = $('od-ver-check');
      const urlEl = $('od-ver-reg-url');
      const oldUrl = urlEl.value;
      const fetchDef = deferred();
      window.fetch = function () { return fetchDef.promise; };
      urlEl.value = 'https://example.test/hugin-version.json';
      const pv = window.verRegFetch(vbtn);
      const checkDuring = state(vbtn);
      fetchDef.resolve({ ok: true, json: async () => ({ v: '9.999', url: 'https://example.test/Hugin.html', note: '' }) });
      await pv;
      const checkAfter = state(vbtn);

      localStorage.setItem('od-ver-reg-cache', JSON.stringify({ v: '9.999', url: 'https://example.test/Hugin.html', note: '' }));
      const dlBtn = $('od-ver-download'); dlBtn.style.display = 'inline-flex'; dlBtn.disabled = false;
      const pick = deferred();
      const oldPicker = window.showSaveFilePicker;
      window.showSaveFilePicker = function () { return pick.promise; };
      window.fetch = async function () { return { ok: true, blob: async () => ({ size: 20000, slice: () => ({ text: async () => '<!DOCTYPE html><html><body>new</body></html>' }) }) }; };
      const pd = window.verRegDownload(dlBtn);
      await wait(20);
      const dlDuring = state(dlBtn);
      pick.resolve({ name: 'Hugin.html', createWritable: async () => ({ write: async () => {}, close: async () => {} }) });
      await pd;
      const dlAfter = state(dlBtn);
      window.showSaveFilePicker = oldPicker;
      window.fetch = oldFetch;
      urlEl.value = oldUrl;
      localStorage.removeItem('od-ver-reg-cache'); localStorage.removeItem('od-ver-reg-checked-at');
      return { updDuring, updAfterOk, updCalls, updSettled, updAfterFail, restartDuring, restartAfter, autoDuring, autoAfter, checkDuring, checkAfter, dlDuring, dlAfter };
    });
    assert.ok(extraBusy.updDuring.text === 'Updating…' && extraBusy.updDuring.disabled && extraBusy.updDuring.aria === 'true' && extraBusy.updDuring.busy, 'helper script update shows busy state: ' + JSON.stringify(extraBusy.updDuring));
    assert.ok(extraBusy.updAfterOk.text === 'Update script' && extraBusy.updAfterOk.disabled && extraBusy.updAfterOk.aria === null && !extraBusy.updAfterOk.busy, 'helper script update restores label and stays disabled after success: ' + JSON.stringify(extraBusy.updAfterOk));
    assert.ok(extraBusy.updCalls.includes('/update') && extraBusy.updCalls.includes('/restart'), 'helper script update calls update and restart: ' + JSON.stringify(extraBusy.updCalls));
    assert.ok(extraBusy.updSettled.disabled && extraBusy.updSettled.text === 'Update script', 'helper script update remains disabled when settled');
    assert.ok(extraBusy.updAfterFail.text === 'Update script' && extraBusy.updAfterFail.disabled === false && extraBusy.updAfterFail.aria === null && !extraBusy.updAfterFail.busy, 'helper script update restores enabled state on failure: ' + JSON.stringify(extraBusy.updAfterFail));
    assert.ok(extraBusy.restartDuring.text === 'Restarting…' && extraBusy.restartDuring.disabled && extraBusy.restartDuring.aria === 'true' && extraBusy.restartDuring.busy, 'helper restart shows busy state: ' + JSON.stringify(extraBusy.restartDuring));
    assert.ok(extraBusy.restartAfter.text === 'Restart helper server' && !extraBusy.restartAfter.disabled && extraBusy.restartAfter.aria === null && !extraBusy.restartAfter.busy, 'helper restart restores button: ' + JSON.stringify(extraBusy.restartAfter));
    assert.ok(extraBusy.autoDuring.disabled && extraBusy.autoDuring.aria === 'true' && /Saving/.test(extraBusy.autoDuring.msg), 'helper autostart toggle shows busy state: ' + JSON.stringify(extraBusy.autoDuring));
    assert.ok(!extraBusy.autoAfter.disabled && extraBusy.autoAfter.aria === null && extraBusy.autoAfter.checked && /Autostart enabled/.test(extraBusy.autoAfter.msg), 'helper autostart toggle settles and enables: ' + JSON.stringify(extraBusy.autoAfter));
    assert.ok(extraBusy.checkDuring.text === 'Checking…' && extraBusy.checkDuring.disabled && extraBusy.checkDuring.aria === 'true' && extraBusy.checkDuring.busy, 'version check shows busy state: ' + JSON.stringify(extraBusy.checkDuring));
    assert.ok(extraBusy.checkAfter.text === 'Check for new Hugin' && !extraBusy.checkAfter.disabled && extraBusy.checkAfter.aria === null && !extraBusy.checkAfter.busy, 'version check restores button: ' + JSON.stringify(extraBusy.checkAfter));
    assert.ok(extraBusy.dlDuring.text === 'Downloading…' && extraBusy.dlDuring.disabled && extraBusy.dlDuring.aria === 'true' && extraBusy.dlDuring.busy, 'version download shows busy state: ' + JSON.stringify(extraBusy.dlDuring));
    assert.ok(extraBusy.dlAfter.text === 'Get latest Hugin' && !extraBusy.dlAfter.disabled && extraBusy.dlAfter.aria === null && !extraBusy.dlAfter.busy, 'version download restores button: ' + JSON.stringify(extraBusy.dlAfter));

    assert.deepStrictEqual(errors, [], 'page errors: ' + errors.slice(0, 3).join(' | '));
    console.log('ok    v9729: helper terminology, one primary per leaf card, inline busy (incl. helper server and version checks), preset filter chips and review badge');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9729: ' + (e && e.stack || e)); process.exit(1); });
