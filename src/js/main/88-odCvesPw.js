/* ===== v9.732: cves.pw CVE Firehose - key-free public API with case + graph capture ===== */
(function () {
  'use strict';
  var API = 'https://cves.pw';
  var items = [];
  var busy = false;
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(m, k) { if (typeof window.odToast === 'function') { try { window.odToast(m, k || 'info'); } catch (e) {} } }
  function setStatus(m, k) { var e = $('od-cvespw-status'); if (!e) return; e.textContent = m || ''; e.className = 'od-cvespw-status' + (k ? ' ' + k : ''); }
  function nrm(c, extra) {
    c = c || {};
    var o = {
      id: String(c.id || ''), score: c.score != null ? Number(c.score) : (c.cvss != null ? Number(c.cvss) : null),
      published: c.published || c.date || '', tldr: c.tldr || c.ai_tldr || '', detail: c.detail || c.ai_detail || '',
      summary: c.summary || c.description || '', nvd: c.nvd || (c.id ? 'https://nvd.nist.gov/vuln/detail/' + encodeURIComponent(c.id) : '')
    };
    if (extra) { o.count = extra.count; o.notes = extra.notes || []; }
    return o;
  }
  async function apiGet(path) {
    var r = await fetch(API + path, { headers: { 'Accept': 'application/json' }, cache: 'no-store' });
    var txt = await r.text(), j = null;
    try { j = JSON.parse(txt); } catch (e) {}
    if (!r.ok) throw new Error(r.status === 429 ? 'Rate limit reached (10 AI requests/min per IP). Try again shortly.' : ('cves.pw HTTP ' + r.status));
    if (!j) throw new Error('cves.pw returned invalid JSON');
    if (j.ok === false) throw new Error(j.error || 'cves.pw request failed');
    return j;
  }
  function scoreClass(s) { if (s == null || isNaN(s)) return ''; return s >= 9 ? ' crit' : s >= 7 ? ' high' : ''; }
  function render() {
    var box = $('od-cvespw-list'); if (!box) return;
    if (!items.length) { box.innerHTML = '<p class="small-muted" style="margin:0;">No CVEs loaded yet. Choose Latest critical, Search or Lookup.</p>'; return; }
    box.innerHTML = items.map(function (c, i) {
      var meta = [];
      if (c.score != null && !isNaN(c.score)) meta.push('<span class="od-cvespw-score' + scoreClass(c.score) + '">CVSS ' + esc(c.score) + '</span>');
      if (c.published) meta.push('<span>' + esc(String(c.published).slice(0, 10)) + '</span>');
      if (c.count != null) meta.push('<span>' + esc(c.count) + ' nominations</span>');
      var note = c.notes && c.notes.length ? '<div class="od-cvespw-note">“' + esc(c.notes[0]) + '”</div>' : '';
      return '<div class="od-cvespw-item" data-idx="' + i + '">' +
        '<div class="od-cvespw-top"><strong>' + esc(c.id) + '</strong>' + meta.join('') + '</div>' +
        (c.tldr ? '<div class="od-cvespw-tldr">' + esc(c.tldr) + '</div>' : '') + note +
        (c.detail ? '<div class="od-cvespw-detail">' + esc(c.detail) + '</div>' : (!c.tldr && c.summary ? '<div class="od-cvespw-detail">' + esc(String(c.summary).slice(0, 500)) + '</div>' : '')) +
        '<div class="od-cvespw-actions"><a class="od-cvespw-link" href="' + esc(c.nvd) + '" target="_blank" rel="noopener">NVD ↗</a>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cve-case="' + i + '">To case</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-cve-graph="' + i + '">To graph</button></div></div>';
    }).join('');
    box.querySelectorAll('[data-cve-case]').forEach(function (b) { b.addEventListener('click', function () { sendCase(items[Number(b.getAttribute('data-cve-case'))]); }); });
    box.querySelectorAll('[data-cve-graph]').forEach(function (b) { b.addEventListener('click', function () { sendGraph(items[Number(b.getAttribute('data-cve-graph'))]); }); });
  }
  function cveText(c) {
    var t = [c.id + (c.score != null && !isNaN(c.score) ? ' · CVSS ' + c.score : '')];
    if (c.tldr) t.push('TL;DR: ' + c.tldr);
    if (c.detail) t.push(c.detail);
    if (!c.detail && c.summary) t.push(String(c.summary).slice(0, 900));
    if (c.count != null) t.push('Community nominations: ' + c.count);
    return t.join('\n');
  }
  function sendCase(c) {
    if (!c) return;
    if (typeof window.huginCaseCapture !== 'function') { toast('Case Management is not available.', 'warn'); return; }
    var ok = window.huginCaseCapture('cves.pw', c.id, cveText(c), c.nvd, true);
    toast(ok ? c.id + ' added to the active case with evidence + custody entry.' : 'Could not add CVE to the case.', ok ? 'success' : 'warn');
  }
  function sendGraph(c) {
    if (!c) return;
    if (typeof window.huginERAddNodes !== 'function') { toast('Entity Graph is not available.', 'warn'); return; }
    try {
      var res = window.huginERAddNodes([{ name: c.id, type: 'other', notes: cveText(c).slice(0, 500) }]);
      toast(res && res.added ? c.id + ' added to the Entity Graph.' : c.id + ' is already in the Entity Graph.', res && res.added ? 'success' : 'info');
    } catch (e) { toast('Could not add CVE to the graph.', 'warn'); }
  }
  async function run(kind) {
    if (busy) return; busy = true;
    var q = $('od-cvespw-q') ? $('od-cvespw-q').value.trim() : '';
    var days = Math.max(1, Math.min(365, Number(($('od-cvespw-days') || {}).value) || 7));
    var score = ($('od-cvespw-score') || {}).value; score = score === '' ? 0 : Math.max(0, Math.min(10, Number(score) || 0));
    var limit = Math.max(1, Math.min(100, Number(($('od-cvespw-limit') || {}).value) || 15));
    ['od-cvespw-feed', 'od-cvespw-search', 'od-cvespw-lookup', 'od-cvespw-noms'].forEach(function (id) { var b = $(id); if (b) b.disabled = true; });
    try {
      if (kind === 'feed') {
        setStatus('Loading latest CVEs from cves.pw…', '');
        var j = await apiGet('/api/feed?days=' + days + '&min_score=' + score + '&limit=' + limit);
        items = (Array.isArray(j.cves) ? j.cves : []).map(function (c) { return nrm(c); });
        setStatus(items.length + ' CVE' + (items.length === 1 ? '' : 's') + ' · last ' + days + ' days · min CVSS ' + score, 'ok');
      } else if (kind === 'search') {
        if (!q) { setStatus('Enter a keyword or CVE ID.', 'warn'); return; }
        setStatus('Searching cves.pw for “' + q + '”…', '');
        var j2 = await apiGet('/api/search?q=' + encodeURIComponent(q) + '&limit=' + limit);
        items = (Array.isArray(j2.cves) ? j2.cves : []).map(function (c) { return nrm(c); });
        setStatus((j2.count != null ? j2.count + ' matches · ' : '') + 'showing ' + items.length, 'ok');
      } else if (kind === 'lookup') {
        if (!q) { setStatus('Enter a CVE ID, e.g. CVE-2021-44228.', 'warn'); return; }
        var m = q.match(/(\d{4})[-_ ]?(\d{4,})/); var id = m ? 'CVE-' + m[1] + '-' + m[2] : q.toUpperCase();
        setStatus('Looking up ' + id + '…', '');
        var j3 = await apiGet('/api/cve/' + encodeURIComponent(id));
        var c = j3.cve || j3;
        items = c && c.id ? [nrm(c)] : [];
        setStatus(items.length ? 'Loaded ' + id + ' with plain-language TL;DR.' : 'No data for ' + id + '.', items.length ? 'ok' : 'warn');
      } else if (kind === 'noms') {
        setStatus('Loading community nominees…', '');
        var j4 = await apiGet('/api/nominated');
        var nom = (Array.isArray(j4.nominees) ? j4.nominees : []).slice(0, 8);
        var enriched = await Promise.all(nom.map(async function (n) {
          try { var d = await apiGet('/api/cve/' + encodeURIComponent(n.id)); var c2 = d.cve || d; var o = nrm(c2, { count: n.count, notes: n.notes || [] }); if (!o.id) o.id = n.id; return o; }
          catch (e) { return nrm({ id: n.id }, { count: n.count, notes: n.notes || [] }); }
        }));
        items = enriched;
        setStatus(items.length + ' community nominees loaded', 'ok');
      }
      render();
    } catch (e) {
      setStatus((e && e.message) || 'cves.pw request failed.', 'err');
    } finally {
      busy = false; ['od-cvespw-feed', 'od-cvespw-search', 'od-cvespw-lookup', 'od-cvespw-noms'].forEach(function (id) { var b = $(id); if (b) b.disabled = false; });
    }
  }
  function init() {
    if (!$('od-cvespw-card')) return;
    if ($('od-cvespw-card').getAttribute('data-wired') === '1') return;
    $('od-cvespw-card').setAttribute('data-wired', '1');
    $('od-cvespw-feed').addEventListener('click', function () { run('feed'); });
    $('od-cvespw-search').addEventListener('click', function () { run('search'); });
    $('od-cvespw-lookup').addEventListener('click', function () { run('lookup'); });
    $('od-cvespw-noms').addEventListener('click', function () { run('noms'); });
    $('od-cvespw-q').addEventListener('keydown', function (e) { if (e.key === 'Enter') run('search'); });
    render();
  }
  window.odCvesPwRun = run;
  window.odCvesPwItems = function () { return items.slice(); };
  window.odCvesPwSendCase = sendCase;
  window.odCvesPwSendGraph = sendGraph;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
