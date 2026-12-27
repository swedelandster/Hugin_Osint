/* v9.705: dork autofix, traceroute UI, graph undo/snapshots/year filter,
   case Kanban/calendar, case links, AI plan mode, My Tab workspaces. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const FILE = path.join(__dirname, '..', 'Hugin.html');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9705: skipped (playwright not installed)'); return; }
  const html = fs.readFileSync(FILE, 'utf8');
  assert.ok(html.indexOf('/net_traceroute') >= 0 && html.indexOf('def trace_route') >= 0, 'embedded helper has traceroute endpoint');
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e && e.message || e)));
  try {
    await page.goto('file://' + FILE);
    await page.waitForTimeout(6500);

    /* 1) dork lint + autofix */
    const dork = await page.evaluate(() => {
      const bad = 'allinurl:x site:example.com -site:example.com after:2025-01-01 before:2024-01-01 "unclosed';
      const box = document.getElementById('dork-output'); box.hidden = false; box.textContent = bad;
      const lint = window.odDorkLint(bad);
      const fixed = window.odDorkAutofix();
      return { lint, fixed, quick: (document.getElementById('dork-quick') || {}).value };
    });
    assert.ok(dork.lint.length >= 3, 'lint returns warnings');
    assert.strictEqual(dork.fixed, 'allinurl:x site:example.com before:2024-01-01 after:2025-01-01 "unclosed"');
    assert.strictEqual(dork.quick, dork.fixed);

    /* 2) traceroute UI + function */
    const trace = await page.evaluate(() => ({ btn: !!document.querySelector('[data-od-scan-tab="traceroute"]'), host: !!document.getElementById('od-trace-host'), fn: typeof window.odScanTraceroute, run: !!document.getElementById('od-trace-btn') }));
    assert.deepStrictEqual(trace, { btn: true, host: true, fn: 'function', run: true });

    /* 3) graph undo/redo, snapshots + diff and year filter */
    const graph = await page.evaluate(() => {
      localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [{ id: 'a', name: 'alpha.com', type: 'domain', createdAt: '2025-05-01T00:00:00Z' }, { id: 'b', name: 'beta.com', type: 'domain', createdAt: '2026-05-01T00:00:00Z' }], edges: [{ id: 'e1', from: 'a', to: 'b', label: 'rel' }] }));
      window.huginERReload();
      const snap = window.huginERSnapshot();
      window.huginERAddNodes([{ name: 'gamma.com', type: 'domain' }]);
      const diff = window.huginERDiffSnapshot();
      const undo = window.huginERUndo();
      const afterUndo = JSON.parse(localStorage.getItem('hugin_entity_graph_v1')).nodes.length;
      const redo = window.huginERRedo();
      const afterRedo = JSON.parse(localStorage.getItem('hugin_entity_graph_v1')).nodes.length;
      const yf = document.getElementById('er-year-filter'); yf.value = '2025'; window.huginERRender();
      const shown2025 = document.querySelectorAll('#er-graph svg .er-node').length;
      yf.value = ''; window.huginERRender();
      return { snap: snap.nodes, diff, undo, afterUndo, redo, afterRedo, shown2025, controls: !!document.querySelector('#er-graph, #er-year-filter') && typeof window.huginERUndo === 'function' && typeof window.huginERDiffSnapshot === 'function' };
    });
    assert.strictEqual(graph.snap, 2);
    assert.strictEqual(graph.diff.addedNodes, 1);
    assert.strictEqual(graph.afterUndo, 2);
    assert.strictEqual(graph.afterRedo, 3);
    assert.strictEqual(graph.shown2025, 1);
    assert.strictEqual(graph.controls, true);

    /* 4) cases: create two, add tasks through the task card UI */
    await page.evaluate(() => {
      try { window.huginCaseNew(); } catch (e) {}
      try { window.huginCaseField('title', 'Alpha Case'); } catch (e) {}
      try { window.huginCaseNew(); } catch (e) {}
      try { window.huginCaseField('title', 'Beta Case'); } catch (e) {}
      try { odSwitchTab('case-tab'); } catch (e) {}
    });
    await page.waitForTimeout(800);
    const iso = (d) => d.toISOString().slice(0, 10);
    const now = Date.now();
    const dates = { soon: iso(new Date(now + 86400000)), later: iso(new Date(now + 30 * 86400000)), old: '2020-01-01' };
    const cases = await page.evaluate((due) => {
      const raw = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{"cases":[]}');
      const a = raw.cases.filter((c) => c.title === 'Alpha Case')[0], b = raw.cases.filter((c) => c.title === 'Beta Case')[0];
      if (!a || !b) return { err: 'cases missing' };
      const card = document.getElementById('od-case-extra-card'); if (card) card.open = true;
      function addTask(caseId, title, due) {
        window.huginCaseSetActive(caseId);
        const t = document.getElementById('od-task-title'), d = document.getElementById('od-task-due');
        if (!t || !d) return;
        t.value = title; d.value = due; document.getElementById('od-task-add').click();
      }
      addTask(a.id, 'Follow up', due.soon);
      addTask(a.id, 'Later task', due.later);
      addTask(b.id, 'Old item', due.old);
      window.huginCaseSetActive(a.id);
      const kanban = window.huginCaseKanban().map((c) => c.cases.length);
      const cal = window.huginCaseCalendar();
      window.huginCaseViewsOpen('kanban');
      const kbCols = document.querySelectorAll('#hc-views-overlay .hc-kb-col').length, kbCards = document.querySelectorAll('#hc-views-overlay .hc-kb-card').length;
      const calBtn = document.querySelector('#hc-views-overlay [data-hc-view="calendar"]'); if (calBtn) calBtn.click();
      const calItems = document.querySelectorAll('#hc-views-overlay .hc-cal-item').length;
      const overdue = document.querySelectorAll('#hc-views-overlay .hc-cal-item.overdue').length;
      const ov = document.getElementById('hc-views-overlay'); if (ov) ov.remove();
      window.huginCaseBoardMove(b.id, 'closed');
      const kanban2 = window.huginCaseKanban().map((c) => c.cases.length);
      window.huginCaseBoardMove(b.id, 'open');
      /* case links */
      window.huginCaseSetActive(a.id);
      const link = window.huginCaseLinkAdd(b.id, 'same actor');
      const list = window.huginCaseLinksList(a.id);
      window.huginCaseLinksOpen();
      const linkRows = document.querySelectorAll('#hc-links-overlay [data-link-open]').length;
      const lo = document.getElementById('hc-links-overlay'); if (lo) lo.remove();
      return { kanban, months: cal.map((g) => g.month), expectedMonths: [due.soon.slice(0, 7), due.old.slice(0, 7)], calItems: cal.reduce((n, g) => n + g.items.length, 0), kbCols, kbCards, calItemsDom: calItems, overdue, kanban2, link: !!link && link.reason, listLen: list.length, linkRows, linkBtn: !!document.querySelector('button[onclick="huginCaseLinksOpen()"]'), boardBtn: !!document.querySelector('button[onclick="huginCaseViewsOpen()"]') };
    }, dates);
    assert.deepStrictEqual(cases.kanban, [2, 0, 0]);
    assert.strictEqual(cases.calItems, 3);
    assert.ok(cases.months.indexOf(cases.expectedMonths[0]) >= 0 && cases.months.indexOf(cases.expectedMonths[1]) >= 0);
    assert.strictEqual(cases.kbCols, 3);
    assert.strictEqual(cases.kbCards, 2);
    assert.strictEqual(cases.calItemsDom, 3);
    assert.strictEqual(cases.overdue, 1);
    assert.deepStrictEqual(cases.kanban2, [1, 0, 1]);
    assert.ok(cases.link && cases.listLen === 1 && cases.linkRows === 1 && cases.linkBtn && cases.boardBtn);

    /* 5) AI plan mode */
    const plan = await page.evaluate(() => {
      const pm = document.getElementById('ai-plan-mode'); if (!pm) return null;
      pm.checked = true; const on = /PLAN MODE/.test(window.huginAiSystemPrompt());
      pm.checked = false; const off = !/PLAN MODE/.test(window.huginAiSystemPrompt());
      return { on, off };
    });
    assert.deepStrictEqual(plan, { on: true, off: true });

    /* 6) My Tab workspaces with own columns */
    const ws = await page.evaluate(() => {
      const pin = document.querySelector('#generator-tab .od-pin-btn'); if (pin) pin.click();
      const name = document.getElementById('od-user-ws-name'); const cols = document.getElementById('od-user-ws-cols');
      if (!name || !cols) return { err: 'workspace ui missing' };
      name.value = 'Work A'; cols.value = '2';
      const w1 = window.odWorkspaceSave(); window.odWorkspaceColsChange();
      const w2 = window.odWorkspaceNew();
      const list1 = window.odWorkspaceList();
      const applied = window.odWorkspaceApply(w1.id);
      const cls = document.getElementById('od-user-list').className;
      const pinned = (window.odUserData().pins || []).length;
      const children = document.getElementById('od-user-list').children.length;
      const btn = !!document.querySelector('button[onclick="odWorkspaceSave()"]');
      return { w1: [w1.name, w1.pins.length, w1.cols], w2: [w2.name, w2.pins.length, w2.cols], count: list1.items.length, applied, cls, pinned, children, btn };
    });
    assert.ok(ws && !ws.err, JSON.stringify(ws));
    assert.deepStrictEqual(ws.w1, ['Work A', 1, 2]);
    assert.deepStrictEqual(ws.w2, ['Workspace 2', 0, 1]);
    assert.strictEqual(ws.count, 2);
    assert.strictEqual(ws.applied, true);
    assert.ok(/od-ws-cols-2/.test(ws.cls));
    assert.ok(ws.pinned >= 1 && ws.children >= 1 && ws.btn);
    assert.deepStrictEqual(pageErrors, []);
    console.log('ok    v9705: dork autofix, traceroute UI, graph undo/snapshot/year, kanban/calendar, case links, plan mode, workspaces');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('fail  v9705: ' + (e && e.stack || e)); process.exit(1); });
