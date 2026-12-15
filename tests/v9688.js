/* v9.688: collaboration panel tabbed overview + green approval buttons
   (AI Agent Approve/Approve all and desktop confirm dialog OK). */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration tabs + green approval buttons: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 700) };
    const visible = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };
    try {
      /* Open the collaboration panel: 5 focused tabs, Overview default with stats. */
      document.getElementById('od-collab-btn').click();
      await sleep(160);
      const tabs = [...document.querySelectorAll('#od-collab-tabs [data-collab-tab]')].map((b) => ({ key: b.getAttribute('data-collab-tab'), text: b.textContent.replace(/\s+/g, ' ').trim(), active: b.classList.contains('active'), sel: b.getAttribute('aria-selected') }));
      const stats = {
        team: document.getElementById('od-collab-stat-team').textContent,
        online: document.getElementById('od-collab-stat-online').textContent,
        unread: document.getElementById('od-collab-stat-unread').textContent,
        sync: document.getElementById('od-collab-stat-sync').textContent
      };
      step('tabbed panel + overview stats',
        tabs.length === 5 && tabs[0].key === 'overview' && tabs[0].active && tabs[0].sel === 'true' &&
        tabs.map((t) => t.key).join(',') === 'overview,team,case,comments,sync' &&
        visible('od-collab-panel-overview') && !visible('od-collab-panel-team') && !visible('od-collab-panel-case') &&
        !visible('od-collab-panel-comments') && !visible('od-collab-panel-sync') &&
        stats.team === '1' && stats.online === '1' && stats.unread === '0' && stats.sync === 'Local',
        JSON.stringify({ tabs, stats }));

      /* Switch tabs by click; team add updates tab badge + overview stat. */
      document.querySelector('#od-collab-tabs [data-collab-tab="team"]').click();
      await sleep(80);
      const teamTab = visible('od-collab-panel-team') && !visible('od-collab-panel-overview') &&
        document.querySelector('#od-collab-tabs [data-collab-tab="team"]').getAttribute('aria-selected') === 'true';
      document.getElementById('od-collab-member-name').value = 'Alice';
      document.getElementById('od-collab-member-role').value = 'editor';
      document.getElementById('od-collab-member-add').click();
      await sleep(100);
      const teamBadge = document.getElementById('od-collab-tab-team-n').textContent;
      const teamStat = document.getElementById('od-collab-stat-team').textContent;
      step('team tab + live count badges', teamTab && teamBadge === '2' && teamStat === '2', JSON.stringify({ teamTab, teamBadge, teamStat }));

      document.querySelector('#od-collab-tabs [data-collab-tab="case"]').click();
      await sleep(60);
      const caseTab = visible('od-collab-panel-case') && !visible('od-collab-panel-team');
      document.querySelector('#od-collab-tabs [data-collab-tab="comments"]').click();
      await sleep(60);
      const commentTab = visible('od-collab-panel-comments') && !visible('od-collab-panel-case');
      document.querySelector('#od-collab-tabs [data-collab-tab="sync"]').click();
      await sleep(60);
      const syncTab = visible('od-collab-panel-sync') && !!document.querySelector('#od-collab-panel-sync #od-collab-activity');
      step('case, comments and sync tabs isolate sections', caseTab && commentTab && syncTab, JSON.stringify({ caseTab, commentTab, syncTab }));

      /* Arrow keys move between tabs (wrap around). */
      const syncBtn = document.querySelector('#od-collab-tabs [data-collab-tab="sync"]');
      syncBtn.focus();
      syncBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await sleep(60);
      const wrapped = document.querySelector('#od-collab-tabs [data-collab-tab="overview"]').classList.contains('active') && visible('od-collab-panel-overview');
      step('tab keyboard navigation', wrapped, JSON.stringify({ wrapped }));

      /* Remember last tab on reopen; auto-open Comments when there are unread comments. */
      document.querySelector('#od-collab-tabs [data-collab-tab="team"]').click();
      await sleep(50);
      window.odCollabClose();
      await sleep(40);
      window.odCollabOpen();
      await sleep(120);
      const remembered = document.querySelector('#od-collab-tabs [data-collab-tab="team"]').classList.contains('active') && visible('od-collab-panel-team');
      window.odCollabClose();
      await sleep(40);

      const owner = window.odCollabMe();
      const alice = window.odCollabTeam().find((m) => m.name === 'Alice');
      await window.huginCaseNew();
      window.huginCaseField('title', 'Tabs Case');
      await sleep(80);
      window.odCollabSetActive(alice.id);
      await sleep(60);
      window.odCollabAddComment('@' + owner.name + ' please check the tabbed overview', 'case', '');
      await sleep(80);
      window.odCollabClose();
      window.odCollabSetActive(owner.id);
      await sleep(100);
      window.odCollabOpen();
      await sleep(160);
      const autoComments = document.querySelector('#od-collab-tabs [data-collab-tab="comments"]').classList.contains('active') &&
        visible('od-collab-panel-comments') && document.getElementById('od-collab-tab-unread').hidden === true &&
        !!document.querySelector('#od-collab-comment-list .od-collab-comment.is-mention') &&
        document.getElementById('od-collab-stat-unread').textContent === '0';
      step('remembered tab + unread opens Comments', remembered && autoComments,
        JSON.stringify({ remembered, autoComments, active: document.querySelector('#od-collab-tabs .active') && document.querySelector('#od-collab-tabs .active').getAttribute('data-collab-tab') }));
      window.odCollabClose();
      await sleep(60);

      /* AI Agent approval buttons: Approve and Approve all are both green (btn-success). */
      const prov = document.getElementById('ai-provider');
      prov.value = 'custom'; prov.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('ai-endpoint').value = 'http://127.0.0.1:9/v1';
      document.getElementById('ai-model').value = 'test';
      document.getElementById('ai-approve').value = 'ask';
      window.__queue = [
        { choices: [{ message: { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'build_dork', arguments: '{"site":"approve.example"}' } }] } }] },
        { choices: [{ message: { role: 'assistant', content: 'done' } }] }
      ];
      window.fetch = function () {
        return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(window.__queue.shift()); }, text: function () { return Promise.resolve(''); } });
      };
      document.getElementById('ai-input').value = 'approve run';
      document.getElementById('ai-send').click();
      for (let i = 0; i < 50 && !document.querySelector('.ai-approval'); i++) await sleep(60);
      const approvalBtns = [...document.querySelectorAll('.ai-approval .ai-approval-actions button')];
      const aiOk = approvalBtns.length === 3 &&
        /Approve/.test(approvalBtns[0].textContent) && approvalBtns[0].classList.contains('btn-success') &&
        /Reject/.test(approvalBtns[1].textContent) && !approvalBtns[1].classList.contains('btn-success') &&
        /Approve all/.test(approvalBtns[2].textContent) && approvalBtns[2].classList.contains('btn-success');
      if (approvalBtns[0]) approvalBtns[0].click();
      for (let i = 0; i < 40; i++) { await sleep(50); if (!document.getElementById('ai-send').disabled) break; }
      step('AI approval buttons are green', aiOk, JSON.stringify({ buttons: approvalBtns.map((b) => [b.textContent, b.className]) }));

      /* Desktop confirm dialog OK/primary is green (non-danger). */
      const dToggle = document.getElementById('od-desktop-toggle');
      if (dToggle) dToggle.click();
      await sleep(500);
      const askPromise = window.odAsk('Approve green dialog?', { title: 'Confirm approval' });
      for (let i = 0; i < 40; i++) { await sleep(50); if (document.querySelector('#od-desk-dialog [data-dlg-ok]')) break; }
      const okBtn = document.querySelector('#od-desk-dialog [data-dlg-ok]');
      let dialogGreen = false, okStyle = '';
      if (okBtn) {
        const cs = getComputedStyle(okBtn);
        okStyle = (cs.backgroundImage || '') + ' | ' + (cs.backgroundColor || '') + ' | ' + (cs.color || '');
        dialogGreen = okBtn.classList.contains('primary') && !okBtn.classList.contains('danger') &&
          /52,\s*211,\s*153|22,\s*163,\s*74|34,\s*211,\s*153|22,\s*163,\s*74|74,\s*222,\s*128|21,\s*128,\s*61/.test(okStyle);
        okBtn.click();
      }
      let askResult = null;
      try { askResult = await Promise.race([askPromise, sleep(500).then(() => 'timeout')]); } catch (e) { askResult = 'error'; }
      const dialogHidden = !document.querySelector('#od-desk-dialog [data-dlg-ok]');
      step('desktop confirm OK button is green', !!okBtn && dialogGreen && askResult === true && dialogHidden,
        JSON.stringify({ hasBtn: !!okBtn, dialogGreen, okStyle, askResult, dialogHidden }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['tabbed panel + overview stats', 'team tab + live count badges', 'case, comments and sync tabs isolate sections',
    'tab keyboard navigation', 'remembered tab + unread opens Comments', 'AI approval buttons are green', 'desktop confirm OK button is green'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration tabs + green approval buttons: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration panel: tabbed overview, remembered tabs, unread opens Comments');
  console.log('ok    approval buttons: AI Approve + Approve all and desktop confirm OK are green');
})().catch((e) => { console.error(e); process.exit(1); });
