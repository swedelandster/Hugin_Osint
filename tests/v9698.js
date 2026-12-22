/* v9.698: Paste & Triage indicator inbox + fictional demo case onboarding. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const SAMPLE = [
  'Contact analyst@mail.example.test or ops@mail.example.test.',
  'Portal https://portal.example.test/login, mirror portal.example.test and MAIL.EXAMPLE.TEST.',
  'IPs: 198.51.100.24 and 198.51.100.24, bogus 999.1.1.1, IPv6 2001:db8::1 and 2001:db8::2.',
  'Hashes: d41d8cd98f00b204e9800998ecf8427e da39a3ee5e6b4b0d3255bfef95601890afd80709 e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855.',
  'CVE: CVE-2026-21894 and cve-2026-21894.',
  'Wallets: 1BoatSLRHtKNngkdXEeobR76b53LETtpyT and 0x52908400098527886E0F7030069857D2E4169EE7.'
].join('\n');
const EXPECTED = 14;

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    Paste & Triage + demo case: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  await page.goto('file://' + FILE);
  await page.waitForFunction(() => typeof window.huginCaseDemoLoad === 'function' && typeof window.odTriageOpen === 'function' && typeof window.huginERAddNodes === 'function', null, { timeout: 20000 });
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  await page.waitForTimeout(300);
  const steps = {};
  const step = (name, ok, detail) => { steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 1200) }; };
  try {
    /* 1. Empty Cases welcome state offers Try a demo case. */
    const welcome = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const li = document.querySelector('li[data-case-tab]');
      if (li) li.click();
      await wait(700);
      const btn = document.querySelector('.hc-welcome button[onclick="huginCaseDemoLoad()"]');
      const cases = ((JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}') || {}).cases) || [];
      const r = btn ? btn.getBoundingClientRect() : null;
      return { count: cases.length, hasBtn: !!btn, text: btn ? btn.textContent.replace(/\s+/g, ' ').trim() : '', visible: !!(r && r.width > 0 && r.height > 0), topbarBtn: !!document.getElementById('od-triage-btn') };
    });
    step('empty Cases welcome offers Try a demo case', welcome.count === 0 && welcome.hasBtn && welcome.text === 'Try a demo case' && welcome.visible && welcome.topbarBtn, JSON.stringify(welcome));

    /* 2. Extraction & deduplication (pure function + UI binding). */
    const extracted = await page.evaluate((text) => {
      const items = window.odTriageExtract(text);
      const byType = {};
      items.forEach((it) => { byType[it.type] = (byType[it.type] || 0) + 1; });
      const vals = {};
      items.forEach((it) => { vals[it.type + '|' + it.value] = it.sub || ''; });
      return { total: items.length, byType, vals, keys: items.map((it) => it.key) };
    }, SAMPLE);
    const hasVals = !!extracted.vals['url|https://portal.example.test/login'] &&
      !!extracted.vals['domain|portal.example.test'] && !!extracted.vals['domain|mail.example.test'] &&
      !!extracted.vals['ip|198.51.100.24'] && !!extracted.vals['ip|2001:db8::1'] && !!extracted.vals['ip|2001:db8::2'] &&
      !!extracted.vals['email|analyst@mail.example.test'] && !!extracted.vals['email|ops@mail.example.test'] &&
      !!extracted.vals['hash|d41d8cd98f00b204e9800998ecf8427e'] && !!extracted.vals['hash|da39a3ee5e6b4b0d3255bfef95601890afd80709'] &&
      !!extracted.vals['hash|e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'] &&
      !!extracted.vals['cve|CVE-2026-21894'] && !!extracted.vals['btc|1BoatSLRHtKNngkdXEeobR76b53LETtpyT'] &&
      !!extracted.vals['eth|0x52908400098527886E0F7030069857D2E4169EE7'];
    const noBogus = !extracted.keys.some((k) => k.indexOf('999.1.1.1') >= 0);
    step('extracts and deduplicates all indicator types', extracted.total === EXPECTED && extracted.byType.domain === 2 && extracted.byType.email === 2 && extracted.byType.ip === 3 && extracted.byType.hash === 3 && extracted.byType.url === 1 && extracted.byType.cve === 1 && extracted.byType.btc === 1 && extracted.byType.eth === 1 && hasVals && noBogus, JSON.stringify({ total: extracted.total, byType: extracted.byType, hasVals, noBogus }));

    /* 3. Modal opens from topbar with focus, ARIA and live list. */
    await page.click('#od-triage-btn');
    await page.waitForTimeout(120);
    const opened = await page.evaluate(() => {
      const p = document.getElementById('od-triage');
      return { hidden: p.hidden, role: p.getAttribute('role'), modal: p.getAttribute('aria-modal'), labelled: p.getAttribute('aria-labelledby'), focusIn: p.contains(document.activeElement), activeId: (document.activeElement || {}).id };
    });
    step('topbar button opens triage dialog with focus/ARIA', !opened.hidden && opened.role === 'dialog' && opened.modal === 'true' && opened.labelled === 'od-triage-title' && opened.focusIn && opened.activeId === 'od-triage-input', JSON.stringify(opened));
    await page.fill('#od-triage-input', SAMPLE);
    await page.waitForTimeout(200);
    const ui = await page.evaluate(() => {
      const p = document.getElementById('od-triage');
      const boxes = [...p.querySelectorAll('[data-triage-item]')];
      const heads = [...p.querySelectorAll('[data-triage-group]')];
      const summary = (document.getElementById('od-triage-summary') || {}).textContent || '';
      return { items: boxes.length, groups: p.querySelectorAll('.od-triage-group').length, heads: heads.length, allChecked: boxes.every((b) => b.checked), headChecked: heads.every((h) => h.checked && !h.indeterminate), summary, emptyGone: !p.querySelector('.od-triage-empty') };
    });
    step('live extraction renders groups, checkboxes and summary', ui.items === EXPECTED && ui.groups === 8 && ui.heads === 8 && ui.allChecked && ui.headChecked && /14 indicators found/.test(ui.summary) && /14 selected/.test(ui.summary) && ui.emptyGone, JSON.stringify(ui));

    /* 4. Checkbox state, indeterminate group, state preserved across live re-extract. */
    const toggled = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const p = document.getElementById('od-triage');
      const ip = p.querySelector('[data-triage-item="ip|198.51.100.24"]');
      ip.click();
      await wait(60);
      const sum1 = (document.getElementById('od-triage-summary') || {}).textContent || '';
      const ipHead = p.querySelector('[data-triage-group="ip"]');
      const indet = ipHead ? ipHead.indeterminate : null;
      const hashItem = p.querySelector('[data-triage-item^="hash|"]');
      hashItem.click();
      await wait(60);
      const hashHead = p.querySelector('[data-triage-group="hash"]');
      const hashIndet = hashHead ? hashHead.indeterminate : null;
      return { sum1, indet, hashIndet, ipChecked: ip.checked, hashChecked: hashItem.checked, ipHeadChecked: ipHead.checked, hashHeadChecked: hashHead.checked };
    });
    step('item + group checkboxes track selection and indeterminate', /13 selected/.test(toggled.sum1) && toggled.indet === true && !toggled.ipHeadChecked && toggled.hashIndet === true && !toggled.hashHeadChecked && !toggled.ipChecked && !toggled.hashChecked, JSON.stringify(toggled));

    await page.evaluate(async () => {
      const inp = document.getElementById('od-triage-input');
      inp.value += '\nnewdomain.example.test';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
    });
    const reextract = await page.evaluate(() => {
      const p = document.getElementById('od-triage');
      const summary = (document.getElementById('od-triage-summary') || {}).textContent || '';
      const ip = p.querySelector('[data-triage-item="ip|198.51.100.24"]');
      const hash = p.querySelector('[data-triage-item^="hash|"]');
      const neu = p.querySelector('[data-triage-item="domain|newdomain.example.test"]');
      return { total: p.querySelectorAll('[data-triage-item]').length, summary, ipUnchecked: ip && !ip.checked, hashUnchecked: hash && !hash.checked, neuChecked: neu && neu.checked };
    });
    step('live re-extraction preserves unchecked state', reextract.total === 15 && /15 indicators found/.test(reextract.summary) && /13 selected/.test(reextract.summary) && reextract.ipUnchecked && reextract.hashUnchecked && reextract.neuChecked, JSON.stringify(reextract));

    await page.evaluate(async () => {
      const p = document.getElementById('od-triage');
      p.querySelector('[data-triage-group="ip"]').click();
      p.querySelector('[data-triage-group="hash"]').click();
      await new Promise((r) => setTimeout(r, 100));
    });
    const afterGroups = await page.evaluate(() => {
      const p = document.getElementById('od-triage');
      const summary = (document.getElementById('od-triage-summary') || {}).textContent || '';
      return { summary, all: [...p.querySelectorAll('[data-triage-item]')].every((b) => b.checked), heads: [...p.querySelectorAll('[data-triage-group]')].every((h) => h.checked && !h.indeterminate) };
    });
    step('group select-all re-selects full groups', /15 selected/.test(afterGroups.summary) && afterGroups.all && afterGroups.heads, JSON.stringify(afterGroups));

    /* 5. Add selected to Case (auto-creates Triage inbox), dedupe on repeat. */
    const case1 = await page.evaluate(() => window.odTriageAddToCase());
    await page.waitForTimeout(250);
    const caseState = await page.evaluate(async () => {
      const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cs = db.cases || [];
      const c = cs[0];
      const verify = c ? await window.huginCustodyVerify(c) : null;
      const types = {};
      (c && c.findings || []).forEach((f) => { types[f.type] = (types[f.type] || 0) + 1; });
      return {
        count: cs.length, id: c && c.id, title: c && c.title, findings: c ? c.findings.length : 0, types,
        tagsOk: (c && c.findings || []).every((f) => Array.isArray(f.tags) && f.tags.indexOf('triage') >= 0 && f.source === 'Paste & Triage'),
        evidenceOk: (c && c.findings || []).every((f) => f.evidence && f.evidence[0] && /^[a-f0-9]{64}$/.test(f.evidence[0].sha256 || '') && typeof f.evidence[0].value === 'string' && f.evidence[0].value.length > 20),
        custody: c ? (c.custody || []).length : 0, custodyAt: c ? (c.custody || []).every((e) => e.at === e.ts && e.at) : false,
        verify
      };
    });
    step('Add selected to Case auto-creates triage case with findings + evidence + custody', case1.added === 15 && case1.created === true && case1.skipped === 0 && case1.caseTitle === 'Triage inbox' && caseState.count === 1 && caseState.title === 'Triage inbox' && caseState.findings === 15 && caseState.types.domain === 4 && caseState.types.ip === 3 && caseState.types.email === 2 && caseState.types.hash === 3 && caseState.types.crypto === 2 && caseState.types.other === 1 && caseState.tagsOk && caseState.evidenceOk && caseState.custody >= 2 && caseState.custodyAt && caseState.verify && caseState.verify.ok === true, JSON.stringify({ case1, caseState }));

    const case2 = await page.evaluate(() => window.odTriageAddToCase());
    await page.waitForTimeout(150);
    const caseCount2 = await page.evaluate(() => { const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); const c = (db.cases || [])[0]; return { cases: (db.cases || []).length, findings: c ? c.findings.length : 0, custody: c ? (c.custody || []).length : 0 }; });
    step('repeat Add to Case skips duplicates without new findings', case2.added === 0 && case2.skipped === 15 && caseCount2.cases === 1 && caseCount2.findings === 15, JSON.stringify({ case2, caseCount2 }));

    /* 6. Add selected to Graph (dedupe + type mapping + update). */
    const graph1 = await page.evaluate(() => window.odTriageAddToGraph());
    await page.waitForTimeout(200);
    const graphState = await page.evaluate(() => {
      const g = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}');
      const nodes = g.nodes || [];
      const types = {};
      nodes.forEach((n) => { types[n.type] = (types[n.type] || 0) + 1; });
      return { count: nodes.length, types, notesOk: nodes.every((n) => n.notes === 'Added from Paste & Triage'), namesUnique: new Set(nodes.map((n) => String(n.name || '').toLowerCase())).size === nodes.length, svgNodes: document.querySelectorAll('#er-graph .er-node').length };
    });
    const graphOk = graph1.added === 15 && graph1.skipped === 0 && graph1.total === 15 && graphState.count === 15 && graphState.types.domain === 4 && graphState.types.ip === 3 && graphState.types.email === 2 && graphState.types.other === 6 && graphState.notesOk && graphState.namesUnique;
    step('Add selected to Graph maps types and dedupes', graphOk, JSON.stringify({ graph1, graphState }));
    // Node breakdown: url(1)+domains(3)=4 domain, ip 3, email 2, hash 3 + cve 1 + btc 1 + eth 1 = 6 other => total 15.
    const graph2 = await page.evaluate(() => window.odTriageAddToGraph());
    await page.waitForTimeout(100);
    const graphCount2 = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}'); return (g.nodes || []).length; });
    step('repeat Add to Graph skips existing entities', graph2.added === 0 && graph2.skipped === 15 && graphCount2 === 15, JSON.stringify({ graph2, graphCount2 }));

    /* 7. Copy selected + Clear. */
    const copied = await page.evaluate(async () => {
      window.__triageCopied = '';
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.__triageCopied = String(t); return Promise.resolve(); } }, configurable: true }); } catch (e) { }
      try { document.execCommand = function () { const ta = document.querySelector('#od-triage textarea') || document.querySelector('body > textarea'); window.__triageCopied = ta ? ta.value : ''; return true; }; } catch (e) { }
      const ok = await window.odTriageCopy();
      return { ok, text: window.__triageCopied };
    });
    const lines = copied.text ? copied.text.split('\n').filter(Boolean) : [];
    step('Copy selected copies all selected indicator values', copied.ok === true && lines.length === 15 && copied.text.indexOf('https://portal.example.test/login') >= 0 && copied.text.indexOf('CVE-2026-21894') >= 0 && copied.text.indexOf('2001:db8::2') >= 0 && copied.text.indexOf('1BoatSLRHtKNngkdXEeobR76b53LETtpyT') >= 0, JSON.stringify({ ok: copied.ok, lines: lines.length, sample: copied.text.slice(0, 160) }));
    await page.click('#od-triage-clear');
    await page.waitForTimeout(100);
    const cleared = await page.evaluate(() => { const inp = document.getElementById('od-triage-input'); const p = document.getElementById('od-triage'); return { val: inp.value, items: p.querySelectorAll('[data-triage-item]').length, empty: !!p.querySelector('.od-triage-empty'), summary: (document.getElementById('od-triage-summary') || {}).textContent || '' }; });
    step('Clear empties pasted text and extracted items', cleared.val === '' && cleared.items === 0 && cleared.empty && /Paste text to extract/.test(cleared.summary), JSON.stringify(cleared));

    /* 8. Close button, Ctrl+Shift+V shortcut, Escape + focus return, ignore inside inputs. */
    await page.click('.od-triage-close');
    const closed = await page.evaluate(() => document.getElementById('od-triage').hidden);
    step('close button hides dialog', closed === true, String(closed));
    const shortcut = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const palBtn = document.getElementById('od-pal-open-btn');
      if (palBtn) palBtn.focus();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
      await wait(120);
      const p = document.getElementById('od-triage');
      const opened = !p.hidden && document.activeElement && document.activeElement.id === 'od-triage-input';
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      await wait(120);
      const closedAfter = p.hidden;
      const returned = document.activeElement === palBtn;
      const field = document.getElementById('hc-search') || document.getElementById('languageSelect');
      field.focus();
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
      await wait(120);
      const ignoredInInput = p.hidden;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'V', code: 'KeyV', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
      await wait(100);
      const reopened = !p.hidden;
      p.querySelector('.od-triage-close').click();
      return { opened, closedAfter, returned, ignoredInInput, reopened };
    });
    step('Ctrl+Shift+V opens, Escape closes and returns focus, input fields ignored', shortcut.opened && shortcut.closedAfter && shortcut.returned && shortcut.ignoredInInput && shortcut.reopened, JSON.stringify(shortcut));

    /* 9. Command palette exposes demo case and triage, not modal actions. */
    const palette = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odPalOpen();
      await wait(150);
      const inp = document.getElementById('od-palette-input');
      inp.value = 'demo';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(120);
      const demoLabels = [...document.querySelectorAll('#od-palette-list li')].map((li) => li.textContent || '');
      inp.value = 'Add selected to Case';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(100);
      const actionLabels = [...document.querySelectorAll('#od-palette-list li')].map((li) => li.textContent || '');
      inp.value = 'Paste & Triage';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(120);
      const triageLabels = [...document.querySelectorAll('#od-palette-list li')].map((li) => li.textContent || '');
      return { demoLabels, actionLabels, triageLabels };
    });
    step('command palette lists demo case and triage, excludes dialog actions', palette.demoLabels.some((x) => /Try a demo case/.test(x)) && !palette.actionLabels.some((x) => /Add selected to Case/.test(x)) && palette.triageLabels.some((x) => /Paste & Triage/.test(x)), JSON.stringify(palette));

    /* 10. Load demo from palette (existing triage case preserved), verify seed + custody + snapshot + timeline. */
    await page.evaluate(async () => {
      const inp = document.getElementById('od-palette-input');
      inp.value = 'demo';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 120));
      const li = [...document.querySelectorAll('#od-palette-list li')].find((x) => /Try a demo case/.test(x.textContent || ''));
      if (li) li.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    });
    await page.waitForFunction(() => {
      try { const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); return (db.cases || []).some((c) => c.id === 'case_demo_northwind'); } catch (e) { return false; }
    }, null, { timeout: 8000 });
    await page.waitForTimeout(500);
    const demo = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cs = db.cases || [];
      const c = cs.find((x) => x.id === 'case_demo_northwind');
      const triage = cs.find((x) => x.id !== 'case_demo_northwind');
      if (!c) return { missing: true, count: cs.length };
      const chain = await window.huginCustodyVerify(c);
      function canon(v) {
        if (v === null || typeof v !== 'object') return JSON.stringify(v);
        if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
        const ks = Object.keys(v).filter((k) => v[k] !== undefined).sort();
        return '{' + ks.map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
      }
      async function sha(txt) {
        const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
        return [...new Uint8Array(d)].map((b) => ('0' + b.toString(16)).slice(-2)).join('');
      }
      const s = (c.snapshots || [])[0];
      const snapHashOk = !!(s && s.data && /^[a-f0-9]{64}$/.test(s.sha256 || '') && (await sha(canon(s.data))) === s.sha256);
      await wait(300);
      const tl = [...document.querySelectorAll('#od-case-timeline .od-tl-item')].map((x) => x.textContent || '');
      return {
        count: cs.length, title: c.title, owner: c.owner, tags: c.tags, notes: (c.notes || []).length, links: (c.links || []).length,
        findings: (c.findings || []).length, evidenceOk: (c.findings || []).every((f) => f.evidence && f.evidence[0] && /^[a-f0-9]{64}$/.test(f.evidence[0].sha256 || '') && typeof f.evidence[0].value === 'string' && f.evidence[0].value.length > 20),
        values: (c.findings || []).map((f) => f.value), custody: (c.custody || []).length,
        custodyAtOk: (c.custody || []).every((e) => !!e.at && e.at === e.ts), chain, snapshots: (c.snapshots || []).length, snapHashOk,
        timelineCount: tl.length, tlHasCreate: tl.some((x) => /case\.create/.test(x)), tlHasFinding: tl.some((x) => /finding\.add/.test(x)), tlHasSnapshot: tl.some((x) => /snapshot/.test(x)),
        triageIntact: !!(triage && triage.title === 'Triage inbox' && (triage.findings || []).length === 15),
        activeTitleInput: (document.getElementById('hc-title') || {}).value || '', world: /northwind/i.test(c.title)
      };
    });
    const fictional = demo.values && demo.values.every((v) => /example\.test$|^198\.51\.100\.|^demo artifact/i.test(v) || /^[a-f0-9]{64}$/.test(v) || v === 'portal-northwind.example' || v === 'ops@northwind.example');
    step('demo case seeds fictional investigation with evidence, custody, snapshot and timeline', !demo.missing && demo.count === 2 && demo.title === 'Demo case · Northwind Maritime' && demo.notes >= 2 && demo.links >= 2 && demo.findings >= 4 && demo.evidenceOk && demo.custody >= 5 && demo.custodyAtOk && demo.chain && demo.chain.ok === true && demo.snapshots === 1 && demo.snapHashOk && demo.timelineCount >= 12 && demo.tlHasCreate && demo.tlHasFinding && demo.tlHasSnapshot && demo.triageIntact && demo.activeTitleInput === 'Demo case · Northwind Maritime' && fictional, JSON.stringify({ ...demo, fictional }));

    /* 11. Demo load is idempotent and never overwrites existing cases. */
    const idem = await page.evaluate(async () => {
      const before = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const beforeIds = (before.cases || []).map((c) => c.id);
      const r1 = await window.huginCaseDemoLoad();
      const r2 = await window.huginCaseDemoLoad();
      const [r3, r4] = await Promise.all([window.huginCaseDemoLoad(), window.huginCaseDemoLoad()]);
      const after = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cs = after.cases || [];
      return { beforeIds, afterIds: cs.map((c) => c.id), demoCount: cs.filter((c) => c.id === 'case_demo_northwind').length, beforeN: beforeIds.length, afterN: cs.length, same: r1 && r2 && r3 && r4 && r1.id === 'case_demo_northwind' && r2.id === r1.id, title: r1 && r1.title };
    });
    step('demo load is idempotent and preserves existing cases', idem.afterN === 2 && idem.demoCount === 1 && idem.same && idem.title === 'Demo case · Northwind Maritime' && idem.beforeIds.every((id) => idem.afterIds.indexOf(id) >= 0), JSON.stringify(idem));

    /* 12. Responsive modal + topbar button visibility at key widths. */
    const responsive = [];
    for (const width of [320, 390, 768, 900, 901, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(120);
      await page.evaluate(() => window.odTriageOpen());
      await page.waitForTimeout(120);
      const r = await page.evaluate((w) => {
        const p = document.getElementById('od-triage');
        const box = p.querySelector('.od-triage-box');
        const b = box.getBoundingClientRect();
        const btn = document.getElementById('od-triage-btn');
        const br = btn.getBoundingClientRect();
        const visible = br.width > 0 && br.height > 0 && br.right <= w + 1 && br.left >= -1;
        const fits = b.left >= -1 && b.right <= w + 1 && b.top >= -1 && b.bottom <= window.innerHeight + 1;
        return { w, visible, fits, box: { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom) }, overflow: document.documentElement.scrollWidth > w + 1 };
      }, width);
      responsive.push(r);
      await page.evaluate(() => window.odTriageClose());
      await page.waitForTimeout(60);
    }
    step('triage modal and topbar button fit 320–1440px without overflow', responsive.every((r) => r.visible && r.fits && !r.overflow), JSON.stringify(responsive));

    /* 12b. Case finding file picker uses a custom English control, not the native file input. */
    const picker = await page.evaluate(() => {
      const inp = document.getElementById('hc-finding-file');
      const lbl = document.getElementById('hc-finding-file-label');
      const wrap = inp ? inp.closest('label') : null;
      if (!inp) return { missing: true };
      const cs = getComputedStyle(inp);
      const wr = wrap ? wrap.getBoundingClientRect() : null;
      const nativeVisible = [...document.querySelectorAll('#case-tab input[type=file]')].filter((el) => {
        const s = getComputedStyle(el), r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0' && r.width > 2 && r.height > 2;
      }).length;
      return { cls: inp.className, wrapCls: wrap ? wrap.className : '', labelText: lbl ? lbl.textContent.trim() : '', hidden: cs.opacity === '0' && cs.position === 'absolute' && inp.getBoundingClientRect().width <= 2, wrapVisible: !!(wr && wr.width > 0 && wr.height > 0), nativeVisible };
    });
    let pickerClickOk = false, pickerLabel = '';
    try {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 3000 }), page.click('.hc-file-pick')]);
      await chooser.setFiles({ name: 'fictional-case-note.txt', mimeType: 'text/plain', buffer: Buffer.from('fictional demo evidence') });
      await page.waitForTimeout(120);
      pickerLabel = await page.evaluate(() => (document.getElementById('hc-finding-file-label') || {}).textContent || '');
      pickerClickOk = pickerLabel === 'fictional-case-note.txt';
    } catch (e) { pickerClickOk = false; pickerLabel = String(e && e.message || e); }
    step('case finding file picker is custom English, hides native input and shows selected file', !picker.missing && /od-file-native/.test(picker.cls || '') && /od-file-pick/.test(picker.wrapCls || '') && picker.labelText === 'Choose file' && picker.hidden && picker.wrapVisible && picker.nativeVisible === 0 && pickerClickOk, JSON.stringify({ picker, pickerLabel, pickerClickOk }));


    /* 12c. All input boxes in the Verify chain / integrity area share one size. */
    const verifyInputs = await page.evaluate(() => {
      const ids = ['hc-actor', 'hc-retention', 'hc-time-url'];
      return ids.map((id) => {
        const el = document.getElementById(id);
        if (!el) return { id, missing: true };
        const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return { id, w: Math.round(r.width), h: Math.round(r.height), font: cs.fontSize, radius: cs.borderRadius };
      });
    });
    const vi0 = verifyInputs[0];
    step('verify chain input boxes share the same size', verifyInputs.every((x) => !x.missing && x.w === 340 && x.h === 36 && x.font === '12px' && x.radius === verifyInputs[0].radius), JSON.stringify(verifyInputs));

    /* 13. In-app Documentation section + outer file version/changelog. */
    await page.setViewportSize({ width: 1440, height: 900 });
    const doc = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const btn = document.getElementById('om-open-btn');
      if (btn) btn.click();
      await wait(350);
      const nav = document.getElementById('od-doc-nav');
      const nb = nav ? nav.querySelector('[data-id="triage"]') : null;
      if (nb) nb.click();
      await wait(200);
      const panel = document.getElementById('od-doc-panel');
      const txt = panel ? panel.textContent || '' : '';
      return { nav: !!nb, text: /Paste & Triage/.test(txt) && /case_demo_northwind/.test(txt) && /Ctrl\+Shift\+V/.test(txt) };
    });
    step('in-app Documentation covers Paste & Triage + demo case', doc.nav && doc.text, JSON.stringify(doc));
  } catch (e) {
    step('exception', false, (e && e.stack) || String(e));
  }

  /* 14. Fresh context: clicking the welcome button loads demo; repeated click does not duplicate. */
  try {
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p2 = await ctx2.newPage();
    const errs2 = [];
    p2.on('pageerror', (e) => errs2.push(String(e && e.message || e)));
    await p2.goto('file://' + FILE);
    await p2.waitForFunction(() => typeof window.huginCaseDemoLoad === 'function' && typeof window.huginCaseRender === 'function', null, { timeout: 20000 });
    await p2.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
    await p2.waitForTimeout(250);
    await p2.evaluate(async () => { const li = document.querySelector('li[data-case-tab]'); if (li) li.click(); await new Promise((r) => setTimeout(r, 600)); });
    await p2.click('.hc-welcome button[onclick="huginCaseDemoLoad()"]');
    await p2.waitForFunction(() => {
      try { const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}'); return (db.cases || []).some((c) => c.id === 'case_demo_northwind'); } catch (e) { return false; }
    }, null, { timeout: 8000 });
    await p2.waitForTimeout(300);
    const fresh = await p2.evaluate(async () => {
      await window.huginCaseDemoLoad();
      const db = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const cs = db.cases || [];
      const c = cs.find((x) => x.id === 'case_demo_northwind');
      return { count: cs.length, demo: cs.filter((x) => x.id === 'case_demo_northwind').length, title: c && c.title, input: (document.getElementById('hc-title') || {}).value || '' };
    });
    step('welcome button click loads demo once in a fresh profile', fresh.count === 1 && fresh.demo === 1 && fresh.title === 'Demo case · Northwind Maritime' && fresh.input === 'Demo case · Northwind Maritime' && errs2.length === 0, JSON.stringify({ fresh, errs2 }));
    await ctx2.close();
  } catch (e) {
    step('fresh profile click demo', false, (e && e.stack) || String(e));
  }

  await browser.close();

  /* 15. Version + docs + source consistency. */
  try {
    const html = fs.readFileSync(FILE, 'utf8');
    const srcShell = fs.readFileSync(path.join(__dirname, '..', 'src', 'shell.html'), 'utf8');
    const txt = fs.readFileSync(path.join(__dirname, '..', 'Hugin_features_EN.txt'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    const mVer = ((html.match(/<meta name="version" content="([\d.]+)">/) || [])[1] || '');
    const verOk = !!mVer && html.indexOf("const HUGIN_VERSION = '" + mVer + "'") >= 0 && html.indexOf('"v":"' + mVer + '"') >= 0 && srcShell.indexOf('content="' + mVer + '"') >= 0 && pkg.version === mVer + '.0';
    const txtOk = /Complete feature list \(v[\d.]+\)/.test(txt) && /33\. Paste & Triage and Demo Case \(v9\.698\)/.test(txt) && fs.existsSync(path.join(__dirname, '..', 'Hugin_features_EN.pdf'));
    step('version 9.699 and docs updated', verOk && txtOk, JSON.stringify({ verOk, txtOk, pkg: pkg.version }));
  } catch (e) {
    step('version/docs check', false, String(e));
  }

  const failed = Object.entries(steps).filter(([, v]) => !v.ok);
  if (failed.length || pageErrors.length) {
    console.error('fail  Paste & Triage + demo case: ' + JSON.stringify({ failed, pageErrors: pageErrors.slice(0, 5) }, null, 1));
    process.exit(1);
  }
  console.log('ok    Paste & Triage inbox + demo case onboarding (' + Object.keys(steps).length + ' checks)');
})().catch((e) => { console.error(e); process.exit(1); });
