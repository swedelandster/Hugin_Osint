/* v9.716: case follow + unified topbar inbox for followed updates, my tasks, mentions and unread comments. */
(function () {
  'use strict';
  var FOLLOWK = 'hugin_case_follows_v1', READSK = 'hugin_collab_reads_v1', ACTORK = 'hugin_actor_v1', CK = 'hugin_case_management_v1';
  var panel = null, wired = false, lastState = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function read(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : def; } catch (e) { return def; } }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function caseTitle(c) { return String(c && (c.title || c.titleKey || c.id) || 'Untitled case'); }
  function fmtUtc(t) { if (!t) return ''; try { return new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; } catch (e) { return ''; } }
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function activeCaseId() { try { return localStorage.getItem('od-case-active') || (window.huginCaseActiveId ? window.huginCaseActiveId() : '') || ''; } catch (e) { return ''; } }
  function normalizeFollow(rec) {
    if (typeof rec === 'number') return { followedAt: rec, readThrough: rec };
    rec = rec && typeof rec === 'object' ? rec : {};
    var f = Number(rec.followedAt) || 0, r = Number(rec.readThrough) || f;
    return { followedAt: f, readThrough: Math.max(f, r) };
  }
  function loadFollows() {
    var raw = read(FOLLOWK, {}), out = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      Object.keys(raw).forEach(function (k) { if (k) out[k] = normalizeFollow(raw[k]); });
    }
    return out;
  }
  function saveFollows(o) { try { localStorage.setItem(FOLLOWK, JSON.stringify(o || {})); } catch (e) {} }
  function getOverview() {
    try { if (typeof window.odOverviewCollect === 'function') return window.odOverviewCollect(); } catch (e) {}
    return { cases: [], caseMap: {}, feed: [], unreadComments: [], me: null };
  }

  function collectInbox() {
    var d = getOverview() || {};
    var cases = arr(d.cases), caseMap = {};
    cases.forEach(function (c) { if (c && c.id) caseMap[c.id] = c; });
    var follows = loadFollows(), pruned = false;
    Object.keys(follows).forEach(function (id) { if (!caseMap[id]) { delete follows[id]; pruned = true; } });
    if (pruned) saveFollows(follows);
    var feed = arr(d.feed), followedUpdates = [];
    Object.keys(follows).forEach(function (cid) {
      var rec = follows[cid], rt = rec.readThrough;
      feed.forEach(function (it) {
        if (!it || it.caseId !== cid) return;
        if (it.kind !== 'new' && it.kind !== 'updated') return;
        followedUpdates.push(Object.assign({}, it, { followCaseId: cid, unread: it.time > rt }));
      });
    });
    followedUpdates.sort(function (a, b) { return b.time - a.time || a.title.localeCompare(b.title); });
    var unreadUpdates = followedUpdates.filter(function (x) { return x.unread; });

    var meName = (d.me && d.me.name) ? String(d.me.name) : '';
    var actor = ''; try { actor = String(localStorage.getItem(ACTORK) || '').trim(); } catch (e) {}
    if (!meName || (meName === 'Local owner' && actor)) meName = actor || meName;
    var today = todayIso(), myTasks = [];
    cases.forEach(function (c) {
      if (!c || (c.status || 'open') === 'closed') return;
      arr(c.tasks).forEach(function (t) {
        if (!t || String(t.status || 'todo') === 'done') return;
        var assignee = String(t.assignee || '').trim();
        if (meName && assignee.toLowerCase() !== meName.toLowerCase()) return;
        var due = String(t.due || '').trim();
        var overdue = /^\d{4}-\d{2}-\d{2}$/.test(due) && due < today;
        myTasks.push({ caseId: c.id, caseTitle: caseTitle(c), title: String(t.title || 'Task'), assignee: assignee, due: due, status: String(t.status || 'todo'), overdue: overdue });
      });
    });
    myTasks.sort(function (a, b) {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      if (a.due && b.due) return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
      if (a.due) return -1; if (b.due) return 1;
      return a.title.localeCompare(b.title);
    });
    var unreadComments = arr(d.unreadComments).slice().sort(function (a, b) { return b.time - a.time; });
    return {
      follows: follows, followedUpdates: followedUpdates, unreadUpdates: unreadUpdates, myTasks: myTasks,
      unreadComments: unreadComments, meName: meName,
      counts: { followed: Object.keys(follows).length, updates: unreadUpdates.length, tasks: myTasks.length, comments: unreadComments.length, unread: unreadUpdates.length + unreadComments.length }
    };
  }

  function lcsReads() { var r = read(READSK, {}); return (r && typeof r === 'object' && !Array.isArray(r)) ? r : {}; }
  function markCommentsRead(ids) {
    ids = (ids || []).filter(Boolean); if (!ids.length) return 0;
    var d = getOverview() || {}, me = d.me; if (!me || !me.id) return 0;
    var reads = lcsReads(), map = (reads[me.id] && typeof reads[me.id] === 'object' && !Array.isArray(reads[me.id])) ? reads[me.id] : {};
    var n = 0; ids.forEach(function (id) { if (id && !map[id]) { map[id] = Date.now(); n++; } });
    if (!n) return 0;
    reads[me.id] = map;
    try {
      var txt = JSON.stringify(reads); localStorage.setItem(READSK, txt);
      try { window.dispatchEvent(new StorageEvent('storage', { key: READSK, newValue: txt })); } catch (e) { try { window.dispatchEvent(new Event('storage')); } catch (e2) {} }
    } catch (e) {}
    return n;
  }
  function markFollowRead(caseId, through) {
    if (!caseId) return false;
    var follows = loadFollows(), rec = follows[caseId];
    if (!rec) return false;
    rec.readThrough = Math.max(rec.readThrough || 0, Number(through) || 0);
    follows[caseId] = rec; saveFollows(follows); return true;
  }
  window.odCaseInboxMarkCommentsRead = markCommentsRead;
  window.odCaseInboxMarkAllRead = function () {
    var d = getOverview() || {}, follows = loadFollows(), feed = arr(d.feed), now = Date.now();
    Object.keys(follows).forEach(function (cid) {
      var rec = normalizeFollow(follows[cid]), max = now;
      feed.forEach(function (it) { if (it && it.caseId === cid && (it.kind === 'new' || it.kind === 'updated')) max = Math.max(max, it.time); });
      rec.readThrough = Math.max(rec.readThrough, max); follows[cid] = rec;
    });
    saveFollows(follows);
    markCommentsRead(arr(d.unreadComments).map(function (x) { return x.commentId; }));
    refresh(true);
    try { if (window.odToast) odToast('Inbox marked as read', 'success'); } catch (e) {}
    return true;
  };
  window.odCaseInboxIsFollowing = function (caseId) { var id = caseId || activeCaseId(); return !!(id && loadFollows()[id]); };
  window.odCaseInboxFollowHtml = function (caseId) {
    var id = String(caseId || ''); if (!id) return '';
    var on = !!(loadFollows()[id]);
    return '<button class="btn ' + (on ? 'btn-success' : 'btn-secondary') + ' btn-sm" type="button" id="hc-follow-btn" data-od-follow-case="' + esc(id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? 'Following' : 'Follow case') + '</button>';
  };
  window.odCaseFollowButtonHtml = window.odCaseInboxFollowHtml;
  window.odCaseInboxToggleFollow = function (caseId) {
    var id = String(caseId || activeCaseId() || ''); if (!id) return false;
    var d = getOverview() || {}, c = (d.caseMap && d.caseMap[id]) || null;
    var follows = loadFollows(), on = !!follows[id], now = Date.now();
    if (on) delete follows[id]; else follows[id] = { followedAt: now, readThrough: now };
    saveFollows(follows);
    var btn = $('hc-follow-btn');
    if (btn && btn.getAttribute('data-od-follow-case') === id) btn.outerHTML = window.odCaseFollowButtonHtml(id);
    try { if (window.odActivity) window.odActivity('case', on ? 'Stopped following case' : 'Following case', c ? caseTitle(c) : id); } catch (e) {}
    try { if (window.odToast) odToast((on ? 'Stopped following case' : 'Following case') + (c ? ': ' + caseTitle(c) : ''), on ? 'info' : 'success'); } catch (e) {}
    refresh(true);
    return !on;
  };
  window.odCaseInboxFollows = function () { return loadFollows(); };
  window.odCaseInboxState = function () { return collectInbox(); };

  function openCase(caseId, cardId) {
    if (caseId && typeof window.huginCaseSetActive === 'function') { try { window.huginCaseSetActive(caseId); } catch (e) {} }
    if (cardId && typeof window.odOpenTool === 'function') { try { if (window.odOpenTool(cardId, {})) return true; } catch (e) {} }
    var li = document.querySelector('li[data-case-tab]') || document.querySelector('#tab-list li[onclick*="case-tab"]');
    if (li) { li.click(); return true; }
    return false;
  }
  function openComments(caseId) {
    if (caseId && typeof window.huginCaseSetActive === 'function') { try { window.huginCaseSetActive(caseId); } catch (e) {} }
    if (typeof window.odCollabOpen === 'function') {
      try {
        window.odCollabOpen();
        var b = document.querySelector('#od-collab-tabs [data-collab-tab="comments"]');
        if (b) b.click();
        return true;
      } catch (e) {}
    }
    return openCase(caseId);
  }
  window.odCaseInboxOpenComments = openComments;

  function buildPanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'od-inbox-panel'; panel.className = 'od-inbox-panel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'od-inbox-title');
    panel.innerHTML = '<div class="od-inbox-head"><div><div class="od-inbox-kicker">Case communications</div><h3 id="od-inbox-title">Case inbox</h3><p id="od-inbox-sub" class="od-inbox-sub">Followed cases, my tasks, mentions and unread comments.</p></div>' +
      '<div class="od-inbox-head-actions"><button type="button" class="btn btn-secondary btn-sm" id="od-inbox-mark-all">Mark all read</button><button type="button" class="btn btn-secondary btn-sm" id="od-inbox-close" aria-label="Close case inbox">Close</button></div></div>' +
      '<div id="od-inbox-body" class="od-inbox-body"></div>';
    document.body.appendChild(panel);
    panel.addEventListener('click', onPanelClick);
    return panel;
  }
  function sectionFollow(st) {
    var followed = Object.keys(st.follows).length;
    var head = '<div class="od-inbox-sec"><div class="od-inbox-sec-head"><h4>Followed case updates <span class="od-inbox-count">' + st.unreadUpdates.length + ' unread</span></h4><span class="od-inbox-sec-hint">' + followed + ' followed</span></div>';
    if (!followed) return head + '<div class="od-inbox-empty">No followed cases yet. Open a case and press <strong>Follow case</strong> to see new and updated entries here.</div></div>';
    if (!st.followedUpdates.length) return head + '<div class="od-inbox-empty">No updates on followed cases yet.</div></div>';
    var rows = st.followedUpdates.slice(0, 20).map(function (x) {
      return '<div class="od-inbox-row od-inbox-kind-' + esc(x.kind) + (x.unread ? ' is-unread' : '') + '">' +
        '<span class="od-inbox-badge-tag od-inbox-tag-' + esc(x.kind) + '">' + esc(x.badge || (x.kind === 'new' ? 'New case' : 'Updated case')) + '</span>' +
        '<div class="od-inbox-main"><div class="od-inbox-title">' + esc(x.title) + (x.unread ? '<span class="od-inbox-unread">Unread</span>' : '') + '</div><div class="od-inbox-detail">' + esc(x.detail) + '</div></div>' +
        '<div class="od-inbox-side"><span class="od-inbox-time">' + esc(fmtUtc(x.time)) + '</span><div class="od-inbox-row-actions">' +
        (x.unread ? '<button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="read-update" data-od-inbox-case="' + esc(x.caseId) + '" data-od-inbox-time="' + esc(String(x.time)) + '">Mark read</button>' : '') +
        '<button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="open-case" data-od-inbox-case="' + esc(x.caseId) + '" data-od-inbox-time="' + esc(String(x.time)) + '">Open case</button></div></div></div>';
    }).join('');
    return head + '<div class="od-inbox-list">' + rows + '</div></div>';
  }
  function sectionTasks(st) {
    var hint = st.meName ? 'Assigned to ' + st.meName : 'No profile name set — showing all open tasks';
    var head = '<div class="od-inbox-sec"><div class="od-inbox-sec-head"><h4>My tasks <span class="od-inbox-count">' + st.myTasks.length + ' open</span></h4><span class="od-inbox-sec-hint">' + esc(hint) + '</span></div>';
    if (!st.myTasks.length) return head + '<div class="od-inbox-empty">' + (st.meName ? 'No open tasks assigned to ' + esc(st.meName) + '.' : 'No open tasks.') + '</div></div>';
    var rows = st.myTasks.slice(0, 20).map(function (t) {
      return '<div class="od-inbox-row od-inbox-task' + (t.overdue ? ' is-overdue' : '') + '">' +
        '<span class="od-inbox-badge-tag ' + (t.overdue ? 'od-inbox-tag-overdue' : 'od-inbox-tag-task') + '">' + (t.overdue ? 'Overdue' : 'Task') + '</span>' +
        '<div class="od-inbox-main"><div class="od-inbox-title">' + esc(t.title) + '</div><div class="od-inbox-detail">' + esc(t.caseTitle) + (t.assignee ? ' · ' + esc(t.assignee) : '') + (t.due ? ' · due ' + esc(t.due) : '') + ' · ' + esc(t.status || 'todo') + '</div></div>' +
        '<div class="od-inbox-side"><div class="od-inbox-row-actions"><button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="open-task" data-od-inbox-case="' + esc(t.caseId) + '">Open tasks</button></div></div></div>';
    }).join('');
    return head + '<div class="od-inbox-list">' + rows + '</div></div>';
  }
  function sectionComments(st) {
    var head = '<div class="od-inbox-sec"><div class="od-inbox-sec-head"><h4>Comments &amp; mentions <span class="od-inbox-count">' + st.unreadComments.length + ' unread</span></h4><span class="od-inbox-sec-hint">Unread teammate comments and @mentions</span></div>';
    if (!st.unreadComments.length) return head + '<div class="od-inbox-empty">No unread comments or mentions.</div></div>';
    var rows = st.unreadComments.slice(0, 20).map(function (x) {
      var kind = x.kind === 'mention' ? 'mention' : 'comment';
      return '<div class="od-inbox-row od-inbox-kind-' + kind + ' is-unread">' +
        '<span class="od-inbox-badge-tag ' + (kind === 'mention' ? 'od-inbox-tag-mention' : 'od-inbox-tag-comment') + '">' + esc(x.badge || (kind === 'mention' ? 'Mention' : 'Comment')) + '</span>' +
        '<div class="od-inbox-main"><div class="od-inbox-title">' + esc(x.title) + '<span class="od-inbox-unread">Unread</span></div><div class="od-inbox-detail">' + esc(x.detail) + '</div></div>' +
        '<div class="od-inbox-side"><span class="od-inbox-time">' + esc(fmtUtc(x.time)) + '</span><div class="od-inbox-row-actions">' +
        (x.commentId ? '<button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="read-comment" data-od-inbox-comment="' + esc(x.commentId) + '">Mark read</button>' : '') +
        '<button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="open-comments" data-od-inbox-case="' + esc(x.caseId || '') + '" data-od-inbox-comment="' + esc(x.commentId || '') + '">Open comments</button></div></div></div>';
    }).join('');
    return head + '<div class="od-inbox-list">' + rows + '</div></div>';
  }
  function reviewRequests() {
    var d = {};
    try { d = getOverview() || {}; } catch (e) {}
    var map = d.caseMap || {}, out = [];
    Object.keys(map).forEach(function (id) {
      var c = map[id] || {};
      (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) {
        if (f && f.review && f.review.requested) out.push({ caseId: id, caseTitle: caseTitle(c), title: f.title || f.value || f.id, by: f.review.requestedBy || '', at: f.review.requestedAt || c.updatedAt || '' });
      });
    });
    out.sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
    return out;
  }
  window.odCaseInboxReviews = reviewRequests;
  function sectionReviews() {
    var list = reviewRequests();
    var head = '<div class="od-inbox-sec"><div class="od-inbox-sec-head"><h4>Reviews requested <span class="od-inbox-count">' + list.length + ' open</span></h4><span class="od-inbox-sec-hint">Findings flagged with To review</span></div>';
    if (!list.length) return head + '<div class="od-inbox-empty">No findings awaiting review.</div></div>';
    var rows = list.slice(0, 20).map(function (x) {
      var ts = Date.parse(x.at);
      return '<div class="od-inbox-row od-inbox-kind-review">' +
        '<span class="od-inbox-badge-tag od-inbox-tag-review">To review</span>' +
        '<div class="od-inbox-main"><div class="od-inbox-title">' + esc(x.title) + '</div><div class="od-inbox-detail">' + esc(x.caseTitle) + (x.by ? ' - requested by ' + esc(x.by) : '') + '</div></div>' +
        '<div class="od-inbox-side"><span class="od-inbox-time">' + esc(ts ? fmtUtc(ts) : String(x.at || '')) + '</span><div class="od-inbox-row-actions"><button type="button" class="btn btn-secondary btn-sm" data-od-inbox-act="open-case" data-od-inbox-case="' + esc(x.caseId) + '">Open case</button></div></div></div>';
    }).join('');
    return head + '<div class="od-inbox-list">' + rows + '</div></div>';
  }
  function renderInbox(forceBody) {
    var st = collectInbox(); lastState = st; window._odInboxState = st;
    var badge = $('od-inbox-badge'), btn = $('od-inbox-btn');
    if (badge) {
      if (st.counts.unread > 0) { badge.hidden = false; badge.textContent = st.counts.unread > 99 ? '99+' : String(st.counts.unread); badge.className = 'od-inbox-badge unread'; }
      else { badge.hidden = true; badge.textContent = ''; badge.className = 'od-inbox-badge'; }
    }
    if (btn) btn.setAttribute('aria-label', 'Case inbox (' + st.counts.unread + ' unread, ' + st.counts.tasks + ' open tasks)');
    var p = buildPanel();
    if (p.hidden && !forceBody) return st;
    var sub = $('od-inbox-sub');
    if (sub) sub.textContent = 'Following ' + st.counts.followed + ' case' + (st.counts.followed === 1 ? '' : 's') + ' · ' + st.counts.tasks + ' open task' + (st.counts.tasks === 1 ? '' : 's') + ' · ' + st.counts.unread + ' unread notification' + (st.counts.unread === 1 ? '' : 's');
    var body = $('od-inbox-body'); if (body) body.innerHTML = sectionFollow(st) + sectionTasks(st) + sectionComments(st) + sectionReviews();
    var mark = $('od-inbox-mark-all'); if (mark) mark.disabled = st.counts.unread === 0;
    return st;
  }
  function refresh(forceBody) { return renderInbox(forceBody); }
  window.odCaseInboxRefresh = refresh;

  function openInbox() {
    var p = buildPanel(), btn = $('od-inbox-btn');
    p.hidden = false; if (btn) btn.setAttribute('aria-expanded', 'true');
    renderInbox(true);
    return p;
  }
  function closeInbox() {
    var p = buildPanel(), btn = $('od-inbox-btn');
    p.hidden = true; if (btn) btn.setAttribute('aria-expanded', 'false');
    return true;
  }
  window.odCaseInboxOpen = function () { openInbox(); return true; };
  window.odCaseInboxClose = closeInbox;
  window.odCaseInboxToggle = function () {
    var p = buildPanel();
    if (!p.hidden) { closeInbox(); return false; }
    openInbox(); return true;
  };

  function onPanelClick(ev) {
    ev.stopPropagation();
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-od-inbox-act], #od-inbox-close, #od-inbox-mark-all') : null;
    if (!b) return;
    if (b.id === 'od-inbox-close') { closeInbox(); return; }
    if (b.id === 'od-inbox-mark-all') { window.odCaseInboxMarkAllRead(); return; }
    var act = b.getAttribute('data-od-inbox-act'), caseId = b.getAttribute('data-od-inbox-case') || '';
    if (act === 'read-update') {
      markFollowRead(caseId, Number(b.getAttribute('data-od-inbox-time')) || Date.now());
      renderInbox(true); return;
    }
    if (act === 'open-case') {
      var tm = Number(b.getAttribute('data-od-inbox-time')) || 0;
      if (tm) markFollowRead(caseId, tm);
      closeInbox(); refresh(); openCase(caseId); return;
    }
    if (act === 'open-task') { closeInbox(); openCase(caseId, 'od-case-extra-card'); return; }
    if (act === 'read-comment') {
      markCommentsRead([b.getAttribute('data-od-inbox-comment')]);
      renderInbox(true); return;
    }
    if (act === 'open-comments') {
      var cid = b.getAttribute('data-od-inbox-comment');
      if (cid) markCommentsRead([cid]);
      closeInbox(); refresh(); openComments(caseId); return;
    }
  }

  function wire() {
    if (wired) return; wired = true;
    buildPanel();
    document.addEventListener('click', function (ev) {
      var f = ev.target && ev.target.closest ? ev.target.closest('[data-od-follow-case]') : null;
      if (f) { ev.preventDefault(); window.odCaseInboxToggleFollow(f.getAttribute('data-od-follow-case')); return; }
      var p = $('od-inbox-panel'), btn = $('od-inbox-btn');
      if (p && !p.hidden && !p.contains(ev.target) && !(btn && btn.contains(ev.target))) closeInbox();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && panel && !panel.hidden) closeInbox();
    });
    window.addEventListener('storage', function () { setTimeout(function () { refresh(); }, 30); });
    window.addEventListener('focus', function () { refresh(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    try {
      var orig = window.odSwitchTab;
      if (typeof orig === 'function' && !orig.__odInboxHooked) {
        var wrapped = function (id, el) { var r = orig.apply(this, arguments); setTimeout(function () { refresh(); }, 80); return r; };
        wrapped.__odInboxHooked = true;
        window.odSwitchTab = wrapped;
      }
    } catch (e) {}
    refresh();
    setInterval(function () { if (!document.hidden) refresh(); }, 4000);
  }
  function boot() { wire(); refresh(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 780); });
  else setTimeout(boot, 780);
})();
