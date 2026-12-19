/* v9.714: custom source packs – import/export user registry and court sources with health metadata. */
(function () {
  'use strict';
  var KEY = 'hugin_source_packs_v1';
  var STATES = { ok: 1, error: 1, unverified: 1 };
  function $(id) { return document.getElementById(id); }
  function nowIso() { return new Date().toISOString(); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hostOf(url) {
    try {
      var u = new URL(String(url || '').trim());
      if (!/^https?:$/.test(u.protocol)) return '';
      return u.hostname.replace(/^www\./i, '');
    } catch (e) { return ''; }
  }
  function defaultHealth() {
    return { state: 'unverified', checkedAt: null, lastOkAt: null, httpStatus: 0, error: '' };
  }
  function normHealth(h) {
    var base = defaultHealth();
    if (!h || typeof h !== 'object') return base;
    base.state = STATES[h.state] ? h.state : 'unverified';
    base.checkedAt = h.checkedAt ? String(h.checkedAt).slice(0, 32) : null;
    base.lastOkAt = h.lastOkAt ? String(h.lastOkAt).slice(0, 32) : null;
    base.httpStatus = Math.max(0, Number(h.httpStatus) || 0);
    base.error = String(h.error || '').slice(0, 200);
    return base;
  }
  function normSource(s) {
    if (!s || !s.url) return null;
    var url = String(s.url).trim(), host = hostOf(url);
    if (!host) return null;
    var label = String(s.label || s.name || host).trim().slice(0, 120) || host;
    return {
      id: String(s.id || ('s' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))).replace(/[^a-zA-Z0-9_-]/g, ''),
      label: label,
      url: url,
      host: host,
      addedAt: s.addedAt ? String(s.addedAt).slice(0, 32) : nowIso(),
      health: normHealth(s.health)
    };
  }
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      return (Array.isArray(raw) ? raw : []).map(normSource).filter(Boolean);
    } catch (e) { return []; }
  }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 100))); } catch (e) {} }
  function status(msg, bad) {
    var el = $('od-source-pack-status');
    if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; }
  }
  function select() { return $('dork-preset-category'); }
  function targetGroup() {
    var sel = select(); if (!sel) return null;
    var g = sel.querySelector('optgroup[data-group-key="grp-custom"]');
    if (!g) {
      g = document.createElement('optgroup');
      g.setAttribute('label', 'Custom sources');
      g.setAttribute('data-group-key', 'grp-custom');
      sel.appendChild(g);
    }
    return g;
  }
  function countRefresh() {
    try {
      if (typeof odPresetCountUpdate === 'function') odPresetCountUpdate();
      else if (typeof window.odPresetCountUpdate === 'function') window.odPresetCountUpdate();
    } catch (e) {}
    try { if (typeof window.odPresetFinderRefresh === 'function') window.odPresetFinderRefresh(); } catch (e) {}
  }
  function badPresetGroupCleanup() {
    var sel = select(); if (!sel) return;
    var g = sel.querySelector('optgroup[data-group-key="grp-custom"]');
    if (g && !g.children.length) g.remove();
  }
  function healthSummary(list) {
    var ok = 0, error = 0, unverified = 0;
    (list || []).forEach(function (s) {
      var st = normHealth(s && s.health).state;
      if (st === 'ok') ok++; else if (st === 'error') error++; else unverified++;
    });
    var total = ok + error + unverified;
    return {
      generatedAt: nowIso(), total: total, ok: ok, error: error, unverified: unverified,
      state: total && ok === total ? 'ok' : (error ? 'error' : 'unverified')
    };
  }
  function healthLabel(state) { return state === 'ok' ? 'OK' : (state === 'error' ? 'Error' : 'Unverified'); }
  function clearFields() {
    ['dork-filetype','dork-inurl','dork-intitle','dork-intext','dork-keywords','dork-inanchor','dork-numrange','dork-after','dork-before','dork-allintitle','dork-allinurl','dork-allintext','dork-exclude-intitle','dork-exclude-intext','dork-exclude-filetype','dork-exclude-words','dork-imgsize','dork-or','dork-site'].forEach(function (id) {
      var el = $(id); if (el) el.value = '';
    });
    var lic = $('dork-license'); if (lic) lic.selectedIndex = 0;
    var sub = $('dork-subdomains'); if (sub) sub.checked = false;
  }
  function render(list) {
    var sel = select();
    badPresetGroupCleanup();
    var srcs = (list || load()).map(normSource).filter(Boolean);
    if (sel && srcs.length) {
      var g = targetGroup();
      if (g) {
        Array.prototype.slice.call(sel.querySelectorAll('option[data-od-source]')).forEach(function (o) { o.remove(); });
        srcs.forEach(function (s) {
          if (!s || !s.id || !s.url) return;
          var o = document.createElement('option');
          o.value = 'src_' + s.id;
          o.setAttribute('data-od-source', '1');
          o.setAttribute('data-source-url', s.url);
          o.setAttribute('data-health', s.health.state);
          o.title = 'Health: ' + healthLabel(s.health.state) + (s.health.checkedAt ? ' (' + s.health.checkedAt.slice(0, 19).replace('T', ' ') + ')' : '');
          o.textContent = s.label || hostOf(s.url);
          g.appendChild(o);
        });
      }
    }
    countRefresh();
    var host = $('od-src-list');
    if (host) {
      host.innerHTML = srcs.length ? srcs.map(function (s) {
        var st = s.health.state, checked = s.health.checkedAt ? ' title="Checked ' + esc(s.health.checkedAt.slice(0, 19).replace('T', ' ')) + '"' : '';
        return '<span class="od-src-item" data-src-id="' + esc(s.id) + '"><b>' + esc(s.label || hostOf(s.url)) + '</b><span class="od-src-host">' + esc(hostOf(s.url) || s.url) + '</span>' +
          '<span class="od-src-health od-src-health-' + esc(st) + '"' + checked + '>' + esc(healthLabel(st)) + '</span>' +
          '<button type="button" data-src-remove="' + esc(s.id) + '" aria-label="Remove source">✕</button></span>';
      }).join('') : '<span style="font-size:11px;color:var(--text-muted)">No custom sources yet.</span>';
      host.querySelectorAll('[data-src-remove]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-src-remove');
          save(load().filter(function (s) { return s.id !== id; }));
          render(); status('Source removed');
        });
      });
    }
  }
  function addSource(label, url) {
    label = String(label || '').trim().slice(0, 120); url = String(url || '').trim();
    if (!/^https?:\/\//i.test(url)) { status('Enter a full http(s) URL.', true); return null; }
    var host = hostOf(url); if (!host) { status('Invalid URL host.', true); return null; }
    if (!label) label = host;
    var list = load();
    if (list.some(function (s) { return s.url === url; })) { status('Source already exists.'); return null; }
    var src = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), label: label, url: url, host: host, addedAt: nowIso(), health: defaultHealth() };
    list.unshift(src); save(list); render(list); status('Source added: ' + label + ' (health unverified)'); return src;
  }
  function proxy(url) {
    try {
      var p = ($('api-proxy-url') || {}).value || '';
      return p ? p + encodeURIComponent(url) : url;
    } catch (e) { return url; }
  }
  async function checkSource(id) {
    var list = load(), src = list.find(function (s) { return s.id === id; });
    if (!src) return null;
    var started = Date.now();
    try {
      var r = await fetch(proxy(src.url), { method: 'GET', cache: 'no-store' });
      src.health.httpStatus = Number(r && r.status) || 0;
      src.health.checkedAt = nowIso();
      src.health.error = r && r.ok ? '' : ('HTTP ' + src.health.httpStatus);
      src.health.state = r && r.ok ? 'ok' : 'error';
      if (r && r.ok) src.health.lastOkAt = src.health.checkedAt;
      try { if (r && r.body && r.body.cancel) r.body.cancel(); } catch (e) {}
      src.health.elapsedMs = Math.max(0, Date.now() - started);
    } catch (e) {
      src.health.checkedAt = nowIso();
      src.health.state = 'error';
      src.health.error = String(e && e.message || 'Network error').slice(0, 200);
      src.health.elapsedMs = Math.max(0, Date.now() - started);
    }
    save(list); render(list);
    return src;
  }
  async function checkAll() {
    var list = load(), ok = 0, bad = 0;
    if (!list.length) { status('No custom sources to check.'); return healthSummary(list); }
    status('Checking ' + list.length + ' source' + (list.length === 1 ? '' : 's') + '…');
    for (var i = 0; i < list.length; i++) {
      var res = await checkSource(list[i].id);
      if (res && res.health.state === 'ok') ok++; else bad++;
    }
    var sum = healthSummary(load());
    status('Health check complete: ' + ok + ' OK, ' + bad + ' failed.');
    return sum;
  }
  function exportPack() {
    var sources = load().map(function (s) { return { id: s.id, label: s.label, url: s.url, host: s.host, addedAt: s.addedAt, health: normHealth(s.health) }; });
    var pack = { type: 'hugin-source-pack', version: 1, exportedAt: nowIso(), health: healthSummary(sources), sources: sources };
    try {
      var blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'hugin-source-pack.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 1500);
      status('Source pack exported (' + pack.sources.length + ') with health metadata');
    } catch (e) { status('Export failed', true); }
    return pack;
  }
  function importData(obj) {
    var srcs = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.sources) ? obj.sources : null);
    if (!srcs) { status('Not a valid source pack.', true); return 0; }
    var list = load(), seen = {}; list.forEach(function (s) { seen[s.url] = 1; });
    var added = 0;
    srcs.forEach(function (s) {
      if (!s) return;
      var url = String(s.url || '').trim(), host = hostOf(url); if (!host || seen[url]) return;
      var label = String(s.label || s.name || host).trim().slice(0, 120) || host;
      var h = normHealth(s.health);
      if (!h.checkedAt) h = defaultHealth();
      list.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), label: label, url: url, host: host, addedAt: nowIso(), health: h });
      seen[url] = 1; added++;
    });
    save(list); render(list);
    var sum = healthSummary(load());
    status(added ? 'Imported ' + added + ' source' + (added === 1 ? '' : 's') + ' · health: ' + sum.ok + ' OK, ' + sum.error + ' error, ' + sum.unverified + ' unverified' : 'No new sources added');
    return added;
  }
  window.odSourcePackAdd = addSource;
  window.odSourcePackCheck = checkSource;
  window.odSourcePackCheckAll = checkAll;
  window.odSourcePackExport = exportPack;
  window.odSourcePackImportData = importData;
  window.odSourcePackHealthSummary = function () { return healthSummary(load()); };
  window.odSourcePackList = load;
  window.odSourcePackRender = render;
  window.odSourcePackImportFile = function (input) {
    var f = input && input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try { importData(JSON.parse(String(r.result || ''))); }
      catch (e) { status('Not a valid source pack file.', true); }
      input.value = '';
    };
    r.readAsText(f);
  };
  function ui() {
    var sel = select(); if (!sel) return;
    var card = sel.closest('details.card'); if (!card) return;
    if ($('od-source-pack-row')) { render(); return; }
    var row = document.createElement('div'); row.id = 'od-source-pack-row'; row.className = 'od-source-pack-row';
    row.innerHTML = '<strong style="font-size:12px;">Custom source packs</strong>' +
      '<label class="od-sr-only" for="od-src-label">Source label</label><input id="od-src-label" type="text" placeholder="Source name (e.g. My registry)" aria-label="Source label">' +
      '<label class="od-sr-only" for="od-src-url">Source URL</label><input id="od-src-url" type="url" placeholder="https://example.gov/registry" aria-label="Source URL">' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-src-add">Add source</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-src-check">Check health</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-src-export">Export source pack</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-src-import-btn">Import source pack</button>' +
      '<input type="file" id="od-src-file" accept=".json,application/json" hidden>' +
      '<span id="od-source-pack-status" class="small-muted" role="status"></span>' +
      '<div id="od-src-list" class="od-src-list"></div>';
    var form = card.querySelector('.form-group') || card;
    form.appendChild(row);
    $('od-src-add').addEventListener('click', function () { var s = addSource($('od-src-label').value, $('od-src-url').value); if (s) { $('od-src-label').value = ''; $('od-src-url').value = ''; } });
    $('od-src-check').addEventListener('click', function () { checkAll(); });
    $('od-src-export').addEventListener('click', exportPack);
    $('od-src-import-btn').addEventListener('click', function () { $('od-src-file').click(); });
    $('od-src-file').addEventListener('change', function () { window.odSourcePackImportFile(this); });
    render();
  }
  function wrapSelect() {
    if (window.__odSourceWrap) return; window.__odSourceWrap = true;
    var orig = window.handleCategoryPreset;
    if (typeof orig !== 'function') return;
    window.handleCategoryPreset = function (sel) {
      var val = sel && sel.value;
      if (val && val.indexOf('src_') === 0) {
        var id = val.slice(4), src = load().find(function (s) { return s.id === id; });
        if (!src) return;
        var add = $('preset-additive');
        if (!(add && add.checked)) clearFields();
        var site = $('dork-site'); if (site) site.value = src.host || hostOf(src.url);
        try { if (typeof updateDork === 'function') updateDork(); } catch (e) {}
        try { if (typeof window.odPresetMetaUpdate === 'function') window.odPresetMetaUpdate(); } catch (e) {}
        try { if (typeof window.odPresetResetStateSync === 'function') window.odPresetResetStateSync(); } catch (e) {}
        return;
      }
      return orig.apply(this, arguments);
    };
  }
  function boot() {
    wrapSelect();
    ui();
    badPresetGroupCleanup();
    countRefresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 420); });
  else setTimeout(boot, 420);
})();
