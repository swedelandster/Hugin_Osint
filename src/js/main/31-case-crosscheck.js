/* v9.588: cross-check a dork/text against several cases (include/exclude dropdown). */
(function () {
  'use strict';
  var CASE_KEY = 'hugin_case_management_v1';
  var state = { query: '', selected: {}, open: false };
  var T = {
    btn: 'Check in cases',
    title: 'Cross-check cases',
    placeholder: 'Text or dork to check…',
    all: 'All', none: 'None', invert: 'Invert',
    run: 'Check',
    hint: 'Click a case to include/exclude it. Nothing is changed.',
    included: 'included', excluded: 'excluded',
    noQuery: 'Enter text or a dork first.',
    noCases: 'No cases yet.',
    noHits: 'No matches in the selected cases.',
    hit: 'match',
    inCase: 'in case'
  };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function readCases() { try { var d = JSON.parse(localStorage.getItem(CASE_KEY) || '{}'); return Array.isArray(d.cases) ? d.cases : []; } catch (e) { return []; } }
  function caseTitle(c) { return c.title || c.titleKey || c.id; }
  function textOf(c) {
    var out = [c.title, c.summary, c.owner].filter(Boolean).join('\n');
    (c.findings || []).forEach(function (f) { out += '\n' + [f.title, f.value, f.description, f.source, f.url].filter(Boolean).join(' '); });
    (c.notes || []).forEach(function (n) { out += '\n' + (n.text || ''); });
    (c.links || []).forEach(function (l) { out += '\n' + [l.title, l.url].filter(Boolean).join(' '); });
    return out;
  }
  function termsOf(text) {
    var t = String(text || '').trim();
    var terms = [];
    function add(v) {
      v = String(v || '').trim().replace(/^["']|["']$/g, '');
      if (v.length < 2) return;
      if (/^(?:site|filetype|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|after|before|numrange|imgsize|license|or)$/i.test(v)) return;
      if (terms.indexOf(v) < 0) terms.push(v);
    }
    var m;
    var rx = /\b(?:site|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|filetype):\s*("([^"]+)"|[^\s]+)/gi;
    while ((m = rx.exec(t))) add(m[2] || m[1]);
    var ur = /\bhttps?:\/\/[^\s"'<>]+/gi;
    while ((m = ur.exec(t))) { try { add(new URL(m[0]).hostname.replace(/^www\./i, '')); } catch (e) { add(m[0]); } }
    var em = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
    while ((m = em.exec(t))) add(m[0]);
    t.replace(/\b(?:site|filetype|inurl|intitle|intext|inanchor|allintitle|allinurl|allintext|after|before|numrange|imgsize|license):\S+/gi, ' ')
      .split(/[\s,;|()]+/).forEach(function (w) {
        w = w.replace(/^["']|["']$/g, '');
        if (w.length >= 3 && !/^(?:or|and|not)$/i.test(w)) add(w);
      });
    return terms;
  }
  function matches(text, terms) {
    var low = String(text || '').toLowerCase();
    var hits = [];
    terms.forEach(function (t) { if (low.indexOf(String(t).toLowerCase()) >= 0) hits.push(t); });
    return hits;
  }
  function run() {
    var q = state.query.trim();
    var out = document.getElementById('od-cc-results');
    if (!out) return;
    if (!q) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noQuery) + '</div>'; return; }
    var cases = readCases();
    if (!cases.length) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noCases) + '</div>'; return; }
    var terms = termsOf(q);
    var rows = [];
    cases.forEach(function (c) {
      var id = String(c.id || '');
      if (state.selected[id] === 'ex') return;
      var hits = matches(textOf(c), terms);
      if (hits.length) rows.push({ id: id, title: caseTitle(c), hits: hits });
    });
    if (!rows.length) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.noHits) + '</div>'; return; }
    out.innerHTML = rows.map(function (r) {
      return '<button type="button" class="od-cc-hit" data-cc-open="' + esc(r.id) + '"><strong>' + esc(r.title) + '</strong><span>' +
        esc(r.hits.slice(0, 5).join(' · ')) + (r.hits.length > 5 ? ' +' + (r.hits.length - 5) : '') + '</span></button>';
    }).join('');
    out.querySelectorAll('[data-cc-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cc-open');
        if (window.huginCaseSetActive) window.huginCaseSetActive(id);
        if (typeof odSwitchTab === 'function') odSwitchTab('case-tab', document.querySelector('.main-tabs li[data-case-tab]'));
      });
    });
  }
  function renderList() {
    var box = document.getElementById('od-cc-cases');
    if (!box) return;
    var cases = readCases();
    cases.forEach(function (c) { var id = String(c.id || ''); if (!state.selected[id]) state.selected[id] = 'in'; });
    box.innerHTML = cases.length ? cases.map(function (c) {
      var id = String(c.id || '');
      var st = state.selected[id] === 'ex' ? 'ex' : 'in';
      return '<button type="button" class="od-cc-case ' + st + '" data-cc-id="' + esc(id) + '" aria-pressed="' + (st === 'in') + '"><span class="od-cc-mark">' + (st === 'in' ? '✓' : '–') + '</span><span>' + esc(caseTitle(c)) + '</span></button>';
    }).join('') : '<div class="od-cc-empty">' + esc(T.noCases) + '</div>';
    box.querySelectorAll('[data-cc-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-cc-id');
        state.selected[id] = state.selected[id] === 'ex' ? 'in' : 'ex';
        renderList(); run();
      });
    });
    renderSummary();
  }
  function renderSummary() {
    var el = document.getElementById('od-cc-summary');
    if (!el) return;
    var inc = 0, exc = 0;
    Object.keys(state.selected).forEach(function (k) { if (state.selected[k] === 'in') inc++; else if (state.selected[k] === 'ex') exc++; });
    el.textContent = inc + ' ' + T.included + (exc ? ' · ' + exc + ' ' + T.excluded : '');
  }
  function setAll(mode) {
    var cases = readCases();
    cases.forEach(function (c) {
      var id = String(c.id || '');
      if (mode === 'all') state.selected[id] = 'in';
      else if (mode === 'none') state.selected[id] = 'ex';
      else state.selected[id] = state.selected[id] === 'ex' ? 'in' : 'ex';
    });
    renderList(); run();
  }
  function open(query) {
    var panel = document.getElementById('od-cc-panel');
    if (!panel) return;
    if (query != null) { state.query = String(query); var inp = document.getElementById('od-cc-query'); if (inp) inp.value = state.query; }
    panel.hidden = false; state.open = true;
    /* v9.601: ignore the click that opened the panel from an external button */
    state.guardUntil = Date.now() + 350;
    renderList();
    var inp = document.getElementById('od-cc-query');
    if (inp && !state.query) inp.focus();
    run();
  }
  function close() { var panel = document.getElementById('od-cc-panel'); if (panel) panel.hidden = true; state.open = false; }
  window.odCaseCrossCheck = function (query) {
    if (query == null) {
      var q = document.getElementById('dork-quick');
      if (!q || !q.value.trim()) q = document.getElementById('dork-output');
      query = q ? q.value || q.textContent || '' : '';
    }
    open(query);
  };
  function init() {
    var panel = document.getElementById('od-cc-panel');
    if (!panel) return;
    var inp = document.getElementById('od-cc-query');
    if (inp) inp.addEventListener('input', function () { state.query = inp.value; run(); });
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    panel.querySelectorAll('[data-cc-all]').forEach(function (b) { b.addEventListener('click', function () { setAll(b.getAttribute('data-cc-all')); }); });
    var runBtn = document.getElementById('od-cc-run'); if (runBtn) runBtn.addEventListener('click', run);
    var closeBtn = document.getElementById('od-cc-close'); if (closeBtn) closeBtn.addEventListener('click', close);
    document.addEventListener('click', function (e) {
      if (!state.open) return;
      if (Date.now() < (state.guardUntil || 0)) return;
      if (!e.target.isConnected) return; /* clicked control re-rendered itself */
      if (panel.contains(e.target) || (e.target.closest && e.target.closest('[onclick*="odCaseCrossCheck"], .od-case-cross-btn'))) return;
      close();
    });
    renderList(); run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
