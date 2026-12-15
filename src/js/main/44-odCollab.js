/* ===== v9.683: collaboration - team roles, live tab sync, workspace endpoint, activity ===== */
(function () {
  'use strict';
  var TEAM_KEY = 'hugin_collab_team_v1';
  var ACTIVE_SKEY = 'hugin_collab_active_v1';
  var SYNC_KEY = 'hugin_collab_sync_v1';
  var EVENT_KEY = 'hugin_collab_events_v1';
  var TOMB_KEY = 'hugin_collab_tombstones_v1';
  var CASE_KEY = 'hugin_case_management_v1';
  var ROLES = ['owner', 'editor', 'viewer'];
  var COLORS = ['#22d3ee', '#a78bfa', '#4ade80', '#fb7185', '#fbbf24', '#f472b6', '#60a5fa', '#2dd4bf'];
  var team = [];
  var me = null;
  var events = [];
  var overlay = null;
  var channel = null;
  var tabId = 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  var presence = {};
  var caseTimer = null;
  var reloadTimer = null;
  var lastEditLog = 0;
  var syncTimer = null;
  var initDone = false;

  function $(id) { return document.getElementById(id); }
  function stamp() { return new Date().toISOString(); }
  function uid(p) { return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function toast(m, k) { if (typeof window.odToast === 'function') { try { window.odToast(m, k || 'success'); } catch (e) {} } }
  function parse(raw, def) { try { var v = JSON.parse(raw); return v == null ? def : v; } catch (e) { return def; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function cleanAvatar(v) {
    var s = String(v == null ? '' : v);
    return /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 60000 ? s : '';
  }
  function cleanMember(m) {
    if (!m || typeof m !== 'object' || !m.id || !m.name) return null;
    return {
      id: String(m.id).slice(0, 50),
      name: String(m.name).slice(0, 60),
      role: ROLES.indexOf(m.role) >= 0 ? m.role : 'editor',
      color: /^#[0-9a-f]{6}$/i.test(String(m.color || '')) ? String(m.color) : COLORS[0],
      avatar: cleanAvatar(m.avatar),
      createdAt: m.createdAt || stamp(),
      updatedAt: m.updatedAt || m.createdAt || stamp()
    };
  }
  function cleanTeam(arr) {
    var out = [];
    if (Array.isArray(arr)) arr.forEach(function (m) { var c = cleanMember(m); if (c && !out.some(function (x) { return x.id === c.id; })) out.push(c); });
    return out;
  }
  function saveTeam() { lsSet(TEAM_KEY, JSON.stringify(team)); }
  function ownerCount() { return team.filter(function (m) { return m.role === 'owner'; }).length; }

  function ensureTeam(activeId) {
    var raw = cleanTeam(parse(lsGet(TEAM_KEY), []));
    if (!raw.length) {
      var actor = lsGet('hugin_actor_v1') || '';
      raw = [{ id: uid('u'), name: String(actor).slice(0, 60) || 'Local owner', role: 'owner', color: COLORS[0], createdAt: stamp(), updatedAt: stamp() }];
    }
    if (!raw.some(function (m) { return m.role === 'owner'; })) raw[0].role = 'owner';
    team = raw;
    var want = activeId || ssGet(ACTIVE_SKEY) || '';
    me = team.find(function (m) { return m.id === want; }) || team.find(function (m) { return m.role === 'owner'; }) || team[0];
    ssSet(ACTIVE_SKEY, me.id);
    saveTeam();
  }
  function reloadTeamKeepActive() {
    var keep = me ? me.id : '';
    var raw = cleanTeam(parse(lsGet(TEAM_KEY), []));
    if (!raw.length) { ensureTeam(keep); return; }
    if (!raw.some(function (m) { return m.role === 'owner'; })) raw[0].role = 'owner';
    team = raw;
    if (keep && team.some(function (m) { return m.id === keep; })) me = team.find(function (m) { return m.id === keep; });
    else me = team.find(function (m) { return m.role === 'owner'; }) || team[0];
    ssSet(ACTIVE_SKEY, me.id);
  }
  function role() { return me && me.role ? me.role : 'owner'; }
  function canEdit() { return role() !== 'viewer'; }
  function denyEdit() { toast('Read-only: current collaboration role is Viewer. Switch user in Collaboration (top bar).', 'warn'); }

  function loadEvents() {
    var e = parse(lsGet(EVENT_KEY), []);
    events = Array.isArray(e) ? e.filter(function (x) { return x && x.text; }).slice(0, 120) : [];
  }
  function saveEvents() { lsSet(EVENT_KEY, JSON.stringify(events.slice(0, 120))); }

  function loadTombstones() {
    var t = parse(lsGet(TOMB_KEY), {});
    return (t && typeof t === 'object' && !Array.isArray(t)) ? t : {};
  }
  function saveTombstones(t) { lsSet(TOMB_KEY, JSON.stringify(t || {})); }
  function recordTombstone(id) {
    if (!id) return;
    var t = loadTombstones();
    t[id] = Date.now();
    saveTombstones(t);
  }

  function channelPost(msg) {
    if (!channel) return;
    try { channel.postMessage(msg); } catch (e) {}
  }
  function activeCase() {
    try { return (typeof window.huginCaseActive === 'function') ? window.huginCaseActive() : null; } catch (e) { return null; }
  }
  function activeCaseTitle() {
    var c = activeCase();
    return c ? String(c.title || c.id || '') : '';
  }

  function announcePresence() {
    if (!me) return;
    presence[tabId] = { memberId: me.id, at: Date.now() };
    channelPost({ type: 'presence', member: { id: me.id, name: me.name, role: me.role, color: me.color }, tab: tabId, caseId: activeCase() ? activeCase().id : '', at: Date.now() });
    cleanupPresence();
    updatePresenceUI();
  }
  function cleanupPresence() {
    var cutoff = Date.now() - 15000;
    Object.keys(presence).forEach(function (k) { if (!presence[k] || presence[k].at < cutoff) delete presence[k]; });
  }
  function onlineMemberIds() {
    cleanupPresence();
    var out = {};
    if (me) out[me.id] = true;
    Object.keys(presence).forEach(function (k) { if (presence[k] && presence[k].memberId) out[presence[k].memberId] = true; });
    return out;
  }

  function logEvent(text, member, fromRemote) {
    var m = member || me || { id: '', name: '' };
    var ev = { id: uid('ev'), at: Date.now(), memberId: m.id || '', name: m.name || '', text: String(text || '').slice(0, 240) };
    if (fromRemote) {
      if (!events.some(function (x) { return x.id === ev.id; })) { events.unshift(ev); events = events.slice(0, 120); }
    } else {
      events.unshift(ev);
      events = events.slice(0, 120);
      saveEvents();
      channelPost({ type: 'event', event: ev });
    }
    renderActivity();
  }
  function renderActivity() {
    var box = $('od-collab-activity');
    if (!box) return;
    if (!events.length) { box.innerHTML = '<p class="small-muted" style="margin:0;">No activity yet. Team changes, shares and syncs are logged here.</p>'; return; }
    box.innerHTML = events.slice(0, 40).map(function (ev) {
      var t = '';
      try { t = new Date(ev.at).toLocaleTimeString(); } catch (e) {}
      var mem = team.find(function (x) { return x.id === ev.memberId; });
      var av = mem && mem.avatar
        ? '<img class="od-collab-event-avatar" src="' + esc(mem.avatar) + '" alt="" />'
        : '<span class="od-collab-event-avatar fallback" aria-hidden="true">' + esc(String(ev.name || '?').slice(0, 1).toUpperCase()) + '</span>';
      return '<div class="od-collab-event">' + av + '<span class="od-collab-event-time">' + esc(t) + '</span><b>' + esc(ev.name || 'system') + '</b> ' + esc(ev.text) + '</div>';
    }).join('');
  }

  function updateTopbar() {
    var btn = $('od-collab-btn');
    var badge = $('od-collab-badge');
    var r = role();
    if (btn) {
      btn.setAttribute('data-role', r);
      btn.setAttribute('aria-label', 'Collaboration (' + r + ')');
    }
    var ids = onlineMemberIds();
    var count = Object.keys(ids).length;
    if (badge) {
      if (r === 'viewer') { badge.hidden = false; badge.textContent = 'RO'; badge.className = 'od-collab-badge ro'; }
      else if (count > 1) { badge.hidden = false; badge.textContent = String(count); badge.className = 'od-collab-badge'; }
      else { badge.hidden = true; badge.textContent = ''; badge.className = 'od-collab-badge'; }
    }
    var pres = $('od-collab-presence');
    if (pres) {
      var names = team.filter(function (m) { return ids[m.id]; }).map(function (m) { return m.name; });
      pres.textContent = names.length + ' online' + (names.length ? ' (' + names.join(', ') + ')' : '') + (channel ? ' · live channel' : ' · same-browser fallback');
    }
  }
  function updatePresenceUI() {
    var ids = onlineMemberIds();
    document.querySelectorAll('[data-od-collab-online]').forEach(function (dot) {
      var id = dot.getAttribute('data-od-collab-online');
      dot.classList.toggle('online', !!ids[id]);
    });
    updateTopbar();
  }

  function renderRoleBanner() {
    var b = $('od-collab-role-banner');
    if (!b) return;
    var r = role();
    b.className = 'od-collab-role-banner ' + r;
    b.textContent = r === 'viewer' ? 'Viewer role: read-only. Case edits are blocked in this tab.'
      : (r === 'editor' ? 'Editor role: case edits allowed; only owners manage team roles and members.'
        : 'Owner role: full workspace access, including team management.');
    var rb = $('od-collab-role-badge');
    if (rb) { rb.textContent = r; rb.className = 'od-collab-role ' + r; }
  }

  function syncConfig() {
    var s = parse(lsGet(SYNC_KEY), {});
    s = (s && typeof s === 'object') ? s : {};
    return {
      endpoint: typeof s.endpoint === 'string' ? s.endpoint : '',
      key: typeof s.key === 'string' ? s.key : '',
      auto: s.auto === true,
      lastSyncAt: s.lastSyncAt || '',
      lastResult: s.lastResult || ''
    };
  }
  function saveSync(cfg) { lsSet(SYNC_KEY, JSON.stringify(cfg)); }
  function saveSyncConfigFromUI() {
    var cfg = syncConfig();
    var ep = $('od-collab-endpoint'), key = $('od-collab-key'), auto = $('od-collab-autosync');
    if (ep) cfg.endpoint = String(ep.value || '').trim();
    if (key) cfg.key = String(key.value || '');
    if (auto) cfg.auto = !!auto.checked;
    saveSync(cfg);
    return cfg;
  }
  function setSyncStatus(msg) { var e = $('od-collab-sync-status'); if (e) e.textContent = msg || ''; }
  function updateSyncDetail() {
    var cfg = syncConfig();
    var d = $('od-collab-sync-detail');
    if (!d) return;
    var parts = [];
    parts.push(cfg.endpoint ? 'Endpoint: ' + cfg.endpoint : 'No endpoint configured (local tabs + file workspace only)');
    parts.push('Auto-sync: ' + (cfg.auto ? 'every 30 s' : 'off'));
    if (cfg.lastSyncAt) parts.push('Last sync: ' + (function () { try { return new Date(cfg.lastSyncAt).toLocaleString(); } catch (e) { return cfg.lastSyncAt; } })());
    if (cfg.lastResult && cfg.lastResult !== 'ok') parts.push(cfg.lastResult);
    d.textContent = parts.join(' · ');
  }
  function setupAutoSync() {
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    var cfg = syncConfig();
    if (cfg.auto && cfg.endpoint) {
      syncTimer = setInterval(function () {
        if (document.visibilityState === 'hidden') return;
        if (syncConfig().endpoint) syncNow(true);
      }, 30000);
    }
  }

  function caseTime(c) {
    if (!c) return 0;
    var t = Date.parse(c.updatedAt || c.createdAt || '');
    return isFinite(t) ? t : 0;
  }
  function loadLocalCases() {
    var d = parse(lsGet(CASE_KEY), {});
    return (d && Array.isArray(d.cases)) ? d.cases.filter(function (c) { return c && c.id && c.title; }) : [];
  }
  function writeCases(list) {
    list.sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); });
    lsSet(CASE_KEY, JSON.stringify({ version: 2, cases: list, updatedAt: stamp() }));
    lsSet('od-case-sync-dirty', '0');
    if (typeof window.huginCaseReload === 'function') { try { window.huginCaseReload(); } catch (e) {} }
  }

  function mergeTeamFrom(remoteTeam) {
    if (!Array.isArray(remoteTeam)) return false;
    var incoming = cleanTeam(remoteTeam);
    if (!incoming.length) return false;
    var changed = false;
    incoming.forEach(function (m) {
      var cur = team.find(function (x) { return x.id === m.id; });
      if (!cur) { team.push(m); changed = true; }
      else if (String(m.updatedAt || '') > String(cur.updatedAt || '')) {
        if (cur.id === me.id && cur.name !== m.name) { /* keep local display name unless role changed */ }
        cur.role = m.role;
        cur.name = cur.id === me.id ? cur.name : m.name;
        cur.color = m.color;
        cur.avatar = m.avatar || '';
        cur.updatedAt = m.updatedAt;
        changed = true;
      }
    });
    if (!team.some(function (m) { return m.role === 'owner'; })) { team[0].role = 'owner'; changed = true; }
    if (changed) {
      saveTeam();
      var active = me ? me.id : '';
      me = team.find(function (m) { return m.id === active; }) || team.find(function (m) { return m.role === 'owner'; }) || team[0];
      ssSet(ACTIVE_SKEY, me.id);
    }
    return changed;
  }

  function mergeWorkspace(remoteCases, remoteTeam, remoteTomb) {
    var local = loadLocalCases();
    var map = {};
    local.forEach(function (c) { map[c.id] = c; });
    var added = 0, updated = 0, skipped = 0;
    (Array.isArray(remoteCases) ? remoteCases : []).forEach(function (c) {
      if (!c || !c.id || !c.title) { skipped++; return; }
      var cur = map[c.id];
      if (!cur) { map[c.id] = c; added++; return; }
      if (caseTime(c) > caseTime(cur)) { map[c.id] = c; updated++; }
      else skipped++;
    });
    var tombstones = loadTombstones();
    if (remoteTomb && typeof remoteTomb === 'object' && !Array.isArray(remoteTomb)) {
      Object.keys(remoteTomb).forEach(function (id) {
        var ts = Number(remoteTomb[id]) || 0;
        if (ts > (Number(tombstones[id]) || 0)) tombstones[id] = ts;
      });
    }
    saveTombstones(tombstones);
    var removed = 0;
    Object.keys(map).forEach(function (id) {
      if (tombstones[id] && Number(tombstones[id]) > caseTime(map[id])) { delete map[id]; removed++; }
    });
    var cases = Object.keys(map).map(function (id) { return map[id]; });
    var teamChanged = mergeTeamFrom(remoteTeam);
    return { cases: cases, added: added, updated: updated, skipped: skipped, removed: removed, teamChanged: teamChanged };
  }

  function importWorkspaceJson(text) {
    try {
      text = String(text == null ? '' : text).trim();
      if (!text) return { ok: false, error: 'No JSON entered' };
      if (text.length > 12 * 1024 * 1024) return { ok: false, error: 'Workspace file is too large (max 12 MB)' };
      var d = JSON.parse(text);
      var cases = Array.isArray(d) ? d : (d && Array.isArray(d.cases) ? d.cases : null);
      if (!cases) return { ok: false, error: 'Workspace JSON must contain a cases array' };
      var res = mergeWorkspace(cases, d && Array.isArray(d.team) ? d.team : null, d && d.tombstones);
      writeCases(res.cases);
      logEvent('imported workspace file (' + cases.length + ' cases; ' + res.added + ' added, ' + res.updated + ' updated)', me);
      if (typeof window.odCollabPollCases === 'function') { try { window.odCollabPollCases(); } catch (e) {} }
      renderPanel();
      channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'import', title: 'workspace file', at: Date.now() });
      updateTopbar();
      setSyncStatus(res.cases.length + ' cases in workspace · ' + res.added + ' added, ' + res.updated + ' updated, ' + res.removed + ' removed');
      return { ok: true, added: res.added, updated: res.updated, conflicts: res.skipped, removed: res.removed, cases: res.cases.length };
    } catch (e) {
      var err = 'Invalid workspace JSON: ' + ((e && e.message) || e);
      setSyncStatus(err);
      return { ok: false, error: err };
    }
  }

  function exportWorkspaceJson() {
    var payload = {
      app: 'Hugin Collab Workspace', version: 1, exportedAt: stamp(),
      exportedBy: { id: me.id, name: me.name, role: me.role },
      team: team, cases: loadLocalCases(), events: events.slice(0, 40), tombstones: loadTombstones()
    };
    return JSON.stringify(payload, null, 2);
  }
  function exportWorkspace() {
    try {
      var blob = new Blob([exportWorkspaceJson()], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hugin-workspace-' + new Date().toISOString().slice(0, 10) + '.hugin-collab.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
      logEvent('exported workspace file', me);
      setSyncStatus('Workspace exported (' + loadLocalCases().length + ' cases).');
      toast('Workspace exported', 'success');
      return true;
    } catch (e) {
      setSyncStatus('Export failed: ' + ((e && e.message) || e));
      return false;
    }
  }

  function syncNow(silent) {
    var cfg = silent ? syncConfig() : saveSyncConfigFromUI();
    if (!cfg.endpoint) {
      var msg = 'No workspace endpoint configured. Live sync works across tabs; export/import workspace JSON for other machines.';
      if (!silent) setSyncStatus(msg);
      return Promise.resolve({ ok: false, error: 'No endpoint' });
    }
    var headers = { 'Accept': 'application/json' };
    if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;
    if (!silent) setSyncStatus('Syncing with ' + cfg.endpoint + ' …');
    var remoteObj = null;
    return Promise.resolve().then(function () {
      return fetch(cfg.endpoint, { method: 'GET', headers: headers, cache: 'no-store' });
    }).then(function (res) {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('GET HTTP ' + res.status);
      return res.json();
    }).then(function (remote) {
      remoteObj = remote && typeof remote === 'object' && !Array.isArray(remote) ? remote : { cases: Array.isArray(remote) ? remote : [] };
      var remoteCases = Array.isArray(remoteObj.cases) ? remoteObj.cases : (Array.isArray(remoteObj) ? remoteObj : []);
      var res = mergeWorkspace(remoteCases, remoteObj.team, remoteObj.tombstones);
      writeCases(res.cases);
      var payload = {
        app: 'Hugin Collab', version: 1,
        workspaceId: remoteObj.workspaceId || 'hugin-local-workspace',
        revision: Date.now(), sentAt: stamp(),
        sentBy: { id: me.id, name: me.name, role: me.role, color: me.color },
        cases: res.cases, team: team, tombstones: loadTombstones()
      };
      var ph = { 'Accept': 'application/json', 'Content-Type': 'application/json' };
      if (cfg.key) ph['Authorization'] = 'Bearer ' + cfg.key;
      return fetch(cfg.endpoint, { method: 'POST', headers: ph, body: JSON.stringify(payload) }).then(function (postRes) {
        if (!postRes.ok) throw new Error('POST HTTP ' + postRes.status);
        return { payload: payload, merge: res };
      });
    }).then(function (out) {
      cfg.lastSyncAt = stamp(); cfg.lastResult = 'ok'; saveSync(cfg);
      logEvent('synced workspace with endpoint (' + out.payload.cases.length + ' cases)', me);
      channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'sync', title: 'workspace sync', at: Date.now() });
      renderPanel();
      updateSyncDetail();
      if (!silent) setSyncStatus('Synced ' + out.payload.cases.length + ' cases (' + out.merge.added + ' added, ' + out.merge.updated + ' updated).');
      return { ok: true, cases: out.payload.cases.length, added: out.merge.added, updated: out.merge.updated, endpoint: cfg.endpoint };
    }).catch(function (err) {
      var msg = 'Sync failed: ' + ((err && err.message) || err);
      cfg.lastResult = msg; saveSync(cfg);
      updateSyncDetail();
      if (!silent) setSyncStatus(msg);
      return { ok: false, error: msg };
    });
  }

  function scheduleCaseBroadcast(actionName, label) {
    if (!me) return;
    clearTimeout(caseTimer);
    var title = label || activeCaseTitle();
    var t = Date.now();
    if (t - lastEditLog > 1200) {
      lastEditLog = t;
      logEvent((MUTATOR_TEXT[actionName] || 'updated workspace') + (title ? ': ' + title : ''), me);
    }
    caseTimer = setTimeout(function () {
      channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: actionName, title: title, at: Date.now() });
    }, 320);
  }
  var MUTATOR_TEXT = {
    huginCaseNew: 'created a case', huginCaseField: 'updated a case', huginCaseAdd: 'added a case entry',
    huginCaseRemove: 'removed a case entry', huginCaseNoteAdd: 'added a case note', huginCaseAddShot: 'added a screenshot',
    huginCaseSnapshot: 'saved a case snapshot', huginCaseDelete: 'deleted a case', huginCaseTagsSave: 'updated case tags',
    huginCaseFolderSave: 'updated case folder', huginFindingAdd: 'added a finding', huginFindingRelate: 'linked findings',
    huginCaseAnonymize: 'anonymized a case', huginCasePurge: 'purged a case', huginRetentionPurge: 'purged expired cases',
    huginCaseImport: 'imported cases', huginCaseImportStandard: 'imported standard cases', huginCaseCapture: 'captured a result to a case'
  };
  function recordDeletions(actionName, ids, res) {
    if (!/_Delete$|Purge$/.test(actionName)) return;
    var check = function () {
      var remaining = {};
      loadLocalCases().forEach(function (c) { remaining[c.id] = true; });
      (ids || []).forEach(function (id) { if (id && !remaining[id]) recordTombstone(id); });
    };
    if (res && typeof res.then === 'function') res.then(check, function () {});
    else check();
  }
  var tombPending = [];
  function installGuards() {
    Object.keys(MUTATOR_TEXT).forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__odCollabWrapped) return;
      var wrapped = function () {
        if (!canEdit()) {
          denyEdit();
          var isAsync = false;
          try { isAsync = orig.constructor && orig.constructor.name === 'AsyncFunction'; } catch (e) {}
          return isAsync ? Promise.resolve(false) : false;
        }
        var args = Array.prototype.slice.call(arguments);
        var tombIds = [];
        if (name === 'huginCaseDelete') { var c0 = activeCase(); if (c0) tombIds = [c0.id]; }
        else if (name === 'huginCasePurge') { if (args[0]) tombIds = [String(args[0])]; }
        else if (name === 'huginRetentionPurge') { tombIds = loadLocalCases().map(function (c) { return c.id; }); }
        var res = orig.apply(this, args);
        if (/_Delete$|Purge$/.test(name)) recordDeletions(name, tombIds, res);
        if (typeof res === 'object' && res && typeof res.then === 'function') {
          return res.then(function (v) { scheduleCaseBroadcast(name); return v; }, function (e) { throw e; });
        }
        scheduleCaseBroadcast(name);
        return res;
      };
      wrapped.__odCollabWrapped = true;
      window[name] = wrapped;
    });
  }

  function scheduleReloadCases() {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(function () {
      reloadTeamKeepActive();
      if (typeof window.huginCaseReload === 'function') { try { window.huginCaseReload(); } catch (e) {} }
      renderPanel();
      updateTopbar();
    }, 110);
  }

  function onChannelMessage(ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'presence') {
      if (msg.tab && msg.tab !== tabId && msg.member && msg.member.id) {
        presence[msg.tab] = { memberId: msg.member.id, at: Date.now() };
        updatePresenceUI();
      }
    } else if (msg.type === 'leave') {
      if (msg.tab) delete presence[msg.tab];
      updatePresenceUI();
    } else if (msg.type === 'event') {
      if (msg.event && msg.event.id) {
        if (!events.some(function (x) { return x.id === msg.event.id; })) { events.unshift(msg.event); events = events.slice(0, 120); }
        renderActivity();
      }
    } else if (msg.type === 'cases') {
      scheduleReloadCases();
    } else if (msg.type === 'team') {
      reloadTeamKeepActive();
      renderPanel();
      updateTopbar();
    }
  }

  function buildOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'od-collab-overlay';
    overlay.className = 'od-collab-overlay';
    overlay.hidden = true;
    overlay.innerHTML = '<div class="od-collab-panel" id="od-collab-panel" role="dialog" aria-modal="true" aria-labelledby="od-collab-title">' +
      '<div class="od-collab-head"><div><div class="od-collab-kicker">HUGIN // WORKSPACE</div><h3 id="od-collab-title">Collaboration</h3></div>' +
      '<button type="button" id="od-collab-close" class="btn btn-secondary btn-sm" aria-label="Close collaboration">Close</button></div>' +
      '<div id="od-collab-role-banner" class="od-collab-role-banner"></div>' +
      '<div class="od-collab-section"><h4>Your identity</h4>' +
      '<div class="od-collab-id-row">' +
      '<span id="od-collab-avatar" class="od-collab-avatar" aria-hidden="true"></span>' +
      '<div style="flex:1;min-width:180px;"><label for="od-collab-active-select">Active user (this tab)</label><select id="od-collab-active-select"></select></div>' +
      '<div style="min-width:150px;"><label for="od-collab-name">Display name</label><input id="od-collab-name" type="text" maxlength="60" /></div>' +
      '<div><label for="od-collab-color">Colour</label><input id="od-collab-color" type="color" /></div>' +
      '</div><div class="od-plugin-actions" style="margin-top:8px;"><label class="od-file-pick"><span>Upload profile photo</span><input type="file" id="od-collab-avatar-file" class="od-file-native" accept="image/*" /></label><button type="button" id="od-collab-avatar-remove" class="btn btn-secondary btn-sm">Remove photo</button><span id="od-collab-avatar-status" class="small-muted" role="status" aria-live="polite"></span></div>' +
      '<p class="small-muted" style="margin:6px 0 0;">Role: <span id="od-collab-role-badge" class="od-collab-role"></span> · <span id="od-collab-presence"></span></p></div>' +
      '<div class="od-collab-section"><h4>Team members &amp; roles</h4>' +
      '<p id="od-collab-team-hint" class="small-muted" style="margin:0 0 6px;"></p>' +
      '<div id="od-collab-team-list" class="od-collab-team-list"></div>' +
      '<div class="od-collab-add-row"><div class="form-group" style="margin:0;flex:1;min-width:150px;"><label for="od-collab-member-name">New member</label><input id="od-collab-member-name" type="text" maxlength="60" placeholder="Name" /></div>' +
      '<div class="form-group" style="margin:0;"><label for="od-collab-member-role">Role</label><select id="od-collab-member-role"><option value="editor">Editor</option><option value="viewer">Viewer</option><option value="owner">Owner</option></select></div>' +
      '<button type="button" id="od-collab-member-add" class="btn btn-success btn-sm">Add member</button></div>' +
      '<p class="small-muted" style="margin:6px 0 0;">Owners manage the team and cases; editors can edit cases; viewers are read-only. Each browser tab can run as a different active user to try live collaboration.</p></div>' +
      '<div class="od-collab-section"><h4>Active case</h4><div id="od-collab-case-info" class="small-muted" style="margin-bottom:6px;"></div>' +
      '<div class="od-collab-add-row"><div class="form-group" style="margin:0;flex:1;min-width:170px;"><label for="od-collab-case-assignee">Assign owner</label><select id="od-collab-case-assignee"></select></div>' +
      '<button type="button" id="od-collab-case-assign" class="btn btn-secondary btn-sm">Assign to active case</button></div></div>' +
      '<div class="od-collab-section"><h4>Live sync &amp; workspace endpoint</h4>' +
      '<p class="small-muted" style="margin:0 0 8px;">Open tabs in this browser share case changes live. For other machines, connect a JSON workspace endpoint (GET returns the workspace, POST saves it) or export/import a workspace file. Newer case updates win by updatedAt; the API key is stored only in this browser.</p>' +
      '<div class="od-plugin-form-grid">' +
      '<div class="form-group od-plugin-span"><label for="od-collab-endpoint">Workspace endpoint URL (optional)</label><input id="od-collab-endpoint" type="url" placeholder="https://sync.example.com/workspace" /></div>' +
      '<div class="form-group"><label for="od-collab-key">API key / bearer token (optional)</label><input id="od-collab-key" type="password" autocomplete="off" /></div>' +
      '<div class="form-group" style="display:flex;align-items:end;"><label class="od-collab-check" for="od-collab-autosync" style="display:flex;gap:6px;align-items:center;margin:0;"><input type="checkbox" id="od-collab-autosync" /> Auto sync every 30 s</label></div>' +
      '</div>' +
      '<div class="od-plugin-actions"><button type="button" id="od-collab-sync-btn" class="btn btn-success btn-sm">Sync now</button>' +
      '<button type="button" id="od-collab-export-btn" class="btn btn-secondary btn-sm">Export workspace</button>' +
      '<label class="od-file-pick"><span>Import workspace file</span><input type="file" id="od-collab-import-file" class="od-file-native" accept=".json,application/json" /></label></div>' +
      '<div id="od-collab-sync-status" class="small-muted" role="status" aria-live="polite" style="margin-top:6px;"></div>' +
      '<div id="od-collab-sync-detail" class="small-muted" style="margin-top:4px;"></div></div>' +
      '<div class="od-collab-section"><h4>Activity</h4><div id="od-collab-activity" class="od-collab-activity"></div></div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closePanel(); });
    $('od-collab-close').addEventListener('click', closePanel);
    $('od-collab-active-select').addEventListener('change', function () { setActive(this.value); });
    $('od-collab-name').addEventListener('change', function () { setName(this.value); });
    $('od-collab-color').addEventListener('change', function () { setColor(this.value); });
    $('od-collab-avatar-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      uploadAvatarFile(f);
      e.target.value = '';
    });
    $('od-collab-avatar-remove').addEventListener('click', function () { removeAvatar(); });
    $('od-collab-member-add').addEventListener('click', function () {
      var inp = $('od-collab-member-name');
      if (addMember(inp ? inp.value : '', val('od-collab-member-role'))) { if (inp) inp.value = ''; }
    });
    $('od-collab-case-assign').addEventListener('click', function () { assignCase(val('od-collab-case-assignee')); });
    $('od-collab-endpoint').addEventListener('change', function () { saveSyncConfigFromUI(); updateSyncDetail(); });
    $('od-collab-key').addEventListener('change', function () { saveSyncConfigFromUI(); });
    $('od-collab-autosync').addEventListener('change', function () { saveSyncConfigFromUI(); setupAutoSync(); updateSyncDetail(); });
    $('od-collab-sync-btn').addEventListener('click', function () { syncNow(false); });
    $('od-collab-export-btn').addEventListener('click', exportWorkspace);
    $('od-collab-import-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { importWorkspaceJson(String(rd.result || '')); };
      rd.onerror = function () { setSyncStatus('Could not read the workspace file.'); };
      rd.readAsText(f);
      e.target.value = '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay && !overlay.hidden) closePanel();
    });
    return overlay;
  }
  function val(id) { var e = $(id); return e ? String(e.value || '') : ''; }

  function renderTeamList() {
    var box = $('od-collab-team-list');
    if (!box) return;
    var owner = role() === 'owner';
    var hint = $('od-collab-team-hint');
    if (hint) hint.textContent = owner ? 'As owner you can add members, change roles and remove members.' : 'Only an owner can add members or change roles.';
    box.innerHTML = '';
    team.forEach(function (m) {
      var row = document.createElement('div');
      row.className = 'od-collab-member';
      row.setAttribute('data-member-id', m.id);
      var av;
      if (m.avatar) {
        av = document.createElement('img');
        av.className = 'od-collab-mini-avatar photo';
        av.src = m.avatar;
        av.alt = '';
      } else {
        av = document.createElement('span');
        av.className = 'od-collab-mini-avatar';
        av.style.background = m.color;
        av.textContent = String(m.name || '?').trim().slice(0, 2).toUpperCase();
      }
      var dot = document.createElement('span');
      dot.className = 'od-collab-online-dot';
      dot.setAttribute('data-od-collab-online', m.id);
      var nm = document.createElement('strong');
      nm.textContent = m.name + (m.id === me.id ? ' (you)' : '');
      var sel = document.createElement('select');
      sel.className = 'od-collab-role-select';
      sel.setAttribute('aria-label', 'Role for ' + m.name);
      ['owner', 'editor', 'viewer'].forEach(function (r) {
        var o = document.createElement('option');
        o.value = r; o.textContent = r.charAt(0).toUpperCase() + r.slice(1);
        if (r === m.role) o.selected = true;
        sel.appendChild(o);
      });
      sel.disabled = !owner;
      sel.addEventListener('change', function () { setRole(m.id, sel.value); });
      row.appendChild(av); row.appendChild(dot); row.appendChild(nm); row.appendChild(sel);
      if (owner && m.id !== me.id) {
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'btn btn-secondary btn-sm';
        del.textContent = 'Remove';
        del.addEventListener('click', function () { removeMember(m.id); });
        row.appendChild(del);
      }
      box.appendChild(row);
    });
    updatePresenceUI();
  }

  function renderCaseSection() {
    var info = $('od-collab-case-info');
    var sel = $('od-collab-case-assignee');
    var btn = $('od-collab-case-assign');
    var c = activeCase();
    if (info) {
      info.textContent = c ? 'Active case: "' + (c.title || c.id) + '" · owner: ' + (c.owner || 'unassigned') +
        (c.updatedAt ? ' · updated ' + (function () { try { return new Date(c.updatedAt).toLocaleString(); } catch (e) { return c.updatedAt; } })() : '')
        : 'No active case in Case Management. Open or create a case first.';
    }
    if (sel) {
      sel.innerHTML = '';
      team.forEach(function (m) {
        var o = document.createElement('option');
        o.value = m.id; o.textContent = m.name + ' (' + m.role + ')';
        if (c && m.name === (c.owner || '')) o.selected = true;
        sel.appendChild(o);
      });
      sel.disabled = !c || !canEdit();
    }
    if (btn) btn.disabled = !c || !canEdit();
  }

  function renderSyncInputs() {
    var cfg = syncConfig();
    var ep = $('od-collab-endpoint'), key = $('od-collab-key'), auto = $('od-collab-autosync');
    if (ep) ep.value = cfg.endpoint;
    if (key) key.value = cfg.key;
    if (auto) auto.checked = !!cfg.auto;
    updateSyncDetail();
  }

  function renderPanel() {
    if (!overlay || overlay.hidden || !me) return;
    var sel = $('od-collab-active-select');
    if (sel) {
      sel.innerHTML = '';
      team.forEach(function (m) {
        var o = document.createElement('option');
        o.value = m.id; o.textContent = m.name + ' (' + m.role + ')';
        if (m.id === me.id) o.selected = true;
        sel.appendChild(o);
      });
      sel.value = me.id;
    }
    var nm = $('od-collab-name'); if (nm) nm.value = me.name;
    var col = $('od-collab-color'); if (col) col.value = me.color;
    var av = $('od-collab-avatar');
    if (av) {
      av.innerHTML = '';
      av.classList.toggle('photo', !!me.avatar);
      if (me.avatar) {
        var avImg = document.createElement('img');
        avImg.src = me.avatar;
        avImg.alt = '';
        av.appendChild(avImg);
        av.style.background = '';
      } else {
        av.style.background = me.color;
        av.textContent = String(me.name || '?').trim().slice(0, 2).toUpperCase();
      }
    }
    var remBtn = $('od-collab-avatar-remove');
    if (remBtn) remBtn.disabled = !me.avatar;
    var avStatus = $('od-collab-avatar-status');
    if (avStatus) avStatus.textContent = me.avatar ? 'Profile photo set.' : 'No photo – initials are shown.';
    renderRoleBanner();
    renderTeamList();
    renderCaseSection();
    renderSyncInputs();
    renderActivity();
    updatePresenceUI();
  }

  function setAvatarStatus(msg) { var e = $('od-collab-avatar-status'); if (e) e.textContent = msg || ''; }
  function resizeAvatarFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//i.test(file.type || '')) { reject(new Error('Choose an image file.')); return; }
      if (file.size > 8 * 1024 * 1024) { reject(new Error('Image is too large (max 8 MB).')); return; }
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('Could not read the image file.')); };
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
            if (!sw || !sh) throw new Error('Image has no dimensions.');
            var outSize = 128;
            var c = document.createElement('canvas');
            c.width = outSize; c.height = outSize;
            var ctx = c.getContext('2d');
            if (!ctx) throw new Error('Canvas unavailable.');
            var side = Math.min(sw, sh), sx = (sw - side) / 2, sy = (sh - side) / 2;
            ctx.drawImage(img, sx, sy, side, side, 0, 0, outSize, outSize);
            var data = c.toDataURL('image/jpeg', 0.82);
            if (data.length > 45000) data = c.toDataURL('image/jpeg', 0.65);
            if (data.length > 60000) throw new Error('Image is too large after resizing.');
            resolve(data);
          } catch (e) { reject(e); }
        };
        img.onerror = function () { reject(new Error('Could not decode the image.')); };
        img.src = String(fr.result || '');
      };
      fr.readAsDataURL(file);
    });
  }
  function uploadAvatarFile(file) {
    if (!me) return Promise.resolve(null);
    setAvatarStatus('Processing profile photo…');
    return resizeAvatarFile(file).then(function (dataUrl) {
      me.avatar = dataUrl;
      me.updatedAt = stamp();
      saveTeam();
      logEvent('uploaded a profile photo', me);
      channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
      renderPanel();
      setAvatarStatus('Profile photo updated.');
      updateTopbar();
      return dataUrl;
    }).catch(function (err) {
      setAvatarStatus('Photo upload failed: ' + ((err && err.message) || err));
      return null;
    });
  }
  function removeAvatar() {
    if (!me) return false;
    if (!me.avatar) { setAvatarStatus('No profile photo to remove.'); return false; }
    me.avatar = '';
    me.updatedAt = stamp();
    saveTeam();
    logEvent('removed profile photo', me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    setAvatarStatus('Profile photo removed.');
    updateTopbar();
    return true;
  }

  function openPanel() {
    if (!initDone) initCollab();
    buildOverlay();
    overlay.hidden = false;
    var btn = $('od-collab-btn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    renderPanel();
    announcePresence();
    var c = $('od-collab-close'); if (c) setTimeout(function () { try { c.focus(); } catch (e) {} }, 30);
  }
  function closePanel() {
    if (!overlay) return;
    overlay.hidden = true;
    var btn = $('od-collab-btn');
    if (btn) { btn.setAttribute('aria-expanded', 'false'); try { btn.focus(); } catch (e) {} }
  }

  function setActive(id) {
    var m = team.find(function (x) { return x.id === id; });
    if (!m) { renderPanel(); return false; }
    me = m;
    ssSet(ACTIVE_SKEY, me.id);
    lsSet('hugin_actor_v1', me.name);
    announcePresence();
    logEvent('switched active user to ' + me.name + ' (' + me.role + ')', me);
    renderPanel();
    updateTopbar();
    return true;
  }
  function setName(name) {
    name = String(name || '').trim().slice(0, 60);
    if (!name) { toast('Enter a display name.', 'warn'); renderPanel(); return false; }
    var old = me.name;
    me.name = name; me.updatedAt = stamp();
    saveTeam();
    lsSet('hugin_actor_v1', me.name);
    logEvent('renamed ' + (old || 'user') + ' to ' + me.name, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    return true;
  }
  function setColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(String(color || ''))) return false;
    me.color = String(color); me.updatedAt = stamp();
    saveTeam();
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    return true;
  }
  function addMember(name, r) {
    if (role() !== 'owner') { toast('Only an owner can add team members.', 'warn'); return null; }
    name = String(name || '').trim().slice(0, 60);
    if (!name) { toast('Enter a member name.', 'warn'); return null; }
    if (ROLES.indexOf(r) < 0) r = 'editor';
    if (team.length >= 30) { toast('Team limit reached (max 30 members).', 'warn'); return null; }
    var m = { id: uid('u'), name: name, role: r, color: COLORS[team.length % COLORS.length], createdAt: stamp(), updatedAt: stamp() };
    team.push(m);
    saveTeam();
    logEvent('added team member ' + name + ' (' + r + ')', me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return m;
  }
  function removeMember(id) {
    if (role() !== 'owner') { toast('Only an owner can remove team members.', 'warn'); return false; }
    var idx = -1;
    for (var i = 0; i < team.length; i++) if (team[i].id === id) { idx = i; break; }
    if (idx < 0) return false;
    if (team[idx].id === me.id) { toast('Switch to another user before removing yourself.', 'warn'); return false; }
    if (team[idx].role === 'owner' && ownerCount() <= 1) { toast('The workspace needs at least one owner.', 'warn'); return false; }
    var name = team[idx].name;
    team.splice(idx, 1);
    saveTeam();
    logEvent('removed team member ' + name, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }
  function setRole(id, r) {
    if (role() !== 'owner') { toast('Only an owner can change team roles.', 'warn'); renderPanel(); return false; }
    if (ROLES.indexOf(r) < 0) { renderPanel(); return false; }
    var m = team.find(function (x) { return x.id === id; });
    if (!m) { renderPanel(); return false; }
    if (m.role === 'owner' && r !== 'owner' && ownerCount() <= 1) { toast('The workspace needs at least one owner.', 'warn'); renderPanel(); return false; }
    m.role = r; m.updatedAt = stamp();
    saveTeam();
    logEvent('changed role for ' + m.name + ' to ' + r, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }
  function assignCase(memberId) {
    if (!canEdit()) { denyEdit(); return false; }
    var m = team.find(function (x) { return x.id === memberId; });
    if (!m) { toast('Choose a team member first.', 'warn'); return false; }
    var c = activeCase();
    if (!c) { toast('No active case in Case Management.', 'warn'); return false; }
    if (typeof window.huginCaseField === 'function') window.huginCaseField('owner', m.name);
    logEvent('assigned case "' + (c.title || c.id) + '" to ' + m.name, me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'assign', title: c.title || c.id, at: Date.now() });
    renderPanel();
    return true;
  }

  function initCollab() {
    if (initDone) return;
    initDone = true;
    ensureTeam();
    loadEvents();
    installGuards();
    try {
      if (typeof BroadcastChannel === 'function') {
        channel = new BroadcastChannel('hugin_collab_v1');
        channel.onmessage = onChannelMessage;
      }
    } catch (e) { channel = null; }
    window.addEventListener('storage', function (e) {
      if (!e || !e.key) return;
      if (e.key === CASE_KEY) scheduleReloadCases();
      else if (e.key === TEAM_KEY) { reloadTeamKeepActive(); renderPanel(); updateTopbar(); }
      else if (e.key === EVENT_KEY) { loadEvents(); renderActivity(); }
    });
    window.addEventListener('beforeunload', function () {
      channelPost({ type: 'leave', tab: tabId, memberId: me ? me.id : '' });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { announcePresence(); setupAutoSync(); }
    });
    announcePresence();
    setInterval(function () { announcePresence(); }, 4500);
    setupAutoSync();
    updateTopbar();
  }

  window.odCollabToggle = function () {
    if (overlay && !overlay.hidden) closePanel(); else openPanel();
  };
  window.odCollabOpen = openPanel;
  window.odCollabClose = closePanel;
  window.odCollabRole = role;
  window.odCollabCanEdit = canEdit;
  window.odCollabMe = function () { return me ? JSON.parse(JSON.stringify(me)) : null; };
  window.odCollabTeam = function () { return team.map(function (m) { return JSON.parse(JSON.stringify(m)); }); };
  window.odCollabSetActive = setActive;
  window.odCollabSetName = setName;
  window.odCollabSetColor = setColor;
  window.odCollabUploadAvatar = uploadAvatarFile;
  window.odCollabRemoveAvatar = removeAvatar;
  window.odCollabAddMember = addMember;
  window.odCollabRemoveMember = removeMember;
  window.odCollabSetRole = setRole;
  window.odCollabAssignCase = assignCase;
  window.odCollabSyncNow = syncNow;
  window.odCollabSaveSyncConfig = saveSyncConfigFromUI;
  window.odCollabSyncConfig = syncConfig;
  window.odCollabExportJson = exportWorkspaceJson;
  window.odCollabExport = exportWorkspace;
  window.odCollabImportJson = importWorkspaceJson;
  window.odCollabLogEvent = logEvent;
  window.odCollabEvents = function () { return events.slice(0, 120); };
  window.odCollabOnlineIds = function () { return Object.keys(onlineMemberIds()); };
  window.odCollabPollCases = function () { reloadTeamKeepActive(); if (typeof window.huginCaseReload === 'function') { try { window.huginCaseReload(); } catch (e) {} } };

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else setTimeout(fn, 0);
  }
  ready(function () {
    initCollab();
    renderPanel();
  });
})();
