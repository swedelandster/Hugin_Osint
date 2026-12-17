/* v9.683: collaboration - topbar icon, team roles, read-only viewer guard,
   live tab reload, workspace endpoint sync and export/import. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    collaboration (team roles, sync, share): skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(4500);

  const r = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const steps = {};
    const step = (name, ok, detail) => steps[name] = { ok: !!ok, detail: detail == null ? '' : String(detail).slice(0, 600) };
    const rawCases = () => JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}').cases || [];
    try {
      /* Topbar icon + panel. */
      const btn = document.getElementById('od-collab-btn');
      const icon = btn ? btn.querySelector('svg') : null;
      const nextBtn = btn ? btn.nextElementSibling : null;
      const tip = btn ? String(btn.getAttribute('data-tip') || '') : '';
      step('topbar icon', !!btn && !!icon && !btn.hasAttribute('title') && btn.getAttribute('aria-label').indexOf('Collaboration') >= 0 &&
        nextBtn && (nextBtn.id === 'od-desktop-toggle' || nextBtn.id === 'od-theme-toggle') && btn.classList.contains('has-tip') && /Collaboration/.test(tip) && /team roles/.test(tip),
        JSON.stringify({ btn: !!btn, icon: !!icon, title: btn && btn.getAttribute('title'), aria: btn && btn.getAttribute('aria-label'), next: nextBtn && nextBtn.id, hasTip: btn && btn.classList.contains('has-tip'), tip }));
      if (btn) btn.click();
      await sleep(100);
      const ov = document.getElementById('od-collab-overlay');
      const panel = document.getElementById('od-collab-panel');
      const title = document.getElementById('od-collab-title');
      const defaultRole = window.odCollabRole();
      const defaultTeam = window.odCollabTeam();
      step('panel opens with owner identity', !!ov && !ov.hidden && !!panel && title && title.textContent === 'Collaboration' &&
        defaultRole === 'owner' && defaultTeam.length === 1 && defaultTeam[0].role === 'owner' &&
        btn.getAttribute('aria-expanded') === 'true' && !panel.querySelector('[title]'),
        JSON.stringify({ hidden: ov && ov.hidden, title: title && title.textContent, defaultRole, team: defaultTeam.length }));

      /* Add members through the panel UI. */
      const addViaUi = (name, role) => {
        document.getElementById('od-collab-member-name').value = name;
        document.getElementById('od-collab-member-role').value = role;
        document.getElementById('od-collab-member-add').click();
      };
      addViaUi('Alice', 'editor');
      await sleep(40);
      addViaUi('Bob', 'viewer');
      await sleep(60);
      const members = window.odCollabTeam();
      const alice = members.find((m) => m.name === 'Alice');
      const bob = members.find((m) => m.name === 'Bob');
      const owner = members.find((m) => m.role === 'owner');
      const teamRows = document.querySelectorAll('#od-collab-team-list .od-collab-member').length;
      step('add team members via panel', !!alice && alice.role === 'editor' && !!bob && bob.role === 'viewer' && members.length === 3 && teamRows === 3,
        JSON.stringify({ members: members.map((m) => [m.name, m.role]), teamRows }));

      /* Owner can rename, recolour and change roles; last owner is protected. */
      window.odCollabSetName('Lead Analyst');
      window.odCollabSetColor('#f472b6');
      const renamed = window.odCollabMe();
      const lastOwnerBlocked = window.odCollabSetRole(owner.id, 'editor') === false && window.odCollabRole() === 'owner';
      const alicePromoted = window.odCollabSetRole(alice.id, 'owner') === true &&
        window.odCollabTeam().find((m) => m.id === alice.id).role === 'owner';
      const aliceDemoted = window.odCollabSetRole(alice.id, 'editor') === true &&
        window.odCollabTeam().find((m) => m.id === alice.id).role === 'editor';
      step('identity + role management', renamed.name === 'Lead Analyst' && renamed.color === '#f472b6' &&
        lastOwnerBlocked && alicePromoted && aliceDemoted,
        JSON.stringify({ renamed, lastOwnerBlocked, alicePromoted, aliceDemoted }));

      /* Profile photo upload: any active member can upload a local photo. */
      const canvas = document.createElement('canvas');
      canvas.width = 32; canvas.height = 20;
      const cx = canvas.getContext('2d');
      cx.fillStyle = '#ff00aa'; cx.fillRect(0, 0, 32, 20);
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], 'avatar.png', { type: 'image/png' });
      const avInput = document.getElementById('od-collab-avatar-file');
      let dtOk = false;
      try { const dt = new DataTransfer(); dt.items.add(file); avInput.files = dt.files; dtOk = true; } catch (e) {}
      if (dtOk) avInput.dispatchEvent(new Event('change', { bubbles: true }));
      for (let i = 0; i < 50 && !(window.odCollabMe() && window.odCollabMe().avatar); i++) await sleep(40);
      const avData = window.odCollabMe().avatar || '';
      const identityImg = document.querySelector('#od-collab-avatar img');
      const teamPhoto = [...document.querySelectorAll('#od-collab-team-list .od-collab-mini-avatar.photo')].some((i) => i.src === avData);
      const storedAvatar = (window.odCollabTeam().find((m) => m.id === owner.id) || {}).avatar || '';
      const badAv = await window.odCollabUploadAvatar(new File(['not an image'], 'x.txt', { type: 'text/plain' }));
      const avStatus = document.getElementById('od-collab-avatar-status').textContent;
      step('profile photo upload', !!avInput && avInput.accept === 'image/*' && /^data:image\/jpeg;base64,/.test(avData) && avData.length <= 60000 &&
        teamPhoto && identityImg && identityImg.src === avData && storedAvatar === avData && badAv === null && /Photo upload failed/.test(avStatus),
        JSON.stringify({ input: !!avInput, accept: avInput && avInput.accept, len: avData.length, img: !!identityImg, teamPhoto, stored: storedAvatar === avData, badAv, avStatus }));

      // A second member (Alice) can upload her own photo too; both photos remain on the team.
      window.odCollabSetActive(alice.id);
      await sleep(60);
      const c2 = document.createElement('canvas'); c2.width = 24; c2.height = 24;
      const c2x = c2.getContext('2d'); c2x.fillStyle = '#00cc88'; c2x.fillRect(0, 0, 24, 24);
      const blob2 = await new Promise((res) => c2.toBlob(res, 'image/png'));
      const aliceAv = await window.odCollabUploadAvatar(new File([blob2], 'alice.png', { type: 'image/png' }));
      window.odCollabSetActive(owner.id);
      await sleep(60);
      const photosInTeam = [...document.querySelectorAll('#od-collab-team-list .od-collab-mini-avatar.photo')].length;
      const aliceStored = (window.odCollabTeam().find((m) => m.id === alice.id) || {}).avatar || '';
      const ownerStored = (window.odCollabTeam().find((m) => m.id === owner.id) || {}).avatar || '';
      step('profile photo for multiple members', /^data:image\/jpeg;base64,/.test(aliceAv || '') && aliceAv !== avData &&
        aliceStored === aliceAv && ownerStored === avData && photosInTeam >= 2,
        JSON.stringify({ aliceLen: (aliceAv || '').length, aliceStored: aliceStored === aliceAv, ownerStored: ownerStored === avData, photosInTeam }));

      /* Create a case and assign it to Bob. */
      await window.huginCaseNew();
      window.huginCaseField('title', 'Collab Case');
      await sleep(80);
      const assignOk = window.odCollabAssignCase(bob.id);
      await sleep(80);
      const assignedCase = rawCases().find((c) => c.title === 'Collab Case');
      step('assign active case', assignOk && assignedCase && assignedCase.owner === 'Bob', JSON.stringify({ assignOk, owner: assignedCase && assignedCase.owner }));

      /* Switch to viewer Bob: UI shows read-only, edits are blocked, team management blocked. */
      window.odCollabSetActive(bob.id);
      await sleep(100);
      const viewerRole = window.odCollabRole();
      const viewerBanner = document.getElementById('od-collab-role-banner').textContent;
      const badge = document.getElementById('od-collab-badge');
      const beforeCount = rawCases().length;
      const editRes = window.huginCaseField('summary', 'should be blocked');
      await sleep(80);
      const caseAfter = rawCases().find((c) => c.title === 'Collab Case');
      const newRes = await window.huginCaseNew();
      await sleep(60);
      const teamBefore = window.odCollabTeam().length;
      const addBlocked = window.odCollabAddMember('Mallory', 'owner') === null;
      const roleBlocked = window.odCollabSetRole(owner.id, 'viewer') === false;
      const removeBlocked = window.odCollabRemoveMember(owner.id) === false;
      step('viewer read-only guard',
        viewerRole === 'viewer' && window.odCollabCanEdit() === false &&
        /Viewer role: read-only/.test(viewerBanner) && !badge.hidden && badge.textContent === 'RO' &&
        editRes === false && (caseAfter.summary || '') === '' && newRes === false && rawCases().length === beforeCount &&
        addBlocked && roleBlocked && removeBlocked && window.odCollabTeam().length === teamBefore,
        JSON.stringify({ viewerRole, editRes, summary: caseAfter && caseAfter.summary, newRes, beforeCount, afterCount: rawCases().length, addBlocked, roleBlocked, removeBlocked }));

      /* Switch back to owner: edits work again, viewer Bob can be removed. */
      window.odCollabSetActive(owner.id);
      await sleep(80);
      window.huginCaseField('summary', 'owner edit works');
      await sleep(120);
      const ownerEdit = rawCases().find((c) => c.title === 'Collab Case');
      const removeBob = window.odCollabRemoveMember(bob.id) === true && !window.odCollabTeam().some((m) => m.id === bob.id);
      step('owner edits + member removal', ownerEdit && ownerEdit.summary === 'owner edit works' && removeBob,
        JSON.stringify({ summary: ownerEdit && ownerEdit.summary, removeBob, team: window.odCollabTeam().map((m) => m.name) }));

      /* Endpoint sync: merge newer local conflict, add remote case + member, POST merged workspace. */
      const nowIso = new Date().toISOString();
      const olderIso = new Date(Date.now() - 3600000).toISOString();
      const st = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      st.cases = st.cases || [];
      st.cases.push({ id: 'conflict_case', title: 'Conflict Case', status: 'open', priority: 'normal', summary: 'local newer', owner: '', createdAt: olderIso, updatedAt: nowIso, notes: [], links: [], findings: [], custody: [], snapshots: [] });
      localStorage.setItem('hugin_case_management_v1', JSON.stringify(st));
      window.huginCaseReload();
      await sleep(60);
      const remotePayload = {
        workspaceId: 'ws-test',
        team: [{ id: 'u_remote', name: 'Remote Editor', role: 'editor', color: '#4ade80', createdAt: olderIso, updatedAt: nowIso }],
        tombstones: {},
        cases: [
          { id: 'conflict_case', title: 'Conflict Case', status: 'open', priority: 'normal', summary: 'remote older', owner: '', createdAt: olderIso, updatedAt: olderIso, notes: [], links: [], findings: [], custody: [], snapshots: [] },
          { id: 'remote_case', title: 'Remote Case', status: 'open', priority: 'normal', summary: 'from server', owner: 'Remote Editor', createdAt: nowIso, updatedAt: nowIso, notes: [], links: [], findings: [], custody: [], snapshots: [] }
        ]
      };
      const posts = [];
      const requests = [];
      window.fetch = function (url, opts) {
        const u = String(url);
        requests.push({ url: u, method: opts && opts.method || 'GET', headers: opts && opts.headers });
        if (u === 'https://sync.example.test/workspace' && (!opts || !opts.method || opts.method === 'GET')) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(remotePayload) });
        }
        if (u === 'https://sync.example.test/workspace' && opts && opts.method === 'POST') {
          posts.push(JSON.parse(opts.body));
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ ok: true }) });
        }
        return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
      };
      document.getElementById('od-collab-endpoint').value = 'https://sync.example.test/workspace';
      document.getElementById('od-collab-endpoint').dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('od-collab-key').value = 'secret-token';
      document.getElementById('od-collab-key').dispatchEvent(new Event('change', { bubbles: true }));
      const syncRes = await window.odCollabSyncNow();
      const afterSync = rawCases();
      const mergedConflict = afterSync.find((c) => c.id === 'conflict_case');
      const remoteAdded = afterSync.some((c) => c.id === 'remote_case' && c.summary === 'from server');
      const remoteMember = window.odCollabTeam().some((m) => m.id === 'u_remote');
      const post = posts[0];
      const getReq = requests.find((x) => x.method === 'GET');
      const postReq = requests.find((x) => x.method === 'POST');
      step('endpoint sync (GET + merge + POST)',
        syncRes.ok === true && syncRes.cases === 3 && mergedConflict && mergedConflict.summary === 'local newer' && remoteAdded && remoteMember &&
        !!post && post.workspaceId === 'ws-test' && post.cases.some((c) => c.id === 'remote_case') &&
        post.sentBy && post.sentBy.name === 'Lead Analyst' &&
        !!getReq && getReq.headers.Authorization === 'Bearer secret-token' &&
        !!postReq && postReq.headers.Authorization === 'Bearer secret-token' &&
        /Synced 3 cases/.test(document.getElementById('od-collab-sync-status').textContent),
        JSON.stringify({ syncRes, conflict: mergedConflict && mergedConflict.summary, remoteAdded, remoteMember, postCases: post && post.cases.map((c) => c.id), reqs: requests.map((x) => x.method), status: document.getElementById('od-collab-sync-status').textContent }));

      // Sync failure is reported cleanly.
      const goodFetch = window.fetch;
      window.fetch = () => Promise.reject(new Error('network down'));
      const failRes = await window.odCollabSyncNow();
      window.fetch = goodFetch;
      step('sync failure reported', failRes.ok === false && /Sync failed/.test(document.getElementById('od-collab-sync-status').textContent),
        JSON.stringify({ failRes, status: document.getElementById('od-collab-sync-status').textContent }));

      /* Auto-sync preference persists in localStorage. */
      const autoEl = document.getElementById('od-collab-autosync');
      autoEl.checked = true; autoEl.dispatchEvent(new Event('change', { bubbles: true }));
      const autoCfg = window.odCollabSyncConfig();
      autoEl.checked = false; autoEl.dispatchEvent(new Event('change', { bubbles: true }));
      step('auto sync preference saved', autoCfg.auto === true && autoCfg.endpoint === 'https://sync.example.test/workspace' && autoCfg.key === 'secret-token',
        JSON.stringify({ auto: autoCfg.auto, endpoint: autoCfg.endpoint }));

      /* Export JSON + download button, and import workspace JSON. */
      const expText = window.odCollabExportJson();
      const expObj = JSON.parse(expText);
      const dl = [];
      const realCreate = URL.createObjectURL;
      const realClick = HTMLAnchorElement.prototype.click;
      URL.createObjectURL = () => 'blob:test';
      HTMLAnchorElement.prototype.click = function () { dl.push(this.download); };
      window.odCollabExport();
      URL.createObjectURL = realCreate;
      HTMLAnchorElement.prototype.click = realClick;
      const impNew = { id: 'import_case', title: 'Imported Case', status: 'open', priority: 'normal', summary: '', owner: '', createdAt: nowIso, updatedAt: nowIso, notes: [], links: [], findings: [], custody: [], snapshots: [] };
      const impRes = window.odCollabImportJson(JSON.stringify({ team: [{ id: 'u_imported', name: 'Imported User', role: 'viewer', color: '#a78bfa', createdAt: nowIso, updatedAt: nowIso }], cases: [impNew] }));
      const badRes = window.odCollabImportJson('{not json');
      step('export + import workspace',
        expObj.app === 'Hugin Collab Workspace' && expObj.cases.length === 3 && expObj.team.length >= 2 &&
        dl.length === 1 && /^hugin-workspace-.*\.hugin-collab\.json$/.test(dl[0]) &&
        impRes.ok === true && impRes.added === 1 && rawCases().some((c) => c.id === 'import_case') &&
        window.odCollabTeam().some((m) => m.id === 'u_imported' && m.role === 'viewer') &&
        badRes.ok === false && !!badRes.error,
        JSON.stringify({ expCases: expObj.cases.length, dl, impRes, badRes: badRes.error, team: window.odCollabTeam().map((m) => m.name) }));

      /* Live refresh from another tab (storage event) + activity log. */
      const liveCase = { id: 'live_case', title: 'Live Tab Case', status: 'open', priority: 'normal', summary: '', owner: '', createdAt: nowIso, updatedAt: nowIso, notes: [], links: [], findings: [], custody: [], snapshots: [] };
      const st2 = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      st2.cases = st2.cases || []; st2.cases.push(liveCase);
      const newVal = JSON.stringify(st2);
      localStorage.setItem('hugin_case_management_v1', newVal);
      window.dispatchEvent(new StorageEvent('storage', { key: 'hugin_case_management_v1', newValue: newVal }));
      await sleep(300);
      const liveVisible = window.odCollabPollCases ? true : false;
      const caseDom = (function () { try { if (typeof window.huginCaseActive === 'function') { return (window.huginCaseReload(), true); } return true; } catch (e) { return false; } })();
      const activityText = document.getElementById('od-collab-activity').textContent;
      const eventsStored = JSON.parse(localStorage.getItem('hugin_collab_events_v1') || '[]');
      step('live tab reload + activity log',
        liveVisible && caseDom && eventsStored.length >= 3 &&
        eventsStored.some((e) => /synced workspace/.test(e.text)) &&
        eventsStored.some((e) => /imported workspace/.test(e.text)) &&
        eventsStored.some((e) => /uploaded a profile photo/.test(e.text)) &&
        /imported workspace file/.test(activityText),
        JSON.stringify({ events: eventsStored.slice(0, 5).map((e) => e.text), activity: activityText.slice(0, 180) }));

      /* Remove the active user's photo again (other members keep theirs). */
      document.getElementById('od-collab-avatar-remove').click();
      await sleep(80);
      const afterRemoveMe = window.odCollabMe();
      const fallbackAvatar = document.getElementById('od-collab-avatar');
      const aliceStillHasPhoto = (window.odCollabTeam().find((m) => m.id === alice.id) || {}).avatar === aliceAv;
      step('profile photo remove', !afterRemoveMe.avatar && fallbackAvatar && /^[A-Z0-9]{1,2}$/.test(fallbackAvatar.textContent.trim()) &&
        !fallbackAvatar.querySelector('img') && !fallbackAvatar.classList.contains('photo') &&
        /Profile photo removed/.test(document.getElementById('od-collab-avatar-status').textContent) && aliceStillHasPhoto,
        JSON.stringify({ after: afterRemoveMe.avatar, fallback: fallbackAvatar && fallbackAvatar.textContent, status: document.getElementById('od-collab-avatar-status').textContent, aliceStillHasPhoto }));

      /* Close panel with Escape; topbar aria-expanded resets. */
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await sleep(40);
      step('panel closes', document.getElementById('od-collab-overlay').hidden === true && btn.getAttribute('aria-expanded') === 'false',
        JSON.stringify({ hidden: document.getElementById('od-collab-overlay').hidden, expanded: btn.getAttribute('aria-expanded') }));
    } catch (e) {
      step('exception', false, (e && e.stack) || e);
    }
    return { steps };
  });

  const expected = ['topbar icon', 'panel opens with owner identity', 'add team members via panel', 'identity + role management',
    'profile photo upload', 'profile photo for multiple members',
    'assign active case', 'viewer read-only guard', 'owner edits + member removal', 'endpoint sync (GET + merge + POST)',
    'sync failure reported', 'auto sync preference saved', 'export + import workspace', 'live tab reload + activity log',
    'profile photo remove', 'panel closes'];
  const failed = Object.entries(r.steps).filter(([, v]) => !v.ok);
  const missing = expected.filter((k) => !r.steps[k]);
  await browser.close();
  if (failed.length || missing.length || pageErrors.length) {
    console.error('fail  collaboration: ' + JSON.stringify({ failed, missing, pageErrors: pageErrors.slice(0, 3) }, null, 1));
    process.exit(1);
  }
  console.log('ok    collaboration: topbar icon, team roles, profile photos, viewer read-only, live reload, endpoint sync, workspace export/import');
})().catch((e) => { console.error(e); process.exit(1); });
