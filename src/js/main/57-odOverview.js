/* v9.715: action-first investigation overview for the Dashboard. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', GK = 'hugin_entity_graph_v1', EVK = 'hugin_evidence_library_v1';
  var PBK = 'hugin_playbooks_v1', WK = 'od_watchlist_v1', SK = 'hugin_source_packs_v1';
  var TEAMK = 'hugin_collab_team_v1', READSK = 'hugin_collab_reads_v1', ACTIVEK = 'hugin_collab_active_v1';
  var DAY = 86400000;
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function read(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : def; }
    catch (e) { return def; }
  }
  function ts(v) { if (!v) return 0; var t = Date.parse(v); return isNaN(t) ? 0 : t; }
  function isoDay(d) { var x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
  function todayIso() { return isoDay(Date.now()); }
  function cut(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function caseTitle(c) { return String(c && (c.title || c.titleKey || c.id) || 'Untitled case'); }
  function arr(v) { return Array.isArray(v) ? v : []; }

  function caseLastActivity(c) {
    var m = Math.max(ts(c.updatedAt), ts(c.createdAt));
    function scan(list, fields) {
      arr(list).forEach(function (x) {
        if (!x) return;
        if (typeof x === 'string') return;
        fields.forEach(function (f) { var t = ts(x[f]); if (t > m) m = t; });
      });
    }
    scan(c.notes, ['createdAt', 'addedAt', 'updatedAt', 'at', 'ts']);
    scan(c.links, ['createdAt', 'addedAt', 'updatedAt']);
    scan(c.findings, ['createdAt', 'updatedAt', 'addedAt']);
    scan(c.custody, ['ts', 'at']);
    scan(c.snapshots, ['createdAt']);
    scan(c.comments, ['at', 'updatedAt']);
    return m;
  }

  function feedActionMeta(action) {
    var map = {
      'case.status': ['Status change', 'Status change'], 'case.priority': ['Priority change', 'Priority change'],
      'finding.add': ['Finding added', 'Finding added'], 'finding.auto.add': ['Finding added', 'Finding added'],
      'finding.auto.update': ['Finding updated', 'Finding updated'], 'finding.remove': ['Finding removed', 'Finding removed'],
      'findings.remove': ['Finding removed', 'Finding removed'], 'note.add': ['Note added', 'Note added'],
      'note.remove': ['Note removed', 'Note removed'], 'link.add': ['Source added', 'Source added'],
      'link.remove': ['Source removed', 'Source removed'], 'evidence.add': ['Evidence added', 'Evidence added'],
      'relation.add': ['Finding linked', 'Finding linked'], 'snapshot': ['Snapshot saved', 'Snapshot saved'],
      'case.import': ['Case imported', 'Case imported'], 'case.export': ['Case exported', 'Case exported'],
      'case.anonymize': ['Case anonymized', 'Case anonymized'], 'case.purge': ['Case purged', 'Case purged'],
      'case.delete': ['Case deleted', 'Case deleted'], 'case.access': ['Access changed', 'Access changed']
    };
    if (map[action]) return { badge: map[action][0], label: map[action][1] };
    var words = String(action || 'updated').replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
    var label = words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Updated case';
    return { badge: 'Updated case', label: label };
  }

  function collectFeed(cases, me, myReads) {
    var items = [];
    function push(kind, badge, when, title, detail, caseId, caseTitle, extra) {
      var t = typeof when === 'number' ? when : ts(when);
      if (!t) return;
      items.push(Object.assign({ kind: kind, badge: badge, time: t, timeIso: new Date(t).toISOString(), title: title, detail: detail || '', caseId: caseId, caseTitle: caseTitle, unread: false }, extra || {}));
    }
    cases.forEach(function (c) {
      var cid = c.id, ct = caseTitle(c), cust = arr(c.custody), comments = arr(c.comments);
      var hasCreate = false, latest = 0;
      cust.forEach(function (e) {
        if (!e) return;
        var action = String(e.action || 'other'), detail = String(e.detail || ''), actor = String(e.actor || c.owner || '');
        var when = e.ts || e.at;
        if (ts(when) > latest) latest = ts(when);
        if (action === 'case.create' || action === 'case.create.auto') {
          hasCreate = true;
          push('new', 'New case', when, 'New case: ' + ct, 'Status ' + String(c.status || 'open') + ' · priority ' + String(c.priority || 'normal') + (actor ? ' · by ' + actor : ''), cid, ct);
          return;
        }
        var meta = feedActionMeta(action), title;
        if (action === 'case.status') title = 'Status changed' + (detail ? ' → ' + cut(detail, 30) : '') + ': ' + ct;
        else if (action === 'case.priority') title = 'Priority changed' + (detail ? ' → ' + cut(detail, 30) : '') + ': ' + ct;
        else title = meta.label + ': ' + ct;
        var det = [];
        if (detail) det.push((action === 'case.status' || action === 'case.priority') ? 'Now ' + cut(detail, 40) : cut(detail, 100));
        if (actor) det.push('by ' + actor);
        push('updated', meta.badge, when, title, det.join(' · '), cid, ct);
      });
      if (!hasCreate) {
        push('new', 'New case', c.createdAt || c.updatedAt, 'New case: ' + ct, 'Status ' + String(c.status || 'open') + ' · priority ' + String(c.priority || 'normal') + (c.owner ? ' · by ' + c.owner : ''), cid, ct);
      }
      comments.forEach(function (cm) {
        if (!cm) return;
        var mentions = arr(cm.mentions), mention = mentions.length > 0;
        if (ts(cm.updatedAt || cm.at) > latest) latest = Math.max(latest, ts(cm.updatedAt || cm.at));
        var author = String(cm.authorName || (me && cm.authorId === me.id ? me.name : 'Member'));
        var target = cm.targetType === 'finding' ? 'finding: ' + String(cm.targetTitle || 'finding') : 'case: ' + ct;
        var text = String(cm.text || '').trim(), atts = arr(cm.attachments).length;
        var d = text ? cut(text, 120) : '(no text)';
        if (atts) d += ' · ' + atts + ' attachment' + (atts === 1 ? '' : 's');
        if (cm.targetType === 'finding') d += ' · Case: ' + ct;
        var unread = !!(me && cm.id && cm.authorId !== me.id && !(myReads && myReads[cm.id]));
        push(mention ? 'mention' : 'comment', mention ? 'Mention' : 'Comment', cm.updatedAt || cm.at, author + ' on ' + target, d, cid, ct, { unread: unread, authorId: cm.authorId || '', commentId: cm.id || '' });
      });
      var upd = ts(c.updatedAt);
      if (upd && upd > latest + 2000) {
        var nF = arr(c.findings).length, nN = arr(c.notes).length, nT = arr(c.tasks).length;
        var metaLine = [nF + ' finding' + (nF === 1 ? '' : 's'), nN + ' note' + (nN === 1 ? '' : 's'), nT + ' task' + (nT === 1 ? '' : 's')].join(' · ');
        push('updated', 'Updated case', c.updatedAt, 'Updated case: ' + ct, 'Case record updated · ' + metaLine + (c.owner ? ' · by ' + c.owner : ''), cid, ct);
      }
    });
    items.sort(function (a, b) { return b.time - a.time || a.title.localeCompare(b.title); });
    var counts = { all: items.length, 'new': 0, updated: 0, comments: 0 };
    items.forEach(function (x) { if (x.kind === 'new') counts['new']++; else if (x.kind === 'updated') counts.updated++; else counts.comments++; });
    return { items: items.slice(0, 80), counts: counts, unread: items.filter(function (x) { return x.unread; }) };
  }

  function collect() {
    var caseDoc = read(CK, { cases: [] });
    var cases = arr(caseDoc.cases).filter(function (c) { return c && c.id; });
    var caseMap = {};
    cases.forEach(function (c) { caseMap[c.id] = c; });
    var openCases = cases.filter(function (c) { return (c.status || 'open') === 'open'; });
    var paused = cases.filter(function (c) { return (c.status || 'open') === 'paused'; }).length;
    var closed = cases.filter(function (c) { return (c.status || 'open') === 'closed'; }).length;
    var liveCases = cases.filter(function (c) { return (c.status || 'open') !== 'closed'; });
    var staleThreshold = Date.now() - 7 * DAY;
    var staleCases = openCases.filter(function (c) { var t = caseLastActivity(c); return t > 0 && t < staleThreshold; });

    var unverified = [], verified = 0, rejected = 0;
    var overdueTasks = [], openTasks = 0;
    var custodyWarnings = [];
    var custodyEntries = 0, snapshots = 0;
    cases.forEach(function (c) { custodyEntries += arr(c.custody).length; snapshots += arr(c.snapshots).length; });
    var today = todayIso();
    liveCases.forEach(function (c) {
      var title = caseTitle(c);
      arr(c.findings).forEach(function (f) {
        if (!f) return;
        var st = String(f.status || 'unverified');
        if (st === 'verified') verified++;
        else if (st === 'rejected') rejected++;
        else unverified.push({ title: String(f.title || f.value || 'Untitled finding'), caseId: c.id, caseTitle: title, confidence: String(f.confidence || '') });
      });
      arr(c.tasks).forEach(function (t) {
        if (!t || String(t.status || 'todo') === 'done') return;
        openTasks++;
        var due = String(t.due || '').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(due) && due < today) {
          overdueTasks.push({ title: String(t.title || 'Task'), due: due, caseId: c.id, caseTitle: title });
        }
      });
      var cust = arr(c.custody);
      if (arr(c.findings).length > 0 && cust.length === 0) custodyWarnings.push({ caseId: c.id, caseTitle: title });
    });
    overdueTasks.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : 0; });

    var evidence = arr(read(EVK, { items: [] }).items);
    var unlinkedEvidence = evidence.filter(function (x) { return !x || !x.caseId || !caseMap[x.caseId]; });

    var watches = arr(read(WK, []));
    var rpkiMonitors = arr(read('hugin_rpki_watch_v1', []));
    var rpkiChanged = rpkiMonitors.filter(function (m) { return m && m.state === 'changed'; });
    var rpkiWarning = rpkiMonitors.filter(function (m) { return m && m.state === 'warning'; });
    var changedWatches = watches.filter(function (w) { return w && w.state === 'changed'; });
    var errorWatches = watches.filter(function (w) { return w && w.state === 'error'; });
    changedWatches.sort(function (a, b) { return (Number(b.lastChangedAt) || 0) - (Number(a.lastChangedAt) || 0); });

    var sources = arr(read(SK, [])).map(function (s) {
      s = s || {};
      var h = s.health && typeof s.health === 'object' ? s.health : {};
      var st = h.state === 'ok' || h.state === 'error' ? h.state : 'unverified';
      return { label: String(s.label || s.host || s.url || 'Source'), url: String(s.url || ''), health: { state: st, error: String(h.error || '') } };
    });
    var srcOk = sources.filter(function (s) { return s.health.state === 'ok'; }).length;
    var srcErr = sources.filter(function (s) { return s.health.state === 'error'; });
    var srcUnv = sources.filter(function (s) { return s.health.state === 'unverified'; });
    var ph = window.OD_PRESET_HEALTH || {};
    var deadPresets = Number(ph.counts && ph.counts.dead) || 0;
    var totalPresets = Number(ph.counts && ph.counts.total) || 0;

    var runs = arr(read(PBK, { runs: [] }).runs);
    function runDone(r) { return !!(r && (r.completedAt || (arr(r.steps).length && arr(r.steps).every(function (s) { return s && s.done; })))); }
    var completedRuns = runs.filter(runDone).length;
    var activeRuns = runs.filter(function (r) { return r && !runDone(r); });

    var team = arr(read(TEAMK, []));
    var activeUserId = ''; try { activeUserId = sessionStorage.getItem(ACTIVEK) || ''; } catch (e) {}
    var me = team.find(function (m) { return m && m.id === activeUserId; }) || team.find(function (m) { return m && m.role === 'owner'; }) || team[0] || null;
    var reads = read(READSK, {});
    var myReads = (me && reads && reads[me.id]) ? reads[me.id] : {};
    var feed = collectFeed(cases, me, myReads);

    var graph = read(GK, { nodes: [], edges: [] });
    var nodes = arr(graph.nodes).filter(function (n) { return n && n.id; });
    var edges = arr(graph.edges).filter(function (e) { return e && e.from && e.to; });
    var linked = {};
    edges.forEach(function (e) { linked[e.from] = 1; linked[e.to] = 1; });
    var orphanNodes = nodes.filter(function (n) { return !linked[n.id]; });

    return {
      cases: cases, caseMap: caseMap, openCases: openCases, liveCases: liveCases, paused: paused, closed: closed,
      staleCases: staleCases, unverified: unverified, verified: verified, rejected: rejected,
      overdueTasks: overdueTasks, openTasks: openTasks, custodyWarnings: custodyWarnings,
      custodyEntries: custodyEntries, snapshots: snapshots,
      evidence: evidence, unlinkedEvidence: unlinkedEvidence,
      watches: watches, changedWatches: changedWatches, errorWatches: errorWatches,
      sources: sources, srcOk: srcOk, srcErr: srcErr, srcUnv: srcUnv, deadPresets: deadPresets, totalPresets: totalPresets,
      runs: runs, completedRuns: completedRuns, activeRuns: activeRuns,
      nodes: nodes, edges: edges, orphanNodes: orphanNodes,
      rpkiMonitors: rpkiMonitors, rpkiChanged: rpkiChanged, rpkiWarning: rpkiWarning,
      team: team, me: me, myReads: myReads, feed: feed.items, feedCounts: feed.counts, unreadComments: feed.unread
    };
  }

  function buildActions(d) {
    var acts = [];
    function add(sev, title, detail, cta, target) { acts.push({ sev: sev, title: title, detail: detail, cta: cta, target: target || {} }); }
    if (d.unreadComments && d.unreadComments.length) {
      var uc = d.unreadComments;
      add('high', uc.length + ' unread case comment' + (uc.length === 1 ? '' : 's'),
        uc.slice(0, 2).map(function (x) { return cut(x.caseTitle, 34) + ' · ' + cut(x.title, 46); }).join(' · ') + (uc.length > 2 ? ' · +' + (uc.length - 2) + ' more' : ''),
        'Open comments', { comments: true, caseId: uc[0].caseId || null });
    }
    if (d.overdueTasks.length) {
      var ot = d.overdueTasks;
      add('high', ot.length + ' overdue task' + (ot.length === 1 ? '' : 's'),
        ot.slice(0, 2).map(function (t) { return cut(t.title, 48) + ' · ' + cut(t.caseTitle, 36) + ' · due ' + t.due; }).join(' · ') + (ot.length > 2 ? ' · +' + (ot.length - 2) + ' more' : ''),
        'Open tasks', { caseId: ot[0].caseId, card: 'od-case-extra-card' });
    }
    if (d.changedWatches.length) {
      var cw = d.changedWatches;
      add('high', cw.length + ' monitored page' + (cw.length === 1 ? '' : 's') + ' changed since last check',
        cw.slice(0, 2).map(function (w) { return cut(w.query || w.url || 'Watched page', 72); }).join(' · ') + (cw.length > 2 ? ' · +' + (cw.length - 2) + ' more' : ''),
        'Review changes', { card: 'od-watch-card' });
    }
    if (d.srcErr.length) {
      add('high', d.srcErr.length + ' custom source' + (d.srcErr.length === 1 ? '' : 's') + ' failed health check',
        d.srcErr.slice(0, 3).map(function (s) { return cut(s.label, 42) + (s.health.error ? ' (' + cut(s.health.error, 40) + ')' : ''); }).join(' · '),
        'Check sources', { card: 'od-presets-card' });
    }
    if (d.errorWatches.length) {
      var ew = d.errorWatches;
      add('med', ew.length + ' watchlist check' + (ew.length === 1 ? '' : 's') + ' failed',
        ew.slice(0, 2).map(function (w) { return cut(w.query || w.url || 'Watched page', 72); }).join(' · ') + ' · open Watchlist to retry.',
        'Open watchlist', { card: 'od-watch-card' });
    }
    if (d.unverified.length) {
      var uv = d.unverified;
      add('med', uv.length + ' finding' + (uv.length === 1 ? ' awaits' : 's await') + ' verification',
        uv.slice(0, 3).map(function (f) { return cut(f.title, 42) + ' · ' + cut(f.caseTitle, 34) + (f.confidence ? ' · ' + f.confidence : ''); }).join(' · ') + (uv.length > 3 ? ' · +' + (uv.length - 3) + ' more' : ''),
        'Review findings', { caseId: uv[0].caseId, tab: 'case-tab' });
    }
    if (d.staleCases.length) {
      var sc = d.staleCases;
      add('med', sc.length + ' open case' + (sc.length === 1 ? '' : 's') + ' quiet for 7+ days',
        sc.slice(0, 3).map(function (c) { return cut(caseTitle(c), 44); }).join(' · '),
        'Open case', { caseId: sc[0].id, tab: 'case-tab' });
    }
    if (d.activeRuns.length) {
      var ar = d.activeRuns;
      add('med', ar.length + ' playbook' + (ar.length === 1 ? '' : 's') + ' still in progress',
        ar.slice(0, 2).map(function (r) { var done = arr(r.steps).filter(function (s) { return s && s.done; }).length; return cut(r.label || r.type || 'Playbook', 36) + ' · ' + cut(r.target || 'no target', 30) + ' · ' + done + '/' + arr(r.steps).length; }).join(' · '),
        'Continue playbook', { caseId: ar[0].caseId || null, card: 'od-pb-card' });
    }
    if (d.custodyWarnings.length) {
      var cc = d.custodyWarnings;
      add('med', cc.length + ' case' + (cc.length === 1 ? '' : 's') + ' with findings but no custody entry',
        cc.slice(0, 3).map(function (c) { return cut(c.caseTitle, 44); }).join(' · '),
        'Open case', { caseId: cc[0].caseId, tab: 'case-tab' });
    }
    if (d.unlinkedEvidence.length) {
      var ue = d.unlinkedEvidence;
      add('low', ue.length + ' evidence item' + (ue.length === 1 ? '' : 's') + ' not linked to a case',
        ue.slice(0, 3).map(function (x) { return cut(x.title || x.tool || 'Evidence', 44); }).join(' · ') + (ue.length > 3 ? ' · +' + (ue.length - 3) + ' more' : ''),
        'Open evidence', { card: 'od-ev-card' });
    }
    if (d.orphanNodes.length) {
      var on = d.orphanNodes;
      add('low', on.length + ' graph entit' + (on.length === 1 ? 'y has' : 'ies have') + ' no relations',
        on.slice(0, 3).map(function (n) { return cut(n.name || n.id, 36); }).join(' · ') + (on.length > 3 ? ' · +' + (on.length - 3) + ' more' : ''),
        'Open graph', { card: 'er-graph-card' });
    }
    if (d.srcUnv.length) {
      var su = d.srcUnv;
      add('low', su.length + ' custom source' + (su.length === 1 ? '' : 's') + ' not health-checked',
        su.slice(0, 3).map(function (s) { return cut(s.label, 42); }).join(' · ') + ' · run Check health in Custom source packs.',
        'Check sources', { card: 'od-presets-card' });
    }
    if (d.rpkiChanged && d.rpkiChanged.length) {
      add('med', d.rpkiChanged.length + ' BGP/RPKI monitor' + (d.rpkiChanged.length === 1 ? '' : 's') + ' changed',
        d.rpkiChanged.slice(0, 3).map(function (m) { return cut(m.resource, 32) + (m.invalidCount ? ' · ' + m.invalidCount + ' RPKI invalid' : ''); }).join(' · '),
        'Open monitor', { card: 'od-rpki-card' });
    }
    if (d.rpkiWarning && d.rpkiWarning.length) {
      add('med', d.rpkiWarning.length + ' monitored prefix' + (d.rpkiWarning.length === 1 ? ' / ASN' : 'es / ASNs') + ' not RPKI-valid',
        d.rpkiWarning.slice(0, 3).map(function (m) { return cut(m.resource, 36); }).join(' · '),
        'Open monitor', { card: 'od-rpki-card' });
    }
    if (d.deadPresets > 0) {
      add('low', d.deadPresets + ' built-in preset' + (d.deadPresets === 1 ? '' : 's') + ' marked dead',
        'Preset health data has ' + d.deadPresets + ' dead source' + (d.deadPresets === 1 ? '' : 's') + (d.totalPresets ? ' of ' + d.totalPresets : '') + '. Review recommended engines.',
        'Open presets', { card: 'od-presets-card' });
    }
    var rank = { high: 0, med: 1, low: 2 };
    acts.sort(function (a, b) { return rank[a.sev] - rank[b.sev]; });
    return acts;
  }

  function metric(label, value, sub, tone, title) {
    return '<div class="od-ov-metric' + (tone ? ' ' + tone : '') + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' +
      '<div class="od-ov-metric-label">' + esc(label) + '</div>' +
      '<div class="od-ov-metric-value">' + esc(String(value)) + '</div>' +
      '<div class="od-ov-metric-sub">' + esc(sub) + '</div></div>';
  }

  function buildMetrics(d) {
    var stale = d.staleCases.length, overdue = d.overdueTasks.length, unread = (d.unreadComments || []).length;
    var out = [];
    var caseBits = [];
    if (stale) caseBits.push(stale + ' stale');
    if (overdue) caseBits.push(overdue + ' overdue ' + (overdue === 1 ? 'task' : 'tasks'));
    if (unread) caseBits.push(unread + ' unread');
    out.push(metric('Active cases', d.openCases.length,
      caseBits.length ? caseBits.join(' · ') : d.paused + ' paused · ' + d.closed + ' closed',
      stale || overdue || unread ? 'is-warn' : '',
      d.openCases.length + ' open, ' + d.paused + ' paused, ' + d.closed + ' closed · ' + d.openTasks + ' open tasks'));
    out.push(metric('Findings to verify', d.unverified.length,
      d.verified + ' verified · ' + d.rejected + ' rejected',
      d.unverified.length ? 'is-warn' : (d.verified ? 'is-ok' : ''),
      d.unverified.length + ' unverified, ' + d.verified + ' verified, ' + d.rejected + ' rejected'));
    out.push(metric('Evidence items', d.evidence.length,
      d.unlinkedEvidence.length + ' unlinked · ' + d.custodyEntries + ' custody · ' + d.snapshots + ' snapshot' + (d.snapshots === 1 ? '' : 's'),
      d.unlinkedEvidence.length || d.custodyWarnings.length ? 'is-warn' : (d.evidence.length ? 'is-ok' : ''),
      d.evidence.length + ' evidence items · ' + d.custodyEntries + ' chain entries · ' + d.snapshots + ' snapshots'));
    out.push(metric('Changed pages', d.changedWatches.length,
      d.watches.length + ' watched · ' + d.errorWatches.length + ' error' + (d.errorWatches.length === 1 ? '' : 's'),
      d.errorWatches.length ? 'is-bad' : d.changedWatches.length ? 'is-warn' : (d.watches.length ? 'is-ok' : ''),
      d.changedWatches.length + ' changed, ' + d.errorWatches.length + ' errors, ' + d.watches.length + ' total watches'));
    out.push(metric('Source health', d.sources.length ? d.srcOk + '/' + d.sources.length : '—',
      (d.sources.length ? d.srcErr.length + ' error · ' + d.srcUnv.length + ' unverified · ' : 'No custom sources · ') + d.deadPresets + ' dead presets',
      d.srcErr.length ? 'is-bad' : d.srcUnv.length ? 'is-warn' : (d.sources.length ? 'is-ok' : ''),
      d.srcOk + ' OK, ' + d.srcErr.length + ' error, ' + d.srcUnv.length + ' unverified · ' + d.deadPresets + ' dead presets of ' + d.totalPresets));
    out.push(metric('Playbooks done', d.runs.length ? d.completedRuns + '/' + d.runs.length : '0',
      d.runs.length ? d.activeRuns.length + ' in progress' : 'No runs yet',
      d.activeRuns.length ? 'is-warn' : (d.completedRuns ? 'is-ok' : ''),
      d.completedRuns + ' completed, ' + d.activeRuns.length + ' in progress, ' + d.runs.length + ' total'));
    out.push(metric('Graph entities', d.nodes.length,
      d.edges.length + ' relation' + (d.edges.length === 1 ? '' : 's') + ' · ' + d.orphanNodes.length + ' isolated',
      d.orphanNodes.length ? 'is-warn' : (d.nodes.length ? 'is-ok' : ''),
      d.nodes.length + ' nodes, ' + d.edges.length + ' edges, ' + d.orphanNodes.length + ' without relations'));
    return out.join('');
  }

  var feedFilter = 'all';
  function fmtUtc(t) {
    if (!t) return '';
    try { return new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; } catch (e) { return ''; }
  }
  function feedFiltered(items, filter) {
    return (items || []).filter(function (x) {
      if (filter === 'new') return x.kind === 'new';
      if (filter === 'updated') return x.kind === 'updated';
      if (filter === 'comments') return x.kind === 'comment' || x.kind === 'mention';
      return true;
    });
  }
  function renderFeed(d) {
    var card = $('od-cf-card'); if (!card) return null;
    d = d || (window._odOvLast && window._odOvLast.data);
    if (!d) return null;
    var counts = d.feedCounts || { all: 0, 'new': 0, updated: 0, comments: 0 };
    var setCount = function (id, n) { var el = $(id); if (el) el.textContent = String(n || 0); };
    setCount('od-cf-count-all', counts.all); setCount('od-cf-count-new', counts['new']); setCount('od-cf-count-updated', counts.updated); setCount('od-cf-count-comments', counts.comments);
    card.querySelectorAll('[data-od-cf-filter]').forEach(function (b) {
      var on = b.getAttribute('data-od-cf-filter') === feedFilter;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var list = feedFiltered(d.feed, feedFilter);
    window._odCfState = { filter: feedFilter, items: list, feed: d.feed || [], counts: counts };
    var box = $('od-cf-list');
    if (!box) return window._odCfState;
    if (!d.feed || !d.feed.length) {
      box.innerHTML = '<div class="od-cf-empty">No case updates yet. New cases, case updates, comments and @mentions will appear here as soon as they happen.</div>';
      return window._odCfState;
    }
    if (!list.length) {
      box.innerHTML = '<div class="od-cf-empty">No items match this filter.</div>';
      return window._odCfState;
    }
    box.innerHTML = list.map(function (x, i) {
      var cta = (x.kind === 'comment' || x.kind === 'mention') ? 'Open comments' : 'Open case';
      return '<div class="od-cf-row od-cf-kind-' + esc(x.kind) + (x.unread ? ' is-unread' : '') + '" data-cf-kind="' + esc(x.kind) + '">' +
        '<span class="od-cf-badge od-cf-badge-' + esc(x.kind) + '">' + esc(x.badge) + '</span>' +
        '<div class="od-cf-main"><div class="od-cf-title">' + esc(x.title) + (x.unread ? '<span class="od-cf-unread">Unread</span>' : '') + '</div>' +
        '<div class="od-cf-detail">' + esc(x.detail) + '</div></div>' +
        '<div class="od-cf-side"><span class="od-cf-time" title="' + esc(x.timeIso || '') + '">' + esc(fmtUtc(x.time)) + '</span>' +
        '<button type="button" class="btn btn-secondary btn-sm od-cf-open" data-od-cf-idx="' + i + '">' + cta + '</button></div></div>';
    }).join('');
    return window._odCfState;
  }

  function isOnboarding(d) {
    return !d.cases.length && !d.evidence.length && !d.watches.length && !d.sources.length && !d.runs.length && !d.nodes.length && !d.edges.length;
  }

  function render() {
    var card = $('od-ov-card');
    if (!card) return null;
    var d = collect();
    var acts = buildActions(d);
    var actionsEl = $('od-ov-actions'), metricsEl = $('od-ov-metrics');
    if (actionsEl) {
      if (isOnboarding(d)) {
        actionsEl.innerHTML = '<div class="od-ov-empty"><strong>No investigation data yet</strong>' +
          '<p>Start a case or run a search. The overview then tracks overdue tasks, findings awaiting verification, changed monitored pages, source health, evidence and playbook progress — all locally in this browser.</p>' +
          '<div class="od-ov-empty-actions"><button type="button" class="btn btn-primary btn-sm" data-od-ov-tab="case-tab">Open cases</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-od-ov-tab="generator-tab">Run a search</button></div></div>';
      } else if (!acts.length) {
        actionsEl.innerHTML = '<div class="od-ov-clear"><strong>All clear</strong><p>No overdue tasks, changed watched pages, failed sources, stale cases or findings awaiting verification right now.</p></div>';
      } else {
        var shown = acts.slice(0, 20);
        actionsEl.innerHTML = shown.map(function (a, i) {
          return '<div class="od-ov-action od-ov-sev-' + esc(a.sev) + '">' +
            '<span class="od-ov-dot" aria-hidden="true"></span>' +
            '<div class="od-ov-action-main"><div class="od-ov-action-title">' + esc(a.title) + '</div><div class="od-ov-action-detail">' + esc(a.detail) + '</div></div>' +
            '<button type="button" class="btn btn-secondary btn-sm od-ov-go" data-od-ov-idx="' + i + '">' + esc(a.cta) + '</button></div>';
        }).join('') + (acts.length > shown.length ? '<div class="od-ov-more">+ ' + (acts.length - shown.length) + ' more signal' + (acts.length - shown.length === 1 ? '' : 's') + ' — clear the items above first.</div>' : '');
      }
    }
    if (metricsEl) metricsEl.innerHTML = buildMetrics(d);
    var sub = $('od-ov-sub');
    if (sub) {
      sub.textContent = d.openCases.length || d.cases.length
        ? 'Action queue across ' + d.cases.length + ' case' + (d.cases.length === 1 ? '' : 's') + ', ' + d.evidence.length + ' evidence item' + (d.evidence.length === 1 ? '' : 's') + ', ' + d.watches.length + ' watch' + (d.watches.length === 1 ? '' : 'es') + ' and ' + d.sources.length + ' custom source' + (d.sources.length === 1 ? '' : 's') + '. Stored locally.'
        : 'Action queue across cases, evidence, monitoring, sources, graph and playbooks — stored locally in this browser.';
    }
    window._odOvLast = { data: d, actions: acts };
    renderFeed(d);
    return window._odOvLast;
  }

  function tabClick(tabId) {
    var li = tabId === 'case-tab'
      ? (document.querySelector('li[data-case-tab]') || document.querySelector('#tab-list li[onclick*="case-tab"]'))
      : document.querySelector('#tab-list li[onclick*="' + tabId + '"]');
    if (tabId === 'case-tab' && !li) li = document.querySelector('li[data-er-i18n="tab"]');
    if (li && !li.classList.contains('od-merged-hidden')) { li.click(); return true; }
    if (typeof window.odSwitchTab === 'function' && li) { window.odSwitchTab(tabId, li); return true; }
    return false;
  }

  function route(target) {
    if (!target) return false;
    if (target.caseId && typeof window.huginCaseSetActive === 'function') { try { window.huginCaseSetActive(target.caseId); } catch (e) {} }
    if (target.comments) {
      var opened = false;
      if (typeof window.odCollabOpen === 'function') {
        try {
          window.odCollabOpen();
          var cb = document.querySelector('#od-collab-tabs [data-collab-tab="comments"]');
          if (cb) cb.click();
          opened = true;
        } catch (e) {}
      }
      if (opened) return true;
      return tabClick('case-tab');
    }
    if (target.card && typeof window.odOpenTool === 'function') { if (window.odOpenTool(target.card, { focus: false })) return true; }
    if (target.tab) return tabClick(target.tab);
    return false;
  }

  function wire() {
    var card = $('od-ov-card');
    if (card && card.getAttribute('data-od-ov-wired') !== '1') {
      card.setAttribute('data-od-ov-wired', '1');
      card.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-od-ov-idx], [data-od-ov-tab], #od-ov-refresh') : null;
        if (!b) return;
        if (b.id === 'od-ov-refresh') { render(); return; }
        var tabId = b.getAttribute('data-od-ov-tab');
        if (tabId) { tabClick(tabId); return; }
        var idx = Number(b.getAttribute('data-od-ov-idx'));
        var last = window._odOvLast;
        var act = last && last.actions && last.actions[idx];
        if (act) route(act.target);
      });
    }
    var feed = $('od-cf-card');
    if (feed && feed.getAttribute('data-od-cf-wired') !== '1') {
      feed.setAttribute('data-od-cf-wired', '1');
      feed.addEventListener('click', function (ev) {
        var f = ev.target && ev.target.closest ? ev.target.closest('[data-od-cf-filter]') : null;
        if (f) { feedFilter = f.getAttribute('data-od-cf-filter') || 'all'; renderFeed(); return; }
        var o = ev.target && ev.target.closest ? ev.target.closest('[data-od-cf-idx]') : null;
        if (!o) return;
        var st = window._odCfState; var idx = Number(o.getAttribute('data-od-cf-idx'));
        var item = st && st.items && st.items[idx];
        if (!item) return;
        route((item.kind === 'comment' || item.kind === 'mention') ? { comments: true, caseId: item.caseId } : { caseId: item.caseId, tab: 'case-tab' });
      });
    }
  }

  function arrange() {
    var sec = $('dashboard-tab');
    if (!sec) return;
    var banner = sec.querySelector(':scope > .cy-banner');
    var sw = sec.querySelector(':scope > .od-dash-switch');
    var ov = $('od-ov-card');
    var cf = $('od-cf-card');
    var gs = $('od-gs-card');
    var ref = banner;
    [sw, ov, cf, gs].forEach(function (el) {
      if (!el) return;
      if (ref && ref.parentNode === sec) sec.insertBefore(el, ref.nextSibling);
      else sec.insertBefore(el, sec.firstChild);
      ref = el;
    });
    ['od-hub-dash-stats', 'od-hub-dash-history', 'od-dash-tools'].forEach(function (id) {
      var hub = $(id);
      if (!hub) return;
      hub.setAttribute('data-od-default-open', id === 'od-hub-dash-history' ? '1' : '0');
      if (ref && ref.parentNode === sec) sec.insertBefore(hub, ref.nextSibling);
      else sec.insertBefore(hub, sec.firstChild);
      ref = hub;
    });
  }

  function boot() {
    arrange();
    wire();
    render();
    if (!window.__odOvTabHooked) {
      window.__odOvTabHooked = true;
      var origSwitch = window.odSwitchTab;
      if (typeof origSwitch === 'function') {
        window.odSwitchTab = function (id, el) {
          var r = origSwitch.apply(this, arguments);
          if (id === 'dashboard-tab') setTimeout(function () { arrange(); render(); }, 60);
          return r;
        };
      }
      window.addEventListener('storage', function () { setTimeout(render, 30); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });
    }
    window.odOverviewRefresh = render;
    window.odOverviewCollect = collect;
    window.odCaseFeedRefresh = function () { render(); return window._odCfState || null; };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 650); });
  else setTimeout(boot, 650);
})();
