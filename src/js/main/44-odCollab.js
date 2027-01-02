/* ===== v9.683: collaboration - team roles, live tab sync, workspace endpoint, activity ===== */
(function () {
  'use strict';
  var TEAM_KEY = 'hugin_collab_team_v1';
  var ACTIVE_SKEY = 'hugin_collab_active_v1';
  var SYNC_KEY = 'hugin_collab_sync_v1';
  var EVENT_KEY = 'hugin_collab_events_v1';
  var TOMB_KEY = 'hugin_collab_tombstones_v1';
  var READ_KEY = 'hugin_collab_reads_v1';
  var PRESENCE_KEY = 'hugin_collab_presence_v1';
  var REPORTS_KEY = 'hugin_collab_reports_v1';
  var REPORT_TOMB_KEY = 'hugin_collab_report_tombstones_v1';
  var CONFLICTS_KEY = 'hugin_collab_conflicts_v1';
  var DIRTY_KEY = 'hugin_collab_dirty_v1';
  var RES_META_KEY = 'hugin_collab_resource_meta_v1';
  var USER_PRESETS_KEY = 'hugin-usertab-presets-v1';
  var CASE_KEY = 'hugin_case_management_v1';
  var ROLES = ['owner', 'editor', 'viewer'];
  var COLORS = ['#22d3ee', '#a78bfa', '#4ade80', '#fb7185', '#fbbf24', '#f472b6', '#60a5fa', '#2dd4bf'];
  var team = [];
  var me = null;
  var events = [];
  var overlay = null;
  var collabLastFocus = null;
  var channel = null;
  var tabId = 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  var presence = {};
  var reads = {};
  var reports = [];
  var conflicts = [];
  var pendingAttachments = [];
  var activityFilter = '';
  var initializedSyncPass = false;
  var myEditing = { caseId: '', until: 0 };
  var collabTab = 'overview';
  var presenceTimer = null;
  var caseTimer = null;
  var reloadTimer = null;
  var lastEditLog = 0;
  var syncTimer = null;
  var retryTimer = null;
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
  function collabNotify(title, body, kind) {
    toast(String(title || '') + (body ? ': ' + body : ''), kind || 'success');
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && syncConfig().notifyBrowser) {
        new Notification(String(title || 'Hugin Collaboration'), { body: String(body || '') });
      }
    } catch (e) {}
  }
  async function askConfirm(message, opts) {
    opts = opts || {};
    if (window.odAsk) { try { return await window.odAsk(message, opts); } catch (e) { return false; } }
    try { return window.confirm(message); } catch (e) { return false; }
  }
  function parse(raw, def) { try { var v = JSON.parse(raw); return v == null ? def : v; } catch (e) { return def; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function cleanAvatar(v) {
    var s = String(v == null ? '' : v);
    return /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= 60000 ? s : '';
  }
  function safeAvatar(v) { return cleanAvatar(v); }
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

  function authTeamActiveList() {
    if (typeof window.odTeamAuthCollabTeam === 'function') {
      try {
        var list = window.odTeamAuthCollabTeam();
        if (Array.isArray(list) && list.length) return cleanTeam(list.map(function (m) { return Object.assign({}, m, { color: m.color || COLORS[0] }); }));
      } catch (e) {}
    }
    return null;
  }
  function teamManagedByAuth() { return !!authTeamActiveList(); }

  function ensureTeam(activeId) {
    var authList = authTeamActiveList();
    if (authList) {
      team = authList;
      if (!team.some(function (m) { return m.role === 'owner'; })) team[0].role = 'owner';
      var forcedAuth = (typeof window.odTeamAuthCollabMemberId === 'function') ? window.odTeamAuthCollabMemberId() : '';
      me = team.find(function (m) { return m.id === forcedAuth; }) || team.find(function (m) { return m.role === 'owner'; }) || team[0];
      ssSet(ACTIVE_SKEY, me.id);
      return;
    }
    var raw = cleanTeam(parse(lsGet(TEAM_KEY), []));
    if (!raw.length) {
      var actor = lsGet('hugin_actor_v1') || '';
      raw = [{ id: uid('u'), name: String(actor).slice(0, 60) || 'Local owner', role: 'owner', color: COLORS[0], createdAt: stamp(), updatedAt: stamp() }];
    }
    if (!raw.some(function (m) { return m.role === 'owner'; })) raw[0].role = 'owner';
    team = raw;
    var forced = (typeof window.odTeamAuthCollabMemberId === 'function') ? window.odTeamAuthCollabMemberId() : '';
    var want = forced || activeId || ssGet(ACTIVE_SKEY) || '';
    me = team.find(function (m) { return m.id === want; }) || team.find(function (m) { return m.role === 'owner'; }) || team[0];
    ssSet(ACTIVE_SKEY, me.id);
    saveTeam();
  }
  function reloadTeamKeepActive() {
    var authList = authTeamActiveList();
    if (authList) {
      team = authList;
      if (!team.some(function (m) { return m.role === 'owner'; })) team[0].role = 'owner';
      var forcedAuth = (typeof window.odTeamAuthCollabMemberId === 'function') ? window.odTeamAuthCollabMemberId() : '';
      me = team.find(function (m) { return m.id === forcedAuth; }) || team.find(function (m) { return m.role === 'owner'; }) || team[0];
      ssSet(ACTIVE_SKEY, me.id);
      return;
    }
    var keep = (typeof window.odTeamAuthCollabMemberId === 'function' && window.odTeamAuthCollabMemberId()) || (me ? me.id : '');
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
  function denyCaseEdit() { toast('No edit access to this case. Ask a case owner to add you as editor.', 'warn'); }
  function memberById(id) { return team.find(function (m) { return m.id === id; }) || null; }
  function findCaseById(id) {
    if (!id) return null;
    var list = loadLocalCases();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function caseMeta(c) {
    var col = (c && c.collab && typeof c.collab === 'object') ? c.collab : {};
    var members = {};
    if (col.members && typeof col.members === 'object' && !Array.isArray(col.members)) {
      Object.keys(col.members).forEach(function (id) {
        var r = col.members[id];
        if (r === 'owner' || r === 'editor' || r === 'viewer') members[id] = r;
      });
    }
    return { restricted: col.restricted === true, members: members };
  }
  function caseRoleFor(c, memberId) {
    var mid = memberId || (me && me.id);
    if (!mid) return 'viewer';
    var base;
    if (me && mid === me.id) base = role();
    else {
      var mm = memberById(mid);
      base = mm ? mm.role : 'viewer';
    }
    if (base === 'viewer') return 'viewer';
    if (base === 'owner') return 'owner';
    var meta = caseMeta(c);
    if (!meta.restricted) return base;
    return meta.members[mid] || 'none';
  }
  function canEditCase(c) { var r = caseRoleFor(c, me && me.id); return r === 'owner' || r === 'editor'; }
  function canManageCase(c) { return caseRoleFor(c, me && me.id) === 'owner'; }

  function loadEvents() {
    var e = parse(lsGet(EVENT_KEY), []);
    events = Array.isArray(e) ? e.filter(function (x) { return x && x.text; }).slice(0, 120) : [];
  }
  function saveEvents() { lsSet(EVENT_KEY, JSON.stringify(events.slice(0, 120))); }
  function loadReports() {
    var r = parse(lsGet(REPORTS_KEY), []);
    reports = Array.isArray(r) ? r.filter(function (x) { return x && x.id && x.targetName && x.reason; }).slice(0, 100) : [];
  }
  function saveReports() { lsSet(REPORTS_KEY, JSON.stringify(reports.slice(0, 100))); }
  function visibleReports() {
    if (!me) return [];
    if (role() === 'owner') return reports.slice();
    return reports.filter(function (r) { return r.reporterId === me.id; });
  }
  function openReportCount() {
    return visibleReports().filter(function (r) { return r.status !== 'resolved'; }).length;
  }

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

  function loadReads() {
    var r = parse(lsGet(READ_KEY), {});
    reads = (r && typeof r === 'object' && !Array.isArray(r)) ? r : {};
  }
  function saveReads() { lsSet(READ_KEY, JSON.stringify(reads)); }
  function isCommentRead(cid) {
    var m = me ? reads[me.id] : null;
    return !!(m && cid && m[cid]);
  }
  function markCommentRead(cid) {
    if (!me || !cid) return;
    if (!reads[me.id]) reads[me.id] = {};
    if (!reads[me.id][cid]) { reads[me.id][cid] = Date.now(); saveReads(); }
  }
  function unreadComments() {
    if (!me) return 0;
    var n = 0;
    loadLocalCases().forEach(function (c) {
      if (caseRoleFor(c, me.id) === 'none') return;
      (Array.isArray(c.comments) ? c.comments : []).forEach(function (cm) {
        if (cm && cm.id && cm.authorId !== me.id && !isCommentRead(cm.id)) n++;
      });
    });
    return n;
  }
  function parseMentions(text) {
    var out = [];
    team.forEach(function (m) {
      if (!m.name) return;
      var pat = m.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
      var re = new RegExp('(^|[^A-Za-z0-9_])@' + pat + '(?=$|[^A-Za-z0-9_])', 'i');
      if (re.test(text) && out.indexOf(m.id) < 0) out.push(m.id);
    });
    return out;
  }
  function formatCommentText(text) {
    var html = esc(text);
    team.slice().sort(function (a, b) { return String(b.name || '').length - String(a.name || '').length; })
      .forEach(function (m) {
        var nm = esc(m.name || '');
        if (!nm) return;
        var pat = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
        var re = new RegExp('(^|[^A-Za-z0-9_])@(' + pat + ')(?=$|[^A-Za-z0-9_])', 'gi');
        html = html.replace(re, function (match, pre, name) { return pre + '<span class="od-collab-mention">@' + name + '</span>'; });
      });
    return html;
  }
  function setCommentStatus(msg) { var e = $('od-collab-comment-status'); if (e) e.textContent = msg || ''; }
  function setCaseStatus(msg) { var e = $('od-collab-case-status'); if (e) e.textContent = msg || ''; }
  function saveCaseObject(c) {
    if (!c || !c.id) return false;
    var list = loadLocalCases();
    var copy = JSON.parse(JSON.stringify(c));
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === c.id) { idx = i; break; }
    if (idx >= 0) list[idx] = copy; else list.push(copy);
    writeCases(list);
    return true;
  }
  function addComment(text, targetType, targetId, attachments) {
    var c = activeCase();
    if (role() === 'viewer') { denyEdit(); setCommentStatus('Viewers cannot write comments.'); return false; }
    if (!c) { setCommentStatus('Open a case in Case Management first.'); return false; }
    if (!canEditCase(c)) { denyCaseEdit(); setCommentStatus('No edit access to this case.'); return false; }
    text = String(text == null ? '' : text).trim().slice(0, 2000);
    var atts = [];
    if (Array.isArray(attachments)) {
      attachments.slice(0, 5).forEach(function (a) {
        if (a && a.name && typeof a.dataUrl === 'string' && /^data:/i.test(a.dataUrl) && a.dataUrl.length <= 800000) {
          atts.push({ name: String(a.name).slice(0, 120), type: String(a.type || 'application/octet-stream').slice(0, 80), size: Number(a.size) || 0, dataUrl: a.dataUrl });
        }
      });
    }
    if (!text && !atts.length) { setCommentStatus('Write a comment or attach a file first.'); return false; }
    if (targetType !== 'finding') { targetType = 'case'; targetId = ''; }
    var targetTitle = String(c.title || c.id);
    if (targetType === 'finding') {
      var f = (Array.isArray(c.findings) ? c.findings : []).find(function (x) { return x.id === targetId; });
      if (!f) { targetType = 'case'; targetId = ''; }
      else targetTitle = String(f.title || f.value || f.id).slice(0, 120);
    }
    var mentions = parseMentions(text);
    var comment = {
      id: uid('c'), at: stamp(), updatedAt: stamp(), authorId: me.id, authorName: me.name,
      text: text, targetType: targetType, targetId: targetId, targetTitle: targetTitle, mentions: mentions, attachments: atts
    };
    c.comments = Array.isArray(c.comments) ? c.comments : [];
    c.comments.push(comment);
    c.updatedAt = stamp();
    saveCaseObject(c);
    recordCaseVersion(activeCase(), 'comment added');
    markWorkspaceDirty(c.id);
    logEvent('commented on ' + (targetType === 'finding' ? 'finding' : 'case') + ' "' + targetTitle + '"' +
      (mentions.length ? ' (' + mentions.map(function (id) { var m = memberById(id); return '@' + (m ? m.name : id); }).join(', ') + ')' : ''), me);
    markEditing(c);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'comment', title: c.title || c.id, at: Date.now(), notifyTo: mentions, notifyBody: me.name + ' on ' + targetTitle + ': ' + (text || (atts.length + ' attachment(s)')).slice(0, 160) });
    renderPanel();
    setCommentStatus('Comment added.');
    updateTopbar();
    return comment;
  }
  function renderComments() {
    var info = $('od-collab-comment-case'), targetSel = $('od-collab-comment-target');
    var ta = $('od-collab-comment-text'), addBtn = $('od-collab-comment-add'), list = $('od-collab-comment-list');
    if (!info || !targetSel || !list) return;
    var c = activeCase();
    if (!c) {
      info.textContent = 'No active case in Case Management. Open a case to read or write comments.';
      targetSel.innerHTML = ''; targetSel.disabled = true;
      if (ta) ta.disabled = true;
      if (addBtn) addBtn.disabled = true;
      list.innerHTML = '<p class="small-muted" style="margin:0;">No case selected.</p>';
      return;
    }
    var access = caseRoleFor(c, me.id);
    if (access === 'none') {
      info.textContent = 'Restricted case "' + (c.title || c.id) + '" – you are not on the access list. Ask a case owner to add you.';
      targetSel.innerHTML = ''; targetSel.disabled = true;
      if (ta) ta.disabled = true;
      if (addBtn) addBtn.disabled = true;
      list.innerHTML = '<p class="small-muted" style="margin:0;">Comments are hidden for restricted cases.</p>';
      return;
    }
    var editable = canEditCase(c);
    info.textContent = 'Comments on "' + (c.title || c.id) + '" · writing as ' + me.name + ' (' + role() + ')' + (editable ? '' : ' · read-only');
    var prev = targetSel.value;
    targetSel.innerHTML = '';
    var oc = document.createElement('option');
    oc.value = 'case:'; oc.textContent = 'Case: ' + (c.title || c.id);
    targetSel.appendChild(oc);
    (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) {
      var o = document.createElement('option');
      o.value = 'finding:' + f.id;
      o.textContent = 'Finding: ' + String(f.title || f.value || f.id).slice(0, 80);
      targetSel.appendChild(o);
    });
    var hasPrev = false;
    for (var i = 0; i < targetSel.options.length; i++) if (targetSel.options[i].value === prev) { hasPrev = true; break; }
    targetSel.value = hasPrev ? prev : 'case:';
    targetSel.disabled = !editable;
    if (ta) ta.disabled = !editable;
    if (addBtn) addBtn.disabled = !editable;
    var comments = Array.isArray(c.comments) ? c.comments.slice() : [];
    comments.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    if (!comments.length) {
      list.innerHTML = '<p class="small-muted" style="margin:0;">No comments yet. Use @Name to mention a teammate.</p>';
      return;
    }
    list.innerHTML = comments.map(function (cm) {
      var author = memberById(cm.authorId) || { name: cm.authorName || 'Member', color: COLORS[0], avatar: '' };
      var mine = me && cm.authorId === me.id;
      var mentionMe = Array.isArray(cm.mentions) && me && cm.mentions.indexOf(me.id) >= 0;
      var targetLabel = cm.targetType === 'finding' ? ('Finding: ' + (cm.targetTitle || 'finding')) : 'Case';
      var time = '';
      try { time = new Date(cm.at).toLocaleString(); } catch (e) {}
      var av = safeAvatar(author.avatar)
        ? '<img class="od-collab-mini-avatar photo" src="' + esc(safeAvatar(author.avatar)) + '" alt="" />'
        : '<span class="od-collab-mini-avatar" style="background:' + esc(author.color || COLORS[0]) + '">' + esc(String(author.name || '?').trim().slice(0, 2).toUpperCase()) + '</span>';
      var html = '<div class="od-collab-comment' + (mentionMe ? ' is-mention' : '') + '" data-comment-id="' + esc(cm.id) + '">';
      html += '<div class="od-collab-comment-head">' + av + '<strong>' + esc(author.name || cm.authorName || 'Member') + '</strong>' +
        (mine ? ' <span class="od-collab-you">you</span>' : '') +
        '<span class="od-collab-comment-target">' + esc(targetLabel) + '</span>' +
        '<span class="od-collab-comment-time">' + esc(time) + '</span></div>';
      html += '<div class="od-collab-comment-body">' + formatCommentText(cm.text) + '</div>';
      if (Array.isArray(cm.attachments) && cm.attachments.length) {
        html += '<div class="od-collab-comment-atts">';
        cm.attachments.forEach(function (a) {
          if (!a || !a.dataUrl) return;
          var du = String(a.dataUrl);
          if (!/^data:/i.test(du)) return;
          html += '<a class="od-collab-att" href="' + esc(du) + '" download="' + esc(a.name || 'attachment') + '" target="_blank" rel="noopener">' + esc(a.name || 'attachment') + ' (' + esc(String(a.size || 0)) + ' B)</a>';
        });
        html += '</div>';
      }
      if (mentionMe) html += '<div class="od-collab-mention-you">Mentions you</div>';
      if (me && (cm.authorId === me.id || role() === 'owner' || canManageCase(c)) && editable) {
        html += '<div class="od-collab-comment-actions"><button type="button" class="btn btn-secondary btn-sm" data-comment-edit="' + esc(cm.id) + '">Edit comment</button> ' +
          '<button type="button" class="btn btn-secondary btn-sm" data-comment-delete="' + esc(cm.id) + '">Delete comment</button></div>';
      }
      html += '</div>';
      if (overlay && !overlay.hidden && collabTab === 'comments') markCommentRead(cm.id);
      return html;
    }).join('');
    list.querySelectorAll('[data-comment-delete]').forEach(function (b) {
      b.addEventListener('click', function () { deleteComment(activeCase() ? activeCase().id : '', b.getAttribute('data-comment-delete')); });
    });
    list.querySelectorAll('[data-comment-edit]').forEach(function (b) {
      b.addEventListener('click', function () { editCommentPrompt(activeCase() ? activeCase().id : '', b.getAttribute('data-comment-edit')); });
    });
    updateTopbar();
  }
  async function editCommentPrompt(caseId, commentId) {
    var c = caseId ? findCaseById(caseId) : activeCase();
    if (!c) return false;
    var cm = (c.comments || []).find(function (x) { return x.id === commentId; });
    if (!cm) return false;
    var msg = 'Edit comment:';
    var next = window.odAskPrompt ? await window.odAskPrompt(msg, cm.text || '', { title: 'Edit comment' }) : window.prompt(msg, cm.text || '');
    if (next == null) return false;
    return editComment(caseId, commentId, next);
  }
  function editComment(caseId, commentId, newText) {
    if (role() === 'viewer') { denyEdit(); return false; }
    var c = caseId ? findCaseById(caseId) : activeCase();
    if (!c) return false;
    if (!canEditCase(c)) { denyCaseEdit(); return false; }
    var list = Array.isArray(c.comments) ? c.comments.slice() : [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === commentId) { idx = i; break; }
    if (idx < 0) return false;
    var cm = list[idx];
    if (!(me && cm.authorId === me.id) && !canManageCase(c) && role() !== 'owner') { toast('Only the author, a case owner or a workspace owner can edit this comment.', 'warn'); return false; }
    var text = String(newText == null ? '' : newText).trim().slice(0, 2000);
    if (!text && !(Array.isArray(cm.attachments) && cm.attachments.length)) { setCommentStatus('Write a comment first.'); return false; }
    cm.text = text;
    cm.updatedAt = stamp();
    cm.editedAt = stamp();
    var mentions = parseMentions(text);
    cm.mentions = mentions;
    list[idx] = cm;
    c.comments = list;
    c.updatedAt = stamp();
    saveCaseObject(c);
    recordCaseVersion(activeCase(), 'comment edited');
    markWorkspaceDirty(c.id);
    logEvent('edited a comment on "' + (c.title || c.id) + '"', me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'comment-edit', title: c.title || c.id, at: Date.now(), notifyTo: mentions, notifyBody: me.name + ' edited a comment on ' + (c.title || c.id) + ': ' + text.slice(0, 140) });
    renderPanel();
    setCommentStatus('Comment updated.');
    updateTopbar();
    return true;
  }
  function deleteComment(caseId, commentId) {
    if (role() === 'viewer') { denyEdit(); return false; }
    var c = caseId ? findCaseById(caseId) : activeCase();
    if (!c) return false;
    if (!canEditCase(c)) { denyCaseEdit(); return false; }
    var list = Array.isArray(c.comments) ? c.comments.slice() : [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === commentId) { idx = i; break; }
    if (idx < 0) return false;
    var target = list[idx];
    if (!(me && target.authorId === me.id) && !canManageCase(c)) { toast('Only the author or a case owner can delete this comment.', 'warn'); return false; }
    list.splice(idx, 1);
    c.comments = list;
    c.updatedAt = stamp();
    saveCaseObject(c);
    recordCaseVersion(activeCase(), 'comment deleted');
    markWorkspaceDirty(c.id);
    logEvent('deleted a comment on "' + (c.title || c.id) + '"', me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'comment-delete', title: c.title || c.id, at: Date.now() });
    renderPanel();
    setCommentStatus('Comment deleted.');
    updateTopbar();
    return true;
  }
  function setCaseRestricted(flag) {
    var c = activeCase();
    if (!c) { toast('No active case.', 'warn'); return false; }
    if (!canEdit()) { denyEdit(); return false; }
    if (!canManageCase(c)) { toast('Only a workspace owner or case owner can manage case access.', 'warn'); renderPanel(); return false; }
    c.collab = (c.collab && typeof c.collab === 'object') ? c.collab : {};
    c.collab.restricted = !!flag;
    if (!c.collab.members || typeof c.collab.members !== 'object') c.collab.members = {};
    c.updatedAt = stamp();
    saveCaseObject(c);
    logEvent((flag ? 'restricted access for case "' : 'opened access for case "') + (c.title || c.id) + '"', me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: flag ? 'restrict' : 'unrestrict', title: c.title || c.id, at: Date.now() });
    markEditing(c);
    markWorkspaceDirty(c.id);
    renderPanel();
    updateTopbar();
    return true;
  }
  function setCaseMemberRole(memberId, r) {
    var c = activeCase();
    if (!c) { toast('No active case.', 'warn'); return false; }
    if (!canEdit()) { denyEdit(); return false; }
    if (!canManageCase(c)) { toast('Only a workspace owner or case owner can manage case access.', 'warn'); renderPanel(); return false; }
    var m = memberById(memberId);
    if (!m) return false;
    if (r !== 'owner' && r !== 'editor' && r !== 'viewer') r = 'none';
    c.collab = (c.collab && typeof c.collab === 'object') ? c.collab : {};
    c.collab.members = (c.collab.members && typeof c.collab.members === 'object') ? c.collab.members : {};
    if (r === 'none') delete c.collab.members[memberId]; else c.collab.members[memberId] = r;
    c.updatedAt = stamp();
    saveCaseObject(c);
    logEvent('set case access for ' + m.name + ' to ' + r, me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'case-access', title: c.title || c.id, at: Date.now() });
    markEditing(c);
    markWorkspaceDirty(c.id);
    renderPanel();
    return true;
  }
  function exportCaseJson() {
    var c = activeCase();
    if (!c) return '';
    return JSON.stringify({
      app: 'Hugin Collab Workspace', version: 1, scope: 'case', exportedAt: stamp(),
      exportedBy: { id: me.id, name: me.name, role: me.role },
      team: team, cases: [c], tombstones: {}
    }, null, 2);
  }
  function exportCase() {
    var c = activeCase();
    if (!c) { toast('No active case to export.', 'warn'); return false; }
    try {
      var blob = new Blob([exportCaseJson()], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'hugin-case-' + String(c.id || 'case').replace(/[^a-z0-9_-]/gi, '_') + '.hugin-collab.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
      logEvent('exported case "' + (c.title || c.id) + '" with team', me);
      setCaseStatus('Case exported with team context.');
      toast('Case exported', 'success');
      return true;
    } catch (e) {
      setCaseStatus('Export failed: ' + ((e && e.message) || e));
      return false;
    }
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

  function currentViewLabel() {
    try {
      var li = document.querySelector('.main-tabs li.active');
      var t = li ? String(li.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (t) return t.slice(0, 60);
      var a = document.querySelector('.tab-content.active');
      return a ? String(a.id || 'Workspace') : 'Workspace';
    } catch (e) { return 'Workspace'; }
  }
  function savePresence() {
    cleanupPresence();
    var clean = {};
    Object.keys(presence).forEach(function (k) {
      var p = presence[k];
      if (!p || !p.memberId || !p.at) return;
      clean[k] = {
        memberId: String(p.memberId), at: Number(p.at) || Date.now(),
        caseId: String(p.caseId || ''), caseTitle: String(p.caseTitle || ''),
        view: String(p.view || ''), editingCaseId: String(p.editingCaseId || '')
      };
    });
    lsSet(PRESENCE_KEY, JSON.stringify(clean));
  }
  function mergePresenceFromStorage() {
    var obj = parse(lsGet(PRESENCE_KEY), {});
    var fresh = {};
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      Object.keys(obj).forEach(function (k) {
        if (k === tabId) return;
        var p = obj[k];
        if (!p || !p.memberId || !p.at) return;
        if (Date.now() - Number(p.at) > 15000) return;
        fresh[k] = p;
      });
    }
    Object.keys(presence).forEach(function (k) { if (k !== tabId) delete presence[k]; });
    Object.keys(fresh).forEach(function (k) { presence[k] = fresh[k]; });
    cleanupPresence();
  }
  function announcePresence() {
    if (!me) return;
    mergePresenceFromStorage();
    var c = activeCase();
    var editingId = myEditing.until > Date.now() ? myEditing.caseId : '';
    presence[tabId] = {
      memberId: me.id, at: Date.now(),
      caseId: c ? c.id : '', caseTitle: c ? String(c.title || c.id) : '',
      view: currentViewLabel(), editingCaseId: editingId
    };
    savePresence();
    channelPost({ type: 'presence', tab: tabId, member: { id: me.id, name: me.name, role: me.role, color: me.color }, entry: presence[tabId] });
    cleanupPresence();
    updatePresenceUI();
    if (collabPresenceUrl()) { try { syncRemotePresence(); } catch (e) {} }
  }
  function schedulePresenceAnnounce() {
    if (!me) return;
    clearTimeout(presenceTimer);
    presenceTimer = setTimeout(function () { announcePresence(); }, 220);
  }
  function markEditing(c) {
    if (!me) return;
    if (c === undefined) c = activeCase();
    if (!c || !canEditCase(c)) return;
    myEditing = { caseId: c.id, until: Date.now() + 7000 };
    schedulePresenceAnnounce();
  }
  function cleanupPresence() {
    var cutoff = Date.now() - 15000;
    Object.keys(presence).forEach(function (k) { if (!presence[k] || Number(presence[k].at || 0) < cutoff) delete presence[k]; });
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
    try { if (typeof window.odTeamAuthOnEvent === 'function') window.odTeamAuthOnEvent(ev); } catch (e) {}
  }
  function renderActivity() {
    var box = $('od-collab-activity');
    if (!box) return;
    var filt = $('od-collab-activity-filter');
    if (filt) {
      var selected = activityFilter || filt.value || '';
      var membersSeen = {};
      events.forEach(function (ev) { if (ev.memberId && !membersSeen[ev.memberId]) membersSeen[ev.memberId] = ev.name || ev.memberId; });
      filt.innerHTML = '<option value="">All activity</option>';
      Object.keys(membersSeen).forEach(function (id) {
        var o = document.createElement('option');
        o.value = id; o.textContent = membersSeen[id];
        if (id === selected) o.selected = true;
        filt.appendChild(o);
      });
      if (selected && !membersSeen[selected]) { selected = ''; activityFilter = ''; filt.value = ''; }
      filt.value = selected;
    }
    var list = filteredEvents();
    if (!list.length) { box.innerHTML = '<p class="small-muted" style="margin:0;">' + (events.length ? 'No activity from this member.' : 'No activity yet. Team changes, shares and syncs are logged here.') + '</p>'; return; }
    box.innerHTML = list.slice(0, 80).map(function (ev) {
      var t = '';
      try { t = new Date(ev.at).toLocaleTimeString(); } catch (e) {}
      var mem = team.find(function (x) { return x.id === ev.memberId; });
      var av = mem && safeAvatar(mem.avatar)
        ? '<img class="od-collab-event-avatar" src="' + esc(safeAvatar(mem.avatar)) + '" alt="" />'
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
    var unread = unreadComments();
    if (badge) {
      if (r === 'viewer') { badge.hidden = false; badge.textContent = 'RO'; badge.className = 'od-collab-badge ro'; }
      else if (unread > 0) { badge.hidden = false; badge.textContent = String(unread); badge.className = 'od-collab-badge unread'; }
      else if (count > 1) { badge.hidden = false; badge.textContent = String(count); badge.className = 'od-collab-badge'; }
      else { badge.hidden = true; badge.textContent = ''; badge.className = 'od-collab-badge'; }
    }
    var pres = $('od-collab-presence');
    if (pres) {
      var names = team.filter(function (m) { return ids[m.id]; }).map(function (m) { return m.name; });
      pres.textContent = names.length + ' online' + (names.length ? ' (' + names.join(', ') + ')' : '') + (channel ? ' · live channel' : ' · same-browser fallback');
    }
    updateTabBadges();
    updateOverviewStats();
  }
  function updatePresenceUI() {
    var ids = onlineMemberIds();
    document.querySelectorAll('[data-od-collab-online]').forEach(function (dot) {
      var id = dot.getAttribute('data-od-collab-online');
      dot.classList.toggle('online', !!ids[id]);
    });
    updateTopbar();
    renderPresenceList();
    renderCaseLock();
    renderCaseOnline();
  }
  /* who is online right now - shown directly on the case workspace */
  function renderCaseOnline() {
    var box = $('hc-online');
    if (!box) return;
    var now = Date.now();
    var c = activeCase();
    var cid = c ? String(c.id || '') : '';
    var seen = {}, rows = [];
    Object.keys(presence).forEach(function (k) {
      var p = presence[k];
      if (!p || !p.memberId || seen[p.memberId] || now - Number(p.at || 0) >= 15000) return;
      seen[p.memberId] = true;
      var m = null;
      team.forEach(function (t) { if (t.id === p.memberId) m = t; });
      var onCase = false, editing = false, caseTitle = '';
      Object.keys(presence).forEach(function (kk) {
        var q = presence[kk];
        if (!q || q.memberId !== p.memberId) return;
        if (cid && String(q.editingCaseId || '') === cid) onCase = true;
        if (!caseTitle && q.caseTitle) caseTitle = String(q.caseTitle);
        if (q.editingCaseId) editing = true;
      });
      rows.push({
        name: (m && m.name) || p.name || 'Member',
        role: (m && m.role) || p.role || 'member',
        color: (m && m.color) || p.color || '#38bdf8',
        onCase: onCase,
        editing: editing,
        caseTitle: caseTitle
      });
    });
    var top = $('od-top-online');
    if (top) {
      top.innerHTML = rows.slice(0, 4).map(function (r) {
        return '<i class="od-top-on-dot" style="--c:' + esc(r.color) + '" title="' + esc(r.name) + '"></i>';
      }).join('') + (rows.length > 4 ? '<i class="od-top-on-dot more">+' + (rows.length - 4) + '</i>' : '');
    }
    var fh = $('hc-follow-host');
    if (fh && cid && fh.getAttribute('data-for') !== cid && typeof window.odCaseFollowButtonHtml === 'function') {
      fh.innerHTML = window.odCaseFollowButtonHtml(cid);
      fh.setAttribute('data-for', cid);
    }
    if (!rows.length) { box.innerHTML = ''; return; }
    var editors = rows.filter(function (r) { return r.editing && r.onCase; }).map(function (r) { return r.name; });
    var lock = editors.length ? '<span class="hc-online-lock">\u270e ' + esc(editors.join(', ')) + (editors.length === 1 ? ' is editing this case' : ' are editing this case') + '</span>' : '';
    box.innerHTML = '<span class="hc-online-lbl">Online now</span>' + lock + rows.map(function (r) {
      var where = r.caseTitle ? r.caseTitle : 'no case';
      var tip = r.name + ' - ' + r.role + (r.editing ? ' - working on ' : ' - viewing ') + where;
      return '<span class="hc-online-chip' + (r.onCase ? ' on-case' : '') + '" style="--c:' + esc(r.color) + '" title="' + esc(tip) + '">' + esc(r.name) +
        ' <span class="hc-online-where">' + (r.editing ? '\u270e ' : '') + esc(where.slice(0, 28)) + (where.length > 28 ? '\u2026' : '') + '</span></span>';
    }).join('');
  }
  function renderPresenceList() {
    var box = $('od-collab-presence-list');
    if (!box) return;
    var now = Date.now();
    var online = onlineMemberIds();
    var rows = [];
    team.forEach(function (m) {
      if (!online[m.id]) return;
      var entries = Object.keys(presence).map(function (k) { return presence[k]; })
        .filter(function (p) { return p && p.memberId === m.id && now - Number(p.at || 0) < 15000; });
      entries.sort(function (a, b) { return Number(b.at || 0) - Number(a.at || 0); });
      var p = entries[0] || null;
      var meta = [];
      if (p) {
        if (p.view) meta.push('Tab: ' + p.view);
        if (p.caseTitle) meta.push('Case: ' + p.caseTitle);
        if (p.editingCaseId) {
          var ac = activeCase();
          if (ac && ac.id === p.editingCaseId) meta.push('Editing: this case');
          else {
            var ec = findCaseById(p.editingCaseId);
            meta.push('Editing: ' + (ec ? (ec.title || ec.id) : p.editingCaseId));
          }
        }
      }
      if (!meta.length) meta.push('Online');
      var av = safeAvatar(m.avatar)
        ? '<img class="od-collab-mini-avatar photo" src="' + esc(safeAvatar(m.avatar)) + '" alt="" />'
        : '<span class="od-collab-mini-avatar" style="background:' + esc(m.color) + '">' + esc(String(m.name || '?').trim().slice(0, 2).toUpperCase()) + '</span>';
      rows.push('<div class="od-collab-presence-row" data-presence-member="' + esc(m.id) + '">' + av +
        '<div class="od-collab-presence-main"><strong>' + esc(m.name) + (me && m.id === me.id ? ' (you)' : '') + '</strong>' +
        '<span class="od-collab-online-dot online"></span><span class="od-collab-presence-meta">' + esc(meta.join(' · ')) + '</span></div>' +
        '<span class="od-collab-role ' + esc(m.role) + '">' + esc(m.role) + '</span></div>');
    });
    box.innerHTML = rows.length ? rows.join('') : '<p class="small-muted" style="margin:0;">No members online.</p>';
  }
  function otherEditorsForActiveCase() {
    var c = activeCase();
    if (!c) return [];
    var now = Date.now(), out = [], seen = {};
    Object.keys(presence).forEach(function (k) {
      if (k === tabId) return;
      var p = presence[k];
      if (!p || now - Number(p.at || 0) > 15000) return;
      if (p.editingCaseId && p.editingCaseId === c.id) {
        var mid = p.memberId;
        if (seen[mid]) return;
        seen[mid] = true;
        var m = memberById(mid);
        out.push({ id: mid, name: (m ? m.name : (mid || 'Member')) + (me && mid === me.id ? ' (other tab)' : '') });
      }
    });
    return out;
  }
  function renderCaseLock() {
    var el = $('od-collab-case-lock');
    if (!el) return;
    var editors = otherEditorsForActiveCase();
    if (editors.length) {
      el.textContent = 'Editing now: ' + editors.map(function (x) { return x.name; }).join(', ') + ' – coordinate to avoid overwriting.';
      el.className = 'od-collab-lock active';
    } else {
      el.textContent = '';
      el.className = 'od-collab-lock';
    }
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

  function loadCollabTab() {
    var t = lsGet('hugin_collab_tab_v1');
    if (['overview', 'team', 'case', 'comments', 'sync'].indexOf(t) >= 0) collabTab = t;
    return collabTab;
  }
  function updateTabBadges() {
    var tn = $('od-collab-tab-team-n');
    if (tn) tn.textContent = String(team.length);
    var u = $('od-collab-tab-unread');
    var n = unreadComments();
    if (u) {
      u.hidden = n <= 0;
      u.textContent = String(n);
      u.className = 'od-collab-tab-n' + (n > 0 ? ' unread' : '');
    }
  }
  function updateOverviewStats() {
    var tEl = $('od-collab-stat-team'), oEl = $('od-collab-stat-online');
    var cEl = $('od-collab-stat-case'), uEl = $('od-collab-stat-unread'), sEl = $('od-collab-stat-sync');
    if (tEl) tEl.textContent = String(team.length);
    if (oEl) oEl.textContent = String(Object.keys(onlineMemberIds()).length);
    if (cEl) { var c = activeCase(); cEl.textContent = c ? String(c.title || c.id).slice(0, 22) : 'None'; }
    if (uEl) uEl.textContent = String(unreadComments());
    var rEl = $('od-collab-stat-reports');
    if (rEl) rEl.textContent = String(openReportCount());
    if (sEl) {
      var cfg = syncConfig();
      var pending = pendingSyncCount();
      sEl.textContent = pending ? ('Pending ' + pending) : (cfg.endpoint ? (cfg.lastSyncAt ? 'Synced' : 'Endpoint') : 'Local');
    }
  }
  function setCollabTab(name) {
    if (['overview', 'team', 'case', 'comments', 'sync'].indexOf(name) < 0) name = 'overview';
    collabTab = name;
    lsSet('hugin_collab_tab_v1', name);
    if (!overlay) return;
    overlay.querySelectorAll('[data-collab-tab]').forEach(function (b) {
      var on = b.getAttribute('data-collab-tab') === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    overlay.querySelectorAll('[data-collab-panel]').forEach(function (p) {
      p.hidden = p.getAttribute('data-collab-panel') !== name;
    });
    if (name === 'comments') renderComments();
    if (name === 'overview') updateOverviewStats();
    updateTabBadges();
  }

  function syncConfig() {
    var s = parse(lsGet(SYNC_KEY), {});
    s = (s && typeof s === 'object') ? s : {};
    return {
      endpoint: typeof s.endpoint === 'string' ? s.endpoint : '',
      key: typeof s.key === 'string' ? s.key : '',
      passphrase: typeof s.passphrase === 'string' ? s.passphrase : '',
      notifyBrowser: s.notifyBrowser === true,
      auto: s.auto === true,
      lastSyncAt: s.lastSyncAt || '',
      lastResult: s.lastResult || ''
    };
  }
  function saveSync(cfg) { lsSet(SYNC_KEY, JSON.stringify(cfg)); }
  function saveSyncConfigFromUI() {
    var cfg = syncConfig();
    var ep = $('od-collab-endpoint'), key = $('od-collab-key'), auto = $('od-collab-autosync');
    var pass = $('od-collab-passphrase'), notifyB = $('od-collab-notify-browser');
    if (ep) cfg.endpoint = String(ep.value || '').trim();
    if (key) cfg.key = String(key.value || '');
    if (pass) cfg.passphrase = String(pass.value || '');
    if (notifyB) cfg.notifyBrowser = !!notifyB.checked;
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
    if (cfg.passphrase) parts.push('E2E encryption: on (AES-GCM)');
    var pending = pendingSyncCount();
    if (pending) parts.push('Pending sync: ' + pending);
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

  function b64Bytes(bytes) { var a = new Uint8Array(bytes), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function bytesB64(str) { var b = atob(str || ''), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function isEncryptedEnvelope(o) { return !!(o && o.huginEncrypted && typeof o.data === 'string' && o.salt && o.iv); }
  async function deriveCollabKey(passphrase, salt, iter) {
    var base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(passphrase)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter || 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encryptPayloadJson(obj, passphrase) {
    if (!(window.crypto && crypto.subtle)) throw new Error('WebCrypto unavailable');
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveCollabKey(passphrase, salt, 120000);
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
    return { huginEncrypted: true, alg: 'AES-GCM', kdf: 'PBKDF2-SHA256', iter: 120000, salt: b64Bytes(salt), iv: b64Bytes(iv), data: b64Bytes(ct), workspaceId: obj && obj.workspaceId || 'hugin-local-workspace', sentAt: stamp() };
  }
  async function decryptPayloadJson(env, passphrase) {
    if (!isEncryptedEnvelope(env)) return env;
    if (!passphrase) throw new Error('Workspace is encrypted – enter the passphrase');
    try {
      var key = await deriveCollabKey(passphrase, bytesB64(env.salt), Number(env.iter) || 120000);
      var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytesB64(env.iv) }, key, bytesB64(env.data));
      return JSON.parse(new TextDecoder().decode(pt));
    } catch (e) { throw new Error('Could not decrypt workspace – wrong passphrase or corrupted data'); }
  }
  function buildInviteCode() {
    var cfg = syncConfig();
    if (!cfg.endpoint) return '';
    var obj = { app: 'Hugin Collab Invite', version: 1, endpoint: cfg.endpoint, key: cfg.key || '' };
    var raw = JSON.stringify(obj);
    var code = btoa(unescape(encodeURIComponent(raw)));
    return location.href.split('#')[0] + '#collab=' + encodeURIComponent(code);
  }
  function joinInvite(input) {
    var text = String(input || '').trim();
    if (!text) return { ok: false, error: 'No invitation entered' };
    var m = text.match(/#collab=([^&\s]+)/);
    if (m) text = decodeURIComponent(m[1]);
    var obj = null;
    try { obj = JSON.parse(decodeURIComponent(escape(atob(text)))); }
    catch (e) {
      try { obj = JSON.parse(text); } catch (e2) { return { ok: false, error: 'Invalid invitation code or link' }; }
    }
    if (!obj || (obj.app && obj.app !== 'Hugin Collab Invite')) return { ok: false, error: 'Not a Hugin collaboration invitation' };
    var ep = String(obj.endpoint || '').trim();
    if (!/^https?:\/\//i.test(ep)) return { ok: false, error: 'Invitation endpoint must be http(s)' };
    var cfg = syncConfig();
    cfg.endpoint = ep;
    cfg.key = String(obj.key || '');
    saveSync(cfg);
    setupAutoSync();
    logEvent('joined workspace via invitation', me);
    renderPanel();
    return { ok: true, endpoint: ep };
  }
  function helperBaseUrl() {
    if (typeof window.odSrvGet === 'function') { try { return window.odSrvGet(); } catch (e) {} }
    return 'http://127.0.0.1:8666';
  }
  /* Only send the helper session token to the configured helper server origin. */
  function collabHelperTokenFor(url) {
    try {
      var b = new URL(helperBaseUrl());
      var u = new URL(String(url || ''), location.href);
      if (u.host.toLowerCase() === b.host.toLowerCase()) {
        return (typeof window.odHelperToken === 'function') ? window.odHelperToken() : '';
      }
    } catch (e) {}
    return '';
  }
  function useLocalHelperWorkspace() {
    var ep = helperBaseUrl().replace(/\/+$/, '') + '/collab/workspace';
    var cfg = syncConfig();
    cfg.endpoint = ep; cfg.key = '';
    saveSync(cfg);
    setupAutoSync();
    logEvent('connected to helper server workspace', me);
    setSyncStatus('Using helper server workspace: ' + ep);
    renderPanel();
    return ep;
  }
  function collabPresenceUrl() {
    var cfg = syncConfig();
    if (!cfg.endpoint) return '';
    return /\/collab\/workspace\/?$/i.test(cfg.endpoint) ? cfg.endpoint.replace(/\/workspace\/?$/i, '/presence') : '';
  }
  function loadDirty() { var d = parse(lsGet(DIRTY_KEY), {}); return (d && typeof d === 'object' && !Array.isArray(d)) ? d : {}; }
  function pendingSyncCount() { return Object.keys(loadDirty()).length; }
  function markWorkspaceDirty(id) {
    var d = loadDirty();
    d[id || 'workspace'] = Date.now();
    lsSet(DIRTY_KEY, JSON.stringify(d));
    updateSyncIndicators();
    return d;
  }
  function clearDirty() { lsSet(DIRTY_KEY, JSON.stringify({})); updateSyncIndicators(); }
  function touchFieldMeta(field) {
    if (!field) return;
    var c = activeCase();
    if (!c) return;
    var list = loadLocalCases();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === c.id) { idx = i; break; }
    if (idx < 0) return;
    var cur = list[idx];
    cur.fieldMeta = cur.fieldMeta || {};
    cur.fieldMeta[field] = stamp();
    c.fieldMeta = c.fieldMeta || {};
    c.fieldMeta[field] = cur.fieldMeta[field];
    lsSet(CASE_KEY, JSON.stringify({ version: 2, cases: list, updatedAt: stamp() }));
  }
  function applyCaseSyncBadges() {
    var d = loadDirty();
    document.querySelectorAll('#hc-list .hc-case-item[data-hc-id]').forEach(function (el) {
      var dirty = !!d[el.getAttribute('data-hc-id')];
      var b = el.querySelector('.hc-sync-pending');
      if (dirty && !b) {
        b = document.createElement('span');
        b.className = 'hc-sync-pending';
        b.textContent = 'Pending sync';
        el.appendChild(b);
      } else if (!dirty && b) { b.remove(); }
    });
  }
  function updateSyncIndicators() {
    var cfg = syncConfig(), pending = pendingSyncCount();
    try { applyCaseSyncBadges(); } catch (e) {}
    var sEl = $('od-collab-stat-sync');
    if (sEl) sEl.textContent = pending ? ('Pending ' + pending) : (cfg.endpoint ? (cfg.lastSyncAt ? 'Synced' : 'Endpoint') : 'Local');
    var d = $('od-collab-sync-detail');
    if (d) updateSyncDetail();
    var cEl = $('od-collab-case-info');
    if (cEl) {
      var c = activeCase();
      var dirty = loadDirty();
      if (c && cEl.textContent.indexOf('Active case:') >= 0) {
        var base = cEl.textContent.replace(/ · pending sync$/, '');
        cEl.textContent = base + (dirty[c.id] || dirty.workspace ? ' · pending sync' : '');
      }
    }
  }
  function loadConflicts() {
    var c = parse(lsGet(CONFLICTS_KEY), []);
    conflicts = Array.isArray(c) ? c.filter(function (x) { return x && x.id && x.caseId && x.field; }).slice(0, 100) : [];
  }
  function saveConflicts() { lsSet(CONFLICTS_KEY, JSON.stringify(conflicts.slice(0, 100))); }
  function mergeConflicts(incoming) {
    if (!Array.isArray(incoming) || !incoming.length) return;
    incoming.forEach(function (cf) {
      cf.id = cf.id || uid('cf');
      cf.detectedAt = cf.detectedAt || stamp();
      var idx = -1;
      for (var i = 0; i < conflicts.length; i++) {
        if (conflicts[i].caseId === cf.caseId && conflicts[i].field === cf.field) { idx = i; break; }
      }
      if (idx >= 0) conflicts[idx] = cf; else conflicts.unshift(cf);
    });
    conflicts = conflicts.slice(0, 100);
    saveConflicts();
  }
  function renderConflicts() {
    var wrap = $('od-collab-conflicts-wrap'), box = $('od-collab-conflicts');
    if (!wrap || !box) return;
    if (!conflicts.length) { wrap.hidden = true; box.innerHTML = ''; return; }
    wrap.hidden = false;
    box.innerHTML = '';
    conflicts.forEach(function (cf) {
      var row = document.createElement('div');
      row.className = 'od-collab-conflict';
      row.setAttribute('data-conflict-id', cf.id);
      var head = document.createElement('div');
      head.className = 'od-collab-report-head';
      var strong = document.createElement('strong');
      strong.textContent = (cf.caseTitle || cf.caseId) + ' · ' + cf.field;
      head.appendChild(strong);
      row.appendChild(head);
      var vals = document.createElement('div');
      vals.className = 'od-collab-conflict-vals';
      var l = document.createElement('div'); l.className = 'od-collab-conflict-side local'; l.textContent = 'Mine: ' + String(cf.local == null ? '' : cf.local).slice(0, 300);
      var r = document.createElement('div'); r.className = 'od-collab-conflict-side remote'; r.textContent = 'Remote: ' + String(cf.remote == null ? '' : cf.remote).slice(0, 300);
      vals.appendChild(l); vals.appendChild(r); row.appendChild(vals);
      var act = document.createElement('div'); act.className = 'od-collab-report-actions';
      [['mine', 'Keep mine'], ['remote', 'Keep remote'], ['merge', 'Merge values']].forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn btn-sm ' + (p[0] === 'mine' ? 'btn-success' : 'btn-secondary');
        b.textContent = p[1];
        b.addEventListener('click', function () { resolveConflict(cf.id, p[0]); });
        act.appendChild(b);
      });
      row.appendChild(act);
      box.appendChild(row);
    });
  }
  function resolveConflict(id, mode) {
    var idx = -1;
    for (var i = 0; i < conflicts.length; i++) if (conflicts[i].id === id) { idx = i; break; }
    if (idx < 0) return false;
    var cf = conflicts[idx];
    var c = findCaseById(cf.caseId);
    if (!c) { conflicts.splice(idx, 1); saveConflicts(); renderPanel(); return false; }
    if (role() === 'viewer') { denyEdit(); return false; }
    if (!canEditCase(c)) { denyCaseEdit(); return false; }
    var val = mode === 'remote' ? cf.remote : (mode === 'merge' ? [cf.local, cf.remote].filter(function (x) { return x !== '' && x != null; }).join(' / ') : cf.local);
    c[cf.field] = val;
    c.fieldMeta = c.fieldMeta || {};
    c.fieldMeta[cf.field] = stamp();
    c.updatedAt = stamp();
    saveCaseObject(c);
    conflicts.splice(idx, 1);
    saveConflicts();
    logEvent('resolved merge conflict on ' + c.title + ' (' + cf.field + ')', me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'conflict-resolved', title: c.title, at: Date.now() });
    markWorkspaceDirty(c.id);
    renderPanel();
    return true;
  }
  function loadReportTombstones() {
    var t = parse(lsGet(REPORT_TOMB_KEY), {});
    return (t && typeof t === 'object' && !Array.isArray(t)) ? t : {};
  }
  function saveReportTombstones(t) { lsSet(REPORT_TOMB_KEY, JSON.stringify(t || {})); }
  function mergeReports(remoteReports, remoteTomb) {
    var changed = false;
    var tomb = loadReportTombstones();
    if (remoteTomb && typeof remoteTomb === 'object' && !Array.isArray(remoteTomb)) {
      Object.keys(remoteTomb).forEach(function (id) {
        var ts = Number(remoteTomb[id]) || 0;
        if (ts > (Number(tomb[id]) || 0)) { tomb[id] = ts; changed = true; }
      });
    }
    saveReportTombstones(tomb);
    var before = JSON.stringify(reports);
    (Array.isArray(remoteReports) ? remoteReports : []).forEach(function (r) {
      if (!r || !r.id || !r.targetName || !r.reason) return;
      if (tomb[r.id] && Number(tomb[r.id]) > (Number(r.updatedAtMs) || Date.parse(r.updatedAt || r.at || '') || 0)) return;
      var cur = reports.find(function (x) { return x.id === r.id; });
      if (!cur) { reports.unshift(r); }
      else if (String(r.updatedAt || r.at || '') > String(cur.updatedAt || cur.at || '')) {
        Object.assign(cur, r);
      }
    });
    reports = reports.filter(function (r) { return !(tomb[r.id] && Number(tomb[r.id]) > (Number(r.updatedAtMs) || Date.parse(r.updatedAt || r.at || '') || 0)); });
    reports = reports.slice(0, 100);
    if (JSON.stringify(reports) !== before) { saveReports(); changed = true; }
    return changed;
  }
  function loadPlugins() { var p = parse(lsGet('hugin_plugins_v1'), []); return Array.isArray(p) ? p : []; }
  function loadResMeta() { var m = parse(lsGet(RES_META_KEY), {}); return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {}; }
  function saveResMeta(m) { lsSet(RES_META_KEY, JSON.stringify(m || {})); }
  function readUserPresets() { var p = parse(lsGet(USER_PRESETS_KEY), { sets: [] }); return (p && Array.isArray(p.sets)) ? p : { sets: [] }; }
  function loadResources() {
    var meta = loadResMeta(), sets = readUserPresets().sets, out = [];
    sets.forEach(function (st) {
      if (!st || !st.name || !Array.isArray(st.pins)) return;
      var ts = Number(meta[st.name]) || 0;
      out.push({ id: 'preset:' + st.name, type: 'usertab-preset', name: String(st.name).slice(0, 80), updatedAt: ts ? new Date(ts).toISOString() : '', pins: JSON.parse(JSON.stringify(st.pins)) });
    });
    return out;
  }
  function mergeResources(remoteResources) {
    if (!Array.isArray(remoteResources) || !remoteResources.length) return false;
    var meta = loadResMeta(), p = readUserPresets(), changed = false;
    remoteResources.forEach(function (r) {
      if (!r || r.type !== 'usertab-preset' || !r.name || !Array.isArray(r.pins)) return;
      var name = String(r.name).slice(0, 80), rts = Date.parse(r.updatedAt || '') || 0, lts = Number(meta[name]) || 0;
      var st = null;
      for (var i = 0; i < p.sets.length; i++) if (p.sets[i] && p.sets[i].name === name) { st = p.sets[i]; break; }
      if (st && rts <= lts) return;
      if (!st) { p.sets.push({ name: name, pins: JSON.parse(JSON.stringify(r.pins)) }); changed = true; }
      else if (rts > lts) { st.pins = JSON.parse(JSON.stringify(r.pins)); changed = true; }
      else return;
      if (rts > lts) meta[name] = rts;
    });
    if (changed) {
      lsSet(USER_PRESETS_KEY, JSON.stringify(p));
      saveResMeta(meta);
      try { if (typeof window.odUserPresetRender === 'function') window.odUserPresetRender(); } catch (e) {}
    }
    return changed;
  }
  window.odCollabOnPresetsSaved = function (p) {
    try {
      var meta = loadResMeta(), sets = (p && Array.isArray(p.sets)) ? p.sets : [];
      var names = {};
      sets.forEach(function (st) { if (st && st.name) { names[st.name] = true; meta[st.name] = Date.now(); } });
      Object.keys(meta).forEach(function (k) { if (!names[k]) delete meta[k]; });
      saveResMeta(meta);
      markWorkspaceDirty('workspace');
    } catch (e) {}
  };
  function mergePlugins(remotePlugins) {
    if (!Array.isArray(remotePlugins) || !remotePlugins.length) return false;
    var local = loadPlugins();
    var changed = false;
    remotePlugins.forEach(function (p) {
      if (!p || !p.id || !p.name || !p.url) return;
      if (!local.some(function (x) { return x.id === p.id; })) {
        local.push({ id: String(p.id).toLowerCase().slice(0, 40), type: p.type === 'tool' ? 'tool' : 'engine', name: String(p.name).slice(0, 80), description: String(p.description || '').slice(0, 300), url: String(p.url).slice(0, 2000), enabled: p.enabled !== false, action: p.action === 'fetch' ? 'fetch' : 'open', method: String(p.method || 'GET'), inputLabel: String(p.inputLabel || ''), headers: p.headers || {}, body: String(p.body || '') });
        changed = true;
      }
    });
    if (changed) {
      lsSet('hugin_plugins_v1', JSON.stringify(local.slice(0, 50)));
      try { window.dispatchEvent(new Event('hugin-plugins-sync')); } catch (e) {}
    }
    return changed;
  }
  function stripVersionSnapshot(c) {
    var o = JSON.parse(JSON.stringify(c));
    delete o.versions;
    (o.findings || []).forEach(function (f) {
      (f.evidence || []).forEach(function (e) { if (e.dataUrl && String(e.dataUrl).length > 4096) delete e.dataUrl; });
    });
    return o;
  }
  function recordCaseVersion(c, action) {
    if (!c || !c.id) return;
    var list = loadLocalCases();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === c.id) { idx = i; break; }
    if (idx < 0) return;
    var cur = list[idx];
    var snap = stripVersionSnapshot(cur);
    var versions = Array.isArray(cur.versions) ? cur.versions.slice() : [];
    var last = versions[versions.length - 1];
    if (last && JSON.stringify(last.snapshot) === JSON.stringify(snap)) return;
    versions.push({ id: uid('ver'), at: stamp(), byId: me ? me.id : '', byName: me ? me.name : '', action: action || 'updated', snapshot: snap });
    if (versions.length > 8) versions = versions.slice(-8);
    cur.versions = versions;
    if (c && c.id === cur.id) c.versions = versions;
    lsSet(CASE_KEY, JSON.stringify({ version: 2, cases: list, updatedAt: stamp() }));
  }
  function renderHistory() {
    var box = $('od-collab-history-list');
    if (!box) return;
    var c = activeCase();
    if (!c) { box.innerHTML = '<p class="small-muted" style="margin:0;">No active case.</p>'; return; }
    var versions = Array.isArray(c.versions) ? c.versions.slice().reverse() : [];
    if (!versions.length) { box.innerHTML = '<p class="small-muted" style="margin:0;">No saved versions yet – edits create snapshots automatically.</p>'; return; }
    box.innerHTML = '';
    versions.forEach(function (v) {
      var row = document.createElement('div');
      row.className = 'od-collab-history-row';
      row.setAttribute('data-version-id', v.id);
      var meta = document.createElement('div');
      meta.className = 'od-collab-history-meta';
      var time = '';
      try { time = new Date(v.at).toLocaleString(); } catch (e) {}
      meta.textContent = time + ' · ' + (v.byName || 'member') + ' · ' + (v.action || 'updated');
      row.appendChild(meta);
      if (canEditCase(c)) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'btn btn-secondary btn-sm';
        b.textContent = 'Restore';
        b.addEventListener('click', function () { restoreCaseVersion(c.id, v.id); });
        row.appendChild(b);
      }
      box.appendChild(row);
    });
  }
  function restoreCaseVersion(caseId, versionId) {
    if (role() === 'viewer') { denyEdit(); return false; }
    var c = findCaseById(caseId);
    if (!c) return false;
    if (!canEditCase(c)) { denyCaseEdit(); return false; }
    var v = (c.versions || []).find(function (x) { return x.id === versionId; });
    if (!v || !v.snapshot) return false;
    var restored = JSON.parse(JSON.stringify(v.snapshot));
    restored.id = c.id;
    restored.versions = c.versions || [];
    if (c.collab) restored.collab = c.collab;
    else delete restored.collab;
    restored.updatedAt = stamp();
    restored.fieldMeta = c.fieldMeta || {};
    saveCaseObject(restored);
    recordCaseVersion(restored, 'restored version');
    logEvent('restored an earlier version of "' + (restored.title || restored.id) + '"', me);
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'restore-version', title: restored.title || restored.id, at: Date.now() });
    markWorkspaceDirty(c.id);
    renderPanel();
    return true;
  }
  function renderMyTasks() {
    var box = $('od-collab-my-tasks');
    if (!box || !me) return;
    var list = [];
    loadLocalCases().forEach(function (c) {
      if (caseRoleFor(c, me.id) === 'none') return;
      (Array.isArray(c.tasks) ? c.tasks : []).forEach(function (t) {
        if (t && String(t.assignee || '').trim().toLowerCase() === String(me.name || '').trim().toLowerCase()) {
          list.push({ caseId: c.id, caseTitle: c.title || c.id, task: t });
        }
      });
    });
    if (!list.length) { box.innerHTML = '<p class="small-muted" style="margin:0;">No tasks assigned to you.</p>'; return; }
    box.innerHTML = '';
    list.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'od-collab-task-row';
      var status = (it.task.status || 'todo');
      row.innerHTML = '<strong>' + esc(it.task.title || 'Task') + '</strong><span class="od-collab-task-meta">' + esc(it.caseTitle) + ' · ' + esc(status) + (it.task.due ? ' · due ' + esc(it.task.due) : '') + '</span>';
      box.appendChild(row);
    });
  }
  function taskAssigned(assignee, title) {
    if (!assignee) return;
    markWorkspaceDirty('workspace');
    logEvent('assigned task "' + title + '" to ' + assignee, me);
  }
  function filteredEvents() {
    return events.filter(function (ev) { return !activityFilter || ev.memberId === activityFilter; });
  }
  function activityCsvText() {
    var rows = [['time', 'member', 'activity'].map(function (x) { return '"' + x + '"'; }).join(';')];
    filteredEvents().forEach(function (ev) {
      var q = function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; };
      rows.push([new Date(ev.at).toISOString(), ev.name || '', ev.text || ''].map(q).join(';'));
    });
    return rows.join('\r\n');
  }
  function activityJsonText() {
    return JSON.stringify({
      app: 'Hugin Collab Activity', exportedAt: stamp(), filter: activityFilter || '',
      events: filteredEvents().map(function (ev) { return { id: ev.id || '', at: new Date(ev.at).toISOString(), memberId: ev.memberId || '', name: ev.name || '', text: ev.text || '' }; })
    }, null, 2);
  }
  function downloadActivityBlob(text, name, mime, label) {
    try {
      var blob = new Blob([text], { type: mime });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name + '-' + new Date().toISOString().slice(0, 10) + '.' + (mime.indexOf('json') >= 0 ? 'json' : 'csv');
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} a.remove(); }, 600);
      toast('Activity exported as ' + label, 'success');
      return true;
    } catch (e) { toast('Activity export failed', 'warn'); return false; }
  }
  function exportActivity() {
    return downloadActivityBlob('\ufeff' + activityCsvText(), 'hugin-collab-activity', 'text/csv;charset=utf-8', 'CSV');
  }
  function exportActivityJson() {
    return downloadActivityBlob(activityJsonText(), 'hugin-collab-activity', 'application/json;charset=utf-8', 'JSON');
  }
  function syncRemotePresence() {
    var url = collabPresenceUrl();
    if (!url || !me) return Promise.resolve(null);
    var cfg = syncConfig();
    var headers = { 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;
    var htok = collabHelperTokenFor(url);
    if (htok) headers['X-Hugin-Token'] = htok;
    var own = presence[tabId] || { memberId: me.id, at: Date.now(), caseId: '', caseTitle: '', view: currentViewLabel(), editingCaseId: myEditing.until > Date.now() ? myEditing.caseId : '' };
    return fetch(url, { method: 'POST', headers: headers, body: JSON.stringify({ tab: tabId, entry: own }) }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.entries) return j;
      Object.keys(presence).forEach(function (k) { if (k.indexOf('r:') === 0) delete presence[k]; });
      Object.keys(j.entries).forEach(function (k) {
        if (k === tabId) return;
        var p = j.entries[k];
        if (p && p.memberId) presence['r:' + k] = p;
      });
      cleanupPresence();
      updatePresenceUI();
      return j;
    }).catch(function () { return null; });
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

  function mergeByIdList(a, b) {
    var out = [], map = {};
    function key(x) {
      if (!x || typeof x !== 'object') return '';
      if (x.id != null) return String(x.id);
      if (x.seq != null) return String(x.seq) + '|' + String(x.hash || '');
      try { return JSON.stringify(x); } catch (e) { return ''; }
    }
    function ts(x) { return Date.parse(x.updatedAt || x.at || x.createdAt || x.addedAt || x.resolvedAt || '') || 0; }
    [a, b].forEach(function (seq) {
      if (!Array.isArray(seq)) return;
      seq.forEach(function (x) {
        if (!x || typeof x !== 'object') return;
        var k = key(x);
        if (!k) return;
        if (map[k] === undefined) { map[k] = out.length; out.push(x); }
        else { var i = map[k]; if (ts(x) > ts(out[i])) out[i] = x; }
      });
    });
    return out;
  }
  function mergeCaseFields(local, remote, sinceMs) {
    var merged = JSON.parse(JSON.stringify(local || {}));
    var cons = [];
    var scalar = ['title', 'summary', 'status', 'priority', 'owner', 'folder'];
    scalar.forEach(function (field) {
      if (remote[field] === undefined) return;
      var lv = local[field], rv = remote[field];
      if (JSON.stringify(lv) === JSON.stringify(rv)) { merged[field] = lv; return; }
      var lm = local.fieldMeta && local.fieldMeta[field];
      var rm = remote.fieldMeta && remote.fieldMeta[field];
      var ltime = lm ? (Date.parse(lm) || 0) : caseTime(local);
      var rtime = rm ? (Date.parse(rm) || 0) : caseTime(remote);
      var pickRemote = rtime > ltime || (rtime === ltime && caseTime(remote) > caseTime(local));
      if (lv != null && rv != null && lm && rm && ((Date.parse(lm) || 0) > (sinceMs || 0) && (Date.parse(rm) || 0) > (sinceMs || 0) || !sinceMs)) {
        cons.push({ field: field, local: lv, remote: rv, localAt: lm, remoteAt: rm });
      }
      merged[field] = pickRemote ? rv : lv;
    });
    ['findings', 'notes', 'links', 'tasks', 'comments', 'snapshots', 'custody', 'timeAttestations', 'versions'].forEach(function (field) {
      var a = Array.isArray(local[field]) ? local[field] : [];
      var b = Array.isArray(remote[field]) ? remote[field] : [];
      if (a.length || b.length) merged[field] = mergeByIdList(a, b);
    });
    if (Array.isArray(local.tags) || Array.isArray(remote.tags)) {
      var tags = [];
      (local.tags || []).concat(remote.tags || []).forEach(function (t) { if (t && tags.indexOf(t) < 0) tags.push(t); });
      merged.tags = tags;
    }
    var fm = {};
    var keys = {};
    Object.keys(local.fieldMeta || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(remote.fieldMeta || {}).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) {
      var a = local.fieldMeta && local.fieldMeta[k], b = remote.fieldMeta && remote.fieldMeta[k];
      fm[k] = (!a || (b && String(b) > String(a))) ? b : a;
    });
    if (Object.keys(fm).length) merged.fieldMeta = fm;
    if (local.collab || remote.collab) {
      var lm2 = local.fieldMeta && local.fieldMeta.collab, rm2 = remote.fieldMeta && remote.fieldMeta.collab;
      var pickR = rm2 ? (!lm2 || String(rm2) > String(lm2)) : (!lm2 && caseTime(remote) > caseTime(local));
      if (pickR && remote.collab) merged.collab = JSON.parse(JSON.stringify(remote.collab));
      else if (local.collab) merged.collab = JSON.parse(JSON.stringify(local.collab));
    }
    merged.createdAt = [local.createdAt, remote.createdAt].filter(Boolean).sort()[0] || merged.createdAt;
    merged.updatedAt = String(local.updatedAt || '') >= String(remote.updatedAt || '') ? local.updatedAt : remote.updatedAt;
    return { caseObj: merged, conflicts: cons };
  }
  function mergeWorkspace(remoteCases, remoteTeam, remoteTomb, opts) {
    opts = opts || {};
    var since = opts.since || 0;
    var local = loadLocalCases();
    var map = {};
    local.forEach(function (c) { map[c.id] = c; });
    var added = 0, updated = 0, skipped = 0;
    var newConflicts = [];
    (Array.isArray(remoteCases) ? remoteCases : []).forEach(function (c) {
      if (!c || !c.id || !c.title) { skipped++; return; }
      var cur = map[c.id];
      if (!cur) { map[c.id] = c; added++; return; }
      var m = mergeCaseFields(cur, c, since);
      if (JSON.stringify(m.caseObj) !== JSON.stringify(cur)) updated++; else skipped++;
      map[c.id] = m.caseObj;
      m.conflicts.forEach(function (cf) {
        newConflicts.push(Object.assign({ id: uid('cf'), caseId: c.id, caseTitle: m.caseObj.title || c.title || c.id, detectedAt: stamp() }, cf));
      });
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
    var reportsChanged = mergeReports(opts.reports, opts.reportTombstones);
    var pluginsChanged = mergePlugins(opts.plugins);
    var resourcesChanged = mergeResources(opts.resources);
    mergeConflicts(newConflicts);
    return { cases: cases, added: added, updated: updated, skipped: skipped, removed: removed, teamChanged: teamChanged, reportsChanged: reportsChanged, pluginsChanged: pluginsChanged, resourcesChanged: resourcesChanged, conflicts: newConflicts };
  }

  function importWorkspaceJson(text) {
    try {
      text = String(text == null ? '' : text).trim();
      if (!text) return { ok: false, error: 'No JSON entered' };
      if (text.length > 12 * 1024 * 1024) return { ok: false, error: 'Workspace file is too large (max 12 MB)' };
      var d = JSON.parse(text);
      var cases = Array.isArray(d) ? d : (d && Array.isArray(d.cases) ? d.cases : null);
      if (!cases) return { ok: false, error: 'Workspace JSON must contain a cases array' };
      var res = mergeWorkspace(cases, d && Array.isArray(d.team) ? d.team : null, d && d.tombstones, {
        since: 0,
        reports: d && d.reports,
        reportTombstones: d && d.reportTombstones,
        plugins: d && d.plugins,
        resources: d && d.resources
      });
      writeCases(res.cases);
      markWorkspaceDirty('workspace');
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
      team: team, cases: loadLocalCases(), events: events.slice(0, 40), tombstones: loadTombstones(),
      reports: reports, reportTombstones: loadReportTombstones(), plugins: loadPlugins(), resources: loadResources()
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

  async function syncNow(silent) {
    var cfg = silent ? syncConfig() : saveSyncConfigFromUI();
    if (!cfg.endpoint) {
      var msg = 'No workspace endpoint configured. Live sync works across tabs; export/import workspace JSON for other machines.';
      if (!silent) setSyncStatus(msg);
      return { ok: false, error: 'No endpoint' };
    }
    var headers = { 'Accept': 'application/json' };
    if (cfg.key) headers['Authorization'] = 'Bearer ' + cfg.key;
    var htok = collabHelperTokenFor(cfg.endpoint);
    if (htok) headers['X-Hugin-Token'] = htok;
    if (!silent) setSyncStatus('Syncing with ' + cfg.endpoint + (cfg.passphrase ? ' (E2E encrypted)' : '') + ' …');
    try {
      var getRes = await fetch(cfg.endpoint, { method: 'GET', headers: headers, cache: 'no-store' });
      var remote = null;
      if (getRes.status !== 404) {
        if (!getRes.ok) throw new Error('GET HTTP ' + getRes.status);
        remote = await getRes.json();
      }
      var remoteObj = remote && typeof remote === 'object' && !Array.isArray(remote) ? remote : { cases: Array.isArray(remote) ? remote : [] };
      if (isEncryptedEnvelope(remoteObj) || remoteObj.huginEncrypted) {
        remoteObj = await decryptPayloadJson(remoteObj, cfg.passphrase);
        if (remoteObj && remoteObj.ok === undefined) remoteObj = remoteObj;
      }
      var remoteCases = Array.isArray(remoteObj.cases) ? remoteObj.cases : [];
      var lastSyncMs = cfg.lastSyncAt ? (Date.parse(cfg.lastSyncAt) || 0) : 0;
      var res = mergeWorkspace(remoteCases, remoteObj.team, remoteObj.tombstones, {
        since: lastSyncMs,
        reports: remoteObj.reports,
        reportTombstones: remoteObj.reportTombstones,
        plugins: remoteObj.plugins,
        resources: remoteObj.resources
      });
      writeCases(res.cases);
      var payload = {
        app: 'Hugin Collab', version: 1,
        workspaceId: remoteObj.workspaceId || 'hugin-local-workspace',
        revision: Date.now(), sentAt: stamp(),
        sentBy: { id: me.id, name: me.name, role: me.role, color: me.color },
        cases: res.cases, team: team, tombstones: loadTombstones(),
        reports: reports, reportTombstones: loadReportTombstones(), plugins: loadPlugins(), resources: loadResources()
      };
      var body = cfg.passphrase ? await encryptPayloadJson(payload, cfg.passphrase) : payload;
      var ph = { 'Accept': 'application/json', 'Content-Type': 'application/json' };
      if (cfg.key) ph['Authorization'] = 'Bearer ' + cfg.key;
      if (htok) ph['X-Hugin-Token'] = htok;
      var postRes = await fetch(cfg.endpoint, { method: 'POST', headers: ph, body: JSON.stringify(body) });
      if (!postRes.ok) {
        var errBody = null;
        try { errBody = await postRes.json(); } catch (e) {}
        throw new Error((errBody && errBody.error) || ('POST HTTP ' + postRes.status));
      }
      cfg.lastSyncAt = stamp(); cfg.lastResult = 'ok'; saveSync(cfg);
      clearDirty();
      logEvent('synced workspace with endpoint (' + payload.cases.length + ' cases' + (cfg.passphrase ? ', E2E encrypted' : '') + ')', me);
      channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'sync', title: 'workspace sync', at: Date.now() });
      renderPanel();
      updateSyncDetail();
      if (!silent) setSyncStatus('Synced ' + payload.cases.length + ' cases (' + res.added + ' added, ' + res.updated + ' updated' + (res.conflicts && res.conflicts.length ? ', ' + res.conflicts.length + ' conflicts' : '') + ').');
      return { ok: true, cases: payload.cases.length, added: res.added, updated: res.updated, conflicts: res.conflicts ? res.conflicts.length : 0, endpoint: cfg.endpoint, encrypted: !!cfg.passphrase };
    } catch (err) {
      var msg = 'Sync failed: ' + ((err && err.message) || err);
      cfg.lastResult = msg; saveSync(cfg);
      updateSyncDetail();
      if (!silent) setSyncStatus(msg);
      return { ok: false, error: msg };
    }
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
    var cNow = activeCase();
    var caseId = cNow ? cNow.id : 'workspace';
    markWorkspaceDirty(caseId);
    caseTimer = setTimeout(function () {
      try { recordCaseVersion(activeCase(), MUTATOR_TEXT[actionName] || 'updated'); } catch (e) {}
      if (overlay && !overlay.hidden) { try { renderHistory(); } catch (e) {} }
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
        var args = Array.prototype.slice.call(arguments);
        var isAsync = false;
        try { isAsync = orig.constructor && orig.constructor.name === 'AsyncFunction'; } catch (e) {}
        var blocked = function (fn) { fn(); return isAsync ? Promise.resolve(false) : false; };
        if (!canEdit()) return blocked(denyEdit);
        var exempt = (name === 'huginCaseNew' || name === 'huginCaseImport' || name === 'huginCaseImportStandard' || name === 'huginRetentionPurge');
        if (!exempt) {
          var target = name === 'huginCasePurge' ? (findCaseById(args[0]) || activeCase()) : activeCase();
          if (target && !canEditCase(target)) return blocked(denyCaseEdit);
        }
        var tombIds = [];
        if (name === 'huginCaseDelete') { var c0 = activeCase(); if (c0) tombIds = [c0.id]; }
        else if (name === 'huginCasePurge') { if (args[0]) tombIds = [String(args[0])]; }
        else if (name === 'huginRetentionPurge') { tombIds = loadLocalCases().map(function (c) { return c.id; }); }
        var res = orig.apply(this, args);
        if (name === 'huginCaseField' && args && args[0]) { try { touchFieldMeta(String(args[0])); } catch (e) {} }
        if (/_Delete$|Purge$/.test(name)) recordDeletions(name, tombIds, res);
        if (typeof res === 'object' && res && typeof res.then === 'function') {
          return res.then(function (v) { scheduleCaseBroadcast(name); markEditing(activeCase()); return v; }, function (e) { throw e; });
        }
        scheduleCaseBroadcast(name);
        markEditing(activeCase());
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
        var ev = msg.event;
        if (me && ev.memberId && ev.memberId !== me.id) {
          if (/^reported /.test(ev.text) && role() === 'owner') collabNotify('New member report', ev.name + ': ' + ev.text);
          else if (/^assigned task /.test(ev.text) && ev.text.indexOf(' to ' + me.name) >= 0) collabNotify('Task assigned to you', ev.name + ': ' + ev.text);
        }
      }
    } else if (msg.type === 'cases') {
      if (msg.notifyTo && me && msg.notifyTo.indexOf(me.id) >= 0) collabNotify('You were mentioned', msg.notifyBody || msg.title || 'New comment');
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
      '<div class="od-collab-tabs" id="od-collab-tabs" role="tablist" aria-label="Collaboration sections">' +
      '<button type="button" class="od-collab-tab active" data-collab-tab="overview" role="tab" aria-selected="true" aria-controls="od-collab-panel-overview">Overview</button>' +
      '<button type="button" class="od-collab-tab" data-collab-tab="team" role="tab" aria-selected="false" aria-controls="od-collab-panel-team">Team <span id="od-collab-tab-team-n" class="od-collab-tab-n">0</span></button>' +
      '<button type="button" class="od-collab-tab" data-collab-tab="case" role="tab" aria-selected="false" aria-controls="od-collab-panel-case">Case</button>' +
      '<button type="button" class="od-collab-tab" data-collab-tab="comments" role="tab" aria-selected="false" aria-controls="od-collab-panel-comments">Comments <span id="od-collab-tab-unread" class="od-collab-tab-n unread" hidden></span></button>' +
      '<button type="button" class="od-collab-tab" data-collab-tab="sync" role="tab" aria-selected="false" aria-controls="od-collab-panel-sync">Sync &amp; log</button>' +
      '</div>' +
      '<div class="od-collab-tab-panel" id="od-collab-panel-overview" data-collab-panel="overview" role="tabpanel" aria-label="Overview">' +
      '<div class="od-collab-section"><h4>Workspace overview</h4><div class="od-collab-stats" id="od-collab-stats">' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-team">0</strong><span>Team members</span></div>' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-online">0</strong><span>Online now</span></div>' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-case">–</strong><span>Active case</span></div>' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-unread">0</strong><span>Unread comments</span></div>' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-reports">0</strong><span>Open reports</span></div>' +
      '<div class="od-collab-stat"><strong id="od-collab-stat-sync">Local</strong><span>Sync</span></div>' +
      '</div></div>' +
      '<div class="od-collab-section"><h4>Your identity</h4>' +
      '<div class="od-collab-id-row">' +
      '<span id="od-collab-avatar" class="od-collab-avatar" aria-hidden="true"></span>' +
      '<div style="flex:1;min-width:180px;"><label for="od-collab-active-select">Active user (this tab)</label><select id="od-collab-active-select"></select></div>' +
      '<div style="min-width:150px;"><label for="od-collab-name">Display name</label><input id="od-collab-name" type="text" maxlength="60" /></div>' +
      '<div><label for="od-collab-color">Colour</label><input id="od-collab-color" type="color" /></div>' +
      '</div><div class="od-plugin-actions" style="margin-top:8px;"><label class="od-file-pick"><span>Upload profile photo</span><input type="file" id="od-collab-avatar-file" class="od-file-native" accept="image/*" /></label><button type="button" id="od-collab-avatar-remove" class="btn btn-secondary btn-sm">Remove photo</button><span id="od-collab-avatar-status" class="small-muted" role="status" aria-live="polite"></span></div>' +
      '<p class="small-muted" style="margin:6px 0 0;">Role: <span id="od-collab-role-badge" class="od-collab-role"></span> · <span id="od-collab-presence"></span></p></div>' +
      '<div class="od-collab-section"><h4>Live presence</h4><div id="od-collab-presence-list" class="od-collab-presence-list"></div></div>' +
      '<div class="od-collab-section"><h4>My tasks</h4><div id="od-collab-my-tasks" class="od-collab-my-tasks"></div></div>' +
      '</div>' +
      '<div class="od-collab-tab-panel" id="od-collab-panel-team" data-collab-panel="team" role="tabpanel" aria-label="Team" hidden>' +
      '<div class="od-collab-section"><h4>Team members &amp; roles</h4>' +
      '<p id="od-collab-team-hint" class="small-muted" style="margin:0 0 6px;"></p>' +
      '<div id="od-collab-team-list" class="od-collab-team-list"></div>' +
      '<div class="od-collab-add-row" id="od-collab-add-row-local"><div class="form-group" style="margin:0;flex:1;min-width:150px;"><label for="od-collab-member-name">New member</label><input id="od-collab-member-name" type="text" maxlength="60" placeholder="Name" /></div>' +
      '<div class="form-group" style="margin:0;"><label for="od-collab-member-role">Role</label><select id="od-collab-member-role"><option value="editor">Editor</option><option value="viewer">Viewer</option><option value="owner">Owner</option></select></div>' +
      '<button type="button" id="od-collab-member-add" class="btn btn-success btn-sm">Add member</button></div>' +
      '<div class="od-collab-add-row" id="od-collab-auth-manage" hidden><button type="button" id="od-collab-open-auth" class="btn btn-secondary btn-sm">Open Team Access &amp; Audit</button><span class="small-muted">Secure team accounts are the single source for members and roles. Add teammates, reset passwords and rotate the team code there.</span></div>' +
      '<p class="small-muted" style="margin:6px 0 0;">Owners manage the team and cases; editors can edit cases; viewers are read-only. Each browser tab can run as a different active user to try live collaboration.</p>' +
      '<div class="od-collab-team-actions"><button type="button" id="od-collab-leave-btn" class="btn btn-secondary btn-sm">Leave team</button><select id="od-collab-transfer-select" class="od-collab-role-select" aria-label="New workspace owner"></select><button type="button" id="od-collab-transfer-btn" class="btn btn-secondary btn-sm">Transfer ownership</button></div>' +
      '<div id="od-collab-reports-wrap" class="od-collab-reports-wrap" hidden><h5>Member reports</h5><p id="od-collab-reports-hint" class="small-muted" style="margin:0 0 6px;"></p><div id="od-collab-reports" class="od-collab-reports"></div></div>' +
      '<div class="od-collab-danger"><div><strong>Delete team</strong><p id="od-collab-team-delete-hint" class="small-muted" style="margin:2px 0 0;"></p></div>' +
      '<button type="button" id="od-collab-team-delete" class="btn btn-danger btn-sm">Delete team</button></div></div></div>' +
      '<div class="od-collab-tab-panel" id="od-collab-panel-case" data-collab-panel="case" role="tabpanel" aria-label="Case" hidden>' +
      '<div class="od-collab-section"><h4>Active case &amp; access</h4><div id="od-collab-case-info" class="small-muted" style="margin-bottom:6px;"></div>' +
      '<div id="od-collab-case-lock" class="od-collab-lock" role="status" aria-live="polite"></div>' +
      '<div class="od-collab-add-row"><div class="form-group" style="margin:0;flex:1;min-width:170px;"><label for="od-collab-case-assignee">Assign owner</label><select id="od-collab-case-assignee"></select></div>' +
      '<button type="button" id="od-collab-case-assign" class="btn btn-success btn-sm">Assign to active case</button></div>' +
      '<div class="od-collab-case-access"><label class="od-collab-check" for="od-collab-restrict" style="display:flex;gap:6px;align-items:center;margin:8px 0 4px;"><input type="checkbox" id="od-collab-restrict" /> Restrict this case to listed members (workspace owners keep admin access)</label>' +
      '<p id="od-collab-case-access-hint" class="small-muted" style="margin:0 0 6px;"></p>' +
      '<div id="od-collab-case-members" class="od-collab-case-members"></div>' +
      '<div class="od-plugin-actions" style="margin-top:6px;"><button type="button" id="od-collab-case-export" class="btn btn-secondary btn-sm">Export case with team</button><span id="od-collab-case-status" class="small-muted" role="status" aria-live="polite"></span></div>' +
      '<div class="od-collab-history"><h5>Version history</h5><div id="od-collab-history-list" class="od-collab-history-list"></div></div></div></div></div>' +
      '<div class="od-collab-tab-panel" id="od-collab-panel-comments" data-collab-panel="comments" role="tabpanel" aria-label="Comments" hidden>' +
      '<div class="od-collab-section"><h4>Comments &amp; mentions</h4>' +
      '<div id="od-collab-comment-case" class="small-muted" style="margin-bottom:6px;"></div>' +
      '<div class="od-plugin-form-grid">' +
      '<div class="form-group od-plugin-span"><label for="od-collab-comment-target">Comment on</label><select id="od-collab-comment-target"></select></div>' +
      '<div class="form-group od-plugin-span"><label for="od-collab-comment-text">New comment</label><textarea id="od-collab-comment-text" rows="2" maxlength="2000" placeholder="Write a comment… use @Name to mention a teammate"></textarea></div>' +
      '</div>' +
      '<div class="od-plugin-actions" style="margin-top:6px;"><label class="od-file-pick"><span>Attach files (max 5, 512 KB each)</span><input type="file" id="od-collab-comment-files" class="od-file-native" multiple /></label><span id="od-collab-comment-files-info" class="small-muted"></span></div>' +
      '<div class="od-plugin-actions"><button type="button" id="od-collab-comment-add" class="btn btn-success btn-sm">Add comment</button><span id="od-collab-comment-status" class="small-muted" role="status" aria-live="polite"></span></div>' +
      '<div id="od-collab-comment-list" class="od-collab-comment-list"></div></div></div>' +
      '<div class="od-collab-tab-panel" id="od-collab-panel-sync" data-collab-panel="sync" role="tabpanel" aria-label="Sync and activity" hidden>' +
      '<div class="od-collab-section"><h4>Live sync &amp; workspace endpoint</h4>' +
      '<p class="small-muted" style="margin:0 0 8px;">Open tabs in this browser share case changes live. For other machines, connect a JSON workspace endpoint (GET returns the workspace, POST saves it) or export/import a workspace file. Newer case updates win by updatedAt; the API key is stored only in this browser.</p>' +
      '<div class="od-plugin-form-grid">' +
      '<div class="form-group od-plugin-span"><label for="od-collab-endpoint">Workspace endpoint URL (optional)</label><input id="od-collab-endpoint" type="url" placeholder="https://sync.example.com/workspace" /></div>' +
      '<div class="form-group"><label for="od-collab-key">API key / bearer token (optional)</label><input id="od-collab-key" type="password" autocomplete="off" /></div>' +
      '<div class="form-group"><label for="od-collab-passphrase">Encryption passphrase (optional, E2E AES-GCM)</label><input id="od-collab-passphrase" type="password" autocomplete="off" /></div>' +
      '<div class="form-group" style="display:flex;align-items:end;"><label class="od-collab-check" for="od-collab-autosync" style="display:flex;gap:6px;align-items:center;margin:0;"><input type="checkbox" id="od-collab-autosync" /> Auto sync every 30 s</label></div>' +
      '<div class="form-group" style="display:flex;align-items:end;"><label class="od-collab-check" for="od-collab-notify-browser" style="display:flex;gap:6px;align-items:center;margin:0;"><input type="checkbox" id="od-collab-notify-browser" /> Browser notifications</label></div>' +
      '</div>' +
      '<div class="od-plugin-actions"><button type="button" id="od-collab-sync-btn" class="btn btn-success btn-sm">Sync now</button>' +
      '<button type="button" id="od-collab-export-btn" class="btn btn-secondary btn-sm">Export workspace</button>' +
      '<label class="od-file-pick"><span>Import workspace file</span><input type="file" id="od-collab-import-file" class="od-file-native" accept=".json,application/json" /></label></div>' +
      '<div id="od-collab-sync-status" class="small-muted" role="status" aria-live="polite" style="margin-top:6px;"></div>' +
      '<div id="od-collab-sync-detail" class="small-muted" style="margin-top:4px;"></div></div>' +
      '<div class="od-collab-section"><h4>Invite &amp; join workspace</h4>' +
      '<p class="small-muted" style="margin:0 0 8px;">Create a join link/code containing the endpoint and optional API key (the passphrase is never included). Paste a link or code here and click Join from invite, or connect the built-in helper server workspace.</p>' +
      '<textarea id="od-collab-invite-text" rows="2" placeholder="Invite link or code"></textarea>' +
      '<div class="od-plugin-actions"><button type="button" id="od-collab-invite-create" class="btn btn-success btn-sm">Generate invite link</button>' +
      '<button type="button" id="od-collab-invite-join" class="btn btn-success btn-sm">Join from invite</button>' +
      '<button type="button" id="od-collab-use-helper" class="btn btn-secondary btn-sm">Use helper server workspace</button></div>' +
      '<div id="od-collab-invite-status" class="small-muted" role="status" aria-live="polite" style="margin-top:6px;"></div></div>' +
      '<div id="od-collab-conflicts-wrap" class="od-collab-conflicts-wrap" hidden><h5>Merge conflicts</h5><p class="small-muted" style="margin:0 0 6px;">Both sides changed the same case field. Choose which value to keep or merge both.</p><div id="od-collab-conflicts" class="od-collab-conflicts"></div></div>' +
      '<div class="od-collab-section"><h4>Activity</h4><div class="od-plugin-actions" style="margin-top:0;margin-bottom:6px;"><select id="od-collab-activity-filter" class="od-collab-role-select" aria-label="Filter activity"><option value="">All activity</option></select><button type="button" id="od-collab-activity-export" class="btn btn-secondary btn-sm">Export activity CSV</button><button type="button" id="od-collab-activity-export-json" class="btn btn-secondary btn-sm">Export activity JSON</button></div><div id="od-collab-activity" class="od-collab-activity"></div></div></div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closePanel(); });
    $('od-collab-close').addEventListener('click', closePanel);
    overlay.querySelectorAll('[data-collab-tab]').forEach(function (b) {
      b.addEventListener('click', function () { setCollabTab(b.getAttribute('data-collab-tab')); });
    });
    var tabBar = $('od-collab-tabs');
    if (tabBar) tabBar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var list = Array.prototype.slice.call(tabBar.querySelectorAll('[data-collab-tab]'));
      var idx = list.indexOf(document.activeElement);
      if (idx < 0) return;
      e.preventDefault();
      idx = (idx + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
      list[idx].focus();
      setCollabTab(list[idx].getAttribute('data-collab-tab'));
    });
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
    $('od-collab-open-auth').addEventListener('click', function () {
      if (typeof window.odTeamAuthOpen === 'function') { try { window.odTeamAuthOpen(); return; } catch (e) {} }
      if (typeof window.odTeamAuthToggle === 'function') { try { window.odTeamAuthToggle(); } catch (e2) {} }
    });
    $('od-collab-case-assign').addEventListener('click', function () { assignCase(val('od-collab-case-assignee')); });
    $('od-collab-team-delete').addEventListener('click', function () { deleteTeam(); });
    $('od-collab-leave-btn').addEventListener('click', function () { leaveTeam(); });
    $('od-collab-transfer-btn').addEventListener('click', function () { transferOwnership(val('od-collab-transfer-select')); });
    $('od-collab-comment-files').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files || []).slice(0, 5);
      pendingAttachments = [];
      var pending = files.length;
      if (!pending) { var info0 = $('od-collab-comment-files-info'); if (info0) info0.textContent = ''; return; }
      files.forEach(function (f) {
        if (f.size > 512 * 1024) { pending--; if (pending <= 0) { $('od-collab-comment-files-info').textContent = 'Files too large (max 512 KB each)'; } return; }
        var rd = new FileReader();
        rd.onload = function () {
          pendingAttachments.push({ name: f.name, type: f.type || 'application/octet-stream', size: f.size, dataUrl: String(rd.result || '') });
          pending--;
          if (pending <= 0) { var info = $('od-collab-comment-files-info'); if (info) info.textContent = pendingAttachments.map(function (a) { return a.name; }).join(', '); }
        };
        rd.onerror = function () { pending--; };
        rd.readAsDataURL(f);
      });
      e.target.value = '';
    });
    $('od-collab-invite-create').addEventListener('click', function () {
      var code = buildInviteCode();
      var ta = $('od-collab-invite-text');
      if (!code) { var st0 = $('od-collab-invite-status'); if (st0) st0.textContent = 'Set a workspace endpoint first.'; return; }
      if (ta) ta.value = code;
      var st = $('od-collab-invite-status'); if (st) st.textContent = 'Invite link ready – copy it to a teammate.';
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code); } catch (e) {}
    });
    $('od-collab-invite-join').addEventListener('click', function () {
      var res = joinInvite(val('od-collab-invite-text'));
      var st = $('od-collab-invite-status');
      if (st) st.textContent = res.ok ? 'Joined workspace: ' + res.endpoint : res.error;
    });
    $('od-collab-use-helper').addEventListener('click', function () {
      var ep = useLocalHelperWorkspace();
      var st = $('od-collab-invite-status'); if (st) st.textContent = 'Connected to helper server workspace: ' + ep;
    });
    $('od-collab-activity-filter').addEventListener('change', function () { activityFilter = String(this.value || ''); renderActivity(); });
    $('od-collab-activity-export').addEventListener('click', exportActivity);
    $('od-collab-activity-export-json').addEventListener('click', exportActivityJson);
    $('od-collab-restrict').addEventListener('change', function () { setCaseRestricted(this.checked); });
    $('od-collab-case-export').addEventListener('click', exportCase);
    $('od-collab-comment-add').addEventListener('click', function () {
      var ta = $('od-collab-comment-text');
      var raw = val('od-collab-comment-target') || 'case:';
      var idx = raw.indexOf(':');
      var type = idx >= 0 ? raw.slice(0, idx) : 'case';
      var id = idx >= 0 ? raw.slice(idx + 1) : '';
      var res = addComment(ta ? ta.value : '', type, id, pendingAttachments.slice());
      if (res) { if (ta) ta.value = ''; pendingAttachments = []; var fi = $('od-collab-comment-files-info'); if (fi) fi.textContent = ''; }
    });
    $('od-collab-endpoint').addEventListener('change', function () { saveSyncConfigFromUI(); updateSyncDetail(); });
    $('od-collab-key').addEventListener('change', function () { saveSyncConfigFromUI(); });
    $('od-collab-passphrase').addEventListener('change', function () { saveSyncConfigFromUI(); updateSyncDetail(); });
    $('od-collab-notify-browser').addEventListener('change', function () {
      if (this.checked && typeof Notification !== 'undefined' && Notification.requestPermission) { try { Notification.requestPermission(); } catch (e) {} }
      saveSyncConfigFromUI(); updateSyncDetail();
    });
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
      if (!overlay || overlay.hidden) return;
      if (e.key === 'Escape') { closePanel(); return; }
      if (e.key !== 'Tab') return;
      var panel = document.getElementById('od-collab-panel');
      if (!panel) return;
      var f = Array.prototype.slice.call(panel.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(function (el) {
        return !el.disabled && !el.hidden && el.tabIndex !== -1 && (el.offsetWidth || el.offsetHeight || el.getClientRects().length);
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    return overlay;
  }
  function val(id) { var e = $(id); return e ? String(e.value || '') : ''; }

  function renderReports() {
    var wrap = $('od-collab-reports-wrap'), box = $('od-collab-reports'), hint = $('od-collab-reports-hint');
    if (!wrap || !box) return;
    var list = visibleReports();
    if (!list.length) { wrap.hidden = true; box.innerHTML = ''; return; }
    wrap.hidden = false;
    if (hint) hint.textContent = role() === 'owner'
      ? 'Reports from team members. Resolve or delete them after review.'
      : 'Reports you submitted. Workspace owners can review them.';
    box.innerHTML = '';
    list.slice().sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); }).forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'od-collab-report' + (r.status === 'resolved' ? ' resolved' : '');
      row.setAttribute('data-report-id', r.id);
      var head = document.createElement('div');
      head.className = 'od-collab-report-head';
      var strong = document.createElement('strong');
      strong.textContent = 'Report: ' + r.targetName;
      var badge = document.createElement('span');
      badge.className = 'od-collab-report-status ' + (r.status === 'resolved' ? 'resolved' : 'open');
      badge.textContent = r.status === 'resolved' ? 'Resolved' : 'Open';
      var time = document.createElement('span');
      time.className = 'od-collab-comment-time';
      try { time.textContent = new Date(r.at).toLocaleString(); } catch (e) {}
      head.appendChild(strong); head.appendChild(badge); head.appendChild(time);
      row.appendChild(head);
      var meta = document.createElement('div');
      meta.className = 'od-collab-report-meta';
      meta.textContent = 'Reported by ' + r.reporterName + (r.status === 'resolved' && r.resolvedBy ? ' · resolved by ' + r.resolvedBy : '');
      row.appendChild(meta);
      var reason = document.createElement('div');
      reason.className = 'od-collab-report-reason';
      reason.textContent = r.reason;
      row.appendChild(reason);
      var actions = document.createElement('div');
      actions.className = 'od-collab-report-actions';
      if (role() === 'owner' && r.status !== 'resolved') {
        var res = document.createElement('button');
        res.type = 'button'; res.className = 'btn btn-success btn-sm';
        res.textContent = 'Resolve report';
        res.addEventListener('click', function () { setReportStatus(r.id, 'resolved'); });
        actions.appendChild(res);
      }
      if (role() === 'owner' || (me && r.reporterId === me.id)) {
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'btn btn-secondary btn-sm';
        del.textContent = 'Delete report';
        del.addEventListener('click', function () { deleteReport(r.id); });
        actions.appendChild(del);
      }
      row.appendChild(actions);
      box.appendChild(row);
    });
  }
  async function reportMember(targetId) {
    var target = memberById(targetId);
    if (!me || !target) return false;
    if (target.id === me.id) { toast('You cannot report yourself.', 'warn'); return false; }
    var msg = 'Describe the issue with ' + target.name + ' for the workspace owners:';
    var reason = window.odAskPrompt ? await window.odAskPrompt(msg, '', { title: 'Report member' }) : window.prompt(msg, '');
    if (reason == null) return false;
    reason = String(reason).trim().slice(0, 500);
    if (!reason) { toast('Enter a short report reason.', 'warn'); return false; }
    var rep = {
      id: uid('rep'), at: stamp(), updatedAt: stamp(), updatedAtMs: Date.now(), reporterId: me.id, reporterName: me.name,
      targetId: target.id, targetName: target.name, reason: reason, status: 'open'
    };
    reports.unshift(rep);
    reports = reports.slice(0, 100);
    saveReports();
    markWorkspaceDirty('workspace');
    logEvent('reported ' + target.name + ': ' + reason, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    toast('Report saved for workspace owners', 'success');
    return rep;
  }
  function setReportStatus(id, status) {
    if (role() !== 'owner') { toast('Only a workspace owner can resolve reports.', 'warn'); return false; }
    var r = reports.find(function (x) { return x.id === id; });
    if (!r) return false;
    r.status = status === 'resolved' ? 'resolved' : 'open';
    r.updatedAt = stamp();
    r.updatedAtMs = Date.now();
    if (r.status === 'resolved') { r.resolvedBy = me.name; r.resolvedAt = stamp(); }
    saveReports();
    markWorkspaceDirty('workspace');
    logEvent((r.status === 'resolved' ? 'resolved report about ' : 'reopened report about ') + r.targetName, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }
  function deleteReport(id) {
    var idx = -1;
    for (var i = 0; i < reports.length; i++) if (reports[i].id === id) { idx = i; break; }
    if (idx < 0) return false;
    var r = reports[idx];
    if (role() !== 'owner' && !(me && r.reporterId === me.id)) { toast('Only a workspace owner or the reporter can delete this report.', 'warn'); return false; }
    reports.splice(idx, 1);
    saveReports();
    var rt = loadReportTombstones(); rt[r.id] = Date.now(); saveReportTombstones(rt);
    markWorkspaceDirty('workspace');
    logEvent('deleted report about ' + r.targetName, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }

  function renderTeamList() {
    var box = $('od-collab-team-list');
    if (!box) return;
    var owner = role() === 'owner';
    var managed = teamManagedByAuth();
    var hint = $('od-collab-team-hint');
    if (hint) hint.textContent = managed
      ? (owner ? 'Synced from Team Access & Audit. You can change roles and remove members here; adding accounts opens Team Access.' : 'Synced from Team Access & Audit. Only a team owner can change roles or remove members.')
      : (owner ? 'As owner you can add members, change roles and remove members.' : 'Only an owner can add members or change roles.');
    var addLocal = $('od-collab-add-row-local');
    if (addLocal) addLocal.hidden = managed;
    if (addLocal) addLocal.style.display = managed ? 'none' : '';
    var authRow = $('od-collab-auth-manage');
    if (authRow) authRow.hidden = !managed;
    if (authRow) authRow.style.display = managed ? '' : 'none';
    var delTeam = $('od-collab-team-delete');
    var delHint = $('od-collab-team-delete-hint');
    if (delTeam) { delTeam.hidden = managed; delTeam.style.display = managed ? 'none' : ''; delTeam.disabled = managed || !owner; }
    if (delHint) delHint.textContent = managed
      ? 'Secure team lifecycle is managed in Team Access & Audit. Use the transfer/leave controls or open Team Access.'
      : (owner
        ? 'Deletes the team roster, roles, case access settings, presence, activity and website sync settings. Cases and comments stay in Case Management.'
        : 'Only a workspace owner can delete the team.');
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
      sel.addEventListener('change', function () {
        if (teamManagedByAuth() && typeof window.odTeamAuthChangeRole === 'function') {
          var nextRole = sel.value;
          Promise.resolve(window.odTeamAuthChangeRole(m.id, nextRole)).then(function () {
            reloadTeamKeepActive(); renderPanel(); updateTopbar(); toast('Role updated in secure team.', 'success');
          }).catch(function (err) {
            toast((err && err.message) || 'Could not change role.', 'warn'); reloadTeamKeepActive(); renderPanel();
          });
        } else setRole(m.id, sel.value);
      });
      row.appendChild(av); row.appendChild(dot); row.appendChild(nm); row.appendChild(sel);
      if (m.id !== me.id) {
        var actions = document.createElement('div');
        actions.className = 'od-collab-member-actions';
        var rep = document.createElement('button');
        rep.type = 'button'; rep.className = 'btn btn-secondary btn-sm';
        rep.textContent = 'Report'; rep.setAttribute('data-member-report', m.id);
        rep.addEventListener('click', function () { reportMember(m.id); });
        actions.appendChild(rep);
        if (owner) {
          var del = document.createElement('button');
          del.type = 'button'; del.className = 'btn btn-danger btn-sm';
          del.textContent = 'Delete'; del.setAttribute('data-member-delete', m.id);
          del.addEventListener('click', function () {
            if (teamManagedByAuth() && typeof window.odTeamAuthRemoveTeammate === 'function') {
              Promise.resolve(window.odTeamAuthRemoveTeammate(m.id)).then(function () {
                reloadTeamKeepActive(); renderPanel(); updateTopbar(); toast('Member removed from secure team.', 'success');
              }).catch(function (err) {
                toast((err && err.message) || 'Could not remove member.', 'warn'); reloadTeamKeepActive(); renderPanel();
              });
            } else removeMember(m.id);
          });
          actions.appendChild(del);
        }
        row.appendChild(actions);
      }
      box.appendChild(row);
    });
    var leaveBtn = $('od-collab-leave-btn');
    if (leaveBtn) leaveBtn.disabled = !me || (role() === 'owner' && ownerCount() <= 1);
    var trSel = $('od-collab-transfer-select'), trBtn = $('od-collab-transfer-btn');
    if (trSel) {
      trSel.innerHTML = '';
      team.filter(function (m) { return m.id !== (me && me.id); }).forEach(function (m) {
        var o = document.createElement('option');
        o.value = m.id; o.textContent = m.name + ' (' + m.role + ')';
        trSel.appendChild(o);
      });
      trSel.disabled = role() !== 'owner' || team.length < 2;
    }
    if (trBtn) trBtn.disabled = role() !== 'owner' || team.length < 2;
    updatePresenceUI();
  }

  function renderCaseSection() {
    var info = $('od-collab-case-info');
    var sel = $('od-collab-case-assignee');
    var btn = $('od-collab-case-assign');
    var restrict = $('od-collab-restrict');
    var hint = $('od-collab-case-access-hint');
    var membersBox = $('od-collab-case-members');
    var exportBtn = $('od-collab-case-export');
    var c = activeCase();
    var access = c ? caseRoleFor(c, me.id) : '';
    if (info) {
      info.textContent = c ? 'Active case: "' + (c.title || c.id) + '" · owner: ' + (c.owner || 'unassigned') +
        ' · your case role: ' + access +
        (c.updatedAt ? ' · updated ' + (function () { try { return new Date(c.updatedAt).toLocaleString(); } catch (e) { return c.updatedAt; } })() : '')
        : 'No active case in Case Management. Open or create a case first.';
      if (c) {
        var dirty = loadDirty();
        if (dirty[c.id] || dirty.workspace) info.textContent += ' · pending sync';
      }
    }
    if (sel) {
      sel.innerHTML = '';
      team.forEach(function (m) {
        var o = document.createElement('option');
        o.value = m.id; o.textContent = m.name + ' (' + m.role + ')';
        if (c && m.name === (c.owner || '')) o.selected = true;
        sel.appendChild(o);
      });
      sel.disabled = !c || !canEditCase(c);
    }
    if (btn) btn.disabled = !c || !canEditCase(c);
    var meta = c ? caseMeta(c) : { restricted: false, members: {} };
    var canManage = !!c && canEdit() && canManageCase(c);
    if (restrict) { restrict.disabled = !canManage; restrict.checked = !!meta.restricted; }
    if (hint) hint.textContent = !c ? 'Open a case first.' : (canManage
      ? 'Restrict this case to the listed members. Workspace owners keep admin access; each listed member gets the case role chosen below.'
      : (meta.restricted ? 'Only a workspace owner or case owner can change these access settings.' : 'Workspace roles apply until a workspace owner or case owner restricts the case.'));
    if (membersBox) {
      membersBox.innerHTML = '';
      if (c) {
        team.forEach(function (m) {
          var row = document.createElement('div');
          row.className = 'od-collab-case-member';
          row.setAttribute('data-case-member-id', m.id);
          var av = m.avatar
            ? '<img class="od-collab-mini-avatar photo" src="' + esc(m.avatar) + '" alt="" />'
            : '<span class="od-collab-mini-avatar" style="background:' + esc(m.color) + '">' + esc(String(m.name || '?').trim().slice(0, 2).toUpperCase()) + '</span>';
          var effective = caseRoleFor(c, m.id);
          var label = '<div class="od-collab-case-member-name">' + av + '<span><strong>' + esc(m.name) + (m.id === me.id ? ' (you)' : '') + '</strong><small>' +
            esc(m.role) + ' · workspace' + (effective !== m.role ? ' · case: ' + esc(effective) : '') + '</small></span></div>';
          var sel2 = document.createElement('select');
          sel2.className = 'od-collab-role-select';
          sel2.setAttribute('aria-label', 'Case access for ' + m.name);
          [['none', 'No access'], ['viewer', 'Viewer'], ['editor', 'Editor'], ['owner', 'Owner']].forEach(function (p) {
            var o = document.createElement('option');
            o.value = p[0]; o.textContent = p[1];
            if ((meta.members[m.id] || 'none') === p[0]) o.selected = true;
            sel2.appendChild(o);
          });
          sel2.disabled = !canManage;
          sel2.addEventListener('change', function () { setCaseMemberRole(m.id, sel2.value); });
          row.innerHTML = label;
          row.appendChild(sel2);
          membersBox.appendChild(row);
        });
      } else {
        membersBox.innerHTML = '<p class="small-muted" style="margin:0;">No active case.</p>';
      }
    }
    if (exportBtn) exportBtn.disabled = !c;
    renderCaseLock();
  }

  function renderSyncInputs() {
    var cfg = syncConfig();
    var ep = $('od-collab-endpoint'), key = $('od-collab-key'), auto = $('od-collab-autosync');
    var pass = $('od-collab-passphrase'), nb = $('od-collab-notify-browser');
    if (ep) ep.value = cfg.endpoint;
    if (key) key.value = cfg.key;
    if (initializedSyncPass !== true && pass) { pass.value = cfg.passphrase; }
    if (nb) nb.checked = !!cfg.notifyBrowser;
    if (auto) auto.checked = !!cfg.auto;
    initializedSyncPass = true;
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
    var authLocked = !!(window.odTeamAuthIsLocked && window.odTeamAuthIsLocked());
    if (sel) { sel.disabled = authLocked; if (authLocked) sel.setAttribute('title', 'Secure team login active — use Team Access to manage identities'); }
    if (nm) nm.disabled = authLocked;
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
    renderReports();
    renderCaseSection();
    renderHistory();
    renderComments();
    renderSyncInputs();
    renderConflicts();
    renderMyTasks();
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
      markWorkspaceDirty('workspace');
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
    markWorkspaceDirty('workspace');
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
    collabLastFocus = document.activeElement;
    overlay.hidden = false;
    var btn = $('od-collab-btn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    loadCollabTab();
    if (unreadComments() > 0) collabTab = 'comments';
    renderPanel();
    setCollabTab(collabTab);
    announcePresence();
    var c = $('od-collab-close'); if (c) setTimeout(function () { try { c.focus(); } catch (e) {} }, 30);
  }
  function closePanel() {
    if (!overlay) return;
    overlay.hidden = true;
    var btn = $('od-collab-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    var f = collabLastFocus; collabLastFocus = null;
    if (!f || !f.focus) f = btn;
    if (f) { try { f.focus(); } catch (e) {} }
  }

  function setActive(id) {
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) {
      var authId = (typeof window.odTeamAuthCollabMemberId === 'function') ? window.odTeamAuthCollabMemberId() : '';
      if (!me || id !== me.id || (authId && me.id !== authId)) { toast('Secure team login is active — sign out before switching user.', 'warn'); renderPanel(); return false; }
    }
    var m = team.find(function (x) { return x.id === id; });
    if (!m) { renderPanel(); return false; }
    me = m;
    ssSet(ACTIVE_SKEY, me.id);
    lsSet('hugin_actor_v1', me.name);
    myEditing = { caseId: '', until: 0 };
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
    markWorkspaceDirty('workspace');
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
    markWorkspaceDirty('workspace');
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    return true;
  }
  function addMember(name, r) {
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — manage accounts in Team Access.', 'warn'); return null; }
    if (role() !== 'owner') { toast('Only an owner can add team members.', 'warn'); return null; }
    name = String(name || '').trim().slice(0, 60);
    if (!name) { toast('Enter a member name.', 'warn'); return null; }
    if (ROLES.indexOf(r) < 0) r = 'editor';
    if (team.length >= 30) { toast('Team limit reached (max 30 members).', 'warn'); return null; }
    var m = { id: uid('u'), name: name, role: r, color: COLORS[team.length % COLORS.length], createdAt: stamp(), updatedAt: stamp() };
    team.push(m);
    saveTeam();
    markWorkspaceDirty('workspace');
    logEvent('added team member ' + name + ' (' + r + ')', me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return m;
  }
  function removeMember(id) {
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — manage accounts in Team Access.', 'warn'); return false; }
    if (role() !== 'owner') { toast('Only an owner can remove team members.', 'warn'); return false; }
    var idx = -1;
    for (var i = 0; i < team.length; i++) if (team[i].id === id) { idx = i; break; }
    if (idx < 0) return false;
    if (team[idx].id === me.id) { toast('Switch to another user before removing yourself.', 'warn'); return false; }
    if (team[idx].role === 'owner' && ownerCount() <= 1) { toast('The workspace needs at least one owner.', 'warn'); return false; }
    var name = team[idx].name;
    team.splice(idx, 1);
    saveTeam();
    markWorkspaceDirty('workspace');
    logEvent('removed team member ' + name, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }
  async function leaveTeam() {
    if (teamManagedByAuth() && typeof window.odTeamAuthLeaveTeam === 'function') {
      if (!me) return false;
      if (role() === 'owner' && ownerCount() <= 1) { toast('Transfer ownership before leaving the team.', 'warn'); return false; }
      var okSecureLeave = await askConfirm('Leave the secure team? You will lose access until invited again.', { danger: true, title: 'Leave team', okLabel: 'Leave team', cancelLabel: 'Cancel' });
      if (!okSecureLeave) return false;
      try {
        await window.odTeamAuthLeaveTeam();
        toast('Left the secure team.', 'success');
        return true;
      } catch (err) { toast((err && err.message) || 'Could not leave team.', 'warn'); return false; }
    }
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — sign out from Team Access.', 'warn'); return false; }
    if (!me) return false;
    if (role() === 'owner' && ownerCount() <= 1) { toast('Transfer ownership or delete the team before leaving.', 'warn'); return false; }
    var ok = await askConfirm('Leave the team workspace? You will lose access until invited again.', { danger: true, title: 'Leave team', okLabel: 'Leave team', cancelLabel: 'Cancel' });
    if (!ok) return false;
    var leaving = JSON.parse(JSON.stringify(me));
    team = team.filter(function (m) { return m.id !== leaving.id; });
    if (!team.some(function (m) { return m.role === 'owner'; })) team[0].role = 'owner';
    saveTeam();
    me = team.find(function (m) { return m.role === 'owner'; }) || team[0];
    ssSet(ACTIVE_SKEY, me.id);
    lsSet('hugin_actor_v1', me.name);
    myEditing = { caseId: '', until: 0 };
    markWorkspaceDirty('workspace');
    logEvent(leaving.name + ' left the team workspace', leaving);
    channelPost({ type: 'team', by: { id: leaving.id, name: leaving.name }, at: Date.now() });
    announcePresence();
    renderPanel();
    updateTopbar();
    return true;
  }
  async function transferOwnership(memberId) {
    var target = memberById(memberId);
    if (!target || (me && target.id === me.id)) { toast('Choose another team member.', 'warn'); return false; }
    if (teamManagedByAuth() && typeof window.odTeamAuthTransferOwnership === 'function') {
      if (role() !== 'owner') { toast('Only a workspace owner can transfer ownership.', 'warn'); return false; }
      var okSecure = await askConfirm('Transfer secure team ownership to ' + target.name + '? You will become an Editor.', { title: 'Transfer ownership', okLabel: 'Transfer ownership', cancelLabel: 'Cancel' });
      if (!okSecure) return false;
      try {
        await window.odTeamAuthTransferOwnership(target.id);
        reloadTeamKeepActive(); renderPanel(); updateTopbar();
        toast('Ownership transferred to ' + target.name + '.', 'success');
        return true;
      } catch (err) { toast((err && err.message) || 'Could not transfer ownership.', 'warn'); return false; }
    }
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — manage roles in Team Access.', 'warn'); return false; }
    if (role() !== 'owner') { toast('Only a workspace owner can transfer ownership.', 'warn'); return false; }
    var ok = await askConfirm('Transfer workspace ownership to ' + target.name + '? You will become an Editor.', { title: 'Transfer ownership', okLabel: 'Transfer ownership', cancelLabel: 'Cancel' });
    if (!ok) return false;
    target.role = 'owner'; target.updatedAt = stamp();
    me.role = 'editor'; me.updatedAt = stamp();
    saveTeam();
    markWorkspaceDirty('workspace');
    logEvent(me.name + ' transferred workspace ownership to ' + target.name, me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    renderPanel();
    updateTopbar();
    return true;
  }
  async function deleteTeam() {
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — the team is managed in Team Access.', 'warn'); return false; }
    if (role() !== 'owner') { toast('Only a workspace owner can delete the team.', 'warn'); return false; }
    var msg = 'Delete the whole team workspace? This removes all other members, workspace roles, case access settings, presence, activity and workspace sync settings. Cases and their comments stay in Case Management.';
    var ok = window.odAsk
      ? await window.odAsk(msg, { danger: true, title: 'Delete team', okLabel: 'Delete team', cancelLabel: 'Cancel' })
      : window.confirm(msg);
    if (!ok) return false;
    var keep = me ? JSON.parse(JSON.stringify(me)) : { id: uid('u'), name: 'Local owner', color: COLORS[0] };
    keep.role = 'owner';
    keep.updatedAt = stamp();
    keep.createdAt = keep.createdAt || stamp();
    team = [keep];
    me = team[0];
    saveTeam();
    ssSet(ACTIVE_SKEY, me.id);
    lsSet('hugin_actor_v1', me.name);

    /* Strip per-case collaboration settings but keep all case content/comments. */
    var list = loadLocalCases();
    var changed = false;
    list.forEach(function (c) {
      if (c && Object.prototype.hasOwnProperty.call(c, 'collab')) { delete c.collab; c.updatedAt = stamp(); changed = true; }
    });
    if (changed) writeCases(list);

    events = [];
    reads = {};
    reports = [];
    conflicts = [];
    presence = {};
    try {
      localStorage.removeItem(EVENT_KEY);
      localStorage.removeItem(READ_KEY);
      localStorage.removeItem(REPORTS_KEY);
      localStorage.removeItem(REPORT_TOMB_KEY);
      localStorage.removeItem(CONFLICTS_KEY);
      localStorage.removeItem(DIRTY_KEY);
      localStorage.removeItem(TOMB_KEY);
      localStorage.removeItem(PRESENCE_KEY);
      localStorage.removeItem(SYNC_KEY);
    } catch (e) {}
    myEditing = { caseId: '', until: 0 };
    initializedSyncPass = false;
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    logEvent('deleted the team workspace and started a fresh workspace', me);
    channelPost({ type: 'team', by: { id: me.id, name: me.name }, at: Date.now() });
    channelPost({ type: 'cases', by: { id: me.id, name: me.name }, action: 'delete-team', title: 'team workspace deleted', at: Date.now() });
    announcePresence();
    renderPanel();
    updateTopbar();
    toast('Team deleted – fresh workspace started', 'success');
    return true;
  }
  function setRole(id, r) {
    if (typeof window.odTeamAuthIsLocked === 'function' && window.odTeamAuthIsLocked()) { toast('Secure team login active — manage roles in Team Access.', 'warn'); return false; }
    if (role() !== 'owner') { toast('Only an owner can change team roles.', 'warn'); renderPanel(); return false; }
    if (ROLES.indexOf(r) < 0) { renderPanel(); return false; }
    var m = team.find(function (x) { return x.id === id; });
    if (!m) { renderPanel(); return false; }
    if (m.role === 'owner' && r !== 'owner' && ownerCount() <= 1) { toast('The workspace needs at least one owner.', 'warn'); renderPanel(); return false; }
    m.role = r; m.updatedAt = stamp();
    saveTeam();
    markWorkspaceDirty('workspace');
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
    if (!canEditCase(c)) { denyCaseEdit(); return false; }
    if (typeof window.huginCaseField === 'function') window.huginCaseField('owner', m.name);
    markWorkspaceDirty(c.id);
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
    loadReads();
    loadReports();
    loadConflicts();
    mergePresenceFromStorage();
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
      else if (e.key === READ_KEY) { loadReads(); updateTopbar(); if (overlay && !overlay.hidden) renderComments(); }
      else if (e.key === REPORTS_KEY) { loadReports(); renderReports(); updateTopbar(); }
      else if (e.key === REPORT_TOMB_KEY) { loadReports(); renderReports(); updateTopbar(); }
      else if (e.key === CONFLICTS_KEY) { loadConflicts(); renderConflicts(); updateTopbar(); }
      else if (e.key === DIRTY_KEY) { updateSyncIndicators(); }
      else if (e.key === PRESENCE_KEY) { mergePresenceFromStorage(); updatePresenceUI(); }
    });
    window.addEventListener('beforeunload', function () {
      delete presence[tabId];
      savePresence();
      channelPost({ type: 'leave', tab: tabId, memberId: me ? me.id : '' });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') { announcePresence(); setupAutoSync(); }
    });
    document.addEventListener('click', function () {
      if (me) setTimeout(function () { schedulePresenceAnnounce(); }, 60);
    });
    announcePresence();
    setInterval(function () { if (!document.hidden) announcePresence(); }, 4500);
    setupAutoSync();
    window.addEventListener('online', function () {
      var cfg = syncConfig();
      if (!cfg.endpoint) return;
      if (cfg.auto || pendingSyncCount()) syncNow(true);
    });
    window.addEventListener('offline', function () {
      if (syncConfig().endpoint) { setSyncStatus('Offline – changes are queued and will retry when online.'); updateSyncIndicators(); }
    });
    retryTimer = setInterval(function () {
      if (document.hidden) return;
      var cfg = syncConfig();
      if (!cfg.endpoint || !pendingSyncCount()) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      syncNow(true);
    }, 20000);
    try {
      if (location.hash && location.hash.indexOf('#collab=') === 0) {
        var inv = joinInvite(location.hash);
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        if (inv.ok) collabNotify('Invitation applied', inv.endpoint);
      }
    } catch (e) {}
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
  window.odCollabTeamManagedByAuth = teamManagedByAuth;
  window.odCollabSetActive = setActive;
  window.odCollabSetName = setName;
  window.odCollabSetColor = setColor;
  window.odCollabUploadAvatar = uploadAvatarFile;
  window.odCollabRemoveAvatar = removeAvatar;
  window.odCollabAddMember = addMember;
  window.odCollabRemoveMember = removeMember;
  window.odCollabDeleteTeam = deleteTeam;
  window.odCollabReportMember = reportMember;
  window.odCollabSetReportStatus = setReportStatus;
  window.odCollabDeleteReport = deleteReport;
  window.odCollabReports = function () { return reports.map(function (r) { return JSON.parse(JSON.stringify(r)); }); };
  window.odCollabLeaveTeam = leaveTeam;
  window.odCollabTransferOwnership = transferOwnership;
  window.odCollabDeleteComment = deleteComment;
  window.odCollabPendingSync = pendingSyncCount;
  window.odCollabMarkWorkspaceDirty = markWorkspaceDirty;
  window.odCollabClearDirty = clearDirty;
  window.odCollabDirtyMap = function () { return JSON.parse(JSON.stringify(loadDirty())); };
  window.odCollabEncryptJson = encryptPayloadJson;
  window.odCollabDecryptJson = decryptPayloadJson;
  window.odCollabCreateInvite = buildInviteCode;
  window.odCollabJoinInvite = joinInvite;
  window.odCollabUseLocalHelper = useLocalHelperWorkspace;
  window.odCollabTaskAssigned = taskAssigned;
  window.odCollabConflicts = function () { return conflicts.map(function (x) { return JSON.parse(JSON.stringify(x)); }); };
  window.odCollabResolveConflict = resolveConflict;
  window.odCollabVersions = function (caseId) { var c = caseId ? findCaseById(caseId) : activeCase(); return c && Array.isArray(c.versions) ? JSON.parse(JSON.stringify(c.versions)) : []; };
  window.odCollabRestoreVersion = restoreCaseVersion;
  window.odCollabActivityCsv = activityCsvText;
  window.odCollabExportActivity = exportActivity;
  window.odCollabExportActivityJson = exportActivityJson;
  window.odCollabActivityJson = activityJsonText;
  window.odCollabEditComment = editComment;
  window.odCollabEditCommentPrompt = editCommentPrompt;
  window.odCollabResources = loadResources;
  window.odCollabMergeResources = mergeResources;
  window.odCollabCasePending = function (id) { var d = loadDirty(); return !!(d[id] || d.workspace); };
  window.odCollabSyncRemotePresence = syncRemotePresence;
  window.odCollabNotify = collabNotify;
  window.odCollabPresenceUrl = collabPresenceUrl;
  window.odCollabPlugins = loadPlugins;
  window.odCollabSetRole = setRole;
  window.odCollabAssignCase = assignCase;
  window.odCollabCaseRole = function (c) { return caseRoleFor(c === undefined ? activeCase() : c, me && me.id); };
  window.odCollabCanEditCase = function (c) { return canEditCase(c === undefined ? activeCase() : c); };
  window.odCollabCanManageCase = function (c) { return canManageCase(c === undefined ? activeCase() : c); };
  window.odCollabCaseMeta = function (c) { return caseMeta(c === undefined ? activeCase() : c); };
  window.odCollabSetCaseRestricted = setCaseRestricted;
  window.odCollabSetCaseMemberRole = setCaseMemberRole;
  window.odCollabAddComment = addComment;
  window.odCollabUnreadComments = unreadComments;
  window.odCollabExportCaseJson = exportCaseJson;
  window.odCollabExportCase = exportCase;
  window.odCollabPresence = function () { return JSON.parse(JSON.stringify(presence)); };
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
