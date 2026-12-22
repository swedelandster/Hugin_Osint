/* v9.715: action-first Dashboard overview, case communications feed, routing and secondary tool usage. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-ov-card"') >= 0 && html.indexOf('What needs attention now') >= 0, 'overview card in build');
assert.ok(html.indexOf('id="od-cf-card"') >= 0 && html.indexOf('Case updates &amp; comments') >= 0, 'case communications feed in build');
assert.ok(html.indexOf('Tool usage (local)') >= 0 && html.indexOf('Legacy personal setup') >= 0, 'secondary dashboard hubs in build');
assert.ok(html.indexOf('odOverviewRefresh') >= 0 && html.indexOf('odCaseFeedRefresh') >= 0 && html.indexOf('od-ov-sev-high') >= 0, 'overview and feed helpers in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9715: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const DAY = 86400000, now = Date.now();
        const iso = (ms) => new Date(ms).toISOString();
        const ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
        const yesterday = ymd(now - DAY), today = ymd(now);
        const cases = [
          {
            id: 'case_open', title: 'Harbor Inquiry', status: 'open', priority: 'high', owner: 'Analyst',
            summary: 'Ongoing harbor investigation.', tags: ['harbor'],
            createdAt: iso(now - 20 * DAY), updatedAt: iso(now - 10 * DAY),
            notes: [{ text: 'Stale note', createdAt: iso(now - 10 * DAY) }],
            links: [{ title: 'Docket', url: 'https://court.example/docket/42', createdAt: iso(now - 10 * DAY) }],
            findings: [
              { id: 'f1', title: 'Unverified registry hit', value: 'harbor.example', status: 'unverified', confidence: 'high', createdAt: iso(now - 10 * DAY) },
              { id: 'f2', title: 'Verified filing', value: 'filing-42', status: 'verified', confidence: 'high', createdAt: iso(now - 9 * DAY) },
              { id: 'f3', title: 'Rejected rumor', value: 'rumor', status: 'rejected', confidence: 'low', createdAt: iso(now - 8 * DAY) }
            ],
            tasks: [
              { id: 't1', title: 'Call court clerk', status: 'todo', due: yesterday, assignee: 'Analyst' },
              { id: 't2', title: 'Review source pack', status: 'doing', due: today, assignee: 'Analyst' },
              { id: 't3', title: 'Filed old task', status: 'done', due: ymd(now - 5 * DAY), assignee: 'Analyst' }
            ],
            custody: [],
            comments: [
              { id: 'cm1', at: iso(now - 11 * DAY), updatedAt: iso(now - 11 * DAY), authorId: 'u_other', authorName: 'Dana Analyst', text: 'Please verify the Harbor filing @Owner before the hearing.', targetType: 'case', targetId: '', targetTitle: 'Harbor Inquiry', mentions: ['u_owner'], attachments: [] },
              { id: 'cm2', at: iso(now - 12 * DAY), updatedAt: iso(now - 12 * DAY), authorId: 'u_owner', authorName: 'Owner', text: 'Checked the docket and linked the source.', targetType: 'finding', targetId: 'f1', targetTitle: 'Unverified registry hit', mentions: [], attachments: [{ name: 'docket.pdf', size: 10, dataUrl: 'data:text/plain;base64,QQ==' }] }
            ],
            snapshots: [{ id: 'sn1', createdAt: iso(now - 7 * DAY), sha256: 'abc123', size: 10 }]
          },
          {
            id: 'case_fresh', title: 'Fresh Lead', status: 'open', priority: 'normal', owner: 'Analyst',
            summary: 'Fresh open case.', tags: [],
            createdAt: iso(now - 3 * DAY), updatedAt: iso(now - DAY),
            notes: [], links: [],
            findings: [{ id: 'f4', title: 'Verified fresh', value: 'fresh', status: 'verified', confidence: 'medium', createdAt: iso(now - DAY) }],
            tasks: [],
            custody: [
              { seq: 1, ts: iso(now - 3 * DAY), action: 'case.create', detail: 'Fresh Lead', actor: 'Analyst', hash: 'h1' },
              { seq: 2, ts: iso(now - DAY), action: 'note.add', detail: 'Kickoff note for fresh lead', actor: 'Analyst', hash: 'h2' }
            ],
            comments: [],
            snapshots: []
          },
          {
            id: 'case_closed', title: 'Closed Matter', status: 'closed', priority: 'low', owner: 'Analyst',
            summary: 'Closed case should not raise actions.', tags: [],
            createdAt: iso(now - 30 * DAY), updatedAt: iso(now - 2 * DAY),
            notes: [], links: [],
            findings: [{ id: 'f5', title: 'Closed finding', value: 'closed', status: 'unverified', confidence: 'low', createdAt: iso(now - 2 * DAY) }],
            tasks: [{ id: 't4', title: 'Closed overdue task', status: 'todo', due: ymd(now - 10 * DAY) }],
            custody: [{ seq: 1, ts: iso(now - 2 * DAY), action: 'case.status', detail: 'closed', actor: 'Analyst', hash: 'h3' }],
            comments: [], snapshots: []
          }
        ];
        const evidence = {
          items: [
            { id: 'ev1', title: 'Linked evidence', tool: 'CourtTool', url: 'https://court.example/1', capturedAt: iso(now - 3 * DAY), sha256: 'aaaa', size: 10, text: 'linked', caseId: 'case_open' },
            { id: 'ev2', title: 'Unlinked evidence', tool: 'Tool', url: 'https://example.gov/2', capturedAt: iso(now - 2 * DAY), sha256: 'bbbb', size: 10, text: 'unlinked', caseId: '' }
          ]
        };
        const watches = [
          { id: 'w1', query: 'https://court.example/docket/42', engine: 'url', interval: 60, state: 'changed', lastChangedAt: now - 1000, lastRun: now - 2000, lastHash: 'h2' },
          { id: 'w2', query: 'https://registry.example/company/9', engine: 'url', interval: 60, state: 'changed', lastChangedAt: now - 5000, lastRun: now - 6000, lastHash: 'h4' },
          { id: 'w3', query: 'https://broken.example/page', engine: 'url', interval: 0, state: 'error', lastRun: now - 7000 },
          { id: 'w4', query: 'https://same.example/page', engine: 'url', interval: 60, state: 'same', lastRun: now - 8000 }
        ];
        const sources = [
          { id: 's1', label: 'Healthy Registry', url: 'https://healthy.example/r', host: 'healthy.example', addedAt: iso(now - 5 * DAY), health: { state: 'ok', checkedAt: iso(now - DAY), httpStatus: 200 } },
          { id: 's2', label: 'Broken Registry', url: 'https://broken-reg.example/r', host: 'broken-reg.example', addedAt: iso(now - 5 * DAY), health: { state: 'error', checkedAt: iso(now - DAY), httpStatus: 503, error: 'HTTP 503' } },
          { id: 's3', label: 'New Court Source', url: 'https://new-court.example/r', host: 'new-court.example', addedAt: iso(now - 2 * DAY) }
        ];
        const runs = {
          runs: [
            { id: 'pb1', caseId: 'case_open', type: 'court', label: 'Court / offender records', target: 'Harbor Subject', createdAt: iso(now - 2 * DAY), updatedAt: iso(now - DAY), steps: [{ title: 'NSOPW', done: true }, { title: 'CourtListener', done: false }] },
            { id: 'pb2', caseId: 'case_fresh', type: 'email', label: 'Email', target: 'fresh@example.com', createdAt: iso(now - 3 * DAY), updatedAt: iso(now - 2 * DAY), completedAt: iso(now - 2 * DAY), steps: [{ title: 'HIBP', done: true }] }
          ]
        };
        const graph = {
          version: 1,
          nodes: [
            { id: 'n1', name: 'harbor.example', type: 'domain', notes: '' },
            { id: 'n2', name: 'Harbor Subject', type: 'person', notes: '' },
            { id: 'n3', name: 'isolated-node', type: 'other', notes: '' }
          ],
          edges: [{ id: 'e1', from: 'n1', to: 'n2', label: 'registered to' }]
        };
        const team = [
          { id: 'u_owner', name: 'Owner', role: 'owner', color: '#22d3ee', createdAt: iso(now - 5 * DAY), updatedAt: iso(now - 5 * DAY) },
          { id: 'u_other', name: 'Dana Analyst', role: 'editor', color: '#a78bfa', createdAt: iso(now - 5 * DAY), updatedAt: iso(now - 5 * DAY) }
        ];
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: iso(now) }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_open' }));
        localStorage.setItem('od-case-active', 'case_open');
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify(evidence));
        localStorage.setItem('od_watchlist_v1', JSON.stringify(watches));
        localStorage.setItem('hugin_source_packs_v1', JSON.stringify(sources));
        localStorage.setItem('hugin_playbooks_v1', JSON.stringify(runs));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(graph));
        localStorage.setItem('hugin_collab_team_v1', JSON.stringify(team));
        localStorage.setItem('hugin_collab_reads_v1', JSON.stringify({ u_owner: {} }));
        try { sessionStorage.setItem('hugin_collab_active_v1', 'u_owner'); } catch (e) {}
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odOverviewRefresh === 'function' && typeof window.odCaseFeedRefresh === 'function' && !!document.getElementById('od-ov-card') && !!document.getElementById('od-cf-card') && !!document.querySelector('#dashboard-tab .od-hub'), null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.evaluate(() => document.querySelector('li[data-key="tab-dash"]').click());
    await page.waitForTimeout(900);

    /* ---------- initial structure, metrics, action queue and case feed ---------- */
    const initial = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id);
      const dash = $('dashboard-tab');
      const kids = [...dash.children].slice(0, 5).map((e) => e.id || e.className);
      const hubs = [...dash.querySelectorAll('.od-hub')].map((h) => ({ id: h.id, open: h.open, title: (h.querySelector(':scope > summary h3') || {}).textContent, badge: (h.querySelector(':scope > summary .od-hub-count') || {}).textContent }));
      const ov = window._odOvLast;
      const d = ov && ov.data;
      const cards = [...document.querySelectorAll('#od-ov-metrics .od-ov-metric')].map((c) => ({ label: (c.querySelector('.od-ov-metric-label') || {}).textContent, value: (c.querySelector('.od-ov-metric-value') || {}).textContent, sub: (c.querySelector('.od-ov-metric-sub') || {}).textContent, cls: c.className }));
      const acts = [...document.querySelectorAll('#od-ov-actions .od-ov-action')].map((a) => ({ cls: a.className, title: (a.querySelector('.od-ov-action-title') || {}).textContent, detail: (a.querySelector('.od-ov-action-detail') || {}).textContent, cta: (a.querySelector('.od-ov-go') || {}).textContent }));
      const rows = [...document.querySelectorAll('#od-cf-list .od-cf-row')].map((r) => ({
        cls: r.className, kind: r.getAttribute('data-cf-kind'), unread: r.classList.contains('is-unread'),
        badge: (r.querySelector('.od-cf-badge') || {}).textContent, title: (r.querySelector('.od-cf-title') || {}).textContent,
        detail: (r.querySelector('.od-cf-detail') || {}).textContent, time: (r.querySelector('.od-cf-time') || {}).textContent,
        cta: (r.querySelector('.od-cf-open') || {}).textContent
      }));
      const filters = [...document.querySelectorAll('#od-cf-card [data-od-cf-filter]')].map((b) => ({ key: b.getAttribute('data-od-cf-filter'), text: b.textContent.replace(/\s+/g, ' ').trim(), pressed: b.getAttribute('aria-pressed') }));
      return {
        kids: kids,
        hubs: hubs,
        counts: {
          cases: d.cases.length, open: d.openCases.length, closed: d.closed, stale: d.staleCases.length,
          unverified: d.unverified.length, verified: d.verified, rejected: d.rejected,
          overdue: d.overdueTasks.length, openTasks: d.openTasks, custodyWarnings: d.custodyWarnings.length,
          custodyEntries: d.custodyEntries, snapshots: d.snapshots,
          evidence: d.evidence.length, unlinked: d.unlinkedEvidence.length,
          watches: d.watches.length, changed: d.changedWatches.length, watchErrors: d.errorWatches.length,
          sources: d.sources.length, srcOk: d.srcOk, srcErr: d.srcErr.length, srcUnv: d.srcUnv.length, deadPresets: d.deadPresets,
          runs: d.runs.length, completedRuns: d.completedRuns, activeRuns: d.activeRuns.length,
          nodes: d.nodes.length, edges: d.edges.length, orphans: d.orphanNodes.length,
          feed: d.feed.length, feedNew: d.feedCounts['new'], feedUpdated: d.feedCounts.updated, feedComments: d.feedCounts.comments, unread: d.unreadComments.length
        },
        cards: cards,
        acts: acts,
        rows: rows,
        filters: filters,
        gsVisible: $('od-gs-card') ? (($('od-gs-card').checkVisibility ? $('od-gs-card').checkVisibility() : true) && $('od-gs-card').getBoundingClientRect().height > 20) : false,
        setupHidden: $('od-case-card') ? !($('od-case-card').checkVisibility ? $('od-case-card').checkVisibility() : $('od-case-card').getBoundingClientRect().height > 0) : false,
        kpisStillRendered: $('dash-kpis') ? $('dash-kpis').textContent.trim().length > 0 : false
      };
    });
    assert.deepStrictEqual(initial.kids, ['cy-banner', 'od-dash-switch', 'od-ov-card', 'od-hub-dash-stats', 'od-hub-dash-history'], 'dashboard order: banner, switch, overview, then the hub column');
    assert.strictEqual(initial.hubs.length, 4, 'four dashboard hubs remain');
    assert.deepStrictEqual(initial.hubs.map((h) => h.id), ['od-hub-dash-stats', 'od-hub-dash-history', 'od-dash-tools', 'od-hub-dash-extra'], 'dashboard hub order');
    assert.ok(initial.hubs[0].title === 'Tool usage (local)' && initial.hubs[0].open === false && initial.hubs[0].badge === '3', 'tool usage hub is closed and de-emphasized: ' + JSON.stringify(initial.hubs[0]));
    assert.ok(initial.hubs[1].title === 'History & comparison' && initial.hubs[1].open === false, 'history/activity hub is folded secondary: ' + JSON.stringify(initial.hubs[1]));
    assert.ok(initial.hubs[2].title === 'Legacy personal setup' && initial.hubs[2].open === false && initial.hubs[2].badge === '1', 'legacy setup hub is collapsed with one tool: ' + JSON.stringify(initial.hubs[2]));
    assert.ok(initial.hubs[3].open === false && initial.hubs[3].badge === '4', 'extras hub is collapsed with four sections: ' + JSON.stringify(initial.hubs[3]))
    assert.ok(!initial.gsVisible && initial.setupHidden && initial.kpisStillRendered, 'global search lives in the closed extras hub, legacy setup hidden, old KPIs still render in closed hub: ' + JSON.stringify({ gs: initial.gsVisible, setup: initial.setupHidden, kpi: initial.kpisStillRendered }));
    assert.deepStrictEqual(initial.counts, {
      cases: 3, open: 2, closed: 1, stale: 1, unverified: 1, verified: 2, rejected: 1,
      overdue: 1, openTasks: 2, custodyWarnings: 1, custodyEntries: 3, snapshots: 1,
      evidence: 2, unlinked: 1, watches: 4, changed: 2, watchErrors: 1,
      sources: 3, srcOk: 1, srcErr: 1, srcUnv: 1, deadPresets: 0,
      runs: 2, completedRuns: 1, activeRuns: 1, nodes: 3, edges: 1, orphans: 1,
      feed: 8, feedNew: 3, feedUpdated: 3, feedComments: 2, unread: 1
    }, 'overview data aggregation including case feed');
    const metricMap = Object.fromEntries(initial.cards.map((c) => [c.label, c]));
    assert.deepStrictEqual(Object.keys(metricMap), ['Active cases', 'Findings to verify', 'Evidence items', 'Changed pages', 'Source health', 'Playbooks done', 'Graph entities'], 'seven OSINT metric cards');
    assert.deepStrictEqual(initial.cards.map((c) => [c.label, c.value, c.sub]), [
      ['Active cases', '2', '1 stale · 1 overdue task · 1 unread'],
      ['Findings to verify', '1', '2 verified · 1 rejected'],
      ['Evidence items', '2', '1 unlinked · 3 custody · 1 snapshot'],
      ['Changed pages', '2', '4 watched · 1 error'],
      ['Source health', '1/3', '1 error · 1 unverified · 0 dead presets'],
      ['Playbooks done', '1/2', '1 in progress'],
      ['Graph entities', '3', '1 relation · 1 isolated']
    ], 'metric values and subtitles');
    assert.ok(/is-warn/.test(metricMap['Active cases'].cls) && /is-warn/.test(metricMap['Findings to verify'].cls) && /is-bad/.test(metricMap['Changed pages'].cls) && /is-bad/.test(metricMap['Source health'].cls), 'metric tones reflect issues');
    const titles = initial.acts.map((a) => a.title);
    assert.deepStrictEqual(titles, [
      '1 unread case comment',
      '1 overdue task',
      '2 monitored pages changed since last check',
      '1 custom source failed health check',
      '1 watchlist check failed',
      '1 finding awaits verification',
      '1 open case quiet for 7+ days',
      '1 playbook still in progress',
      '1 case with findings but no custody entry',
      '1 evidence item not linked to a case',
      '1 graph entity has no relations',
      '1 custom source not health-checked'
    ], 'action queue titles sorted by severity with unread comments first');
    assert.deepStrictEqual(initial.acts.map((a) => a.cta), ['Open comments', 'Open tasks', 'Review changes', 'Check sources', 'Open watchlist', 'Review findings', 'Open case', 'Continue playbook', 'Open case', 'Open evidence', 'Open graph', 'Check sources'], 'action CTA labels');
    assert.ok(initial.acts.slice(0, 4).every((a) => /od-ov-sev-high/.test(a.cls)) && initial.acts.slice(4, 9).every((a) => /od-ov-sev-med/.test(a.cls)) && initial.acts.slice(9).every((a) => /od-ov-sev-low/.test(a.cls)), 'severity classes by priority');
    assert.ok(/Call court clerk/.test(initial.acts[1].detail) && /Harbor Inquiry/.test(initial.acts[1].detail), 'overdue task detail names task and case');
    assert.ok(/Harbor Inquiry/.test(initial.acts[6].detail), 'stale case detail names the case');

    /* case feed rows: newest first, labels, comments/@mentions/unread */
    assert.deepStrictEqual(initial.filters.map((f) => f.text), ['All 8', 'New cases 3', 'Updated 3', 'Comments & mentions 2'], 'feed filter labels and counts');
    assert.deepStrictEqual(initial.rows.map((r) => [r.kind, r.badge, r.cta]), [
      ['updated', 'Note added', 'Open case'],
      ['updated', 'Status change', 'Open case'],
      ['new', 'New case', 'Open case'],
      ['updated', 'Updated case', 'Open case'],
      ['mention', 'Mention', 'Open comments'],
      ['comment', 'Comment', 'Open comments'],
      ['new', 'New case', 'Open case'],
      ['new', 'New case', 'Open case']
    ], 'case feed kinds, badges and actions');
    assert.ok(/^Note added: Fresh Lead/.test(initial.rows[0].title) && /Kickoff note for fresh lead/.test(initial.rows[0].detail) && /by Analyst/.test(initial.rows[0].detail), 'custody update row: ' + JSON.stringify(initial.rows[0]));
    assert.ok(/^Status changed → closed: Closed Matter/.test(initial.rows[1].title) && /Now closed/.test(initial.rows[1].detail), 'status change row: ' + JSON.stringify(initial.rows[1]));
    assert.ok(/^New case: Fresh Lead/.test(initial.rows[2].title) && /Status open · priority normal · by Analyst/.test(initial.rows[2].detail), 'new case row from custody: ' + JSON.stringify(initial.rows[2]));
    assert.ok(/^Updated case: Harbor Inquiry/.test(initial.rows[3].title) && /3 findings · 1 note · 3 tasks/.test(initial.rows[3].detail), 'generic updated case row: ' + JSON.stringify(initial.rows[3]));
    assert.ok(/^Dana Analyst on case: Harbor Inquiry/.test(initial.rows[4].title) && /Unread/.test(initial.rows[4].title) && initial.rows[4].unread && /Please verify the Harbor filing @Owner/.test(initial.rows[4].detail), 'mention row shows author, target, text and unread state: ' + JSON.stringify(initial.rows[4]));
    assert.ok(/^Owner on finding: Unverified registry hit/.test(initial.rows[5].title) && !initial.rows[5].unread && /Checked the docket/.test(initial.rows[5].detail) && /1 attachment/.test(initial.rows[5].detail) && /Case: Harbor Inquiry/.test(initial.rows[5].detail), 'comment row shows author, finding target, text and attachment: ' + JSON.stringify(initial.rows[5]));
    assert.ok(/^New case: Harbor Inquiry/.test(initial.rows[6].title) && /Status open · priority high · by Analyst/.test(initial.rows[6].detail), 'synthetic new case row for a case without create custody: ' + JSON.stringify(initial.rows[6]));
    assert.ok(/^New case: Closed Matter/.test(initial.rows[7].title) && /Status closed · priority low/.test(initial.rows[7].detail), 'closed case still appears in feed: ' + JSON.stringify(initial.rows[7]));
    assert.ok(initial.rows.every((r) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/.test(r.time)), 'feed timestamps are stable UTC strings');
    console.log('ok    v9715: overview structure, metrics, action queue and case feed');

    /* ---------- feed filters ---------- */
    const filters = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const click = async (key) => { document.querySelector('#od-cf-card [data-od-cf-filter="' + key + '"]').click(); await wait(50); };
      const read = () => ({ rows: [...document.querySelectorAll('#od-cf-list .od-cf-row')].map((r) => r.querySelector('.od-cf-badge').textContent), pressed: [...document.querySelectorAll('#od-cf-card [data-od-cf-filter]')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-od-cf-filter')) });
      const out = {};
      await click('new'); out['new'] = read();
      await click('updated'); out.updated = read();
      await click('comments'); out.comments = read();
      await click('all'); out.all = read();
      return out;
    });
    assert.deepStrictEqual(filters['new'].rows, ['New case', 'New case', 'New case'], 'New cases filter shows only new cases');
    assert.deepStrictEqual(filters.updated.rows, ['Note added', 'Status change', 'Updated case'], 'Updated filter shows only case updates');
    assert.deepStrictEqual(filters.comments.rows, ['Mention', 'Comment'], 'Comments filter shows comments and mentions');
    assert.deepStrictEqual(filters.all.rows.length, 8, 'All filter restores every feed item');
    assert.ok(filters.comments.pressed.join() === 'comments' && filters.all.pressed.join() === 'all', 'filter aria-pressed tracks active filter');
    console.log('ok    v9715: case feed filters for new, updated and comments/mentions');

    /* ---------- dead presets refresh + button works ---------- */
    const presetAction = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.OD_PRESET_HEALTH.counts.dead = 2; window.OD_PRESET_HEALTH.counts.total = 1360;
      document.getElementById('od-ov-refresh').click(); await wait(60);
      const acts = [...document.querySelectorAll('#od-ov-actions .od-ov-action')].map((a) => a.textContent);
      const sub = [...document.querySelectorAll('#od-ov-metrics .od-ov-metric')].find((c) => /Source health/.test(c.textContent)).textContent;
      window.OD_PRESET_HEALTH.counts.dead = 0;
      window.odOverviewRefresh();
      return { last: acts[acts.length - 1] || '', count: acts.length, sub: sub };
    });
    assert.strictEqual(presetAction.count, 13, 'thirteen action items after dead-preset alert');
    assert.ok(/2 built-in presets marked dead/.test(presetAction.last) && /Open presets/.test(presetAction.last), 'dead preset alert shown: ' + presetAction.last);
    assert.ok(/2 dead presets/.test(presetAction.sub), 'dead presets appear in source health metric');
    console.log('ok    v9715: refresh updates source/preset signals');

    /* ---------- feed navigation: comments overlay and case open ---------- */
    await page.evaluate(() => {
      const row = [...document.querySelectorAll('#od-cf-list .od-cf-row')].find((r) => /Dana Analyst on case/.test(r.textContent));
      row.querySelector('.od-cf-open').click();
    });
    await page.waitForTimeout(400);
    let nav = await page.evaluate(() => ({
      collab: !document.getElementById('od-collab-overlay').hidden,
      commentsTab: document.querySelector('#od-collab-tabs [data-collab-tab="comments"]').classList.contains('active'),
      commentsPanel: !document.getElementById('od-collab-panel-comments').hidden,
      active: localStorage.getItem('od-case-active')
    }));
    assert.deepStrictEqual(nav, { collab: true, commentsTab: true, commentsPanel: true, active: 'case_open' }, 'Open comments opens Collaboration comments for the case: ' + JSON.stringify(nav));
    await page.click('#od-collab-close');
    await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('li[data-key="tab-dash"]').click());
    await page.waitForTimeout(220);
    await page.evaluate(() => {
      const row = [...document.querySelectorAll('#od-cf-list .od-cf-row')].find((r) => /New case: Fresh Lead/.test(r.textContent));
      row.querySelector('.od-cf-open').click();
    });
    await page.waitForTimeout(400);
    nav = await page.evaluate(() => ({ tab: document.getElementById('case-tab').classList.contains('active'), active: localStorage.getItem('od-case-active') }));
    assert.deepStrictEqual(nav, { tab: true, active: 'case_fresh' }, 'Open case on a new-case feed row selects that case');
    console.log('ok    v9715: feed rows open comments overlay or the matching case');

    /* opening comments marks the mention read in collaboration; restore the seed so the unread action can be tested too */
    await page.evaluate(() => localStorage.setItem('hugin_collab_reads_v1', JSON.stringify({ u_owner: {} })));

    /* ---------- action routing to the right tabs, hubs and cards ---------- */
    async function goDash() {
      await page.evaluate(() => document.querySelector('li[data-key="tab-dash"]').click());
      await page.waitForTimeout(260);
    }
    async function clickAction(match) {
      const ok = await page.evaluate((needle) => {
        const item = [...document.querySelectorAll('#od-ov-actions .od-ov-action')].find((a) => a.textContent.indexOf(needle) >= 0);
        if (!item) return false;
        item.querySelector('.od-ov-go').click();
        return true;
      }, match);
      assert.ok(ok, 'action button found: ' + match);
      await page.waitForTimeout(420);
    }
    await goDash();
    await clickAction('unread case comment');
    nav = await page.evaluate(() => ({
      collab: !document.getElementById('od-collab-overlay').hidden,
      commentsTab: document.querySelector('#od-collab-tabs [data-collab-tab="comments"]').classList.contains('active'),
      active: localStorage.getItem('od-case-active')
    }));
    assert.deepStrictEqual(nav, { collab: true, commentsTab: true, active: 'case_open' }, 'unread comment action opens comments overlay: ' + JSON.stringify(nav));
    await page.click('#od-collab-close');
    await page.waitForTimeout(200);

    await goDash();
    await clickAction('monitored page');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('bc-net-tab').classList.contains('active'),
      hub: document.getElementById('od-hub-net-threat').open,
      panel: !document.getElementById('od-watch-card').closest('.od-hub-panel').hidden,
      card: document.getElementById('od-watch-card').open
    }));
    assert.deepStrictEqual(nav, { tab: true, hub: true, panel: true, card: true }, 'Review changes opens Watchlist card: ' + JSON.stringify(nav));

    await goDash();
    await clickAction('overdue task');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('case-tab').classList.contains('active'),
      active: localStorage.getItem('od-case-active'),
      hub: document.getElementById('od-hub-case-handover').open,
      panel: !document.getElementById('od-case-extra-card').closest('.od-hub-panel').hidden,
      card: document.getElementById('od-case-extra-card').open
    }));
    assert.deepStrictEqual(nav, { tab: true, active: 'case_open', hub: true, panel: true, card: true }, 'Open tasks selects the case and opens tasks card: ' + JSON.stringify(nav));

    await goDash();
    await clickAction('failed health check');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('generator-tab').classList.contains('active'),
      hub: document.getElementById('od-hub-gen-target').open,
      card: document.getElementById('od-presets-card').open,
      panel: !document.getElementById('od-presets-card').closest('.od-hub-panel').hidden,
      sources: !!document.getElementById('od-src-list') && !!document.querySelector('#od-src-list .od-src-item')
    }));
    assert.deepStrictEqual(nav, { tab: true, hub: true, card: true, panel: true, sources: true }, 'Check sources opens the preset card with custom sources: ' + JSON.stringify(nav));

    await goDash();
    await clickAction('not linked to a case');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('case-tab').classList.contains('active'),
      hub: document.getElementById('od-hub-case-collect').open,
      panel: !document.getElementById('od-ev-card').closest('.od-hub-panel').hidden,
      card: document.getElementById('od-ev-card').open
    }));
    assert.deepStrictEqual(nav, { tab: true, hub: true, panel: true, card: true }, 'Open evidence opens the evidence library: ' + JSON.stringify(nav));

    await goDash();
    await clickAction('graph entity has no relations');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('er-map-tab').classList.contains('active'),
      hub: document.getElementById('od-hub-graph-explore').open,
      panel: !document.getElementById('er-graph-card').closest('.od-hub-panel').hidden,
      card: document.getElementById('er-graph-card').tagName !== 'DETAILS' || document.getElementById('er-graph-card').open
    }));
    assert.deepStrictEqual(nav, { tab: true, hub: true, panel: true, card: true }, 'Open graph jumps to the graph card: ' + JSON.stringify(nav));

    await goDash();
    await clickAction('finding awaits verification');
    nav = await page.evaluate(() => ({
      tab: document.getElementById('case-tab').classList.contains('active'),
      active: localStorage.getItem('od-case-active')
    }));
    assert.deepStrictEqual(nav, { tab: true, active: 'case_open' }, 'Review findings opens the affected case');
    console.log('ok    v9715: action buttons route to comments, Watchlist, tasks, sources, evidence, graph and findings');

    /* ---------- onboarding / empty state ---------- */
    await page.evaluate(() => {
      ['hugin_case_management_v1', 'hugin_evidence_library_v1', 'od_watchlist_v1', 'hugin_source_packs_v1', 'hugin_playbooks_v1', 'hugin_entity_graph_v1', 'hugin_invest_link_v1', 'od-case-active', 'hugin_collab_team_v1', 'hugin_collab_reads_v1'].forEach((k) => localStorage.removeItem(k));
      try { sessionStorage.removeItem('hugin_collab_active_v1'); } catch (e) {}
    });
    await goDash();
    const empty = await page.evaluate(() => {
      const box = document.getElementById('od-ov-actions');
      const cards = [...document.querySelectorAll('#od-ov-metrics .od-ov-metric')].map((c) => (c.querySelector('.od-ov-metric-value') || {}).textContent);
      const cf = document.getElementById('od-cf-list');
      return { html: box ? box.innerHTML : '', text: box ? box.textContent : '', cards: cards, buttons: box ? box.querySelectorAll('[data-od-ov-tab]').length : 0, feed: cf ? cf.textContent : '', feedCounts: [...document.querySelectorAll('#od-cf-card [data-od-cf-filter] span')].map((s) => s.textContent) };
    });
    assert.ok(/No investigation data yet/.test(empty.text) && empty.buttons === 2, 'empty overview explains how to start');
    assert.deepStrictEqual(empty.cards, ['0', '0', '0', '0', '—', '0', '0'], 'empty metrics are zero');
    assert.ok(/No case updates yet/.test(empty.feed) && empty.feedCounts.join(',') === '0,0,0,0', 'empty case feed explains what will appear');
    await page.click('#od-ov-actions [data-od-ov-tab="case-tab"]');
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => document.getElementById('case-tab').classList.contains('active')), 'onboarding button opens cases');
    console.log('ok    v9715: onboarding empty state, empty case feed and navigation');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9715: action-first Dashboard overview, case feed, metrics and routing');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9715: ' + (e && e.stack || e)); process.exit(1); });
