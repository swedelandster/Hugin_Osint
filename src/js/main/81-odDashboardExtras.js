/* v9.722: Dashboard extras - weekly digest/trends, customizable widgets, saved case-feed filters and overview export (Markdown/PDF print). */
(function () {
  'use strict';
  var HK = 'hugin_digest_history_v1', WK = 'hugin_dash_widgets_v1', FFK = 'hugin_feed_filters_v1';
  var WIDGETS = [
    { key: 'overview', id: 'od-ov-card', label: 'Investigation overview (action queue + metrics)' },
    { key: 'feed', id: 'od-cf-card', label: 'Case communications feed' },
    { key: 'global', id: 'od-gs-card', label: 'Global search' },
    { key: 'stats', id: 'od-hub-dash-stats', label: 'Live results & statistics' },
    { key: 'history', id: 'od-hub-dash-history', label: 'Recent searches, top searches & activity' },
    { key: 'tools', id: 'od-dash-tools', label: 'Dashboard tools' }
  ];
  var currentFilter = null;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayIso(ms) { var d = new Date(ms == null ? Date.now() : ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function cases() { var d = read('hugin_case_management_v1', { cases: [] }); return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : []; }

  /* ================= 1. Digest / trends ================= */
  function history() { var h = read(HK, {}); return (h && typeof h === 'object' && !Array.isArray(h)) ? h : {}; }
  function liveSnapshot(day) {
    var cs = cases(), findings = 0, verified = 0, unverified = 0, rejected = 0, openCases = 0, closedCases = 0, backlogTasks = 0;
    cs.forEach(function (c) {
      if ((c.status || 'open') === 'open') openCases++; else if (c.status === 'closed') closedCases++;
      (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) { if (!f) return; findings++; var st = String(f.status || 'unverified'); if (st === 'verified') verified++; else if (st === 'rejected') rejected++; else unverified++; });
      (Array.isArray(c.tasks) ? c.tasks : []).forEach(function (t) { if (t && String(t.status || 'todo') !== 'done') backlogTasks++; });
    });
    var watches = read('od_watchlist_v1', []); if (!Array.isArray(watches)) watches = [];
    var changedWatches = watches.filter(function (w) { return w && w.state === 'changed'; }).length, errorWatches = watches.filter(function (w) { return w && w.state === 'error'; }).length;
    var sources = read('hugin_source_packs_v1', []); if (!Array.isArray(sources)) sources = [];
    var sourceFailures = sources.filter(function (s) { return s && s.health && s.health.state === 'error'; }).length;
    var reqlog = read('hugin_request_log_v1', []); if (!Array.isArray(reqlog)) reqlog = [];
    var failedCalls = reqlog.length;
    var evs = read('hugin_evidence_library_v1', { items: [] }).items || [];
    var graph = read('hugin_entity_graph_v1', { nodes: [], edges: [] });
    return { date: day, verified: verified, unverified: unverified, rejected: rejected, findings: findings, cases: cs.length, openCases: openCases, closedCases: closedCases, backlogTasks: backlogTasks, changedWatches: changedWatches, errorWatches: errorWatches, sourceFailures: sourceFailures, failedCalls: failedCalls, evidence: Array.isArray(evs) ? evs.length : 0, graphNodes: Array.isArray(graph.nodes) ? graph.nodes.length : 0, graphEdges: Array.isArray(graph.edges) ? graph.edges.length : 0, recordedAt: new Date().toISOString() };
  }
  function recordDigest(dayArg, override) {
    var day = dayArg || dayIso(), h = history();
    var snap = liveSnapshot(day);
    if (override && typeof override === 'object') Object.keys(override).forEach(function (k) { if (k !== 'date') snap[k] = override[k]; });
    snap.date = day; snap.recordedAt = snap.recordedAt || new Date().toISOString();
    h[day] = snap;
    var keys = Object.keys(h).sort(); if (keys.length > 180) keys.slice(0, keys.length - 180).forEach(function (k) { delete h[k]; });
    write(HK, h); renderDigest(); window._odDigestLastRecorded = snap;
    return snap;
  }
  function digestBuild(daysArg, nowMs) {
    daysArg = Math.max(1, Math.min(90, Number(daysArg) || 7));
    var now = nowMs != null ? nowMs : Date.now(), endDay = dayIso(now), startDay = dayIso(now - (daysArg - 1) * 86400000);
    var h = history(), all = Object.keys(h).map(function (k) { return h[k]; }).filter(function (x) { return x && x.date; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    var inWin = all.filter(function (x) { return x.date >= startDay && x.date <= endDay; });
    var before = all.filter(function (x) { return x.date < startDay; });
    var recent = all.filter(function (x) { return x.date <= endDay; });
    var baseline = before.length ? before[before.length - 1] : (inWin[0] || recent[0] || null);
    var latest = inWin.length ? inWin[inWin.length - 1] : (recent.length ? recent[recent.length - 1] : (all.length ? all[all.length - 1] : null));
    function val(s, k) { return s && Number(s[k]) || 0; }
    var d = {};
    ['verified', 'unverified', 'rejected', 'findings', 'cases', 'openCases', 'closedCases', 'backlogTasks', 'changedWatches', 'errorWatches', 'sourceFailures', 'failedCalls', 'evidence', 'graphNodes', 'graphEdges'].forEach(function (k) { d[k] = val(latest, k) - val(baseline, k); });
    var highlights = [];
    if (!latest) highlights.push('No digest snapshots yet — press Record today to store the first snapshot.');
    else {
      highlights.push('Verified findings: ' + val(latest, 'verified') + (baseline && baseline !== latest ? ' (' + (d.verified >= 0 ? '+' : '') + d.verified + ' over ' + daysArg + ' days)' : ''));
      highlights.push('Unverified findings: ' + val(latest, 'unverified') + (baseline && baseline !== latest ? ' (' + (d.unverified >= 0 ? '+' : '') + d.unverified + ')' : ''));
      highlights.push('Cases: ' + val(latest, 'cases') + ' total · ' + val(latest, 'openCases') + ' open · ' + val(latest, 'closedCases') + ' closed' + (baseline && baseline !== latest ? ' · case progress ' + (d.cases >= 0 ? '+' : '') + d.cases + ' cases / ' + (d.findings >= 0 ? '+' : '') + d.findings + ' findings' : ''));
      highlights.push('Changed watches: ' + val(latest, 'changedWatches') + (baseline && baseline !== latest ? ' (' + (d.changedWatches >= 0 ? '+' : '') + d.changedWatches + ')' : '') + ' · watch errors: ' + val(latest, 'errorWatches'));
      highlights.push('Source failures: ' + val(latest, 'sourceFailures') + (baseline && baseline !== latest ? ' (' + (d.sourceFailures >= 0 ? '+' : '') + d.sourceFailures + ')' : '') + ' · logged failed calls: ' + val(latest, 'failedCalls'));
      if (val(latest, 'backlogTasks')) highlights.push('Open task backlog: ' + val(latest, 'backlogTasks') + (baseline && baseline !== latest ? ' (' + (d.backlogTasks >= 0 ? '+' : '') + d.backlogTasks + ')' : ''));
    }
    return { days: daysArg, from: startDay, to: endDay, entries: inWin.length, totalHistory: all.length, latest: latest, baseline: baseline, deltas: d, highlights: highlights, hasData: !!latest, at: new Date().toISOString() };
  }
  function renderDigest() {
    var box = $('od-digest-out'), badge = $('od-digest-count'); var res = digestBuild(7);
    if (badge) badge.textContent = String(res.entries || res.totalHistory || 0);
    if (!box) return res;
    if (!res.latest) { box.innerHTML = '<div class="od-small-muted">No digest snapshots yet. Press "Record today" (or open the Dashboard daily) to start tracking verified findings, changed watches, source failures and case progress over time.</div>'; return res; }
    var l = res.latest, d = res.deltas, multi = res.baseline && res.baseline !== res.latest;
    function delta(k) { return multi ? '<small class="od-dig-delta' + (d[k] > 0 ? ' is-up' : d[k] < 0 ? ' is-down' : '') + '">' + (d[k] > 0 ? '+' : '') + d[k] + '</small>' : ''; }
    box.innerHTML = '<div class="od-dig-stats">' +
      '<div class="od-dig-stat"><span>Verified</span><strong>' + l.verified + '</strong>' + delta('verified') + '</div>' +
      '<div class="od-dig-stat"><span>Unverified</span><strong>' + l.unverified + '</strong>' + delta('unverified') + '</div>' +
      '<div class="od-dig-stat"><span>Findings</span><strong>' + l.findings + '</strong>' + delta('findings') + '</div>' +
      '<div class="od-dig-stat"><span>Cases open</span><strong>' + l.openCases + '</strong>' + (multi ? '<small class="od-dig-delta">' + (d.cases >= 0 ? '+' : '') + d.cases + ' cases</small>' : '') + '</div>' +
      '<div class="od-dig-stat"><span>Changed watches</span><strong>' + l.changedWatches + '</strong>' + delta('changedWatches') + '</div>' +
      '<div class="od-dig-stat"><span>Source failures</span><strong>' + l.sourceFailures + '</strong>' + delta('sourceFailures') + '</div>' +
      '<div class="od-dig-stat"><span>Failed calls</span><strong>' + l.failedCalls + '</strong>' + delta('failedCalls') + '</div>' +
      '<div class="od-dig-stat"><span>Evidence</span><strong>' + l.evidence + '</strong>' + delta('evidence') + '</div>' +
      '</div><div class="od-dig-window">' + esc(res.from) + ' → ' + esc(res.to) + ' · ' + res.entries + ' snapshot' + (res.entries === 1 ? '' : 's') + ' in window · baseline ' + esc(res.baseline ? res.baseline.date : '—') + ' → latest ' + esc(l.date) + '</div>' +
      '<ul class="od-dig-highlights">' + res.highlights.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    return res;
  }

  /* ================= 2. Customizable widgets ================= */
  function widgetCfg() { var c = read(WK, {}); var out = {}; WIDGETS.forEach(function (w) { out[w.key] = c[w.key] === false ? false : true; }); return out; }
  function applyWidgets() {
    var cfg = widgetCfg(), state = {};
    WIDGETS.forEach(function (w) {
      var el = $(w.id); var visible = cfg[w.key] !== false;
      state[w.key] = { id: w.id, visible: visible, found: !!el };
      if (el) { el.style.display = visible ? '' : 'none'; el.setAttribute('data-od-widget', w.key); }
    });
    return state;
  }
  function setWidget(key, visible) {
    if (!WIDGETS.some(function (w) { return w.key === key; })) return false;
    var c = widgetCfg(); c[key] = !!visible; write(WK, c); renderWidgetControls(); applyWidgets(); return true;
  }
  function renderWidgetControls() {
    var box = $('od-dw-list'); if (!box) return; var cfg = widgetCfg();
    box.innerHTML = WIDGETS.map(function (w) { return '<label class="od-dw-item"><input type="checkbox" data-dash-widget="' + esc(w.key) + '"' + (cfg[w.key] !== false ? ' checked' : '') + '/><span>' + esc(w.label) + '</span></label>'; }).join('');
  }
  function applyWidgetsSoon() { applyWidgets(); setTimeout(applyWidgets, 300); setTimeout(applyWidgets, 900); }

  /* ================= 3. Saved feed filters ================= */
  function savedFilters() { var a = read(FFK, []); return Array.isArray(a) ? a.filter(function (f) { return f && f.name; }) : []; }
  function saveSaved(list) { write(FFK, list.slice(0, 50)); renderSavedFilterSelect(); }
  function feedRows() { var box = $('od-cf-list'); return box ? Array.prototype.slice.call(box.querySelectorAll('.od-cf-row')) : []; }
  function feedFilterApply(filter) {
    var f = filter || {}; currentFilter = f;
    var rows = feedRows(), visible = 0;
    rows.forEach(function (row) {
      var text = String(row.textContent || '').toLowerCase(), kind = String(row.getAttribute('data-cf-kind') || '');
      var ok = true;
      var type = String(f.type || 'all');
      if (type === 'new') ok = ok && kind === 'new';
      else if (type === 'updated') ok = ok && kind === 'updated';
      else if (type === 'comments') ok = ok && (kind === 'comment' || kind === 'mention');
      if (ok && f.caseQ) ok = text.indexOf(String(f.caseQ).toLowerCase()) >= 0;
      if (ok && f.analyst) ok = text.indexOf(String(f.analyst).toLowerCase()) >= 0;
      if (ok && (f.from || f.to)) {
        var tEl = row.querySelector('.od-cf-time'), iso = tEl ? String(tEl.getAttribute('title') || '') : '', t = Date.parse(iso);
        if (!isFinite(t)) t = 0;
        if (f.from) { var from = Date.parse(String(f.from) + (String(f.from).length <= 10 ? 'T00:00:00' : '')); if (isFinite(from) && t < from) ok = false; }
        if (f.to) { var to = Date.parse(String(f.to) + (String(f.to).length <= 10 ? 'T23:59:59' : '')); if (isFinite(to) && t > to) ok = false; }
      }
      row.style.display = ok ? '' : 'none'; if (ok) visible++;
    });
    window._odFeedFilterLast = { filter: f, visible: visible, total: rows.length, at: new Date().toISOString() };
    var badge = $('od-ff-count'); if (badge) badge.textContent = visible + ' / ' + rows.length;
    setStatus('od-ff-status', rows.length ? ('Feed filter: ' + visible + ' of ' + rows.length + ' rows visible' + (f.name ? ' · view "' + f.name + '"' : '') + '.') : 'No feed rows rendered yet.');
    return window._odFeedFilterLast;
  }
  function readFilterForm() {
    return { name: String((($('od-ff-name') || {}).value) || '').trim(), caseQ: String((($('od-ff-case') || {}).value) || '').trim(), analyst: String((($('od-ff-analyst') || {}).value) || '').trim(), type: String((($('od-ff-type') || {}).value) || 'all'), from: String((($('od-ff-from') || {}).value) || ''), to: String((($('od-ff-to') || {}).value) || '') };
  }
  function saveFeedFilter() {
    var f = readFilterForm(); if (!f.name) { setStatus('od-ff-status', 'Enter a name for the feed view first.', true); return null; }
    f.savedAt = new Date().toISOString();
    var list = savedFilters().filter(function (x) { return x.name.toLowerCase() !== f.name.toLowerCase(); }); list.unshift(f); saveSaved(list);
    setStatus('od-ff-status', 'Saved feed filter "' + f.name + '".'); feedFilterApply(f); return f;
  }
  function deleteFeedFilter() {
    var sel = $('od-ff-saved'), name = sel ? sel.value : ''; if (!name) { setStatus('od-ff-status', 'Select a saved feed view to delete.', true); return false; }
    saveSaved(savedFilters().filter(function (f) { return f.name !== name; })); setStatus('od-ff-status', 'Deleted saved feed filter "' + name + '".'); return true;
  }
  function renderSavedFilterSelect() {
    var sel = $('od-ff-saved'); if (!sel) return; var list = savedFilters(), cur = sel.value;
    sel.innerHTML = '<option value="">Saved views…</option>' + list.map(function (f) { return '<option value="' + esc(f.name) + '">' + esc(f.name) + '</option>'; }).join('');
    if (list.some(function (f) { return f.name === cur; })) sel.value = cur;
  }
  function loadFeedFilter(name) {
    var f = savedFilters().filter(function (x) { return x.name === name; })[0]; if (!f) return false;
    var set = function (id, v) { var el = $(id); if (el) el.value = v || ''; };
    set('od-ff-name', f.name); set('od-ff-case', f.caseQ); set('od-ff-analyst', f.analyst); set('od-ff-type', f.type || 'all'); set('od-ff-from', f.from); set('od-ff-to', f.to);
    feedFilterApply(f); return true;
  }
  function clearFeedFilter() { currentFilter = null; feedRows().forEach(function (r) { r.style.display = ''; }); var b = $('od-ff-count'); if (b) b.textContent = ''; setStatus('od-ff-status', 'Feed filter cleared.'); return true; }

  /* ================= 4. Export overview (Markdown / PDF print) ================= */
  function buildOverviewMarkdown(nowMs) {
    var raw = (typeof window.odOverviewCollect === 'function') ? window.odOverviewCollect() : null;
    var cs = cases();
    var verified = 0, unverified = 0, rejected = 0, findings = 0;
    cs.forEach(function (c) { (Array.isArray(c.findings) ? c.findings : []).forEach(function (f) { if (!f) return; findings++; var st = String(f.status || 'unverified'); if (st === 'verified') verified++; else if (st === 'rejected') rejected++; else unverified++; }); });
    var openCases = cs.filter(function (c) { return (c.status || 'open') === 'open'; }).length;
    var paused = cs.filter(function (c) { return c.status === 'paused'; }).length, closed = cs.filter(function (c) { return c.status === 'closed'; }).length;
    var evs = (read('hugin_evidence_library_v1', { items: [] }).items || []).length;
    var graph = read('hugin_entity_graph_v1', { nodes: [], edges: [] });
    var watches = read('od_watchlist_v1', []); if (!Array.isArray(watches)) watches = [];
    var changedWatches = watches.filter(function (w) { return w && w.state === 'changed'; }).length;
    var sources = read('hugin_source_packs_v1', []); if (!Array.isArray(sources)) sources = [];
    var srcErr = sources.filter(function (s) { return s && s.health && s.health.state === 'error'; }).length;
    var last = window._odOvLast || {};
    var actions = Array.isArray(last.actions) ? last.actions : [];
    var digest = digestBuild(7, nowMs);
    var now = new Date(nowMs != null ? nowMs : Date.now());
    var lines = [];
    lines.push('# Hugin investigation overview — ' + dayIso(now.getTime()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()));
    lines.push('');
    lines.push('## Metrics');
    lines.push('- Cases: ' + cs.length + ' total · ' + openCases + ' active · ' + paused + ' paused · ' + closed + ' closed');
    lines.push('- Findings: ' + findings + ' total · ' + verified + ' verified · ' + unverified + ' unverified · ' + rejected + ' rejected');
    lines.push('- Evidence items: ' + evs);
    lines.push('- Graph: ' + (Array.isArray(graph.nodes) ? graph.nodes.length : 0) + ' entities / ' + (Array.isArray(graph.edges) ? graph.edges.length : 0) + ' relations');
    lines.push('- Watches: ' + watches.length + ' monitored · ' + changedWatches + ' changed');
    lines.push('- Sources: ' + sources.length + ' packs · ' + srcErr + ' failing');
    lines.push('');
    lines.push('## Action queue (' + actions.length + ')');
    if (actions.length) actions.forEach(function (a, i) { lines.push((i + 1) + '. [' + String(a.sev || 'info').toUpperCase() + '] ' + String(a.title || '') + (a.detail ? ' — ' + String(a.detail) : '') + (a.cta ? ' · ' + String(a.cta) : '')); });
    else lines.push('- All clear — no prioritized actions right now.');
    lines.push('');
    lines.push('## Weekly digest (' + digest.days + ' days)');
    lines.push('- Window: ' + digest.from + ' → ' + digest.to + ' · ' + digest.entries + ' snapshot' + (digest.entries === 1 ? '' : 's'));
    digest.highlights.forEach(function (h) { lines.push('- ' + h); });
    lines.push('');
    lines.push('_Generated locally by Hugin OSINT. Review before sharing._');
    return { markdown: lines.join('\n'), actions: actions, metrics: { cases: cs.length, openCases: openCases, paused: paused, closed: closed, findings: findings, verified: verified, unverified: unverified, rejected: rejected, evidence: evs, changedWatches: changedWatches, sourceFailures: srcErr }, digest: digest, generatedAt: now.toISOString() };
  }
  function exportMarkdown(nowMs) {
    var out = buildOverviewMarkdown(nowMs), name = 'hugin-overview-' + dayIso(nowMs) + '.md';
    out.filename = name; window._odDashLastExport = out;
    try { var blob = new Blob([out.markdown], { type: 'text/markdown;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000); } catch (e) {}
    setStatus('od-digest-status', 'Exported overview as ' + name + ' (' + out.markdown.length + ' chars).');
    return out;
  }
  function exportPdf(nowMs) {
    var out = buildOverviewMarkdown(nowMs);
    var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Hugin overview — ' + esc(dayIso(nowMs)) + '</title><style>body{font-family:system-ui,Arial,sans-serif;margin:32px;color:#111;line-height:1.5}h1{font-size:22px}h2{font-size:16px;margin-top:22px}pre{white-space:pre-wrap;font:12px/1.55 ui-monospace,Consolas,monospace}</style></head><body><pre>' + esc(out.markdown) + '</pre></body></html>';
    var w = null; try { w = window.open('', '_blank', 'width=900,height=700'); } catch (e) {}
    if (w && w.document) { try { w.document.write(html); w.document.close(); if (typeof w.focus === 'function') w.focus(); if (typeof w.print === 'function') w.print(); } catch (e2) {} }
    window._odDashLastPdf = { html: html, opened: !!w, filename: 'hugin-overview-' + dayIso(nowMs) + '.pdf', markdown: out.markdown, at: new Date().toISOString() };
    setStatus('od-digest-status', 'PDF export ' + (w ? 'opened in print dialog — choose "Save as PDF".' : 'was blocked by the browser; use Export Markdown instead.'), !w);
    return window._odDashLastPdf;
  }

  window.odDashDigestRecord = recordDigest;
  window.odDashDigestBuild = digestBuild;
  window.odDashDigestHistory = history;
  window.odDashDigestRender = renderDigest;
  window.odDashWidgetsList = function () { return WIDGETS.slice(); };
  window.odDashWidgetsState = function () { return { config: widgetCfg(), applied: applyWidgets() }; };
  window.odDashWidgetsSet = setWidget;
  window.odDashWidgetsApply = applyWidgets;
  window.odDashFeedFilterApply = feedFilterApply;
  window.odDashFeedFiltersList = savedFilters;
  window.odDashFeedFilterSave = saveFeedFilter;
  window.odDashFeedFilterDelete = deleteFeedFilter;
  window.odDashFeedFilterClear = clearFeedFilter;
  window.odDashExportOverview = exportMarkdown;
  window.odDashExportPdf = exportPdf;
  window.odDashExportBuild = buildOverviewMarkdown;
  window.odDashState = function () { return { digest: window._odDigestLastRecorded || null, lastExport: window._odDashLastExport || null, lastPdf: window._odDashLastPdf || null, feedFilter: window._odFeedFilterLast || null }; };

  /* ================= 5. Monitoring widget ================= */
  function watches() { var a = read('od_watchlist_v1', []); return Array.isArray(a) ? a.filter(function (w) { return w && (w.query || w.url); }) : []; }
  function monitoredProfiles() { var a = read('hugin_profile_watch_v1', []); return Array.isArray(a) ? a.filter(function (p) { return p && p.id && p.label; }) : []; }
  function tickerItems() {
    var ws = watches(), ps = monitoredProfiles(), now = Date.now(), out = [];
    var changed = ws.filter(function (w) { return w.state === 'changed'; }).length;
    var due = ws.filter(function (w) { return Number(w.nextAt || 0) <= now; }).length;
    var pch = ps.filter(function (p) { return p.state === 'changed'; }).length;
    var c = {};
    try { var st = (typeof window.odCaseInboxState === 'function') ? window.odCaseInboxState() : null; c = (st && st.counts) || {}; } catch (e) {}
    var unreadC = Number(c.comments) || 0, unreadU = Number(c.updates) || 0, tasks = Number(c.tasks) || 0;
    if (changed) out.push({ t: changed + ' watched page(s) changed', tone: 'bad' });
    if (pch) out.push({ t: pch + ' monitored profile(s) changed', tone: 'bad' });
    if (due) out.push({ t: due + ' watch(es) due for a check', tone: 'warn' });
    if (unreadC) out.push({ t: unreadC + ' unread comment(s)', tone: 'info' });
    if (unreadU) out.push({ t: unreadU + ' unread case update(s)', tone: 'info' });
    if (tasks) out.push({ t: tasks + ' open task(s)', tone: 'warn' });
    if (!(changed + pch + unreadC + unreadU)) out.unshift({ t: 'Up to date - no changes since last check', tone: 'ok' });
    return out;
  }
  function tickerRender() {
    var tr = $('od-ov-ticker-track');
    if (!tr) return;
    var html = tickerItems().map(function (x) { return '<span class="od-ov-ticker-' + x.tone + '">' + esc(x.t) + '</span>'; }).join('<span class="od-ov-ticker-sep" aria-hidden="true">&#8226;</span>');
    tr.innerHTML = html + '<span class="od-ov-ticker-sep" aria-hidden="true">&#8226;</span>' + html;
    var fits = tr.parentNode && tr.scrollWidth <= tr.parentNode.clientWidth;
    if (fits) { tr.innerHTML = html; tr.classList.add('od-ov-ticker-static'); }
    else tr.classList.remove('od-ov-ticker-static');
  }
  function monRender() {
    var box = $('od-mon-list'), sum = $('od-mon-summary');
    if (!box) return;
    var ws = watches(), ps = monitoredProfiles(), now = Date.now();
    var changed = ws.filter(function (w) { return w.state === 'changed'; }).length;
    var due = ws.filter(function (w) { return Number(w.nextAt || 0) <= now; }).length;
    var unread = 0;
    try {
      var st = (typeof window.odCaseInboxState === 'function') ? window.odCaseInboxState() : null;
      var c = (st && st.counts) || {};
      unread = (Number(c.comments) || 0) + (Number(c.updates) || 0) + (Number(c.tasks) || 0);
    } catch (e) {}
    if (sum) sum.textContent = ws.length + ' watch(es) - ' + changed + ' changed - ' + due + ' due now - ' + ps.length + ' monitored profile(s) - ' + unread + ' unread alert(s)';
    var rows = [];
    ws.slice().sort(function (a, b) {
      var ra = a.state === 'changed' ? 0 : (Number(a.nextAt || 0) <= now ? 1 : 2);
      var rb = b.state === 'changed' ? 0 : (Number(b.nextAt || 0) <= now ? 1 : 2);
      return ra - rb;
    }).slice(0, 6).forEach(function (w) {
      rows.push('<li><b>' + esc(w.query || w.url || '') + '</b> <span class="od-small-muted">' + esc(w.state || 'new') + (w.nextAt ? ' - next ' + esc(new Date(Number(w.nextAt)).toLocaleTimeString()) : '') + '</span> <button type="button" class="btn btn-secondary btn-sm" onclick="odSwitchTab(\'tab-gen\'); if (window.odWatchDorkOpen) odWatchDorkOpen();">Open</button></li>');
    });
    ps.slice(0, 6).forEach(function (p) {
      var last = (p.snapshots && p.snapshots[0] && p.snapshots[0].at) || p.updatedAt || '';
      rows.push('<li><b>' + esc(p.label || '') + '</b> <span class="od-small-muted">profile - ' + esc(p.state || 'new') + (last ? ' - ' + esc(String(last).slice(0, 16)) : '') + '</span> <button type="button" class="btn btn-secondary btn-sm" onclick="odSwitchTab(\'tab-bc-id\')">Open</button></li>');
    });
    box.innerHTML = rows.length ? '<ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px;line-height:1.6;">' + rows.join('') + '</ul>' : '<p class="small-muted" style="margin:8px 0 0;">No watches or monitored profiles yet.</p>';
    var actions = $('od-mon-actions');
    if (actions) actions.style.display = (ws.length || ps.length || unread) ? '' : 'none';
    tickerRender();
  }
  window.odMonRefresh = monRender;
  window.odMonCheckAll = function () {
    if (typeof window.odWatchCheckAll === 'function') { try { window.odWatchCheckAll(); } catch (e) {} }
    setTimeout(monRender, 1500);
    setTimeout(monRender, 4000);
  };

  /* ---------- optional first-run tour ---------- */
  var TOUR_KEY = 'hugin_tour_v1';
  var TOUR_STEPS = [
    { h: 'Start on the Dashboard', p: 'The Dashboard opens with what needs attention now: changes, warnings and alerts. Every module is in the top menu - Dashboard is Alt+1 and the rest follow to the right.' },
    { h: 'Work in cases', p: 'Create a case to collect findings, notes, evidence and snapshots with a verifiable custody chain. Reports and exports are built from the same case.' },
    { h: 'Help is built in', p: 'The Documentation (book icon) covers every module, including the local helper server for port scans, TLS inspection and local tools. You can reopen this tour from the welcome line.' }
  ];
  function tourBox() { return $('od-tour'); }
  function tourShow(step) {
    var box = tourBox();
    if (!box) return;
    var idx = Math.max(0, Math.min(TOUR_STEPS.length - 1, step));
    var st = TOUR_STEPS[idx], n = idx + 1;
    box.setAttribute('data-step', String(n));
    var k = box.querySelector('.od-tour-kicker'), h = box.querySelector('h2'), p = box.querySelector('.od-tour-body p'), dots = box.querySelector('.od-tour-dots'), next = box.querySelector('[data-tour-next]');
    if (k) k.textContent = 'Step ' + n + ' of ' + TOUR_STEPS.length;
    if (h) h.textContent = st.h;
    if (p) p.textContent = st.p;
    if (dots) dots.textContent = TOUR_STEPS.map(function (_, i) { return i === idx ? '\u25cf' : '\u25cb'; }).join(' ');
    if (next) next.textContent = n === TOUR_STEPS.length ? 'Done' : 'Next';
  }
  function tourClose() {
    try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
    var box = tourBox();
    if (box) box.classList.remove('on');
  }
  function tourOpen() {
    var box = tourBox();
    if (!box) {
      box = document.createElement('div');
      box.id = 'od-tour';
      box.className = 'od-tour-overlay';
      box.innerHTML = '<div class="od-tour-box" role="dialog" aria-modal="true" aria-labelledby="od-tour-title">' +
        '<p class="od-tour-kicker"></p><h2 id="od-tour-title"></h2><div class="od-tour-body"><p></p></div>' +
        '<div class="od-tour-actions"><button type="button" class="btn btn-secondary btn-sm" data-tour-skip>Skip</button><span class="od-tour-dots" aria-hidden="true"></span><button type="button" class="btn btn-primary btn-sm" data-tour-next>Next</button></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        if (t.closest('[data-tour-skip]')) { tourClose(); return; }
        if (t.closest('[data-tour-next]')) {
          var n = Number(box.getAttribute('data-step')) || 1;
          if (n >= TOUR_STEPS.length) tourClose(); else tourShow(n);
          return;
        }
        if (t === box) tourClose();
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && box.classList.contains('on')) tourClose();
      });
    }
    tourShow(0);
    box.classList.add('on');
  }
  window.odTourOpen = tourOpen;

  function wire() {
    var rec = $('od-digest-record'); if (rec) rec.addEventListener('click', function () { var s = recordDigest(); setStatus('od-digest-status', 'Recorded digest snapshot for ' + s.date + ': ' + s.verified + ' verified · ' + s.changedWatches + ' changed watches · ' + s.sourceFailures + ' source failures.'); });
    var ref = $('od-digest-refresh'); if (ref) ref.addEventListener('click', function () { renderDigest(); setStatus('od-digest-status', 'Digest refreshed from stored snapshots.'); });
    var md = $('od-dash-export-md'); if (md) md.addEventListener('click', function () { exportMarkdown(); });
    var pdf = $('od-dash-export-pdf'); if (pdf) pdf.addEventListener('click', function () { exportPdf(); });
    var dw = $('od-dw-list'); if (dw) dw.addEventListener('change', function (ev) { var cb = ev.target && ev.target.closest ? ev.target.closest('[data-dash-widget]') : null; if (cb) { setWidget(cb.getAttribute('data-dash-widget'), cb.checked); setStatus('od-dw-status', 'Dashboard widgets updated.'); } });
    var ffSaved = $('od-ff-saved'); if (ffSaved) ffSaved.addEventListener('change', function () { if (ffSaved.value) loadFeedFilter(ffSaved.value); else clearFeedFilter(); });
    var ffApply = $('od-ff-apply'); if (ffApply) ffApply.addEventListener('click', function () { feedFilterApply(readFilterForm()); });
    var ffSave = $('od-ff-save'); if (ffSave) ffSave.addEventListener('click', saveFeedFilter);
    var ffDel = $('od-ff-del'); if (ffDel) ffDel.addEventListener('click', deleteFeedFilter);
    var ffClear = $('od-ff-clear'); if (ffClear) ffClear.addEventListener('click', clearFeedFilter);
    var cfList = $('od-cf-list');
    if (cfList && typeof MutationObserver !== 'undefined') {
      try { new MutationObserver(function () { if (currentFilter) feedFilterApply(currentFilter); }).observe(cfList, { childList: true }); } catch (e) {}
    }
    var tab = $('dashboard-tab');
    if (tab && typeof MutationObserver !== 'undefined') { try { new MutationObserver(function () { if (tab.classList.contains('active')) { applyWidgetsSoon(); renderDigest(); } }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e2) {} }
    renderDigest(); renderWidgetControls(); applyWidgetsSoon(); renderSavedFilterSelect(); monRender();
    try {
      if (window.huginDesktop && window.huginDesktop.onOpenTool) {
        window.huginDesktop.onOpenTool(function (id) { if (window.odOpenTool) window.odOpenTool(id, { focus: true }); });
      }
    } catch (e) {}
    /* keep the ticker on the heading line inside the collapsible summary */
    var placeTicker = function () {
      var sum = document.querySelector('#od-ov-card > summary');
      var ticker = $('od-ov-ticker');
      if (!sum || !ticker || ticker.parentNode === sum) return;
      var h = sum.querySelector('h3');
      if (h) h.insertAdjacentElement('afterend', ticker); else sum.appendChild(ticker);
    };
    setTimeout(placeTicker, 1500);
    setTimeout(placeTicker, 3000);
    /* friendly welcome line under the Overview/My Pins switch */
    var welcomeLine = function () {
      var sw = document.querySelector('#dashboard-tab .od-dash-switch') || $('od-dash-switch');
      if (!sw || !sw.parentNode) return;
      var d = $('od-welcome');
      if (!d) {
        d = document.createElement('div');
        d.id = 'od-welcome';
        d.className = 'od-welcome';
        var h = new Date().getHours();
        var greet = h < 12 ? 'Good morning' : (h < 18 ? 'Good afternoon' : 'Good evening');
        var n = 0;
        try { n = cases().length; } catch (e) {}
        d.innerHTML = '<strong>' + greet + '</strong><span>' + (n === 1 ? '1 case' : n + ' cases') + ' in this workspace - everything stays in your browser.</span><button type="button" class="od-link-btn" onclick="odTourOpen()">Take the tour</button>';
      }
      if (sw.nextElementSibling !== d) sw.parentNode.insertBefore(d, sw.nextElementSibling);
    };
    setTimeout(welcomeLine, 1200);
    setTimeout(welcomeLine, 2800);
    setTimeout(welcomeLine, 4500);
    /* the fold/widget layout may rebuild the card later - keep the ticker in the summary */
    try {
      var ovHost = $('dashboard-tab');
      if (ovHost && typeof MutationObserver !== 'undefined') new MutationObserver(function () { placeTicker(); welcomeLine(); }).observe(ovHost, { childList: true });
    } catch (e) {}
    window.addEventListener('resize', function () { setTimeout(function () { placeTicker(); tickerRender(); }, 400); });
    setInterval(function () { if (!document.hidden) monRender(); }, 60000);
    try { var today = dayIso(), h = history(); if (!h[today]) recordDigest(today); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
