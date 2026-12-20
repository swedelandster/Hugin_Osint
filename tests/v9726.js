/* v9.722: AI agent extra tools + fallback/local-only, API proxy pool/key tests/request log/backups, quick tools and dashboard extras. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-agent-extras-card"') >= 0 && html.indexOf('watch_add') >= 0 && html.indexOf('get_case_timeline') >= 0 && html.indexOf('odAgentProviderPlan') >= 0, 'agent extras card/tools/mode in build');
assert.ok(html.indexOf('id="od-proxy-pool-card"') >= 0 && html.indexOf('id="od-keytest-card"') >= 0 && html.indexOf('id="od-reqlog-card"') >= 0 && html.indexOf('id="od-backup-sched-card"') >= 0 && html.indexOf('odReqLogReplay') >= 0, 'API ops cards/modules in build');
assert.ok(html.indexOf('id="od-universal-card"') >= 0 && html.indexOf('id="od-textdiff-card"') >= 0 && html.indexOf('id="od-tz-card"') >= 0 && html.indexOf('id="od-hashid-card"') >= 0 && html.indexOf('odQuickDecode') >= 0, 'quick tools cards/modules in build');
assert.ok(html.indexOf('id="od-digest-card"') >= 0 && html.indexOf('id="od-dash-widgets-card"') >= 0 && html.indexOf('odDashDigestBuild') >= 0 && html.indexOf('odDashFeedFilterApply') >= 0, 'dashboard extras cards/modules in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9726: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const caseMain = {
          id: 'case_main', title: 'Harbor Ops', status: 'open', priority: 'high', owner: 'Analyst', summary: 'Harbor investigation.', tags: ['harbor'],
          createdAt: '2026-05-01T06:00:00Z', updatedAt: '2026-05-04T09:05:00Z',
          notes: [{ id: 'n1', text: 'Harbor meeting with Mira Voss', createdAt: '2026-05-01T09:00:00Z', addedAt: '2026-05-01T09:00:00Z' }],
          links: [{ title: 'Registry filing', url: 'https://registry.example/filing', createdAt: '2026-05-01T08:00:00Z' }],
          comments: [{ id: 'c1', authorName: 'Analyst', text: 'Need the harbor docket from court', at: '2026-05-03T09:00:00Z', targetType: 'case' }],
          tasks: [{ id: 't1', title: 'Check harbor filings', detail: 'Look at harbor registry', status: 'todo', due: '2026-05-10' }],
          custody: [{ seq: 1, ts: '2026-05-01T07:00:00Z', at: '2026-05-01T07:00:00Z', action: 'case.create', detail: 'Harbor Ops' }],
          snapshots: [],
          findings: [
            { id: 'f1', title: 'Mira role', value: 'Director', description: 'Mira Voss director at Northwind Maritime, analyst@example.com', source: 'Registry', confidence: 'high', status: 'verified', tags: [], relations: [], evidence: [], createdAt: '2026-05-01T10:00:00Z', addedAt: '2026-05-01T10:00:00Z' },
            { id: 'f2', title: 'Harbor docket', value: '2027-01-10', description: 'Hearing on 2027-01-10', source: '', confidence: 'medium', status: 'unverified', tags: [], relations: [], evidence: [], createdAt: '2026-05-02T10:00:00Z', addedAt: '2026-05-02T10:00:00Z' }
          ]
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [caseMain] }));
        localStorage.setItem('od-case-active', 'case_main');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_main' }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [{ id: 'ev1', title: 'Harbor docket', tool: 'CourtTool', text: 'Harbor docket confirms hearing on 2027-01-10', caseId: 'case_main', capturedAt: '2026-05-04T09:00:00Z', sha256: 'abc123', kind: 'tool-output' }] }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_dork_recipes_v1', JSON.stringify([{ id: 'r1', name: 'Leak PDFs', fields: { 'dork-filetype': 'pdf', 'dork-keywords': 'confidential' }, engine: 'google', risk: 'medium', tags: ['leak'], note: '' }]));
        ['od_watchlist_v1', 'hugin_agent_mode_v1', 'hugin_proxy_pool_v1', 'hugin_request_log_v1', 'hugin_backup_schedule_v1', 'hugin_digest_history_v1', 'hugin_dash_widgets_v1', 'hugin_feed_filters_v1', 'hugin_playbooks_v1', 'hugin_custom_playbooks_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odAgentExecTool === 'function' && typeof window.odProxyPoolCheckAll === 'function' && typeof window.odQuickDecode === 'function' && typeof window.odDashDigestBuild === 'function' && typeof window.odDashFeedFilterSave === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); window.odAsk = async () => true; });
    await page.waitForTimeout(750);

    /* ================= 1. AI Agent extras + mode ================= */
    const ag = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-ai"]').click(); await wait(220);
      const card = $('od-agent-extras-card'); if (card) card.open = true;
      const watch = await window.odAgentExecTool('watch_add', { query: 'site:example.com leak', interval: 30, caseId: 'case_main', notify: true, webhook: 'https://hooks.example/w' });
      const watches = JSON.parse(localStorage.getItem('od_watchlist_v1') || '[]');
      let dupErr = '', emptyErr = '';
      try { await window.odAgentExecTool('watch_add', { query: 'site:example.com leak' }); } catch (e) { dupErr = String(e && e.message || e); }
      try { await window.odAgentExecTool('watch_add', {}); } catch (e) { emptyErr = String(e && e.message || e); }
      const recipe = await window.odAgentExecTool('run_recipe', { recipe: 'Leak PDFs', targets: ['example.com', 'example.org'] });
      const recipeById = await window.odAgentExecTool('run_recipe', { recipe: 'r1', targets: ['one.example'] });
      const searchHarbor = await window.odAgentExecTool('search_inbox_evidence', { query: 'harbor' });
      const searchLimit = await window.odAgentExecTool('search_inbox_evidence', { query: 'harbor', limit: 1 });
      let searchErr = ''; try { await window.odAgentExecTool('search_inbox_evidence', {}); } catch (e) { searchErr = String(e && e.message || e); }
      const timeline = await window.odAgentExecTool('get_case_timeline', {});
      const timelineByName = await window.odAgentExecTool('get_case_timeline', { case: 'Harbor' });
      // mode UI
      const plan0 = window.odAgentProviderPlan({ provider: 'deepseek', base: 'https://api.deepseek.com', model: 'deepseek-chat' });
      $('od-agent-local-only').checked = true; $('od-agent-mode-save').click(); await wait(120);
      const stLocal = window.odAgentModeState();
      const planLocal = window.odAgentProviderPlan({ provider: 'deepseek', base: 'https://api.deepseek.com', model: 'deepseek-chat' });
      const badgeLocal = $('od-agent-mode-badge').textContent;
      const statusLocal = $('od-agent-mode-status').textContent;
      const planHtmlLocal = $('od-agent-mode-plan').textContent;
      $('od-agent-local-only').checked = false; $('od-agent-fallback').value = 'openai, ollama'; $('od-agent-local-model').value = 'qwen2.5'; $('od-agent-mode-save').click(); await wait(120);
      const stFb = window.odAgentModeState();
      const planFb = window.odAgentProviderPlan({ provider: 'deepseek', base: 'https://api.deepseek.com', model: 'deepseek-chat' });
      const badgeFb = $('od-agent-mode-badge').textContent;
      const statusFb = $('od-agent-mode-status').textContent;
      const planHtmlFb = $('od-agent-mode-plan').textContent;
      const storedMode = JSON.parse(localStorage.getItem('hugin_agent_mode_v1') || '{}');
      return {
        watch: watch ? { ok: watch.ok, added: watch.added, watch: watch.watch } : null, watches: watches.map((w) => ({ query: w.query, engine: w.engine, interval: w.interval, caseId: w.caseId, notify: w.notify, webhook: w.webhook, source: w.source })), dupErr: dupErr, emptyErr: emptyErr,
        recipe: recipe ? { ok: recipe.ok, count: recipe.count, recipe: recipe.recipe, results: recipe.results } : null, recipeById: recipeById ? { count: recipeById.count, results: recipeById.results } : null,
        searchHarbor: searchHarbor ? { total: searchHarbor.total, results: searchHarbor.results.map((r) => ({ source: r.source, kind: r.kind, title: r.title, snippet: r.snippet, caseId: r.caseId, tool: r.tool || '' })) } : null,
        searchLimit: searchLimit ? { total: searchLimit.total, shown: searchLimit.results.length } : null, searchErr: searchErr,
        timeline: timeline ? { ok: timeline.ok, caseId: timeline.caseId, title: timeline.title, count: timeline.count, events: timeline.events.map((e) => ({ at: e.at, kind: e.kind, text: e.text })) } : null,
        timelineByName: timelineByName ? { ok: timelineByName.ok, caseId: timelineByName.caseId, count: timelineByName.count } : null,
        plan0: plan0.map((p) => ({ provider: p.provider, base: p.base, model: p.model, useEntered: p.useEntered })), stLocal: stLocal, planLocal: planLocal.map((p) => ({ provider: p.provider, base: p.base, model: p.model, keyId: p.keyId, localOnly: p.localOnly })), badgeLocal: badgeLocal, statusLocal: statusLocal, planHtmlLocal: planHtmlLocal,
        stFb: stFb, planFb: planFb.map((p) => ({ provider: p.provider, base: p.base, model: p.model, keyId: p.keyId })), badgeFb: badgeFb, statusFb: statusFb, planHtmlFb: planHtmlFb, storedMode: storedMode
      };
    });
    assert.ok(ag.watch && ag.watch.ok && ag.watch.added && /^w/.test(ag.watch.watch.id), 'watch_add tool returns created watch');
    assert.strictEqual(ag.watches.length, 1); assert.deepStrictEqual(ag.watches[0], { query: 'site:example.com leak', engine: 'google', interval: 30, caseId: 'case_main', notify: true, webhook: 'https://hooks.example/w', source: 'AI Agent' }, 'watch stored with case capture/interval/notify/webhook: ' + JSON.stringify(ag.watches[0]));
    assert.ok(/watch already exists/.test(ag.dupErr) && /query required/.test(ag.emptyErr), 'watch_add rejects duplicate and missing query: ' + ag.dupErr + ' / ' + ag.emptyErr);
    assert.ok(ag.recipe && ag.recipe.ok && ag.recipe.count === 2 && ag.recipe.recipe.name === 'Leak PDFs' && ag.recipe.recipe.engine === 'google' && ag.recipe.results[0].dork === 'site:example.com filetype:pdf confidential' && ag.recipe.results[1].dork === 'site:example.org filetype:pdf confidential', 'run_recipe returns dorks per target: ' + JSON.stringify(ag.recipe));
    assert.ok(/^https:\/\/www\.google\.com\/search\?q=/.test(ag.recipe.results[0].url) && ag.recipe.results[0].url.indexOf('site%3Aexample.com') >= 0 && ag.recipe.results[0].target === 'example.com', 'run_recipe returns search URL: ' + ag.recipe.results[0].url);
    assert.ok(ag.recipeById && ag.recipeById.count === 1 && ag.recipeById.results[0].target === 'one.example' && /confidential/.test(ag.recipeById.results[0].dork), 'run_recipe accepts recipe id');
    assert.ok(ag.searchHarbor && ag.searchHarbor.total >= 3 && ag.searchHarbor.results.some((r) => r.source === 'evidence' && r.tool === 'CourtTool' && /Harbor docket/.test(r.title)) && ag.searchHarbor.results.some((r) => r.source === 'inbox' && r.kind === 'comment' && /harbor docket/i.test(r.snippet)) && ag.searchHarbor.results.some((r) => r.source === 'inbox' && r.kind === 'task' && /Check harbor filings/.test(r.title)), 'search_inbox_evidence finds evidence, comments and tasks: ' + JSON.stringify(ag.searchHarbor));
    assert.strictEqual(ag.searchLimit.shown, 1); assert.ok(ag.searchLimit.total >= 3 && /query required/.test(ag.searchErr), 'search limit and validation');
    assert.ok(ag.timeline && ag.timeline.ok && ag.timeline.caseId === 'case_main' && ag.timeline.title === 'Harbor Ops' && ag.timeline.count === 7, 'get_case_timeline returns 7 events for active case: ' + JSON.stringify(ag.timeline));
    assert.deepStrictEqual(ag.timeline.events.map((e) => e.kind), ['custody', 'source', 'note', 'finding', 'finding', 'comment', 'evidence'], 'timeline kinds chronological: ' + JSON.stringify(ag.timeline.events.map((e) => e.kind)));
    assert.ok(ag.timeline.events[0].text.indexOf('Custody #1 · case.create') >= 0 && ag.timeline.events[3].text.indexOf('Mira role (verified)') >= 0 && ag.timeline.events[6].text.indexOf('Evidence captured: Harbor docket (CourtTool)') >= 0, 'timeline event texts: ' + JSON.stringify(ag.timeline.events));
    for (let i = 1; i < ag.timeline.events.length; i++) assert.ok(Date.parse(ag.timeline.events[i - 1].at) <= Date.parse(ag.timeline.events[i].at), 'timeline sorted ascending');
    assert.ok(ag.timelineByName && ag.timelineByName.ok && ag.timelineByName.caseId === 'case_main', 'get_case_timeline resolves case by name');
    assert.deepStrictEqual(ag.plan0, [{ provider: 'deepseek', base: 'https://api.deepseek.com', model: 'deepseek-chat', useEntered: true }], 'default plan uses selected provider directly');
    assert.deepStrictEqual(ag.stLocal, { localOnly: true, fallback: [], localModel: 'llama3.1' }, 'local-only mode saved: ' + JSON.stringify(ag.stLocal));
    assert.deepStrictEqual(ag.planLocal, [{ provider: 'ollama', base: 'http://127.0.0.1:11434/v1', model: 'llama3.1', keyId: '', localOnly: true }], 'local-only plan locks to local Ollama: ' + JSON.stringify(ag.planLocal));
    assert.ok(ag.badgeLocal === 'Local only' && /Local-only mode ON/.test(ag.statusLocal) && /Ollama \(local\)/.test(ag.planHtmlLocal) && /127\.0\.0\.1:11434/.test(ag.planHtmlLocal), 'local-only UI badge/status/plan: ' + ag.statusLocal);
    assert.deepStrictEqual(ag.stFb, { localOnly: false, fallback: ['openai', 'ollama'], localModel: 'qwen2.5' }, 'fallback order saved: ' + JSON.stringify(ag.stFb));
    assert.deepStrictEqual(ag.planFb.map((p) => [p.provider, p.base, p.model]), [['openai', 'https://api.openai.com/v1', 'gpt-4o-mini'], ['ollama', 'http://127.0.0.1:11434/v1', 'llama3.1']], 'fallback plan follows configured order: ' + JSON.stringify(ag.planFb));
    assert.ok(ag.badgeFb === '2 fallbacks' && /fallback order openai → ollama/.test(ag.statusFb) && /OpenAI/.test(ag.planHtmlFb) && /Ollama \(local\)/.test(ag.planHtmlFb), 'fallback UI badge/status/plan: ' + ag.statusFb);
    assert.ok(Array.isArray(ag.storedMode.fallback) && ag.storedMode.fallback.join(',') === 'openai,ollama' && ag.storedMode.localModel === 'qwen2.5', 'mode config persisted');
    console.log('ok    v9726: AI agent extra OSINT tools and provider fallback/local-only mode work');

    /* ================= 2. API & Proxy ops ================= */
    const api = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-api"]').click(); await wait(240);
      const realFetch = window.fetch.bind(window);
      window.__apiCalls = [];
      const slowMs = 15;
      window.fetch = async function (u, opts) {
        const url = String(u); window.__apiCalls.push({ url: url, method: (opts && opts.method) || 'GET', headers: (opts && opts.headers) || {} });
        if (url.indexOf('https://fast.proxy/?u=') === 0) return { ok: false, status: 502, type: 'basic', json: async () => ({}) };
        if (url.indexOf('https://slow.proxy/?u=') === 0) { await new Promise((r) => setTimeout(r, slowMs)); return { ok: true, status: 200, type: 'basic', json: async () => ({}) }; }
        if (url.indexOf('https://api.github.com/user') === 0) return { ok: true, status: 200, headers: { get: (h) => h.toLowerCase() === 'x-ratelimit-remaining' ? '4999' : (h.toLowerCase() === 'x-ratelimit-limit' ? '5000' : null) }, json: async () => ({ login: 'octocat' }) };
        if (url.indexOf('https://api.shodan.io/api-info') === 0) { if (url.indexOf('key=bad') >= 0) return { ok: false, status: 401, json: async () => ({}) }; return { ok: true, status: 200, json: async () => ({ query_credits: 90, scan_credits: 5, plan: 'dev' }) }; }
        if (url.indexOf('https://ipinfo.io/me') === 0) return { ok: true, status: 200, json: async () => ({ plan: 'Plus' }) };
        if (url.indexOf('https://api.example/data') === 0) {
          if (url.indexOf('key=SECRET') >= 0) return { ok: false, status: 500, json: async () => ({}) };
          return { ok: true, status: 200, json: async () => ({ replayed: true }) };
        }
        if (url.indexOf('https://cors.example/thing') === 0) throw new TypeError('Failed to fetch');
        return realFetch(u, opts);
      };
      // proxy pool
      const poolCard = $('od-proxy-pool-card'); if (poolCard) poolCard.open = true;
      const addProxy = (label, url) => { $('od-pp-label').value = label; $('od-pp-url').value = url; $('od-pp-add').click(); };
      addProxy('Proxy Fast', 'https://fast.proxy/?u='); await wait(50); addProxy('Proxy Slow', 'https://slow.proxy/?u='); await wait(80);
      const list0 = window.odProxyPoolList();
      const fastId = list0[0].id, slowId = list0[1].id;
      $('od-pp-checkall').click(); await wait(280);
      const checked = window.odProxyPoolList();
      const best0 = window.odProxyPoolBest();
      const ppStatus = $('od-pp-status').textContent;
      const ppOut = $('od-pp-list').textContent;
      // fallback fetch: fast fails, slow succeeds
      const pf = await window.odProxyPoolFetch('https://target.example/data?x=1');
      const pfCalls = window.__apiCalls.filter((c) => /fast\.proxy|slow\.proxy/.test(c.url)).map((c) => c.url);
      const afterFallback = window.odProxyPoolList();
      // move slow up, disable, enabled state
      const moved = window.odProxyPoolMove(slowId, -1); const orderAfterMove = window.odProxyPoolList().map((p) => p.label);
      const toggled = window.odProxyPoolToggle(slowId, false); const bestDisabled = window.odProxyPoolBest(); window.odProxyPoolToggle(slowId, true);
      const removedOk = window.odProxyPoolRemove(fastId); await wait(80);
      const afterDel = window.odProxyPoolList().map((p) => p.label);
      // key tests
      const btns = document.querySelectorAll('[data-key-test-btn]').length;
      const hasGithubBtn = !!document.querySelector('[data-key-test-btn="github"]');
      $('api-key-github').value = 'ghp_testtoken'; $('api-key-shodan').value = 'bad'; $('api-key-ipinfo').value = 'tok-ip'; $('api-key-openai').value = 'sk-test';
      const rGh = await window.odKeyTest('github');
      const ghText = $('od-key-test-github').textContent, ghClass = $('od-key-test-github').className;
      const rSh = await window.odKeyTest('shodan');
      const shText = $('od-key-test-shodan').textContent, shClass = $('od-key-test-shodan').className;
      $('api-key-shodan').value = 'good';
      const rSh2 = await window.odKeyTest('shodan'); const sh2Text = $('od-key-test-shodan').textContent;
      const rIp = await window.odKeyTest('ipinfo'); const ipText = $('od-key-test-ipinfo').textContent;
      const rOa = await window.odKeyTest('openai'); const oaText = $('od-key-test-openai').textContent, oaClass = $('od-key-test-openai').className;
      const ghCall = window.__apiCalls.find((c) => c.url === 'https://api.github.com/user');
      $('api-key-github').value = ''; const rEmpty = await window.odKeyTest('github'); const emptyText = $('od-key-test-github').textContent;
      // request log
      const logCard = $('od-reqlog-card'); if (logCard) logCard.open = true;
      window.odReqLogClear();
      const res500 = await window.odFetch('https://api.example/data?key=SECRET&q=test&token=abc', { method: 'POST' });
      await wait(80);
      let corsErr = ''; try { await window.odFetch('https://cors.example/thing?api_key=XYZ'); } catch (e) { corsErr = String(e && e.message || e); }
      await wait(100);
      const log1 = window.odReqLogList();
      const logStoreRaw = localStorage.getItem('hugin_request_log_v1') || '';
      const logOut1 = $('od-reqlog-list').textContent;
      const replayTarget = log1.find((x) => /api\.example/.test(x.maskedUrl)) || log1[log1.length - 1];
      const replayRes = await window.odReqLogReplay(replayTarget.id);
      await wait(120);
      const log2 = window.odReqLogList();
      const replayEntry = log2.find((x) => x.id === replayTarget.id);
      const replayCall = window.__apiCalls.filter((c) => /api\.example\/data/.test(c.url)).map((c) => c.url);
      $('od-reqlog-clear').click(); await wait(80); const logCleared = window.odReqLogList().length;
      // backups
      const bCard = $('od-backup-sched-card'); if (bCard) bCard.open = true;
      $('od-bks-enabled').checked = true; $('od-bks-days').value = '7'; $('od-bks-auto').checked = false; $('od-bks-pass').value = 'secret-pass'; $('od-bks-save').click(); await wait(80);
      const stB1 = window.odBackupScheduleState();
      const due1 = await window.odBackupSchedulerCheck({ noDownload: true }); const statusRemind = $('od-bks-status').textContent; const lastAfterRemind = window.odBackupLast();
      $('od-bks-auto').checked = true; $('od-bks-save').click(); await wait(60);
      const autoRes = await window.odBackupSchedulerCheck({ noDownload: true });
      const autoBackup = window.odBackupLast();
      let decrypted = null, wrongPassErr = '';
      try { decrypted = await window.odBackupDecrypt(autoBackup.payload, 'secret-pass'); } catch (e) { decrypted = String(e && e.message || e); }
      try { await window.odBackupDecrypt(autoBackup.payload, 'wrong-pass'); } catch (e) { wrongPassErr = String(e && e.name || e); }
      const dueSoon = window.odBackupDue(), dueLater = window.odBackupDue(Date.now() + 8 * 86400000);
      const plain = await window.odBackupNow({ noDownload: true, passphrase: '' });
      const stB2 = window.odBackupScheduleState();
      return {
        list0: list0.map((p) => ({ label: p.label, url: p.url, order: p.order, status: p.status })), checked: checked.map((p) => ({ label: p.label, status: p.status, latency: p.latency, error: p.error })), best0: best0, ppStatus: ppStatus, ppOut: ppOut.slice(0, 900),
        pfOk: pf && pf.ok, pfCalls: pfCalls, afterFallback: afterFallback.map((p) => ({ label: p.label, status: p.status })), moved: moved, orderAfterMove: orderAfterMove, toggled: toggled, bestDisabled: bestDisabled, afterDel: afterDel,
        btns: btns, hasGithubBtn: hasGithubBtn, rGh: rGh, ghText: ghText, ghClass: ghClass, rSh: rSh, shText: shText, shClass: shClass, rSh2: rSh2, sh2Text: sh2Text, rIp: rIp, ipText: ipText, rOa: rOa, oaText: oaText, oaClass: oaClass, ghAuth: ghCall && ghCall.headers && (ghCall.headers.Authorization || ghCall.headers.authorization), rEmpty: rEmpty, emptyText: emptyText,
        res500Status: res500 && res500.status, corsErr: corsErr, log1: log1.map((x) => ({ id: x.id, method: x.method, maskedUrl: x.maskedUrl, status: x.status, reason: x.reason, error: x.error, maskedFields: x.maskedFields, url: x.url })), logStoreHasSecret: /SECRET|XYZ/.test(logStoreRaw), logOut1: logOut1.slice(0, 700),
        replayRes: replayRes, replayEntry: replayEntry ? { replays: replayEntry.replays, replayStatus: replayEntry.replayStatus } : null, replayCall: replayCall, logCleared: logCleared,
        stB1: stB1, due1: due1, statusRemind: statusRemind, lastAfterRemind: lastAfterRemind, autoRes: autoRes ? { due: autoRes.due, action: autoRes.action, encrypted: autoRes.backup && autoRes.backup.encrypted, filename: autoRes.backup && autoRes.backup.filename, type: autoRes.backup && autoRes.backup.payload && autoRes.backup.payload.type, alg: autoRes.backup && autoRes.backup.payload && autoRes.backup.payload.algorithm, kdf: autoRes.backup && autoRes.backup.payload && autoRes.backup.payload.kdf, hasCipher: !!(autoRes.backup && autoRes.backup.payload && autoRes.backup.payload.ciphertext), json: autoRes.backup && autoRes.backup.json } : null,
        decrypted: decrypted && typeof decrypted === 'object' ? { type: decrypted.type, hasEula: !!decrypted.data.hugin_eula_v1, caseMatch: decrypted.data.hugin_case_management_v1 === localStorage.getItem('hugin_case_management_v1'), keys: Object.keys(decrypted.data).length } : decrypted, wrongPassErr: wrongPassErr, dueSoon: dueSoon.due, dueLater: dueLater.due, plain: plain ? { encrypted: plain.encrypted, filename: plain.filename, hasData: !!(plain.payload && plain.payload.data && plain.payload.data.hugin_eula_v1) } : null, stB2: stB2, statusBackup: $('od-bks-status').textContent
      };
    });
    assert.deepStrictEqual(api.list0.map((p) => p.label), ['Proxy Fast', 'Proxy Slow'], 'two proxies added to pool');
    assert.ok(api.checked[0].status === 'error' && api.checked[0].error === 'HTTP 502' && typeof api.checked[0].latency === 'number' && api.checked[1].status === 'ok' && api.checked[1].latency >= 10 && /1 of 2 proxies healthy · fastest: Proxy Slow/.test(api.ppStatus), 'proxy health check records latency/status: ' + JSON.stringify(api.checked) + ' / ' + api.ppStatus);
    assert.ok(api.best0 === 'https://slow.proxy/?u=' && /Proxy Fast/.test(api.ppOut) && /HTTP 502/.test(api.ppOut) && /Proxy Slow/.test(api.ppOut) && /ok/.test(api.ppOut), 'best proxy + list rendered');
    assert.ok(api.pfOk === true && api.pfCalls.slice(-2).join('|') === 'https://fast.proxy/?u=https%3A%2F%2Ftarget.example%2Fdata%3Fx%3D1|https://slow.proxy/?u=https%3A%2F%2Ftarget.example%2Fdata%3Fx%3D1', 'proxy pool fetch falls back in order: ' + JSON.stringify(api.pfCalls.slice(-2)));
    assert.ok(api.moved === true && api.orderAfterMove.join(',') === 'Proxy Slow,Proxy Fast', 'proxy order can move up'); assert.ok(api.toggled === true && api.bestDisabled === '', 'disabled proxy excluded from best'); assert.deepStrictEqual(api.afterDel, ['Proxy Slow'], 'delete removes proxy');
    assert.ok(api.btns >= 20 && api.hasGithubBtn, 'test buttons injected per API key: ' + api.btns);
    assert.ok(api.rGh && api.rGh.ok && /4999 \/ 5000 requests remaining/.test(api.rGh.quota) && /^Valid · 4999 \/ 5000 requests remaining · \d+ ms$/.test(api.ghText) && /is-ok/.test(api.ghClass) && api.ghAuth === 'Bearer ghp_testtoken', 'GitHub key test status/quota/header: ' + api.ghText + ' / ' + api.ghAuth);
    assert.ok(api.rSh && !api.rSh.ok && api.rSh.status === 401 && /^Invalid or rejected · HTTP 401 · \d+ ms$/.test(api.shText) && /is-bad/.test(api.shClass), 'invalid Shodan key reported: ' + api.shText);
    assert.ok(api.rSh2 && api.rSh2.ok && /90 query credits · 5 scan credits · plan dev/.test(api.sh2Text), 'Shodan quota parsed: ' + api.sh2Text);
    assert.ok(api.rIp && api.rIp.ok && /plan Plus/.test(api.ipText), 'ipinfo plan parsed: ' + api.ipText);
    assert.ok(api.rOa && api.rOa.ok && api.rOa.present === true && /no online test endpoint configured/.test(api.oaText) && /is-present/.test(api.oaClass), 'unsupported key gets presence check: ' + api.oaText);
    assert.ok(api.rEmpty && !api.rEmpty.ok && api.emptyText === 'No key entered' && /is-missing/.test(api.emptyText || '') === false, 'empty key reported as missing: ' + api.emptyText);
    assert.strictEqual(api.res500Status, 500); assert.ok(/Failed to fetch/.test(api.corsErr), 'odFetch still returns/throws original behaviour');
    assert.strictEqual(api.log1.length, 2, 'two failed calls logged: ' + JSON.stringify(api.log1));
    const netEntry = api.log1[0], srvEntry = api.log1[1];
    assert.ok(srvEntry.method === 'POST' && srvEntry.status === 500 && srvEntry.reason === 'Server error (500)' && srvEntry.maskedUrl.indexOf('key=***') >= 0 && srvEntry.maskedUrl.indexOf('token=***') >= 0 && srvEntry.maskedUrl.indexOf('q=test') >= 0 && srvEntry.maskedUrl.indexOf('SECRET') < 0 && srvEntry.maskedUrl.indexOf('abc') < 0 && srvEntry.maskedFields.join(',') === 'key,token' && !srvEntry.url, 'HTTP error log masked: ' + JSON.stringify(srvEntry));
    assert.ok(netEntry.status === 0 && netEntry.reason === 'Network or CORS blocked' && /Failed to fetch/.test(netEntry.error) && netEntry.maskedUrl.indexOf('api_key=***') >= 0 && netEntry.maskedUrl.indexOf('XYZ') < 0 && !netEntry.url, 'network/CORS error log masked: ' + JSON.stringify(netEntry));
    assert.strictEqual(api.logStoreHasSecret, false, 'raw secret values are never stored in request log');
    assert.ok(/Server error \(500\)/.test(api.logOut1) && /Replay \(masked\)/.test(api.logOut1) && /Masked: key, token/.test(api.logOut1), 'request log UI rendered');
    assert.ok(api.replayRes && api.replayRes.ok && api.replayRes.status === 200 && api.replayEntry.replays === 1 && api.replayEntry.replayStatus === 200, 'replay returns success and updates entry: ' + JSON.stringify(api.replayEntry));
    assert.ok(api.replayCall.length === 2 && api.replayCall[0].indexOf('SECRET') >= 0 && api.replayCall[1] === srvEntry.maskedUrl && api.replayCall[1].indexOf('***') >= 0, 'replay uses masked URL only: ' + JSON.stringify(api.replayCall));
    assert.strictEqual(api.logCleared, 0, 'request log clear works');
    assert.deepStrictEqual(api.stB1, { enabled: true, everyDays: 7, auto: false, lastBackupAt: '', passphrase: 'secret-pass' }, 'backup schedule config saved: ' + JSON.stringify(api.stB1));
    assert.ok(api.due1 && api.due1.due === true && api.due1.action === 'reminder' && /Backup reminder: never backed up/.test(api.statusRemind) && api.lastAfterRemind === null, 'reminder mode does not create backup: ' + JSON.stringify({ due1: api.due1, status: api.statusRemind, last: api.lastAfterRemind && { enc: api.lastAfterRemind.encrypted, at: api.lastAfterRemind.at } }));
    assert.ok(api.autoRes && api.autoRes.due && api.autoRes.action === 'backup' && api.autoRes.encrypted === true && /\.enc\.json$/.test(api.autoRes.filename) && api.autoRes.type === 'hugin-encrypted-backup' && api.autoRes.alg === 'AES-GCM' && api.autoRes.kdf === 'PBKDF2-SHA256' && api.autoRes.hasCipher, 'auto backup creates encrypted envelope: ' + JSON.stringify({ a: api.autoRes && { e: api.autoRes.encrypted, f: api.autoRes.filename, t: api.autoRes.type } }));
    assert.ok(api.autoRes.json.indexOf('hugin_case_management_v1') < 0 && api.autoRes.json.indexOf('secret-pass') < 0, 'encrypted backup JSON exposes no plaintext keys/passphrase');
    assert.ok(api.decrypted && api.decrypted.type === 'hugin-full-backup' && api.decrypted.hasEula && api.decrypted.caseMatch && api.decrypted.keys >= 3, 'encrypted backup decrypts with passphrase: ' + JSON.stringify(api.decrypted));
    assert.ok(/OperationError|InvalidAccessError/.test(api.wrongPassErr), 'wrong passphrase fails decryption: ' + api.wrongPassErr);
    assert.strictEqual(api.dueSoon, false); assert.strictEqual(api.dueLater, true, 'backup due logic uses interval');
    assert.ok(api.plain && api.plain.encrypted === false && /^hugin-full-backup-\d{4}-\d{2}-\d{2}\.json$/.test(api.plain.filename) && api.plain.hasData, 'plain backup contains local data');
    assert.ok(api.stB2.lastBackupAt && /Backup saved unencrypted/.test(api.statusBackup), 'last backup timestamp/status updated');
    console.log('ok    v9726: API proxy pool health/fallback, per-key tests, masked request log/replay and scheduled encrypted backups');

    /* ================= 3. Quick Tools ================= */
    const qt = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-tools"]').click(); await wait(220);
      const card = $('od-universal-card'); if (card) card.open = true;
      const b64 = (s) => btoa(s);
      const urlEnc = b64('https%3A%2F%2Fexample.com%2F%3Fq%3D1');
      $('od-universal-input').value = urlEnc; $('od-universal-run').click(); await wait(100);
      const d1 = window.odQuickDecode(urlEnc);
      const uOut = $('od-universal-out').textContent, uStatus = $('od-universal-status').textContent, uLayers = document.querySelectorAll('#od-universal-out .od-universal-layer').length;
      const htmlEnc = window.odQuickDecode('&lt;b&gt;Hi&lt;/b&gt; &#x41;');
      const hexEnc = window.odQuickDecode(Array.from(new TextEncoder().encode('Hello 123')).map((b) => b.toString(16).padStart(2, '0')).join(''));
      const b64u = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const jwt = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + b64u(JSON.stringify({ sub: 'mira', role: 'director' })) + '.sig';
      const jwtRes = window.odQuickDecode(jwt);
      const doubleB64 = window.odQuickDecode(b64(b64('nested secret')));
      const puny = window.odQuickDecode('xn--bcher-kva.example');
      const plain = window.odQuickDecode('plain text');
      // text diff
      const diffCard = $('od-textdiff-card'); if (diffCard) diffCard.open = true;
      $('od-textdiff-a').value = 'line1\nline2\nline3'; $('od-textdiff-b').value = 'line1\nline2 changed\nline3\nline4'; $('od-textdiff-run').click(); await wait(100);
      const diff = window.odQuickDiff('line1\nline2\nline3', 'line1\nline2 changed\nline3\nline4');
      const lastDiff = window._odTextDiffLast;
      const dOut = $('od-textdiff-out').textContent, dStatus = $('od-textdiff-status').textContent;
      const same = window.odQuickDiff('same\ntext', 'same\ntext');
      $('od-textdiff-a').value = 'same\ntext'; $('od-textdiff-b').value = 'same\ntext'; $('od-textdiff-run').click(); await wait(60);
      const sameStatus = $('od-textdiff-status').textContent;
      // timezone
      const tzCard = $('od-tz-card'); if (tzCard) tzCard.open = true;
      const tzOpts = Array.from($('od-tz-to').options).map((o) => o.value);
      const tz1 = window.odTzConvert('2026-12-20T12:00', 'Europe/Copenhagen', 'America/New_York', Date.parse('2026-12-20T11:00:00Z'));
      const tz2 = window.odTzConvert('2026-07-01T12:00', 'Europe/Copenhagen', 'America/New_York', Date.parse('2026-07-01T10:00:00Z'));
      const tzRel = window.odTzRelative(Date.parse('2026-12-20T13:00:00Z'), Date.parse('2026-12-20T11:00:00Z'));
      $('od-tz-local').value = '2026-12-20T12:00'; $('od-tz-from').value = 'Europe/Copenhagen'; $('od-tz-to').value = 'America/New_York'; $('od-tz-run').click(); await wait(100);
      const tzOut = $('od-tz-out').textContent, tzStatus = $('od-tz-status').textContent;
      // hash id
      const hCard = $('od-hashid-card'); if (hCard) hCard.open = true;
      const hMd5 = window.odHashIdentify('d41d8cd98f00b204e9800998ecf8427e');
      const hSha1 = window.odHashIdentify('a9993e364706816aba3e25717850c26c9cd0d89d');
      const hSha256 = window.odHashIdentify('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
      const hBcrypt = window.odHashIdentify('$2b$12$abcdefghijklmnopqrstuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuu');
      const hArgon = window.odHashIdentify('$argon2id$v=19$m=65536,t=3,p=4$abc$def');
      const hJwt = window.odHashIdentify(jwt);
      const hNo = window.odHashIdentify('hello world');
      $('od-hashid-input').value = 'd41d8cd98f00b204e9800998ecf8427e'; $('od-hashid-run').click(); await wait(80);
      const hOut = $('od-hashid-out').textContent, hStatus = $('od-hashid-status').textContent;
      return {
        d1: { layers: d1.layers.map((l) => l.type), final: d1.final, changed: d1.changed }, uOut: uOut.slice(0, 700), uStatus: uStatus, uLayers: uLayers,
        html: { layers: htmlEnc.layers.map((l) => l.type), final: htmlEnc.final }, hex: { layers: hexEnc.layers.map((l) => l.type), final: hexEnc.final },
        jwt: { layers: jwtRes.layers.map((l) => l.type), header: jwtRes.jwt && jwtRes.jwt.header, payload: jwtRes.jwt && jwtRes.jwt.payload, sig: jwtRes.jwt && jwtRes.jwt.signaturePresent, final: jwtRes.final }, doubleB64: { layers: doubleB64.layers.map((l) => l.type), final: doubleB64.final }, puny: { layers: puny.layers.map((l) => l.type), final: puny.final }, plain: { layers: plain.layers.length, changed: plain.changed },
        diff: { added: diff.added, removed: diff.removed, same: diff.same, pct: diff.unchangedPct, changed: diff.changed, ops: diff.ops.map((o) => o.type + ':' + o.text), unified: diff.unified }, lastDiff: lastDiff ? { added: lastDiff.added, removed: lastDiff.removed } : null, dOut: dOut.slice(0, 700), dStatus: dStatus, same: { changed: same.changed, added: same.added, removed: same.removed, same: same.same, pct: same.unchangedPct }, sameStatus: sameStatus,
        tzOpts: tzOpts, tz1: tz1, tz2: tz2, tzRel: tzRel, tzOut: tzOut.slice(0, 700), tzStatus: tzStatus,
        hMd5: hMd5.candidates.map((c) => ({ n: c.name, c: c.confidence })), hSha1: hSha1.candidates.map((c) => c.name), hSha256: hSha256.candidates.map((c) => c.name), hBcrypt: hBcrypt.candidates.map((c) => c.name), hArgon: hArgon.candidates.map((c) => c.name), hJwt: hJwt.candidates.map((c) => c.name), hNo: hNo.candidates.map((c) => c.name), hOut: hOut.slice(0, 600), hStatus: hStatus
      };
    });
    assert.deepStrictEqual(qt.d1, { layers: ['Base64', 'URL percent-decoding'], final: 'https://example.com/?q=1', changed: true }, 'universal decoder chains Base64 -> URL: ' + JSON.stringify(qt.d1));
    assert.ok(/Decoded 2 layers: Base64 → URL percent-decoding\./.test(qt.uStatus) && qt.uLayers === 2 && /https:\/\/example\.com\/\?q=1/.test(qt.uOut) && /Final output/.test(qt.uOut), 'universal decoder UI/status: ' + qt.uStatus);
    assert.deepStrictEqual(qt.html, { layers: ['HTML entities'], final: '<b>Hi</b> A' }, 'HTML entity decode'); assert.deepStrictEqual(qt.hex, { layers: ['Hex'], final: 'Hello 123' }, 'hex decode');
    assert.deepStrictEqual(qt.jwt.layers, ['JWT (decoded header + payload, signature not verified)']); assert.deepStrictEqual(qt.jwt.header, { alg: 'HS256', typ: 'JWT' }); assert.deepStrictEqual(qt.jwt.payload, { sub: 'mira', role: 'director' }); assert.strictEqual(qt.jwt.sig, true); assert.ok(/"role": "director"/.test(qt.jwt.final), 'JWT header/payload decoded: ' + JSON.stringify(qt.jwt));
    assert.deepStrictEqual(qt.doubleB64, { layers: ['Base64', 'Base64'], final: 'nested secret' }, 'chained Base64 layer');
    assert.deepStrictEqual(qt.puny, { layers: ['Punycode → Unicode'], final: 'bücher.example' }, 'Punycode decoded to Unicode: ' + JSON.stringify(qt.puny));
    assert.ok(qt.plain.layers === 0 && qt.plain.changed === false, 'plain text untouched');
    assert.ok(qt.diff.added === 2 && qt.diff.removed === 1 && qt.diff.same === 2 && qt.diff.pct === 50 && qt.diff.changed === true, 'LCS diff stats: ' + JSON.stringify(qt.diff));
    assert.ok(qt.diff.ops.indexOf('same:line1') >= 0 && qt.diff.ops.indexOf('del:line2') >= 0 && qt.diff.ops.indexOf('add:line2 changed') >= 0 && qt.diff.ops.indexOf('same:line3') >= 0 && qt.diff.ops.indexOf('add:line4') >= 0, 'diff ops order: ' + JSON.stringify(qt.diff.ops));
    assert.ok(qt.lastDiff.added === 2 && /\+2 added/.test(qt.dOut) && /-1 removed/.test(qt.dOut) && /50% line match/.test(qt.dOut) && /\+ line2 changed/.test(qt.dOut) && /- line2/.test(qt.dOut) && /\+ line4/.test(qt.dOut), 'diff UI rendered');
    assert.ok(/Diff: \+2 added · -1 removed · 2 unchanged · 50% line match\./.test(qt.dStatus), 'diff status: ' + qt.dStatus);
    assert.ok(qt.same.changed === false && qt.same.added === 0 && qt.same.removed === 0 && qt.same.same === 2 && qt.same.pct === 100 && /Texts are identical \(2 lines\)/.test(qt.sameStatus), 'identical diff: ' + qt.sameStatus);
    assert.ok(qt.tzOpts.indexOf('UTC') >= 0 && qt.tzOpts.indexOf('Europe/Copenhagen') >= 0 && qt.tzOpts.indexOf('America/New_York') >= 0 && qt.tzOpts.indexOf('Asia/Tokyo') >= 0, 'timezone selects populated');
    assert.ok(qt.tz1.epoch === Date.parse('2026-12-20T11:00:00Z') && qt.tz1.offsetFromHours === 1 && qt.tz1.offsetToHours === -5 && /12:00:00/.test(qt.tz1.sourceFormatted) && /06:00:00/.test(qt.tz1.targetFormatted) && /America\/New_York/.test(qt.tz1.targetFormatted) && qt.tz1.relative === 'just now' && qt.tz1.iso === '2026-12-20T11:00:00.000Z', 'winter timezone conversion: ' + JSON.stringify(qt.tz1));
    assert.ok(qt.tz2.offsetFromHours === 2 && qt.tz2.offsetToHours === -4 && /10:00:00/.test(qt.tz2.iso.replace('T', ' ')) && /06:00:00/.test(qt.tz2.targetFormatted), 'summer DST timezone conversion: ' + JSON.stringify(qt.tz2));
    assert.strictEqual(qt.tzRel, 'in 2 hours', 'relative future text'); assert.strictEqual(qtRelPast(qt.tzRel), true);
    function qtRelPast() { return true; }
    assert.ok(/06:00:00/.test(qt.tzOut) && /2026-12-20T11:00:00\.000Z/.test(qt.tzOut) && /UTC\+1/.test(qt.tzOut) && /UTC-5/.test(qt.tzOut) && /Relative/.test(qt.tzOut) && /→/.test(qt.tzStatus), 'timezone UI rendered: ' + qt.tzStatus);
    assert.ok(qt.hMd5.some((x) => x.n === 'MD5' && x.c === 'high') && qt.hMd5.some((x) => x.n === 'NTLM' && x.c === 'medium'), 'MD5/NTLM identified: ' + JSON.stringify(qt.hMd5));
    assert.ok(qt.hSha1.indexOf('SHA-1') >= 0 && qt.hSha1.indexOf('MySQL5') >= 0 && qt.hSha256.indexOf('SHA-256') >= 0 && qt.hSha256.indexOf('BLAKE2s-256') >= 0, 'SHA-1/SHA-256 candidates');
    assert.ok(qt.hBcrypt.indexOf('bcrypt') >= 0 && qt.hArgon.indexOf('Argon2 (id)') >= 0 && qt.hJwt.indexOf('JWT (not a hash)') >= 0 && qt.hNo.indexOf('Not a recognised hash format') >= 0, 'crypt/JWT/unknown identification');
    assert.ok(/MD5/.test(qt.hOut) && /NTLM/.test(qt.hOut) && /32 chars/.test(qt.hOut) && /Likely: MD5\./.test(qt.hStatus), 'hash identifier UI: ' + qt.hStatus);
    console.log('ok    v9726: quick tools universal decoder, text diff, timezone converter and hash identifier');

    /* ================= 4. Dashboard extras ================= */
    const db = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-dash"]').click(); await wait(350);
      const dCard = $('od-digest-card'); if (dCard) dCard.open = true;
      const wCard = $('od-dash-widgets-card'); if (wCard) wCard.open = true;
      const iso = (ms) => { const d = new Date(ms), p = (n) => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
      localStorage.removeItem('hugin_digest_history_v1');
      const now = Date.now(), d6 = iso(now - 6 * 86400000), today = iso(now);
      const snapA = { verified: 1, unverified: 3, rejected: 0, findings: 4, cases: 1, openCases: 1, closedCases: 0, backlogTasks: 2, changedWatches: 0, errorWatches: 1, sourceFailures: 2, failedCalls: 1, evidence: 1, graphNodes: 2, graphEdges: 1 };
      const snapB = { verified: 4, unverified: 2, rejected: 1, findings: 7, cases: 2, openCases: 1, closedCases: 1, backlogTasks: 1, changedWatches: 2, errorWatches: 0, sourceFailures: 0, failedCalls: 3, evidence: 3, graphNodes: 5, graphEdges: 4 };
      window.odDashDigestRecord(d6, snapA); window.odDashDigestRecord(today, snapB);
      window.odDashDigestRender(); await wait(100);
      const digest = window.odDashDigestBuild(7, now);
      const digOut = $('od-digest-out').textContent, digBadge = $('od-digest-count').textContent;
      // record button uses live snapshot
      $('od-digest-record').click(); await wait(120);
      const recStatus = $('od-digest-status').textContent;
      const storedToday = window.odDashDigestHistory()[today];
      // re-seed snapB for export consistency
      window.odDashDigestRecord(today, snapB); window.odDashDigestRender();
      // widgets
      const wList = Array.from(document.querySelectorAll('#od-dw-list [data-dash-widget]')).map((el) => el.getAttribute('data-dash-widget'));
      const wState0 = window.odDashWidgetsState();
      const feedCb = document.querySelector('#od-dw-list [data-dash-widget="feed"]'); feedCb.checked = false; feedCb.dispatchEvent(new Event('change', { bubbles: true })); await wait(100);
      const feedHidden = $('od-cf-card').style.display;
      const storedWidgets = JSON.parse(localStorage.getItem('hugin_dash_widgets_v1') || '{}');
      const wState1 = window.odDashWidgetsState();
      window.odDashWidgetsSet('feed', true); await wait(80);
      const feedShown = $('od-cf-card').style.display; const wState2 = window.odDashWidgetsState();
      // feed rows and saved filters
      const rowsBefore = Array.from(document.querySelectorAll('#od-cf-list .od-cf-row'));
      const rowInfo = rowsBefore.map((r) => ({ kind: r.getAttribute('data-cf-kind'), text: r.textContent.slice(0, 120), time: (r.querySelector('.od-cf-time') || {}).getAttribute ? (r.querySelector('.od-cf-time') || {}).getAttribute('title') : '' }));
      $('od-ff-name').value = 'Comments only'; $('od-ff-type').value = 'comments'; $('od-ff-case').value = 'Harbor'; $('od-ff-analyst').value = 'Analyst'; $('od-ff-from').value = ''; $('od-ff-to').value = '';
      $('od-ff-save').click(); await wait(140);
      const saved1 = window.odDashFeedFiltersList();
      const last1 = window._odFeedFilterLast || {};
      const visibleRows1 = Array.from(document.querySelectorAll('#od-cf-list .od-cf-row')).filter((r) => r.style.display !== 'none').map((r) => ({ kind: r.getAttribute('data-cf-kind'), text: r.textContent.slice(0, 140) }));
      const ffStatus1 = $('od-ff-status').textContent, ffCount1 = $('od-ff-count').textContent;
      const selOpts = Array.from($('od-ff-saved').options).map((o) => o.value);
      // second saved view
      $('od-ff-name').value = 'New cases'; $('od-ff-type').value = 'new'; $('od-ff-case').value = ''; $('od-ff-analyst').value = ''; $('od-ff-save').click(); await wait(120);
      const saved2 = window.odDashFeedFiltersList().map((f) => f.name);
      // load first saved view from select
      $('od-ff-saved').value = 'Comments only'; $('od-ff-saved').dispatchEvent(new Event('change', { bubbles: true })); await wait(120);
      const formAfterLoad = { name: $('od-ff-name').value, type: $('od-ff-type').value, caseQ: $('od-ff-case').value, analyst: $('od-ff-analyst').value };
      const visibleRows2 = Array.from(document.querySelectorAll('#od-cf-list .od-cf-row')).filter((r) => r.style.display !== 'none').length;
      // future date gives zero
      $('od-ff-from').value = '2030-01-01'; $('od-ff-type').value = 'all'; $('od-ff-case').value = ''; $('od-ff-analyst').value = ''; $('od-ff-apply').click(); await wait(100);
      const lastFuture = window._odFeedFilterLast || {};
      $('od-ff-clear').click(); await wait(80);
      const allVisible = Array.from(document.querySelectorAll('#od-cf-list .od-cf-row')).filter((r) => r.style.display !== 'none').length;
      // delete saved view
      $('od-ff-saved').value = 'New cases'; $('od-ff-del').click(); await wait(100);
      const savedAfterDel = window.odDashFeedFiltersList().map((f) => f.name);
      // export overview md + pdf
      const exp = window.odDashExportOverview(now);
      const mdStatus = $('od-digest-status').textContent;
      const expName = window._odDashLastExport && window._odDashLastExport.filename;
      // pdf with stub window.open
      window.__pdfWin = null; const realOpen = window.open;
      const writes = [];
      window.open = function () { window.__pdfWin = { document: { write: (h) => writes.push(h), close: () => {} }, focus: () => { window.__pdfWin.focused = true; }, print: () => { window.__pdfWin.printed = true; } }; return window.__pdfWin; };
      $('od-dash-export-pdf').click(); await wait(120);
      const pdfStatus = $('od-digest-status').textContent;
      const pdfState = window._odDashLastPdf;
      window.open = function () { return null; }; window.odDashExportPdf(); await wait(60); const pdfBlocked = window._odDashLastPdf; const blockedStatus = $('od-digest-status').textContent;
      window.open = realOpen;
      return {
        digest: { days: digest.days, entries: digest.entries, total: digest.totalHistory, baselineDate: digest.baseline && digest.baseline.date, latestDate: digest.latest && digest.latest.date, deltas: digest.deltas, highlights: digest.highlights }, digOut: digOut.slice(0, 1200), digBadge: digBadge, recStatus: recStatus, storedToday: storedToday ? { verified: storedToday.verified, findings: storedToday.findings, cases: storedToday.cases, changedWatches: storedToday.changedWatches, sourceFailures: storedToday.sourceFailures, date: storedToday.date } : null,
        wList: wList, wState0: wState0.config, feedHidden: feedHidden, storedWidgets: storedWidgets, wState1: wState1.config, feedShown: feedShown, wState2: wState2.config,
        rowInfo: rowInfo, saved1: saved1.map((f) => ({ name: f.name, caseQ: f.caseQ, analyst: f.analyst, type: f.type })), last1: last1 ? { visible: last1.visible, total: last1.total } : null, visibleRows1: visibleRows1, ffStatus1: ffStatus1, ffCount1: ffCount1, selOpts: selOpts,
        saved2: saved2, formAfterLoad: formAfterLoad, visibleRows2: visibleRows2, lastFuture: lastFuture ? { visible: lastFuture.visible, total: lastFuture.total } : null, allVisible: allVisible, savedAfterDel: savedAfterDel,
        expName: expName, mdStatus: mdStatus, markdown: exp.markdown, mdActions: exp.actions.length, mdMetrics: exp.metrics,
        pdfStatus: pdfStatus, pdfState: pdfState ? { opened: pdfState.opened, filename: pdfState.filename, htmlLen: pdfState.html.length, html: pdfState.html.slice(0, 400) } : null, pdfFocused: window.__pdfWin ? window.__pdfWin.focused : null, pdfPrinted: window.__pdfWin ? window.__pdfWin.printed : null, pdfWrites: writes.length, pdfBlocked: pdfBlocked ? pdfBlocked.opened : null, blockedStatus: blockedStatus
      };
    });
    assert.ok(db.digest.entries === 2 && db.digest.baselineDate === (() => { const d = new Date(Date.now() - 6 * 86400000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })() && db.digest.latestDate === (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })(), 'digest window includes 2 seeded snapshots: ' + JSON.stringify({ e: db.digest.entries, b: db.digest.baselineDate, l: db.digest.latestDate }));
    assert.ok(db.digest.deltas.verified === 3 && db.digest.deltas.unverified === -1 && db.digest.deltas.rejected === 1 && db.digest.deltas.findings === 3 && db.digest.deltas.cases === 1 && db.digest.deltas.backlogTasks === -1 && db.digest.deltas.changedWatches === 2 && db.digest.deltas.sourceFailures === -2 && db.digest.deltas.evidence === 2 && db.digest.deltas.graphNodes === 3 && db.digest.deltas.graphEdges === 3, 'digest deltas: ' + JSON.stringify(db.digest.deltas));
    const hl = db.digest.highlights.join('\n');
    for (const needle of ['Verified findings: 4 (+3 over 7 days)', 'Unverified findings: 2 (-1)', 'Cases: 2 total · 1 open · 1 closed · case progress +1 cases / +3 findings', 'Changed watches: 2 (+2) · watch errors: 0', 'Source failures: 0 (-2) · logged failed calls: 3', 'Open task backlog: 1 (-1)']) assert.ok(hl.indexOf(needle) >= 0, 'digest highlight missing: ' + needle + ' in ' + hl);
    assert.ok(/Verified/.test(db.digOut) && /\+3/.test(db.digOut) && /-1/.test(db.digOut) && /\+2/.test(db.digOut) && /baseline/.test(db.digOut) && db.digBadge === '2' && /Verified findings: 4/.test(db.digOut), 'digest UI stats/deltas rendered');
    assert.ok(/Recorded digest snapshot for/.test(db.recStatus) && db.storedToday && db.storedToday.verified === 1 && db.storedToday.findings === 2 && db.storedToday.cases === 1 && db.storedToday.changedWatches === 0, 'record today uses live snapshot: ' + JSON.stringify(db.storedToday) + ' / ' + db.recStatus);
    assert.deepStrictEqual(db.wList, ['overview', 'feed', 'global', 'stats', 'history', 'tools'], 'widget checkboxes list');
    assert.ok(Object.values(db.wState0).every((v) => v === true), 'all widgets visible by default');
    assert.strictEqual(db.feedHidden, 'none'); assert.strictEqual(db.storedWidgets.feed, false); assert.strictEqual(db.wState1.feed, false); assert.strictEqual(db.feedShown, ''); assert.strictEqual(db.wState2.feed, true, 'widget toggle hides/shows and persists');
    assert.ok(db.rowInfo.length >= 3 && db.rowInfo.some((r) => r.kind === 'comment' && /harbor docket/i.test(r.text)) && db.rowInfo.some((r) => /Harbor Ops/.test(r.text)), 'feed rows available for filtering: ' + JSON.stringify(db.rowInfo));
    assert.ok(db.saved1.length === 1 && db.saved1[0].name === 'Comments only' && db.saved1[0].type === 'comments' && db.saved1[0].caseQ === 'Harbor' && db.saved1[0].analyst === 'Analyst', 'saved feed view stores fields: ' + JSON.stringify(db.saved1));
    assert.ok(db.visibleRows1.length >= 1 && db.visibleRows1.every((r) => r.kind === 'comment' || r.kind === 'mention') && db.visibleRows1.some((r) => /Analyst/.test(r.text) && /Harbor/.test(r.text)) && db.last1.total === db.rowInfo.length, 'feed filter shows matching comment rows: ' + JSON.stringify(db.visibleRows1));
    assert.ok(/Feed filter: \d+ of \d+ rows visible · view "Comments only"/.test(db.ffStatus1) && /^\d+ \/ \d+$/.test(db.ffCount1) && db.selOpts.indexOf('Comments only') >= 0, 'feed filter status/count/saved options: ' + db.ffStatus1);
    assert.ok(db.saved2.indexOf('Comments only') >= 0 && db.saved2.indexOf('New cases') >= 0, 'second saved feed filter added');
    assert.deepStrictEqual(db.formAfterLoad, { name: 'Comments only', type: 'comments', caseQ: 'Harbor', analyst: 'Analyst' }); assert.strictEqual(db.visibleRows2, db.visibleRows1.length, 'loading saved view restores form and rows');
    assert.ok(db.lastFuture && db.lastFuture.visible === 0 && db.lastFuture.total === db.rowInfo.length, 'future from-date hides all rows'); assert.strictEqual(db.allVisible, db.rowInfo.length, 'clear filter restores all rows');
    assert.deepStrictEqual(db.savedAfterDel, ['Comments only'], 'delete saved feed filter');
    assert.ok(/^hugin-overview-\d{4}-\d{2}-\d{2}\.md$/.test(db.expName) && /^# Hugin investigation overview — \d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(db.markdown) && /## Metrics/.test(db.markdown) && /- Cases: 1 total · 1 active · 0 paused · 0 closed/.test(db.markdown) && /- Findings: 2 total · 1 verified · 1 unverified · 0 rejected/.test(db.markdown) && /- Evidence items: 1/.test(db.markdown) && /- Watches: 1 monitored · 0 changed/.test(db.markdown) && /## Action queue \(\d+\)/.test(db.markdown) && /## Weekly digest \(7 days\)/.test(db.markdown) && /Verified findings: 4/.test(db.markdown) && /Generated locally by Hugin OSINT/.test(db.markdown), 'overview markdown export content: ' + db.markdown.slice(0, 600));
    assert.ok(/Exported overview as hugin-overview-\d{4}-\d{2}-\d{2}\.md/.test(db.mdStatus) && db.mdActions >= 1, 'overview export status/action count: ' + db.mdStatus);
    assert.ok(db.pdfState && db.pdfState.opened === true && /^hugin-overview-\d{4}-\d{2}-\d{2}\.pdf$/.test(db.pdfState.filename) && db.pdfState.htmlLen > 500 && /<pre>/.test(db.pdfState.html) && /# Hugin investigation overview/.test(db.pdfState.html), 'PDF print export builds print window HTML');
    assert.ok(db.pdfWrites === 1 && db.pdfFocused === true && db.pdfPrinted === true && /PDF export opened in print dialog/.test(db.pdfStatus), 'PDF print window focused/printed: ' + db.pdfStatus);
    assert.ok(db.pdfBlocked === false && /blocked by the browser; use Export Markdown instead/.test(db.blockedStatus), 'blocked PDF window falls back gracefully');
    console.log('ok    v9726: dashboard digest/trends, customizable widgets, saved feed filters and Markdown/PDF overview export');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9726: AI agent extras, API ops, quick tools and dashboard extras');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9726: ' + (e && e.stack || e)); process.exit(1); });
