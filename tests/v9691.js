/* v9.691: collaboration suite – field merge conflicts + version history,
   E2E encrypted workspace sync + invites + helper workspace, remote presence,
   notifications, task assignees + My tasks, reports/plugins/resources sync,
   comment attachments/edit/delete, activity filters + CSV/JSON export,
   leave/transfer ownership and offline dirty queue + retry. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration suite: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 900) };
    const CK = 'hugin_case_management_v1';
    const rawCases = () => JSON.parse(localStorage.getItem(CK) || '{}').cases || [];
    const activeId = () => (window.huginCaseActive() || {}).id;
    const activeRaw = () => rawCases().find((c) => c.id === activeId()) || null;
    const setSyncUI = (ep, key, pass) => {
      const e = document.getElementById('od-collab-endpoint');
      const k = document.getElementById('od-collab-key');
      const p = document.getElementById('od-collab-passphrase');
      e.value = ep || ''; e.dispatchEvent(new Event('change', { bubbles: true }));
      k.value = key || ''; k.dispatchEvent(new Event('change', { bubbles: true }));
      p.value = pass || ''; p.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const net = {
      remote: null, getStatus: 200, posts: [], requests: [], fail: false,
      presenceEntries: {}, presencePost: null
    };
    const mockFetch = function (url, opts) {
      const u = String(url);
      const method = (opts && opts.method) || 'GET';
      net.requests.push({ url: u, method, headers: opts && opts.headers, body: opts && opts.body });
      if (net.fail) return Promise.reject(new Error('network down'));
      if (u.indexOf('/collab/presence') >= 0) {
        let body = null;
        try { body = JSON.parse((opts && opts.body) || '{}'); } catch (e) {}
        net.presencePost = body;
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, entries: net.presenceEntries }) });
      }
      if (u.indexOf('/collab/workspace') >= 0) {
        if (method === 'GET') {
          if (net.getStatus === 404) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(net.remote || { ok: true, workspaceId: 'ws-mock', cases: [], team: [], tombstones: {}, reports: [], reportTombstones: {}, plugins: [], resources: [] }) });
        }
        if (method === 'POST') {
          const body = JSON.parse((opts && opts.body) || '{}');
          net.posts.push(body);
          net.remote = body.huginEncrypted ? body : Object.assign({}, body, { ok: true });
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true, revision: 1 }) });
        }
      }
      return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
    };
    window.fetch = mockFetch;
    try {
      /* Open panel, add members and create the main case. */
      document.getElementById('od-collab-btn').click();
      await sleep(120);
      const owner = window.odCollabMe();
      const alice = window.odCollabAddMember('Alice', 'editor');
      const bob = window.odCollabAddMember('Bob', 'viewer');
      const carol = window.odCollabAddMember('Carol', 'editor');
      await sleep(80);
      await window.huginCaseNew();
      window.huginCaseField('title', 'Main Case');
      await sleep(120);
      const mainId = activeId();
      step('setup team + case', !!alice && !!bob && !!carol && window.odCollabTeam().length === 4 && !!mainId,
        JSON.stringify({ team: window.odCollabTeam().map((m) => [m.name, m.role]), mainId }));

      /* 1. Field-level merge, conflict list/UI and resolution modes. */
      window.huginCaseField('title', 'Local Title');
      window.huginCaseField('summary', 'mine');
      window.huginCaseField('priority', 'low');
      await sleep(450);
      const localCase = JSON.parse(JSON.stringify(activeRaw()));
      const future = new Date(Date.now() + 8000).toISOString();
      const remoteConflict = JSON.parse(JSON.stringify(localCase));
      remoteConflict.title = 'Remote Title';
      remoteConflict.summary = 'remote';
      remoteConflict.priority = 'high';
      remoteConflict.updatedAt = future;
      remoteConflict.fieldMeta = { title: future, summary: future, priority: future };
      delete remoteConflict.versions;
      net.remote = {
        ok: true, workspaceId: 'ws-conflict', cases: [remoteConflict],
        team: window.odCollabTeam(), tombstones: {}, reports: [], reportTombstones: {}, plugins: [], resources: []
      };
      net.getStatus = 200;
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', '');
      const conflictSync = await window.odCollabSyncNow();
      await sleep(80);
      const cfList = window.odCollabConflicts();
      const wrap = document.getElementById('od-collab-conflicts-wrap');
      const cfBox = document.getElementById('od-collab-conflicts');
      const cfButtons = [...cfBox.querySelectorAll('button')].map((b) => b.textContent);
      const cfText = cfBox.textContent;
      const conflictDetected = conflictSync.ok === true && conflictSync.conflicts === 3 && cfList.length === 3 &&
        wrap.hidden === false && /Mine: mine/.test(cfText) && /Remote: remote/.test(cfText) &&
        cfButtons.filter((x) => x === 'Keep mine').length === 3 &&
        cfButtons.filter((x) => x === 'Keep remote').length === 3 &&
        cfButtons.filter((x) => x === 'Merge values').length === 3 &&
        net.posts.length === 1 && net.posts[0].cases.some((c) => c.id === mainId) &&
        net.requests.some((x) => x.method === 'GET' && x.headers && x.headers.Authorization === 'Bearer tok123');
      // Resolve title via the UI "Keep mine" button.
      const titleRow = [...cfBox.querySelectorAll('.od-collab-conflict')].find((r) => /· title/.test(r.textContent));
      const keepMine = titleRow ? [...titleRow.querySelectorAll('button')].find((b) => /Keep mine/.test(b.textContent)) : null;
      if (keepMine) keepMine.click();
      await sleep(100);
      const sumCf = window.odCollabConflicts().find((c) => c.field === 'summary');
      const prioCf = window.odCollabConflicts().find((c) => c.field === 'priority');
      const sumResolved = sumCf ? window.odCollabResolveConflict(sumCf.id, 'merge') : false;
      const prioResolved = prioCf ? window.odCollabResolveConflict(prioCf.id, 'remote') : false;
      await sleep(80);
      const afterConflicts = activeRaw();
      const conflictResolvedOk = conflictDetected && sumResolved === true && prioResolved === true &&
        afterConflicts.title === 'Local Title' && afterConflicts.summary === 'mine / remote' &&
        afterConflicts.priority === 'high' && window.odCollabConflicts().length === 0 &&
        wrap.hidden === true &&
        window.odCollabEvents().some((e) => /resolved merge conflict/.test(e.text));
      step('field-level merge + conflicts + resolve modes', conflictResolvedOk,
        JSON.stringify({ conflictSync, cfList: cfList.map((c) => c.field), conflictDetected, sumResolved, prioResolved,
          title: afterConflicts && afterConflicts.title, summary: afterConflicts && afterConflicts.summary,
          priority: afterConflicts && afterConflicts.priority, wrapHidden: wrap.hidden }));

      /* 2. Per-case version history + restore. */
      await window.huginCaseNew();
      window.huginCaseField('title', 'History Case');
      await sleep(450);
      window.huginCaseField('summary', 'first summary');
      await sleep(450);
      window.huginCaseField('summary', 'second summary');
      await sleep(450);
      const histId = activeId();
      const versions = window.odCollabVersions(histId);
      const targetVer = versions.find((v) => v.snapshot && v.snapshot.summary === 'first summary');
      const histRows = document.querySelectorAll('#od-collab-history-list .od-collab-history-row').length;
      const histText = document.getElementById('od-collab-history-list').textContent;
      const restored = targetVer ? window.odCollabRestoreVersion(histId, targetVer.id) : false;
      await sleep(100);
      const restoredRaw = rawCases().find((c) => c.id === histId) || {};
      const restoreOk = versions.length >= 2 && !!targetVer && histRows >= 2 && /Restore/.test(histText) &&
        restored === true && restoredRaw.summary === 'first summary' &&
        window.odCollabVersions(histId).some((v) => /restored version/.test(v.action || '')) &&
        window.odCollabEvents().some((e) => /restored an earlier version/.test(e.text));
      step('version history + restore', restoreOk,
        JSON.stringify({ versionCount: versions.length, histRows, histText: histText.slice(0, 160), restored,
          summary: restoredRaw.summary, actions: window.odCollabVersions(histId).map((v) => v.action) }));

      /* 3. Comment attachments + edit + delete. */
      window.huginCaseSetActive(mainId, '');
      await sleep(80);
      const c1 = window.odCollabAddComment('Initial note @Alice', 'case', '', [{ name: 'note.txt', type: 'text/plain', size: 5, dataUrl: 'data:text/plain;base64,aGVsbG8=' }]);
      await sleep(100);
      document.querySelector('#od-collab-tabs [data-collab-tab="comments"]').click();
      await sleep(100);
      await sleep(50);
      const c1raw = (rawCases().find((c) => c.id === mainId).comments || []).find((x) => x.id === (c1 && c1.id));
      const attLink = document.querySelector('#od-collab-comment-list .od-collab-att');
      const hasEditBtn = !!document.querySelector('#od-collab-comment-list [data-comment-edit="' + escAttr(c1 && c1.id) + '"]');
      function escAttr(v) { return String(v == null ? '' : v).replace(/"/g, '&quot;'); }
      const edited = window.odCollabEditComment(mainId, c1 && c1.id, 'Edited note @Bob');
      await sleep(100);
      const c1edited = (rawCases().find((c) => c.id === mainId).comments || []).find((x) => x.id === c1.id);
      const editUi = document.getElementById('od-collab-comment-list').textContent;
      const deleted = window.odCollabDeleteComment(mainId, c1.id);
      await sleep(100);
      const c1gone = !(rawCases().find((c) => c.id === mainId).comments || []).some((x) => x.id === c1.id);
      const commentOk = !!c1 && c1raw && c1raw.attachments && c1raw.attachments.length === 1 &&
        c1raw.attachments[0].name === 'note.txt' && c1raw.attachments[0].dataUrl.indexOf('data:text/plain') === 0 &&
        !!attLink && /note\.txt/.test(attLink.getAttribute('download') || '') && hasEditBtn &&
        edited === true && c1edited && c1edited.text === 'Edited note @Bob' && !!c1edited.editedAt &&
        Array.isArray(c1edited.mentions) && c1edited.mentions.indexOf(bob.id) >= 0 &&
        /Edited note/.test(editUi) && deleted === true && c1gone &&
        window.odCollabEvents().some((e) => /edited a comment/.test(e.text)) &&
        window.odCollabEvents().some((e) => /deleted a comment/.test(e.text));
      step('comment attachments + edit + delete', commentOk,
        JSON.stringify({ c1: c1 && c1.id, c1rawAtt: c1raw && c1raw.attachments, attLink: !!attLink, hasEditBtn,
          edited, editedText: c1edited && c1edited.text, mentions: c1edited && c1edited.mentions, deleted, c1gone }));

      /* 4. Reports + plugins/resources in export/import and sync; report tombstones. */
      let promptAnswer = 'Repeated spam';
      window.odAskPrompt = async function () { return promptAnswer; };
      const rep = await window.odCollabReportMember(bob.id);
      await sleep(80);
      const afterRep = rawCases().find((c) => c.id === mainId);
      const expText = window.odCollabExportJson();
      const expObj = JSON.parse(expText);
      const expReportsOk = !!rep && rep.status === 'open' && Number(rep.updatedAtMs) > 0 &&
        afterRep && afterRep.id === mainId &&
        Array.isArray(expObj.reports) && expObj.reports.some((r) => r.id === rep.id) &&
        expObj.reportTombstones && typeof expObj.reportTombstones === 'object' &&
        Array.isArray(expObj.plugins) && Array.isArray(expObj.resources);
      const delRep = window.odCollabDeleteReport(rep.id);
      await sleep(80);
      const expDeleted = JSON.parse(window.odCollabExportJson());
      const tombOk = delRep === true && expDeleted.reportTombstones && Number(expDeleted.reportTombstones[rep.id]) > 0 &&
        window.odCollabReports().length === 0;
      const isoNow = new Date().toISOString();
      const remoteReport = { id: 'rep_import_1', at: isoNow, updatedAt: isoNow, updatedAtMs: Date.now(), reporterId: owner.id, reporterName: owner.name, targetId: carol.id, targetName: 'Carol', reason: 'Imported report', status: 'open' };
      const impRes = window.odCollabImportJson(JSON.stringify({
        team: window.odCollabTeam(),
        cases: [],
        reports: [remoteReport], reportTombstones: {},
        plugins: [{ id: 'p_shared', type: 'engine', name: 'Shared Engine', description: 'from workspace', url: 'https://shared.example/?q={query}', enabled: true }],
        resources: [{ id: 'preset:Shared Set', type: 'usertab-preset', name: 'Shared Set', updatedAt: isoNow, pins: [{ ref: 'dork-generator', home: 'dork' }] }]
      }));
      await sleep(80);
      const pluginStored = JSON.parse(localStorage.getItem('hugin_plugins_v1') || '[]');
      const presetsStored = JSON.parse(localStorage.getItem('hugin-usertab-presets-v1') || '{"sets":[]}');
      const importOk = impRes.ok === true &&
        window.odCollabReports().some((r) => r.id === 'rep_import_1' && r.reason === 'Imported report') &&
        pluginStored.some((p) => p.id === 'p_shared' && p.name === 'Shared Engine') &&
        presetsStored.sets.some((s) => s.name === 'Shared Set' && Array.isArray(s.pins)) &&
        window.odCollabPlugins().some((p) => p.id === 'p_shared') &&
        window.odCollabResources().some((r) => r.id === 'preset:Shared Set') &&
        window.odCollabPendingSync() > 0;
      step('reports + plugins/resources sync/export/import', expReportsOk && tombOk && importOk,
        JSON.stringify({ rep, expReports: expObj.reports && expObj.reports.length, expPlugins: expObj.plugins && expObj.plugins.length,
          expResources: expObj.resources && expObj.resources.length, delRep, tombOk, impRes,
          pluginStored: pluginStored.map((p) => p.id), presets: presetsStored.sets.map((s) => s.name), importOk }));

      /* 5. E2E encryption + invite link + helper workspace + encrypted sync. */
      const env = await window.odCollabEncryptJson({ workspaceId: 'w-enc', hello: 'secret' }, 'pass-123');
      const dec = await window.odCollabDecryptJson(env, 'pass-123');
      let wrongFailed = false;
      try { await window.odCollabDecryptJson(env, 'wrong-pass'); } catch (e) { wrongFailed = true; }
      const invite = window.odCollabCreateInvite();
      setSyncUI('https://elsewhere.example/ws', 'otherkey', '');
      const joined = window.odCollabJoinInvite(invite);
      const joinedCfg = window.odCollabSyncConfig();
      const badInvite = window.odCollabJoinInvite('not an invite');
      const helperEp = window.odCollabUseLocalHelper();
      const helperCfg = window.odCollabSyncConfig();
      const backInvite = window.odCollabJoinInvite(invite);
      net.remote = null; net.getStatus = 404; net.posts.length = 0;
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', 'pass-123');
      const encSync1 = await window.odCollabSyncNow();
      const encPosted = net.posts[0] || null;
      const encPlain = encPosted ? await window.odCollabDecryptJson(encPosted, 'pass-123') : null;
      net.getStatus = 200;
      const encSync2 = await window.odCollabSyncNow();
      const encSyncOk = env.huginEncrypted === true && env.alg === 'AES-GCM' && !!env.salt && !!env.iv && !!env.data &&
        dec && dec.hello === 'secret' && wrongFailed === true &&
        /#collab=/.test(invite) && joined.ok === true && joinedCfg.endpoint === 'https://sync.example.test/collab/workspace' &&
        joinedCfg.key === 'tok123' && badInvite.ok === false &&
        /^http:\/\/127\.0\.0\.1:8666\/collab\/workspace$/.test(helperEp) && helperCfg.endpoint === helperEp &&
        backInvite.ok === true &&
        encSync1.ok === true && encSync1.encrypted === true &&
        encPosted && encPosted.huginEncrypted === true && !JSON.stringify(encPosted).includes('Main Case') &&
        encPlain && encPlain.cases.some((c) => c.id === mainId) &&
        encPlain.plugins.some((p) => p.id === 'p_shared') &&
        encPlain.resources.some((r) => r.id === 'preset:Shared Set') &&
        encSync2.ok === true && encSync2.encrypted === true;
      // Wrong passphrase fails cleanly.
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', 'wrong-pass');
      const encWrong = await window.odCollabSyncNow();
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', '');
      step('E2E encryption + invite/join + helper workspace + encrypted sync',
        encSyncOk && encWrong.ok === false && /decrypt|passphrase/i.test(encWrong.error || ''),
        JSON.stringify({ joined, joinedCfg, badInvite: badInvite.error, helperEp, backInvite, encSync1, encSync2,
          encWrong, postedIsEncrypted: !!(encPosted && encPosted.huginEncrypted),
          envOk: env.huginEncrypted === true && env.alg === 'AES-GCM' && !!env.salt && !!env.iv && !!env.data,
          decOk: !!(dec && dec.hello === 'secret'), wrongFailed,
          plainCases: !!(encPlain && encPlain.cases && encPlain.cases.some((c) => c.id === mainId)),
          plainPlugins: !!(encPlain && encPlain.plugins && encPlain.plugins.some((p) => p.id === 'p_shared')),
          plainResources: !!(encPlain && encPlain.resources && encPlain.resources.some((r) => r.id === 'preset:Shared Set')),
          plainHasMain: !!(encPosted && JSON.stringify(encPosted).includes('Main Case')) }));

      /* 6. Remote presence + editing lock from the helper/workspace presence endpoint. */
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', '');
      const presUrl = window.odCollabPresenceUrl();
      const curCase = activeRaw();
      net.presenceEntries = {
        remote_tab_1: { memberId: alice.id, name: alice.name, at: Date.now(), caseId: curCase.id, caseTitle: curCase.title, view: 'Case Management', editingCaseId: curCase.id }
      };
      const presRes = await window.odCollabSyncRemotePresence();
      await sleep(80);
      const presMap = window.odCollabPresence();
      const presPatch = Object.keys(presMap).find((k) => k === 'r:remote_tab_1');
      const lockText = document.getElementById('od-collab-case-lock').textContent;
      const presenceText = document.getElementById('od-collab-presence-list').textContent;
      const presenceOk = presUrl === 'https://sync.example.test/collab/presence' && !!presRes &&
        !!presPatch && presMap[presPatch].memberId === alice.id &&
        window.odCollabOnlineIds().indexOf(alice.id) >= 0 &&
        /Editing now:.*Alice/.test(lockText) && /Alice/.test(presenceText) &&
        net.presencePost && net.presencePost.tab && net.presencePost.entry &&
        net.requests.some((x) => x.url === 'https://sync.example.test/collab/presence' && x.headers &&
          x.headers.Authorization === 'Bearer tok123');
      net.presenceEntries = {};
      await window.odCollabSyncRemotePresence();
      step('remote presence + editing lock', presenceOk,
        JSON.stringify({ presUrl, presPatch, lockText, presenceText: presenceText.slice(0, 160), postHasEntry: !!(net.presencePost && net.presencePost.entry) }));

      /* 7. Collaboration notifications via odToast (+ browser notification option). */
      const toasts = [];
      const origToast = window.odToast;
      window.odToast = function (m, k) { toasts.push({ m: String(m), k: k }); };
      window.odCollabNotify('Mention', 'Alice mentioned you on Main Case', 'success');
      window.odCollabNotify('New member report', 'Alice reported Bob', 'success');
      window.odToast = origToast;
      const notifyOk = toasts.length === 2 && /Mention: Alice mentioned you/.test(toasts[0].m) &&
        /New member report: Alice reported Bob/.test(toasts[1].m) &&
        !!document.getElementById('od-collab-notify-browser');
      step('collaboration notifications', notifyOk, JSON.stringify({ toasts }));

      /* 8. Task assignee datalist + My tasks in Overview. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      await window.huginCaseNew();
      window.huginCaseField('title', 'Task Case');
      await sleep(150);
      const taskCaseId = activeId();
      document.getElementById('od-task-title').value = 'Review logs';
      document.getElementById('od-task-assignee').value = 'Alice';
      document.getElementById('od-task-due').value = '2026-12-31';
      document.getElementById('od-task-add').click();
      await sleep(150);
      const dlOpts = [...document.querySelectorAll('#od-task-assignee-list option')].map((o) => o.value);
      const taskAdded = (rawCases().find((c) => c.id === taskCaseId).tasks || [])[0] || null;
      const taskEvent = window.odCollabEvents().some((e) => /assigned task "Review logs" to Alice/.test(e.text));
      const dirtyAfterTask = window.odCollabDirtyMap();
      window.odCollabSetActive(alice.id);
      await sleep(100);
      document.querySelector('#od-collab-tabs [data-collab-tab="overview"]').click();
      await sleep(80);
      const myTasksText = document.getElementById('od-collab-my-tasks').textContent;
      window.odCollabSetActive(owner.id);
      await sleep(80);
      const taskOk = dlOpts.indexOf('Alice') >= 0 && dlOpts.indexOf(owner.name) >= 0 && dlOpts.length >= 4 &&
        !!taskAdded && taskAdded.title === 'Review logs' && taskAdded.assignee === 'Alice' &&
        taskAdded.due === '2026-12-31' && taskEvent && !!dirtyAfterTask['workspace'] &&
        /Review logs/.test(myTasksText) && /Task Case/.test(myTasksText);
      step('task assignees + My tasks', taskOk,
        JSON.stringify({ dlOpts, taskAdded, taskEvent, dirtyAfterTask, myTasksText: myTasksText.slice(0, 220) }));

      /* 9. Activity audit filters + CSV/JSON export. */
      document.querySelector('#od-collab-tabs [data-collab-tab="sync"]').click();
      await sleep(80);
      window.odCollabLogEvent('unique owner audit entry', window.odCollabMe());
      window.odCollabLogEvent('unique alice audit entry', alice);
      await sleep(100);
      const filt = document.getElementById('od-collab-activity-filter');
      filt.value = alice.id;
      filt.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(100);
      const actText = document.getElementById('od-collab-activity').textContent;
      const csv = window.odCollabActivityCsv();
      const jsonText = window.odCollabActivityJson();
      const parsed = JSON.parse(jsonText);
      const downloads = [];
      const realCreate = URL.createObjectURL;
      const realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = () => 'blob:audit';
      HTMLAnchorElement.prototype.click = function () { downloads.push(this.download); };
      const csvExp = window.odCollabExportActivity();
      const jsonExp = window.odCollabExportActivityJson();
      URL.createObjectURL = realCreate;
      HTMLAnchorElement.prototype.click = realClick;
      filt.value = '';
      filt.dispatchEvent(new Event('change', { bubbles: true }));
      await sleep(60);
      const auditOk = /unique alice audit entry/.test(actText) && !/unique owner audit entry/.test(actText) &&
        /unique alice audit entry/.test(csv) && !/unique owner audit entry/.test(csv) &&
        parsed.events.length > 0 && parsed.events.every((e) => e.memberId === alice.id) &&
        parsed.events.some((e) => /unique alice audit entry/.test(e.text)) &&
        csvExp === true && jsonExp === true && downloads.length === 2 &&
        /\.csv$/.test(downloads[0]) && /\.json$/.test(downloads[1]) &&
        !!document.getElementById('od-collab-activity-export-json');
      step('activity filters + CSV/JSON export', auditOk,
        JSON.stringify({ actText: actText.slice(0, 160), csvHasAlice: /unique alice audit entry/.test(csv),
          csvHasOwner: /unique owner audit entry/.test(csv), events: parsed.events.length, downloads }));

      /* 10. Offline dirty queue + pending sync indicators + retry on online. */
      window.huginCaseField('summary', 'pending edit summary');
      await sleep(400);
      window.odCollabClearDirty();
      window.odCollabMarkWorkspaceDirty(taskCaseId);
      await sleep(60);
      const pending1 = window.odCollabPendingSync();
      const dirtyMap1 = window.odCollabDirtyMap();
      const casePending1 = window.odCollabCasePending(taskCaseId);
      window.huginCaseReload();
      await sleep(80);
      const listBadge = document.querySelector('#hc-list .hc-case-item[data-hc-id="' + taskCaseId + '"] .hc-sync-pending');
      window.odCollabClose(); window.odCollabOpen();
      await sleep(100);
      const statSync = document.getElementById('od-collab-stat-sync').textContent;
      document.querySelector('#od-collab-tabs [data-collab-tab="sync"]').click();
      await sleep(60);
      const detail = document.getElementById('od-collab-sync-detail').textContent;
      // Failed sync keeps the queue and reports the failure, then online retry clears it.
      setSyncUI('https://sync.example.test/collab/workspace', 'tok123', '');
      net.remote = null; net.getStatus = 200; net.fail = true; net.posts.length = 0;
      const failRetry = await window.odCollabSyncNow();
      const pendingAfterFail = window.odCollabPendingSync();
      const statusFail = document.getElementById('od-collab-sync-status').textContent;
      net.fail = false;
      net.remote = { ok: true, workspaceId: 'ws-online', cases: [], team: [], tombstones: {}, reports: [], reportTombstones: {}, plugins: [], resources: [] };
      window.dispatchEvent(new Event('online'));
      await sleep(260);
      const pendingAfterOnline = window.odCollabPendingSync();
      const lastSync = window.odCollabSyncConfig().lastSyncAt;
      window.dispatchEvent(new Event('offline'));
      await sleep(60);
      const offlineStatus = document.getElementById('od-collab-sync-status').textContent;
      window.dispatchEvent(new Event('online'));
      await sleep(120);
      const queueOk = pending1 === 1 && !!dirtyMap1[taskCaseId] && casePending1 === true &&
        !!listBadge && /Pending sync/.test(listBadge.textContent) &&
        /^Pending 1$/.test(statSync) && /Pending sync: 1/.test(detail) &&
        failRetry.ok === false && pendingAfterFail === 1 && /Sync failed/.test(statusFail) &&
        pendingAfterOnline === 0 && !!lastSync && net.posts.length >= 1 &&
        /Offline/.test(offlineStatus);
      step('offline dirty queue + indicators + online retry', queueOk,
        JSON.stringify({ pending1, dirtyMap1, casePending1, badge: listBadge && listBadge.textContent, statSync, detail,
          failRetry: failRetry.error, pendingAfterFail, statusFail, pendingAfterOnline, lastSync, offlineStatus }));

      /* 11. Transfer ownership + leave team. */
      window.odAsk = async function () { return true; };
      window.odCollabSetActive(alice.id);
      await sleep(80);
      const editorTransfer = await window.odCollabTransferOwnership(owner.id);
      window.odCollabSetActive(owner.id);
      await sleep(80);
      const transferred = await window.odCollabTransferOwnership(alice.id);
      await sleep(100);
      const teamAfterTransfer = window.odCollabTeam();
      const ownerNowEditor = teamAfterTransfer.find((m) => m.id === owner.id).role === 'editor';
      const aliceNowOwner = teamAfterTransfer.find((m) => m.id === alice.id).role === 'owner';
      const transferBtnDisabled = document.getElementById('od-collab-transfer-btn').disabled === true;
      const leftOwner = await window.odCollabLeaveTeam();
      await sleep(100);
      const teamAfterLeave = window.odCollabTeam();
      const ownerGone = !teamAfterLeave.some((m) => m.id === owner.id);
      const meNowAlice = window.odCollabMe().id === alice.id;
      const transferred2 = await window.odCollabTransferOwnership(carol.id);
      await sleep(100);
      const leftAlice = await window.odCollabLeaveTeam();
      await sleep(100);
      const teamEnd = window.odCollabTeam();
      const lastOwnerBlocked = (await window.odCollabLeaveTeam()) === false;
      const leaveBtnDisabled = document.getElementById('od-collab-leave-btn').disabled === true;
      const ownershipOk = editorTransfer === false && transferred === true && ownerNowEditor && aliceNowOwner &&
        transferBtnDisabled && leftOwner === true && ownerGone && meNowAlice &&
        transferred2 === true && leftAlice === true &&
        !teamEnd.some((m) => m.id === alice.id) && window.odCollabMe().id === carol.id &&
        window.odCollabRole() === 'owner' && lastOwnerBlocked && leaveBtnDisabled &&
        window.odCollabEvents().some((e) => /left the team workspace/.test(e.text)) &&
        window.odCollabEvents().some((e) => /transferred workspace ownership/.test(e.text));
      step('transfer ownership + leave team', ownershipOk,
        JSON.stringify({ editorTransfer, transferred, ownerNowEditor, aliceNowOwner, transferBtnDisabled,
          leftOwner, ownerGone, meNowAlice, transferred2, leftAlice, teamEnd: teamEnd.map((m) => [m.name, m.role]),
          me: window.odCollabMe().id, role: window.odCollabRole(), lastOwnerBlocked, leaveBtnDisabled }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['setup team + case', 'field-level merge + conflicts + resolve modes', 'version history + restore',
    'comment attachments + edit + delete', 'reports + plugins/resources sync/export/import',
    'E2E encryption + invite/join + helper workspace + encrypted sync', 'remote presence + editing lock',
    'collaboration notifications', 'task assignees + My tasks', 'activity filters + CSV/JSON export',
    'offline dirty queue + indicators + online retry', 'transfer ownership + leave team'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration suite: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration: field merge/versioning, E2E sync/invites, presence, notifications, tasks, audit, offline queue, leave/transfer');
})().catch((e) => { console.error(e); process.exit(1); });
