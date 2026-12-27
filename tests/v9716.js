/* v9.716: closed watch→case capture loop, case follow + topbar inbox, and communications in the dossier. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-inbox-btn"') >= 0 && html.indexOf('id="od-inbox-badge"') >= 0, 'topbar inbox button in build');
assert.ok(html.indexOf('huginWatchCaptureChange') >= 0 && html.indexOf('odCaseInboxToggleFollow') >= 0, 'capture and follow helpers in build');
assert.ok(html.indexOf('od-watch-case') >= 0 && html.indexOf('Case inbox') >= 0, 'watch case capture select and inbox panel in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9716: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const DAY = 86400000, now = Date.now();
        const iso = (ms) => new Date(ms).toISOString();
        const ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        const cases = [
          {
            id: 'case_watch', title: 'Watch Target Case', status: 'open', priority: 'high', owner: 'Owner',
            summary: 'Case that receives watch changes and comments.', tags: ['watch'],
            createdAt: iso(now - 2 * DAY), updatedAt: iso(now - DAY),
            notes: [], links: [], findings: [], custody: [], snapshots: [],
            comments: [
              { id: 'cm_watch', at: iso(now - 2 * 3600000), updatedAt: iso(now - 2 * 3600000), authorId: 'u_other', authorName: 'Dana Analyst', text: 'Please verify the docket @Owner and attach the snapshot.', targetType: 'case', targetId: '', targetTitle: 'Watch Target Case', mentions: ['u_owner'], attachments: [{ name: 'docket.pdf', size: 12, dataUrl: 'data:text/plain;base64,QQ==' }] }
            ],
            tasks: [
              { id: 'tw1', title: 'File watch evidence', assignee: 'Owner', status: 'todo', due: ymd(now - DAY), createdAt: iso(now - 2 * DAY) },
              { id: 'tw2', title: 'Other analyst task', assignee: 'Dana Analyst', status: 'todo', due: ymd(now - DAY), createdAt: iso(now - 2 * DAY) },
              { id: 'tw3', title: 'Done owner task', assignee: 'Owner', status: 'done', due: ymd(now - 5 * DAY), createdAt: iso(now - 5 * DAY) }
            ]
          },
          {
            id: 'case_closed', title: 'Closed Case', status: 'closed', priority: 'low', owner: 'Owner',
            summary: 'Closed case.', tags: [], createdAt: iso(now - 10 * DAY), updatedAt: iso(now - 5 * DAY),
            notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [],
            tasks: [{ id: 'tc1', title: 'Closed owner task', assignee: 'Owner', status: 'todo', due: ymd(now - 5 * DAY) }]
          }
        ];
        const team = [
          { id: 'u_owner', name: 'Owner', role: 'owner', color: '#22d3ee', createdAt: iso(now - 5 * DAY), updatedAt: iso(now - 5 * DAY) },
          { id: 'u_other', name: 'Dana Analyst', role: 'editor', color: '#a78bfa', createdAt: iso(now - 5 * DAY), updatedAt: iso(now - 5 * DAY) }
        ];
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: iso(now) }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_watch' }));
        localStorage.setItem('od-case-active', 'case_watch');
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [] }));
        localStorage.setItem('od_watchlist_v1', '[]');
        localStorage.setItem('hugin_playbooks_v1', JSON.stringify({ runs: [] }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_collab_team_v1', JSON.stringify(team));
        localStorage.setItem('hugin_collab_reads_v1', JSON.stringify({ u_owner: {} }));
        ['hugin_case_follows_v1', 'hugin_source_packs_v1', 'od_agent_cfg_v1'].forEach((k) => localStorage.removeItem(k));
        try { sessionStorage.setItem('hugin_collab_active_v1', 'u_owner'); } catch (e) {}
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.huginWatchCaptureChange === 'function' && typeof window.odCaseInboxRefresh === 'function' && typeof window.odOverviewCollect === 'function' && !!document.getElementById('od-inbox-btn') && !!document.getElementById('od-watch-card'), null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.waitForTimeout(1000);

    /* ---------- topbar button order + initial unread mention badge ---------- */
    const top = await page.evaluate(() => {
      const b = document.getElementById('od-inbox-btn'), collab = document.getElementById('od-collab-btn'), team = document.getElementById('od-teamauth-btn'), badge = document.getElementById('od-inbox-badge');
      const pos = (el) => { if (!b || !el) return -1; return (b.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ? 1 : -1; };
      return {
        has: !!b && !b.hasAttribute('title') && b.getAttribute('aria-label').indexOf('Case inbox') >= 0 && b.classList.contains('has-tip') && !!b.getAttribute('data-tip'),
        nextIsTeamOrCollab: b && (b.nextElementSibling === collab || b.nextElementSibling === team),
        inboxBeforeCollab: pos(collab) === 1,
        teamBeforeCollab: !team || (pos(team) === 1 && ((team.compareDocumentPosition(collab) & Node.DOCUMENT_POSITION_FOLLOWING) === Node.DOCUMENT_POSITION_FOLLOWING)),
        collabNext: collab && collab.nextElementSibling ? collab.nextElementSibling.id : '',
        badge: badge ? { hidden: badge.hidden, text: badge.textContent } : null
      };
    });
    assert.ok(top.has && top.nextIsTeamOrCollab && top.inboxBeforeCollab && top.teamBeforeCollab && (top.collabNext === 'od-theme-toggle' || top.collabNext === 'od-desktop-toggle'), 'inbox button sits before collaboration and keeps its tooltip: ' + JSON.stringify(top));
    assert.deepStrictEqual(top.badge, { hidden: false, text: '1' }, 'unread comment appears on inbox badge before any follow');
    console.log('ok    v9716: topbar case inbox button, tooltip and initial unread badge');

    /* ---------- watchlist capture target + first change -> evidence/finding/custody ---------- */
    const cap1 = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__wcContent = '';
      window.__wcLog = [];
      window.fetch = async function (u) {
        const url = String(u); window.__wcLog.push(url);
        if (url.indexOf('watch-capture.example') >= 0) return { ok: true, status: 200, headers: { get: () => 'text/html; charset=utf-8' }, text: async () => window.__wcContent };
        return { ok: true, status: 200, headers: { get: () => '' }, text: async () => '', json: async () => ({}) };
      };
      const proxy = $('api-proxy-url'); if (proxy) proxy.value = '';
      document.querySelector('li[data-key="tab-bc-net"]').click(); await wait(250);
      const card = $('od-watch-card'); if (card) card.open = true;
      const sel = $('od-watch-case'); if (!sel) return { error: 'no-select' };
      const opts = Array.from(sel.options).map((o) => ({ value: o.value, text: o.textContent }));
      sel.value = 'case_watch';
      $('od-watch-query').value = 'https://watch-capture.example/docket/7';
      $('od-watch-add').click(); await wait(80);
      const list0 = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      const w = list0[0] || {};
      window.__wcId = w.id;
      window.__wcContent = 'Docket line one\nStatus: pending\n';
      await window.odWatchCheck(w.id); await wait(80);
      let cases = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      let c = cases.find((x) => x.id === 'case_watch') || {};
      const first = { state: (JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]')[0] || {}).state, findings: (c.findings || []).length, evidence: JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items.length };
      window.__wcContent = 'Docket line one\nStatus: changed\nNew hearing 2027-01-10\n';
      await window.odWatchCheck(w.id); await wait(120);
      const wl = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]')[0] || {};
      cases = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      c = cases.find((x) => x.id === 'case_watch') || {};
      const ev = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      const item = ev.find((x) => x.kind === 'watch-change') || {};
      const f = (c.findings || [])[0] || {};
      const cu = (c.custody || [])[(c.custody || []).length - 1] || {};
      const chain = await window.huginCustodyVerify(c);
      const evOk = item.id ? await window.huginEvidenceVerify(item.id) : false;
      const row = document.querySelector('#od-watch-list .od-watch-item');
      return {
        opts: opts, first: first, w: w, wl: wl, optsAfter: $('od-watch-case') ? $('od-watch-case').value : null,
        c: { findings: (c.findings || []).length, custody: (c.custody || []).length, updatedAt: c.updatedAt },
        item: item, f: f, cu: cu, chain: chain, evOk: evOk,
        rowText: row ? row.textContent : ''
      };
    });
    assert.ok(!cap1.error, 'watch card ready: ' + cap1.error);
    assert.ok(cap1.opts.some((o) => o.value === 'case_watch' && /Watch Target Case/.test(o.text)), 'case capture select lists the case');
    assert.strictEqual(cap1.w.caseId, 'case_watch', 'watch stores the selected capture case');
    assert.strictEqual(cap1.optsAfter, '', 'case select resets after adding a watch');
    assert.deepStrictEqual(cap1.first, { state: 'first', findings: 0, evidence: 0 }, 'first check only stores the baseline hash');
    assert.strictEqual(cap1.wl.state, 'changed', 'second check marks changed');
    assert.ok(cap1.wl.capture && cap1.wl.capture.caseId === 'case_watch' && cap1.wl.capture.caseTitle === 'Watch Target Case' && cap1.wl.capture.evidenceHash === cap1.item.sha256, 'watch stores capture metadata: ' + JSON.stringify(cap1.wl.capture));
    assert.deepStrictEqual({ findings: cap1.c.findings, custody: cap1.c.custody }, { findings: 1, custody: 1 }, 'one finding and one custody entry created');
    assert.ok(cap1.item && cap1.item.kind === 'watch-change' && cap1.item.caseId === 'case_watch' && cap1.item.url === 'https://watch-capture.example/docket/7', 'evidence saved with kind, case and source URL: ' + JSON.stringify({ kind: cap1.item && cap1.item.kind, caseId: cap1.item && cap1.item.caseId, url: cap1.item && cap1.item.url }));
    assert.ok(/^Watch change: watch-capture\.example\/docket\/7/.test(cap1.item.title || '') && /Watchlist change detected/.test(cap1.item.text || ''), 'evidence title and body present');
    assert.ok(/Previous SHA-256: [0-9a-f]{16,64}/.test(cap1.item.text || '') && /Current SHA-256: [0-9a-f]{16,64}/.test(cap1.item.text || ''), 'evidence body contains previous and current SHA-256: ' + JSON.stringify({ prev: cap1.wl.capture, text: (cap1.item.text || '').slice(0, 500) }));
    assert.ok(/Removed:/.test(cap1.item.text || '') && /Status: pending/.test(cap1.item.text || '') && /Added:/.test(cap1.item.text || '') && /Status: changed/.test(cap1.item.text || '') && /New hearing 2027-01-10/.test(cap1.item.text || '') && /Current excerpt:/.test(cap1.item.text || ''), 'evidence body contains diff and excerpt');
    assert.ok(cap1.evOk === true, 'evidence SHA-256 verifies against its text');
    assert.ok(/^Watchlist change: watch-capture\.example\/docket\/7/.test(cap1.f.title || '') && /Previous hash: [0-9a-f]{16,64}/.test(cap1.f.description || '') && /Current hash: [0-9a-f]{16,64}/i.test(cap1.f.description || '') && /Changed lines: \+/.test(cap1.f.description || ''), 'finding description carries hashes and diff counts: ' + JSON.stringify({ title: cap1.f.title, d: cap1.f.description }));
    assert.ok(cap1.f.value === 'https://watch-capture.example/docket/7' && cap1.f.url === 'https://watch-capture.example/docket/7' && cap1.f.source === 'Watchlist monitoring' && cap1.f.status === 'unverified' && cap1.f.confidence === 'medium', 'finding metadata correct');
    assert.ok(JSON.stringify(cap1.f.tags || []) === JSON.stringify(['watchlist', 'change']) && (cap1.f.evidence || [])[0] && cap1.f.evidence[0].sha256 === cap1.item.sha256, 'finding links the evidence hash');
    assert.ok(cap1.cu.action === 'watch.change' && /Watchlist change: watch-capture\.example\/docket\/7/.test(cap1.cu.detail || '') && cap1.cu.prevHash === 'GENESIS' && /^[0-9a-f]{64}$/.test(cap1.cu.hash || ''), 'custody entry watch.change with previous hash and chain hash: ' + JSON.stringify(cap1.cu));
    assert.ok(cap1.chain && cap1.chain.ok === true && cap1.chain.count === 1, 'new custody chain verifies: ' + JSON.stringify(cap1.chain));
    assert.ok(/captured → Watch Target Case/.test(cap1.rowText), 'watch row shows where the change was captured: ' + cap1.rowText);
    console.log('ok    v9716: watch change auto-captures evidence hash + excerpt, finding and custodial entry in the selected case');

    /* ---------- unchanged content does not capture again ---------- */
    const noDup = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await window.odWatchCheck(window.__wcId); await wait(100);
      const cases = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      const c = cases.find((x) => x.id === 'case_watch') || {};
      const ev = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      return { state: (JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]')[0] || {}).state, findings: (c.findings || []).length, custody: (c.custody || []).length, evidence: ev.length };
    });
    assert.deepStrictEqual(noDup, { state: 'same', findings: 1, custody: 1, evidence: 1 }, 'same content does not create duplicate capture');
    console.log('ok    v9716: unchanged watch content does not duplicate captures');

    /* ---------- follow the case from Case Management and trigger another update ---------- */
    const follow = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(500);
      const btn = $('hc-follow-btn');
      const before = btn ? { text: btn.textContent, pressed: btn.getAttribute('aria-pressed'), active: localStorage.getItem('od-case-active') } : null;
      if (btn) btn.click(); await wait(120);
      const afterBtn = $('hc-follow-btn');
      const rec = (window.odCaseInboxFollows() || {})['case_watch'] || null;
      const badge = $('od-inbox-badge');
      const badgeAfterFollow = badge ? { hidden: badge.hidden, text: badge.textContent } : null;
      await wait(60);
      window.__wcContent = 'Docket line one\nStatus: changed again\nNew hearing 2027-02-20\n';
      await window.odWatchCheck(window.__wcId); await wait(150);
      const badgeAfterChange = badge ? { hidden: badge.hidden, text: badge.textContent } : null;
      const cases = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      const c = cases.find((x) => x.id === 'case_watch') || {};
      const ev = JSON.parse(localStorage.getItem('hugin_evidence_library_v1') || '{"items":[]}').items || [];
      const chain = await window.huginCustodyVerify(c);
      return { before: before, after: afterBtn ? { text: afterBtn.textContent, pressed: afterBtn.getAttribute('aria-pressed') } : null, rec: rec, badgeAfterFollow: badgeAfterFollow, badgeAfterChange: badgeAfterChange, findings: (c.findings || []).length, custody: (c.custody || []).length, evidence: ev.length, chain: chain, latestEv: (ev[0] || {}).text || '' };
    });
    assert.deepStrictEqual(follow.before, { text: 'Follow case', pressed: 'false', active: 'case_watch' }, 'case workspace shows Follow case button');
    assert.deepStrictEqual(follow.after, { text: 'Following', pressed: 'true' }, 'follow button toggles to Following');
    assert.ok(follow.rec && follow.rec.followedAt > 0 && follow.rec.readThrough >= follow.rec.followedAt, 'follow record stored with read-through timestamp');
    assert.deepStrictEqual(follow.badgeAfterFollow, { hidden: false, text: '1' }, 'following does not mark old events unread; unread mention remains');
    assert.deepStrictEqual(follow.badgeAfterChange, { hidden: false, text: '2' }, 'new change after following adds an unread followed-update notification');
    assert.deepStrictEqual({ findings: follow.findings, custody: follow.custody, evidence: follow.evidence }, { findings: 2, custody: 2, evidence: 2 }, 'second change adds another finding, custody entry and evidence item');
    assert.ok(follow.chain && follow.chain.ok === true && follow.chain.count === 2, 'two-entry custody chain verifies');
    assert.ok(/Status: changed again/.test(follow.latestEv) && /New hearing 2027-02-20/.test(follow.latestEv), 'second evidence item contains the new docket text');
    console.log('ok    v9716: follow button, follow storage and second change notification');

    /* ---------- open the unified inbox: followed updates, my tasks, mentions and unread state ---------- */
    const inbox = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if ($('od-inbox-panel') && !$('od-inbox-panel').hidden) $('od-inbox-close').click();
      $('od-inbox-btn').click(); await wait(120);
      const panel = $('od-inbox-panel');
      const secs = [...panel.querySelectorAll('.od-inbox-sec')].map((s) => ({ head: (s.querySelector('h4') || {}).textContent, hint: (s.querySelector('.od-inbox-sec-hint') || {}).textContent, rows: [...s.querySelectorAll('.od-inbox-row')].map((r) => ({ cls: r.className, text: r.textContent.replace(/\s+/g, ' ').trim(), badge: (r.querySelector('.od-inbox-badge-tag') || {}).textContent, title: (r.querySelector('.od-inbox-title') || {}).textContent, detail: (r.querySelector('.od-inbox-detail') || {}).textContent, unread: r.classList.contains('is-unread'), buttons: [...r.querySelectorAll('button')].map((b) => b.textContent) })) }));
      return {
        open: !panel.hidden, expanded: $('od-inbox-btn').getAttribute('aria-expanded'), sub: $('od-inbox-sub').textContent,
        secs: secs, badge: { hidden: $('od-inbox-badge').hidden, text: $('od-inbox-badge').textContent },
        state: window._odInboxState ? { counts: window._odInboxState.counts, tasks: window._odInboxState.myTasks.map((t) => t.title), unreadUpdates: window._odInboxState.unreadUpdates.map((u) => u.title), unreadComments: window._odInboxState.unreadComments.map((u) => u.title) } : null
      };
    });
    assert.ok(inbox.open && inbox.expanded === 'true', 'inbox opens from topbar');
    assert.ok(/Following 1 case · 1 open task · 2 unread notifications/.test(inbox.sub), 'inbox subtitle summarizes followed cases, tasks and unread notifications: ' + inbox.sub);
    assert.deepStrictEqual(inbox.secs.map((s) => s.head), ['Followed case updates 1 unread', 'My tasks 1 open', 'Comments & mentions 1 unread', 'Reviews requested 0 open'], 'three inbox sections with counts');
    assert.strictEqual(inbox.secs[0].hint, '1 followed');
    assert.strictEqual(inbox.secs[0].rows.length, 3, 'followed updates list includes the new-case baseline, one read update and one unread update');
    assert.ok(/is-unread/.test(inbox.secs[0].rows[0].cls) && /Unread/.test(inbox.secs[0].rows[0].title) && /Watch change: Watch Target Case/.test(inbox.secs[0].rows[0].title) && /Watchlist change: watch-capture\.example\/docket\/7/.test(inbox.secs[0].rows[0].detail), 'newest followed update is unread: ' + JSON.stringify(inbox.secs[0].rows[0]));
    assert.ok(inbox.secs[0].rows.slice(1).every((r) => !/is-unread/.test(r.cls) && !/Unread/.test(r.title)), 'older followed updates are read');
    assert.ok(inbox.secs[0].rows[0].buttons.includes('Mark read') && inbox.secs[0].rows[0].buttons.includes('Open case'), 'unread followed update offers Mark read and Open case');
    assert.strictEqual(inbox.secs[1].hint, 'Assigned to Owner');
    assert.deepStrictEqual(inbox.state.tasks, ['File watch evidence'], 'My tasks shows only open tasks assigned to the active member');
    assert.ok(inbox.secs[1].rows.length === 1 && /is-overdue/.test(inbox.secs[1].rows[0].cls) && inbox.secs[1].rows[0].badge === 'Overdue' && /File watch evidence/.test(inbox.secs[1].rows[0].title) && /Watch Target Case · Owner · due /.test(inbox.secs[1].rows[0].detail), 'task row shows overdue state, case, assignee and due date: ' + JSON.stringify(inbox.secs[1].rows[0]));
    assert.ok(!/Other analyst task|Done owner task|Closed owner task/.test(inbox.secs[1].rows[0].text), 'other or done or closed tasks are excluded');
    assert.ok(inbox.secs[2].rows.length === 1 && inbox.secs[2].rows[0].badge === 'Mention' && /Dana Analyst on case: Watch Target Case/.test(inbox.secs[2].rows[0].title) && /Unread/.test(inbox.secs[2].rows[0].title) && /Please verify the docket @Owner/.test(inbox.secs[2].rows[0].detail), 'mention row shows unread mention: ' + JSON.stringify(inbox.secs[2].rows[0]));
    assert.deepStrictEqual(inbox.badge, { hidden: false, text: '2' }, 'topbar badge shows 2 unread notifications');
    console.log('ok    v9716: unified inbox sections for followed updates, my tasks and unread mentions');

    /* ---------- mark read / open task / mark all read / close ---------- */
    const actions = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = {};
      const rows = () => [...document.querySelectorAll('#od-inbox-panel .od-inbox-sec')];
      const firstFollowRow = () => rows()[0].querySelector('.od-inbox-row');
      firstFollowRow().querySelector('[data-od-inbox-act="read-update"]').click(); await wait(100);
      const rec = (window.odCaseInboxFollows() || {}).case_watch || {};
      out.afterUpdateRead = {
        unread: firstFollowRow().classList.contains('is-unread'), text: firstFollowRow().textContent.replace(/\s+/g, ' ').trim(),
        head: rows()[0].querySelector('h4').textContent, badge: { hidden: $('od-inbox-badge').hidden, text: $('od-inbox-badge').textContent },
        readThrough: rec.readThrough, panelOpen: !$('od-inbox-panel').hidden, counts: window._odInboxState.counts
      };
      firstFollowRow().querySelector('[data-od-inbox-act="open-case"]').click(); await wait(380);
      out.afterOpenCase = { panelHidden: $('od-inbox-panel').hidden, expanded: $('od-inbox-btn').getAttribute('aria-expanded'), caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active') };
      $('od-inbox-btn').click(); await wait(100);
      rows()[1].querySelector('[data-od-inbox-act="open-task"]').click(); await wait(420);
      const extra = $('od-case-extra-card');
      out.afterOpenTask = { panelHidden: $('od-inbox-panel').hidden, caseTab: $('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active'), hub: $('od-hub-case-handover') ? $('od-hub-case-handover').open : null, panelVisible: extra && extra.closest('.od-hub-panel') ? !extra.closest('.od-hub-panel').hidden : false, cardOpen: extra ? extra.open : null };
      $('od-inbox-btn').click(); await wait(100);
      out.beforeMarkAll = { badge: { hidden: $('od-inbox-badge').hidden, text: $('od-inbox-badge').textContent }, markDisabled: $('od-inbox-mark-all').disabled, commentRows: rows()[2].querySelectorAll('.od-inbox-row').length };
      $('od-inbox-mark-all').click(); await wait(180);
      out.afterMarkAll = {
        panelOpen: !$('od-inbox-panel').hidden, badge: { hidden: $('od-inbox-badge').hidden, text: $('od-inbox-badge').textContent },
        markDisabled: $('od-inbox-mark-all').disabled, sub: $('od-inbox-sub').textContent,
        heads: rows().map((s) => s.querySelector('h4').textContent),
        commentRows: rows()[2].querySelectorAll('.od-inbox-row').length,
        reads: JSON.parse(localStorage.getItem('hugin_collab_reads_v1') || '{}'),
        collabUnread: typeof window.odCollabUnreadComments === 'function' ? window.odCollabUnreadComments() : null,
        counts: window._odInboxState.counts
      };
      $('od-inbox-close').click(); await wait(80);
      out.afterClose = { hidden: $('od-inbox-panel').hidden, expanded: $('od-inbox-btn').getAttribute('aria-expanded') };
      return out;
    });
    assert.ok(actions.afterUpdateRead.unread === false && !/Unread/.test(actions.afterUpdateRead.text) && /0 unread/.test(actions.afterUpdateRead.head), 'Mark read clears the followed-update unread state');
    assert.deepStrictEqual(actions.afterUpdateRead.badge, { hidden: false, text: '1' }, 'badge drops to 1 after marking the update read');
    assert.ok(actions.afterUpdateRead.panelOpen && actions.afterUpdateRead.counts.updates === 0 && actions.afterUpdateRead.counts.comments === 1, 'panel remains open and counts update');
    assert.deepStrictEqual({ panelHidden: actions.afterOpenCase.panelHidden, expanded: actions.afterOpenCase.expanded, caseTab: actions.afterOpenCase.caseTab, active: actions.afterOpenCase.active }, { panelHidden: true, expanded: 'false', caseTab: true, active: 'case_watch' }, 'Open case closes inbox and opens the case');
    assert.deepStrictEqual(actions.afterOpenTask, { panelHidden: true, caseTab: true, active: 'case_watch', hub: true, panelVisible: true, cardOpen: true }, 'Open tasks closes inbox and opens the tasks card for the case: ' + JSON.stringify(actions.afterOpenTask));
    assert.deepStrictEqual(actions.beforeMarkAll, { badge: { hidden: false, text: '1' }, markDisabled: false, commentRows: 1 }, 'one unread mention remains before Mark all read');
    assert.deepStrictEqual({ panelOpen: actions.afterMarkAll.panelOpen, badge: actions.afterMarkAll.badge, markDisabled: actions.afterMarkAll.markDisabled }, { panelOpen: true, badge: { hidden: true, text: '' }, markDisabled: true }, 'Mark all read clears badge and disables itself');
    assert.deepStrictEqual(actions.afterMarkAll.heads, ['Followed case updates 0 unread', 'My tasks 1 open', 'Comments & mentions 0 unread', 'Reviews requested 0 open'], 'all unread counts clear after Mark all read');
    assert.ok(actions.afterMarkAll.commentRows === 0 && actions.afterMarkAll.reads.u_owner && actions.afterMarkAll.reads.u_owner.cm_watch, 'Mark all read stores the comment read marker');
    assert.ok(actions.afterMarkAll.collabUnread === 0, 'collaboration unread comments sync to 0 after Mark all read: ' + actions.afterMarkAll.collabUnread);
    assert.deepStrictEqual(actions.afterClose, { hidden: true, expanded: 'false' }, 'Close button hides inbox');
    console.log('ok    v9716: mark read, open case, open tasks, mark all read and collaboration sync');

    /* ---------- unfollow from case header ---------- */
    const unfollow = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-case-tab]').click(); await wait(350);
      let btn = document.getElementById('hc-follow-btn');
      const before = btn ? { text: btn.textContent, pressed: btn.getAttribute('aria-pressed') } : null;
      if (btn) btn.click(); await wait(100);
      btn = document.getElementById('hc-follow-btn');
      return { before: before, after: btn ? { text: btn.textContent, pressed: btn.getAttribute('aria-pressed') } : null, follows: Object.keys(window.odCaseInboxFollows() || {}) };
    });
    assert.deepStrictEqual(unfollow.before, { text: 'Following', pressed: 'true' }, 'follow button shows Following before unfollow');
    assert.ok(unfollow.after && unfollow.after.text === 'Follow case' && unfollow.after.pressed === 'false' && unfollow.follows.indexOf('case_watch') < 0, 'unfollow removes the case from follows');
    console.log('ok    v9716: unfollow removes the case from follow storage');

    /* ---------- dossier includes case communications and updates ---------- */
    const dossier = await page.evaluate(() => {
      const cases = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
      const c = cases.find((x) => x.id === 'case_watch') || {};
      return { html: window.huginCaseDossierHtml(c), title: c.title };
    });
    const dh = dossier.html;
    assert.ok(dh.indexOf('Case communications &amp; updates (3)') >= 0, 'dossier has Case communications & updates section with comment plus 2 watch updates: ' + (dh.match(/Case communications[^<]*/) || [''])[0]);
    assert.ok(/<th>Time \(UTC\)<\/th><th>Type<\/th><th>Actor<\/th><th>Target<\/th><th>Detail<\/th>/.test(dh), 'dossier communications table headers');
    assert.ok(dh.indexOf('Mention') >= 0 && dh.indexOf('Dana Analyst') >= 0 && dh.indexOf('Case: Watch Target Case') >= 0 && dh.indexOf('Please verify the docket @Owner and attach the snapshot.') >= 0 && dh.indexOf('Attachments: docket.pdf') >= 0, 'dossier includes comment, mention, author, target, text and attachment');
    assert.ok((dh.match(/Watch change/g) || []).length >= 2 && /action: watch\.change/.test(dh) && /Watchlist change: watch-capture\.example\/docket\/7/.test(dh), 'dossier includes watch update entries and actions');
    assert.ok(/Watchlist change: watch-capture\.example\/docket\/7/.test(dh) && /Watch change: watch-capture\.example\/docket\/7/.test(dh), 'dossier keeps watch finding and evidence titles');
    console.log('ok    v9716: dossier includes comments, mentions and case updates');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9716: watch capture loop, case follow + inbox, and dossier communications');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9716: ' + (e && e.stack || e)); process.exit(1); });
