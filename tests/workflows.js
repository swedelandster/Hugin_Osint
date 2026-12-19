#!/usr/bin/env node
/* Workflows: investigation playbooks, provenance evidence library and graph pivot. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('workflows test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('workflows test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(() => {
    try {
      localStorage.removeItem('hugin_playbooks_v1');
      localStorage.removeItem('hugin_evidence_library_v1');
      localStorage.removeItem('hugin_case_management_v1');
      localStorage.removeItem('od-case-active');
      localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({
        version: 1,
        nodes: [
          { id: 'n1', name: 'alice@example.com', type: 'email', notes: 'Contact bob@example.org and visit https://portal.example.com/login for the portal.' },
          { id: 'n2', name: 'example.com', type: 'domain', notes: 'Primary domain' }
        ],
        edges: []
      }));
    } catch (e) { }
  });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2800);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    const ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true);
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const $ = (id) => document.getElementById(id);
    const store = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') || d; } catch (e) { return d; } };
    const sha = async (text) => {
      const buf = new TextEncoder().encode(String(text));
      const digest = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest)).map((b) => ('0' + b.toString(16)).slice(-2)).join('');
    };
    const out = { ok: true, notes: [] };
    const fail = (m) => { out.ok = false; out.notes.push(m); };
    const opened = [];
    window.open = function (u) { opened.push(String(u)); return null; };

    document.querySelector('li[data-case-tab]').click();
    await wait(500);
    const pbCard = $('od-pb-card'), evCard = $('od-ev-card');
    if (!pbCard || !evCard) fail('playbook / evidence cards not injected into case tab');
    if (pbCard) pbCard.open = true;
    if (evCard) evCard.open = true;
    await wait(150);

    /* ---- Playbooks: run, checklist, open next, progress, completion, capture ---- */
    const typeSel = $('od-pb-type'), targetInp = $('od-pb-target');
    if (!typeSel || !targetInp || !$('od-pb-run')) fail('playbook form controls missing');
    else {
      if (typeSel.options.length !== 5) fail('expected 5 playbook target types: ' + typeSel.options.length);
      typeSel.value = 'email'; typeSel.dispatchEvent(new Event('change', { bubbles: true }));
      targetInp.value = 'alice@example.com';
      $('od-pb-run').click();
      await wait(700);
      let pstore = store('hugin_playbooks_v1', { runs: [] });
      if (!pstore.runs || pstore.runs.length !== 1) fail('playbook run not persisted in hugin_playbooks_v1');
      const run = pstore.runs && pstore.runs[0];
      if (!run || run.target !== 'alice@example.com' || run.type !== 'email' || run.steps.length !== 6) fail('playbook run target/steps wrong');
      if (document.querySelectorAll('.od-pb-step').length !== 6) fail('playbook checklist step count wrong');
      let cstore = store('hugin_case_management_v1', { cases: [] });
      if (cstore.cases.length !== 1) fail('playbook run did not create/capture to a case');
      if (!cstore.cases[0] || (cstore.cases[0].findings || []).length < 1) fail('playbook run finding missing');
      if (cstore.cases[0] && !(cstore.cases[0].findings || []).some((f) => /Playbook Email/.test(f.source || f.title || ''))) fail('playbook finding source missing');
      let ev = store('hugin_evidence_library_v1', { items: [] }).items;
      if (ev.length !== 1) fail('playbook run evidence not saved: ' + ev.length);
      const runText = 'Playbook: Email\nTarget: alice@example.com\nSteps:\n' + run.steps.map((s, i) => (i + 1) + '. ' + s.title + ' — ' + s.url).join('\n');
      if (ev[0] && ev[0].sha256 !== await sha(runText)) fail('playbook evidence SHA-256 does not match content');
      if (ev[0] && ev[0].kind !== 'case-capture') fail('playbook evidence kind unexpected: ' + (ev[0] && ev[0].kind));
      if (ev[0] && (!ev[0].caseId || ev[0].caseId !== (store('hugin_case_management_v1', { cases: [] }).cases[0] || {}).id)) fail('playbook evidence missing caseId');

      const cb0 = document.querySelector('[data-pb-step="0"]');
      if (!cb0) fail('playbook step checkbox missing');
      else { cb0.checked = true; cb0.dispatchEvent(new Event('change', { bubbles: true })); }
      await wait(600);
      pstore = store('hugin_playbooks_v1', { runs: [] });
      if (!pstore.runs[0].steps[0].done) fail('playbook step toggle not stored');
      const prog = document.querySelector('.od-pb-progress > span');
      if (!prog || !/^1\/6/.test(prog.textContent)) fail('playbook progress text wrong: ' + (prog && prog.textContent));
      const bar = document.querySelector('.od-pb-bar');
      if (!bar || bar.getAttribute('aria-valuenow') !== '17') fail('playbook progressbar value wrong');
      ev = store('hugin_evidence_library_v1', { items: [] }).items;
      if (ev.length !== 2) fail('completed playbook step not added to evidence library: ' + ev.length);
      cstore = store('hugin_case_management_v1', { cases: [] });
      if (!(cstore.cases[0].findings || []).some((f) => /Breach check/.test(f.description || ''))) fail('completed step not captured to case finding');

      const openBtn = document.querySelector('[data-pb-open="1"]');
      if (!openBtn) fail('playbook open button missing');
      else { openBtn.click(); await wait(600); }
      if (opened.length !== 1 || !/emailrep\.io/i.test(opened[0])) fail('playbook step lookup URL wrong: ' + opened.join(','));
      pstore = store('hugin_playbooks_v1', { runs: [] });
      if (!pstore.runs[0].steps[1].done) fail('opened playbook step not marked done');

      for (const idx of [2, 3, 4, 5]) {
        const cb = document.querySelector('[data-pb-step="' + idx + '"]');
        if (!cb) { fail('missing step checkbox ' + idx); break; }
        cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true }));
        await wait(350);
      }
      await wait(500);
      pstore = store('hugin_playbooks_v1', { runs: [] });
      if (!pstore.runs[0].completedAt) fail('playbook completion timestamp missing');
      if (!document.querySelector('.od-pb-done')) fail('playbook completion banner missing');
      ev = store('hugin_evidence_library_v1', { items: [] }).items;
      if (ev.length !== 7) fail('expected 1 run + 6 step evidence items: ' + ev.length);
      out.playbookSteps = 6;
    }

    /* ---- Evidence library: auto-capture, dedupe, filter, verify, copy, attach, export, delete ---- */
    if (document.querySelectorAll('.od-tool-out-actions .od-ev-save-btn').length < 1) fail('Evidence button missing from tool output action bars');
    window.huginCaseCapture('TestTool', 'term', 'detail text for provenance', 'https://example.com/source', true);
    await wait(200);
    window.huginCaseCapture('TestTool', 'term', 'detail text for provenance', 'https://example.com/source', true);
    window.huginCaseCapture('TestTool', 'term', 'detail text for provenance', 'https://example.com/source', true);
    await wait(600);
    let evd = store('hugin_evidence_library_v1', { items: [] });
    const testItems = evd.items.filter((x) => x.tool === 'TestTool');
    if (testItems.length !== 1) fail('evidence capture wrapper/dedupe failed: ' + testItems.length);
    const testItem = testItems[0];
    if (!testItem) fail('TestTool evidence item missing');
    else {
      if (testItem.sha256 !== await sha('detail text for provenance')) fail('auto-captured SHA-256 mismatch');
      if (testItem.url !== 'https://example.com/source') fail('auto-captured URL missing');
      out.evidenceSha = testItem.sha256.slice(0, 12);
    }

    const filter = $('od-ev-filter');
    if (!filter) fail('evidence filter missing');
    else {
      filter.value = 'TestTool'; filter.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(120);
      if (document.querySelectorAll('.od-ev-item').length !== 1) fail('evidence filter did not narrow list');
      const expectedAll = store('hugin_evidence_library_v1', { items: [] }).items.length;
      filter.value = ''; filter.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(120);
      if (document.querySelectorAll('.od-ev-item').length !== expectedAll) fail('evidence list count wrong after clearing filter: ' + document.querySelectorAll('.od-ev-item').length + ' vs ' + expectedAll);
    }

    if (testItem) {
      if (!(await window.huginEvidenceVerify(testItem.id))) fail('evidence integrity verification failed for intact item');
      let copied = '';
      try {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { copied = String(t); return Promise.resolve(); } }, configurable: true });
      } catch (e) { }
      const row = document.querySelector('.od-ev-item[data-ev-id="' + testItem.id + '"]');
      const copyBtn = row && row.querySelector('[data-ev-act="copy"]');
      if (!copyBtn) fail('copy evidence button missing');
      else { copyBtn.click(); await wait(200); if (copied !== testItem.text) fail('evidence copy content mismatch'); }

      const attachBtn = row && row.querySelector('[data-ev-act="attach"]');
      if (!attachBtn) fail('attach evidence button missing');
      else {
        attachBtn.click(); await wait(700);
        const active = window.huginCaseActive();
        const attached = active && (active.findings || []).find((f) => (f.evidence || []).some((e) => e.sha256 === testItem.sha256));
        if (!attached) fail('evidence attach did not preserve SHA-256 in case finding');
        else if (attached.evidence[0].value !== testItem.text) fail('attached evidence text mismatch');
        const again = await window.huginCaseAttachEvidence(testItem);
        if (again) fail('duplicate evidence attach should be rejected');
      }
      const verifyRow = document.querySelector('.od-ev-item[data-ev-id="' + testItem.id + '"]');
      const delBtn = verifyRow && verifyRow.querySelector('[data-ev-act="delete"]');
      if (!delBtn) fail('delete evidence button missing');
      else {
        delBtn.click(); await wait(200);
        evd = store('hugin_evidence_library_v1', { items: [] });
        if (evd.items.some((x) => x.id === testItem.id)) fail('delete evidence did not remove item');
        if ($('od-ev-count').textContent !== String(store('hugin_evidence_library_v1', { items: [] }).items.length)) fail('evidence count badge wrong after delete: ' + $('od-ev-count').textContent);
      }
    }

    let dl = null;
    const origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { if (this.download) { dl = { name: this.download, href: this.href }; return; } return origClick.apply(this, arguments); };
    try { const ex = $('od-ev-export'); if (ex) ex.click(); await wait(100); } finally { HTMLAnchorElement.prototype.click = origClick; }
    if (!dl || !/^hugin-evidence-\d{4}-\d{2}-\d{2}\.json$/.test(dl.name)) fail('evidence export download missing: ' + JSON.stringify(dl));
    if (dl && !/^blob:/.test(dl.href)) fail('evidence export did not use a local blob URL');

    /* tool output action-bar Evidence button saves with provenance */
    const bar = Array.from(document.querySelectorAll('.od-tool-out-actions')).find((row) => {
      const pre = row.nextElementSibling;
      return pre && /^(PRE|DIV)$/.test(pre.tagName) && !pre.id.includes('dork');
    });
    if (!bar) fail('no tool output action bar found');
    else {
      const pre = bar.nextElementSibling;
      pre.textContent = 'Synthetic tool output for evidence button';
      const evBtn = bar.querySelector('.od-ev-save-btn');
      if (!evBtn) fail('Evidence button not found in action bar');
      else {
        evBtn.click(); await wait(500);
        evd = store('hugin_evidence_library_v1', { items: [] });
        const saved = evd.items.find((x) => x.kind === 'tool-output' && x.text.includes('Synthetic tool output for evidence button'));
        if (!saved) fail('Evidence button did not save tool output');
        else if (saved.sha256 !== await sha('Synthetic tool output for evidence button')) fail('tool output evidence SHA mismatch');
      }
    }
    out.evidenceCount = store('hugin_evidence_library_v1', { items: [] }).items.length;

    /* ---- Graph pivot: side-panel card, lookups, dorks, context menu, expand ---- */
    document.querySelector('li[data-er-i18n="tab"]').click();
    await wait(700);
    const nodeEl = document.querySelector('#er-graph [data-er-id="n1"]');
    if (!nodeEl) fail('graph node n1 not rendered with data-er-id');
    else {
      nodeEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await wait(400);
    }
    const pc = $('er-pivot-card');
    if (!pc || pc.hidden) fail('graph pivot card not shown for selected node');
    else {
      if (!/Graph pivot/.test(pc.textContent) || !/alice@example\.com/.test(pc.textContent)) fail('graph pivot card content missing');
      const cands = window.huginGraphPivotCandidates();
      if (!cands.some((c) => c.value === 'bob@example.org' && c.type === 'email')) fail('graph pivot did not extract related email from notes');
      if (!cands.some((c) => c.value === 'portal.example.com' && c.type === 'domain')) fail('graph pivot did not extract related domain from notes');
      const dorks = window.huginGraphPivotDorks('n1');
      if (!dorks.length || !dorks.some((d) => d.includes('"alice@example.com"'))) fail('graph pivot dorks missing');
      const lookupTypes = Array.from(pc.querySelectorAll('[data-pivot-act="lookup"]')).map((b) => b.getAttribute('data-pivot-val'));
      if (!lookupTypes.includes('hibp') || !lookupTypes.includes('github')) fail('graph pivot type-aware engines missing: ' + lookupTypes.join(','));
      opened.length = 0;
      const gbtn = pc.querySelector('[data-pivot-act="lookup"][data-pivot-val="google"]');
      if (!gbtn) fail('graph pivot Google lookup button missing');
      else {
        gbtn.click();
        if (!opened.length || opened[0] !== 'https://www.google.com/search?q=' + encodeURIComponent('alice@example.com')) fail('graph pivot lookup URL wrong: ' + opened.join(','));
      }
    }

    /* right-click context menu on SVG node */
    const nEl = document.querySelector('#er-graph [data-er-id="n1"]');
    if (nEl) nEl.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 320, clientY: 280 }));
    await wait(250);
    const menu = $('er-pivot-menu');
    if (!menu || menu.hidden) fail('graph node context menu did not open');
    else {
      if (menu.getAttribute('role') !== 'menu') fail('context menu role missing');
      const acts = Array.from(menu.querySelectorAll('button[data-menu-act]')).map((b) => b.getAttribute('data-menu-act'));
      if (!acts.includes('lookup') || !acts.includes('dork') || !acts.includes('expand') || !acts.includes('copy')) fail('context menu actions incomplete: ' + acts.join(','));
      const dorkBtn = menu.querySelector('button[data-menu-act="dork"]');
      if (dorkBtn) {
        dorkBtn.click(); await wait(400);
        const dorkOut = $('dork-output');
        if (!dorkOut || !dorkOut.textContent.includes('"alice@example.com"')) fail('context menu dork not sent to generator');
        if (!$('generator-tab') || !$('generator-tab').classList.contains('active')) fail('generator tab not opened for dork');
      }
      if (!menu.hidden) fail('context menu did not close after action');
    }

    /* back to graph and expand with related entities */
    document.querySelector('li[data-er-i18n="tab"]').click();
    await wait(500);
    const nodeEl2 = document.querySelector('#er-graph [data-er-id="n1"]');
    if (nodeEl2) { nodeEl2.dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(400); }
    const pc2 = $('er-pivot-card');
    const expandBtn = pc2 && pc2.querySelector('[data-pivot-act="expand"]');
    if (!expandBtn) fail('graph pivot expand button missing');
    else {
      const beforeDom = document.querySelectorAll('#er-graph [data-er-id]').length;
      expandBtn.click(); await wait(700);
      const g = store('hugin_entity_graph_v1', { nodes: [], edges: [] });
      const names = (g.nodes || []).map((n) => n.name);
      if (names.indexOf('bob@example.org') < 0) fail('graph pivot expand did not add related email');
      if (names.indexOf('portal.example.com') < 0) fail('graph pivot expand did not add related domain');
      if (!(g.edges || []).some((e) => e.from === 'n1' && e.to && (g.nodes.find((n) => n.id === e.to) || {}).name === 'bob@example.org')) fail('graph pivot expand did not create edge');
      const afterDom = document.querySelectorAll('#er-graph [data-er-id]').length;
      if (afterDom <= beforeDom) fail('graph DOM not refreshed after expand: ' + beforeDom + ' -> ' + afterDom);
      const evNow = store('hugin_evidence_library_v1', { items: [] }).items;
      if (!evNow.some((x) => x.kind === 'graph-expand')) fail('graph expand not recorded in evidence library');
      out.expandedNodes = afterDom;
    }
    return out;
  });
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  workflows ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    workflows: playbooks, evidence library and graph pivot');
})().catch((e) => { console.error(e); process.exit(1); });
