/* v9.693: UI/UX pass.
   - per-tab tool filter + local expand/collapse
   - first-visit default card, automatic active tab scroll into view
   - dashboard KPI/statistics first; saved searches & setup folded below
   - AI Agent starter prompts + empty chat state
   - My Pins readable label + guided empty states for Cases / Graph
   - generator dropdown menus close cleanly (outside click / Escape / item click)
*/
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function goTab(id) {
    var li = $('#tab-list li[onclick*="' + id + '"]');
    if (li) li.click();
  }

  /* ---------- dropdown menus in the generator ---------- */
  function initMenus() {
    if (document.documentElement.getAttribute('data-od-menus') === '1') return;
    document.documentElement.setAttribute('data-od-menus', '1');
    document.addEventListener('click', function (e) {
      $$('.od-menu[open]').forEach(function (m) {
        if (!m.contains(e.target)) m.removeAttribute('open');
      });
      var item = e.target.closest && e.target.closest('.od-menu-panel button');
      if (item) {
        var menu = item.closest('.od-menu');
        if (menu) setTimeout(function () { menu.removeAttribute('open'); }, 0);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $$('.od-menu[open]').forEach(function (m) { m.removeAttribute('open'); });
    });
  }

  /* ---------- per-tab search / expand / collapse toolbar ---------- */
  function topCards(sec) {
    return $$('details.card', sec).filter(function (c) {
      var p = c.parentElement;
      while (p && p !== sec) {
        if (p.tagName === 'DETAILS' && p.classList.contains('card')) return false;
        p = p.parentElement;
      }
      return true;
    });
  }
  function cardLabel(card) {
    var s = card.querySelector(':scope > summary');
    return ((s ? s.textContent : '') + ' ' + (card.id || '')).replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function hubTabs(hub) {
    return Array.prototype.slice.call(hub.querySelectorAll(':scope > .od-hub-tabs > .od-hub-tab'));
  }
  function panelForTab(tab) {
    var ctl = tab && tab.getAttribute('aria-controls');
    return ctl ? document.getElementById(ctl) : null;
  }
  function panelToolCount(panel) {
    if (!panel) return 0;
    var n = panel.querySelectorAll(':scope > .od-hub-slot > *').length;
    return n || 1;
  }
  function applyFilter(sec) {
    var bar = sec.querySelector(':scope > .od-tab-filter');
    if (!bar) return;
    var input = bar.querySelector('.od-tab-filter-input');
    var q = (input && input.value || '').trim().toLowerCase();
    var cards = topCards(sec);
    var shown = 0, matchedTools = 0, totalTools = 0;
    cards.forEach(function (c) {
      var isHub = c.classList.contains('od-hub');
      var tabs = isHub ? hubTabs(c) : [];
      var hubTotal = 0;
      if (isHub) {
        tabs.forEach(function (t) { t.classList.toggle('od-filter-match', false); hubTotal += panelToolCount(panelForTab(t)); });
        if (!tabs.length) hubTotal = 1;
      }
      totalTools += isHub ? hubTotal : 1;
      if (!q) {
        c.classList.remove('od-filter-hidden');
        shown++;
        matchedTools += isHub ? hubTotal : 1;
        return;
      }
      if (!isHub) {
        var hit = cardLabel(c).indexOf(q) >= 0;
        c.classList.toggle('od-filter-hidden', !hit);
        if (hit) { shown++; matchedTools++; }
        return;
      }
      var titleHit = cardLabel(c).indexOf(q) >= 0;
      var tabHits = tabs.map(function (t) {
        var p = panelForTab(t);
        var hay = ((t.textContent || '') + ' ' + (p ? p.textContent : '')).replace(/\s+/g, ' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
      var anyTab = tabHits.some(Boolean);
      var hubHit = titleHit || anyTab;
      c.classList.toggle('od-filter-hidden', !hubHit);
      if (!hubHit) return;
      shown++;
      c.open = true;
      if (anyTab) {
        tabs.forEach(function (t, i) { t.classList.toggle('od-filter-match', tabHits[i]); if (tabHits[i]) matchedTools += panelToolCount(panelForTab(t)); });
        var firstHit = tabHits.indexOf(true);
        if (firstHit >= 0 && typeof c._odHubSelect === 'function') c._odHubSelect(firstHit, false, false);
      } else {
        matchedTools += hubTotal;
      }
    });
    var count = bar.querySelector('.od-tab-filter-count');
    if (count) count.textContent = q ? (matchedTools + ' of ' + totalTools + ' tools') : (totalTools + ' tools');
    var clear = bar.querySelector('[data-od-filter-act="clear"]');
    if (clear) clear.hidden = !q;
    var note = sec.querySelector(':scope > .od-no-match-note');
    if (note) note.style.display = (q && !shown) ? 'block' : 'none';
  }
  function buildFilter(sec) {
    if (sec.id === 'user-tab') return;
    var cards = topCards(sec);
    if (cards.length < 2) return;
    if (sec.querySelector(':scope > .od-tab-filter')) return;
    var bar = document.createElement('div');
    bar.className = 'od-tab-filter';
    bar.setAttribute('role', 'search');
    bar.innerHTML =
      '<input type="search" class="od-tab-filter-input" placeholder="Filter tools in this tab…" aria-label="Filter tools in this tab" autocomplete="off">' +
      '<span class="od-tab-filter-count" aria-live="polite"></span>' +
      '<span class="od-tab-filter-spacer"></span>' +
      '<button type="button" class="btn btn-secondary btn-sm od-tab-filter-btn" data-od-filter-act="expand">Expand all</button>' +
      '<button type="button" class="btn btn-secondary btn-sm od-tab-filter-btn" data-od-filter-act="collapse">Collapse all</button>' +
      '<button type="button" class="btn btn-secondary btn-sm od-tab-filter-btn" data-od-filter-act="clear" hidden>Clear</button>';
    var anchor = sec.querySelector(':scope > .cy-banner');
    if (sec.id === 'dashboard-tab') {
      var dashCard = $('#dash-kpis', sec);
      dashCard = dashCard && dashCard.closest('.card');
      anchor = dashCard || anchor;
    }
    if (anchor && anchor.nextSibling) sec.insertBefore(bar, anchor.nextSibling);
    else sec.insertBefore(bar, sec.firstChild);
    var note = document.createElement('div');
    note.className = 'od-no-match-note';
    note.textContent = 'No tools match this filter. Try a shorter word or press Clear.';
    sec.insertBefore(note, bar.nextSibling);
    var input = bar.querySelector('.od-tab-filter-input');
    input.addEventListener('input', function () { applyFilter(sec); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { input.value = ''; applyFilter(sec); }
    });
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-od-filter-act]');
      if (!b) return;
      var act = b.getAttribute('data-od-filter-act');
      if (act === 'expand') topCards(sec).forEach(function (d) { if (!d.classList.contains('od-filter-hidden')) d.open = true; });
      else if (act === 'collapse') topCards(sec).forEach(function (d) { d.open = false; });
      else if (act === 'clear') { input.value = ''; applyFilter(sec); input.focus(); }
    });
    applyFilter(sec);
  }
  /* Tool-catalogue tabs only; skip generator/dashboard/case/etc. */
  var OD_FILTER_TABS = { 'tools-tab': 1, 'bc-net-tab': 1, 'bc-img-tab': 1, 'bc-id-tab': 1, 'geo-tab': 1 };
  function initFilters() {
    $$('main.workspace > section.tab-content').forEach(function (sec) {
      if (OD_FILTER_TABS[sec.id]) buildFilter(sec);
    });
  }

  /* ---------- default-open primary tool on first visit ---------- */
  var visited = {};
  function ensurePrimary(sec) {
    /* Default-open first card is handled by odCardStateSync (with remembered state);
       Graph keeps every card collapsed on first visit so the canvas stays above the fold. */
    if (!sec || !sec.id || visited[sec.id]) return;
    visited[sec.id] = true;
  }
  function activeSection() { return $('main.workspace > section.tab-content.active'); }
  function initTabSwitch() {
    var list = $('#tab-list');
    if (list && list.getAttribute('data-od-ux-tabs') !== '1') {
      list.setAttribute('data-od-ux-tabs', '1');
      list.addEventListener('click', function (e) {
        var li = e.target.closest('li');
        if (!li) return;
        setTimeout(function () {
          ensurePrimary(activeSection());
          if (li.scrollIntoView) { try { li.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (err) {} }
        }, 0);
      });
    }
    ensurePrimary(activeSection());
  }

  /* ---------- dashboard: statistics first; saved searches + setup folded below ---------- */
  function enhanceDashboard() {
    var sec = $('#dashboard-tab');
    if (!sec || sec.getAttribute('data-od-dash-ux') === '1') return;
    var stats = $('#dash-kpis', sec);
    stats = stats && stats.closest('.card');
    if (!stats) return;
    var banner = sec.querySelector(':scope > .cy-banner');
    if (banner && stats.previousElementSibling !== banner) {
      sec.insertBefore(stats, banner.nextSibling);
    }
    var gs = $('#od-gs-card', sec);
    var setup = $('#od-case-card', sec);
    if (gs && setup && !$('#od-dash-tools', sec)) {
      var fold = document.createElement('details');
      fold.className = 'card od-dash-tools';
      fold.id = 'od-dash-tools';
      fold.innerHTML = '<summary><span>Saved searches &amp; personal setup</span><span class="od-dash-tools-hint">collapsed</span></summary><div class="od-dash-tools-body"></div>';
      var body = fold.querySelector('.od-dash-tools-body');
      body.appendChild(gs);
      body.appendChild(setup);
      sec.appendChild(fold);
    }
    sec.setAttribute('data-od-dash-ux', '1');
  }

  /* ---------- AI Agent starter prompts + empty chat state ---------- */
  function enhanceAi() {
    var chat = $('#ai-chat');
    var welcome = $('#ai-welcome');
    if (!chat || !welcome) return;
    function sync() {
      var has = false;
      for (var i = 0; i < chat.childNodes.length; i++) {
        var n = chat.childNodes[i];
        if (n.nodeType === 1) { has = true; break; }
      }
      welcome.hidden = has;
    }
    if (welcome.getAttribute('data-od-ai-sync') !== '1') {
      welcome.setAttribute('data-od-ai-sync', '1');
      if (window.MutationObserver) new MutationObserver(sync).observe(chat, { childList: true });
      welcome.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ai-prompt]');
        if (!b) return;
        var input = $('#ai-input');
        if (!input) return;
        input.value = b.getAttribute('data-ai-prompt') || '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
        try { input.setSelectionRange(input.value.length, input.value.length); } catch (err) {}
      });
    }
    sync();
  }

  /* ---------- My Pins: explain the tab and offer next steps ---------- */
  function enhanceUserTab() {
    var p = $('#od-user-empty');
    var card = $('#od-user-card');
    if (!p || !card || card.querySelector('.od-user-empty-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'od-user-empty-wrap';
    p.parentNode.insertBefore(wrap, p);
    wrap.appendChild(p);
    var actions = document.createElement('div');
    actions.className = 'od-empty-actions';
    actions.innerHTML =
      '<button type="button" class="btn btn-primary btn-sm" data-od-go="tools-tab">Browse Quick Tools</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-od-go="generator-tab">Open Dork Generator</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-od-go="dashboard-tab">Open Dashboard</button>';
    wrap.appendChild(actions);
    actions.addEventListener('click', function (e) {
      var b = e.target.closest('[data-od-go]');
      if (b) goTab(b.getAttribute('data-od-go'));
    });
    function syncEmpty() {
      var hidden = p.style.display === 'none';
      wrap.classList.toggle('od-is-empty', hidden);
      actions.style.display = hidden ? 'none' : '';
      p.style.fontSize = '14px';
    }
    if (window.MutationObserver) new MutationObserver(syncEmpty).observe(p, { attributes: true, attributeFilter: ['style'] });
    syncEmpty();
  }

  /* ---------- Cases: hide link bar / archive extras when there are no cases ---------- */
  function addCaseSteps() {
    var w = $('#hc-workspace .hc-welcome');
    if (!w || w.querySelector('.od-case-steps')) return;
    var ol = document.createElement('ol');
    ol.className = 'od-case-steps';
    ol.innerHTML = '<li><b>1</b>Create a case or pick a template</li><li><b>2</b>Log findings, notes &amp; sources</li><li><b>3</b>Export a report or evidence bundle</li>';
    w.appendChild(ol);
  }
  function enhanceCase() {
    var sec = $('#case-tab');
    if (!sec) return;
    var countEl = $('#hc-count');
    var n = countEl ? parseInt(countEl.textContent || '0', 10) : 0;
    if (isNaN(n)) n = 0;
    var empty = n === 0;
    sec.classList.toggle('od-no-case', empty);
    if (empty) addCaseSteps();
    if (sec.getAttribute('data-od-case-ux') !== '1') {
      sec.setAttribute('data-od-case-ux', '1');
      if (window.MutationObserver) {
        if (countEl) new MutationObserver(function () { enhanceCase(); }).observe(countEl, { childList: true, characterData: true, subtree: true });
        var ws = $('#hc-workspace');
        if (ws) new MutationObserver(function () { if (sec.classList.contains('od-no-case')) addCaseSteps(); }).observe(ws, { childList: true });
      }
    }
  }

  /* ---------- Connection graph: guided empty state ---------- */
  function syncGraphEmpty() {
    var g = $('#er-graph');
    if (!g) return;
    var empty = g.querySelector('.er-empty');
    if (!empty || empty.querySelector('.od-empty-actions')) return;
    var actions = document.createElement('div');
    actions.className = 'od-empty-actions center';
    actions.innerHTML =
      '<button type="button" class="btn btn-primary btn-sm" data-er-act="add">Add first entity</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-er-act="extract">Open auto-extract</button>';
    empty.appendChild(actions);
    actions.addEventListener('click', function (e) {
      var b = e.target.closest('[data-er-act]');
      if (!b) return;
      if (b.getAttribute('data-er-act') === 'add') {
        try { if (window.odHubShowCard) window.odHubShowCard('er-add-card'); } catch (err) { }
        var inp = $('#er-node-name');
        if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      } else {
        var card = $('#od-graph-extract-card');
        if (card) {
          try { if (window.odHubShowCard) window.odHubShowCard('od-graph-extract-card'); } catch (err2) { }
          card.open = true;
          card.scrollIntoView({ block: 'center', behavior: 'smooth' });
          var scan = card.querySelector('#od-ge-scan') || card.querySelector('.od-hub-slot button:not(.od-pin-btn)');
          if (scan) { try { scan.click(); } catch (err) {} }
        }
      }
    });
  }
  function enhanceGraph() {
    var g = $('#er-graph');
    if (!g) return;
    syncGraphEmpty();
    if (g.getAttribute('data-od-graph-ux') === '1') return;
    g.setAttribute('data-od-graph-ux', '1');
    if (window.MutationObserver) new MutationObserver(syncGraphEmpty).observe(g, { childList: true, subtree: true });
  }

  /* ---------- API & Proxy: subtabs, key search and inline field status (v9.694) ---------- */
  function enhanceApi() {
    var sec = $('#api-tab'); if (!sec) return;
    var apiProxyEl = sec.querySelector('#api-proxy-url');
    var card = (apiProxyEl && apiProxyEl.closest('.card')) || sec.querySelector(':scope > .card'); if (!card || card.getAttribute('data-od-api-ux') === '1') return;
    var title = card.querySelector(':scope > h3');
    var proxyEl = sec.querySelector('#api-proxy-url'); var proxy = proxyEl && proxyEl.closest('.form-group');
    var keyInput = sec.querySelector('#api-key-github'); var keyGrid = keyInput && keyInput.closest('.grid-2');
    if (!proxy || !keyGrid) return;
    card.setAttribute('data-od-api-ux', '1');
    var custom = card.querySelector('.od-custom-api-box');
    var expBtn = sec.querySelector('#od-keys-exp-btn'); var keysTools = expBtn && expBtn.parentElement;
    var applock = sec.querySelector('#od-applock-cfg'), backup = sec.querySelector('#od-backup-ui');
    var liveSel = sec.querySelector('#api-provider-select'); var liveGrid = liveSel && liveSel.closest('.grid-2');
    var pivot = sec.querySelector('#od-ip-pivot-card'), results = sec.querySelector('#api-results-container');
    var bridgeCard = sec.querySelector('#od-bridge-card');
    keyGrid.classList.add('od-api-keys-grid');

    var keyFields = [];
    function isStored() {
      try {
        return !!((window.odKeysPersistEnabled && window.odKeysPersistEnabled()) ||
          (window.odVaultEnabled && window.odVaultEnabled()));
      } catch (e) { return false; }
    }
    function syncOne(f) {
      var has = !!(f.inp.value || '').trim(), saved = isStored();
      f.st.textContent = has ? (saved ? 'Saved' : 'Set') : 'Not set';
      f.st.classList.toggle('is-set', has);
      f.st.classList.toggle('is-saved', has && saved);
      f.fg.classList.toggle('has-key', has);
    }
    function syncAll() { keyFields.forEach(syncOne); }
    $$('.form-group', keyGrid).forEach(function (fg) {
      var inp = fg.querySelector('input'); if (!inp) return;
      fg.classList.add('od-api-key-field');
      var lab = fg.querySelector('label');
      var st = document.createElement('span'); st.className = 'od-key-state'; st.setAttribute('aria-live', 'polite');
      if (lab) lab.appendChild(st); else fg.appendChild(st);
      var rec = { fg: fg, inp: inp, st: st }; keyFields.push(rec);
      inp.addEventListener('input', function () { syncOne(rec); });
      inp.addEventListener('change', function () { syncOne(rec); });
      syncOne(rec);
    });

    var filterBar = document.createElement('div'); filterBar.className = 'od-keys-filter';
    filterBar.innerHTML = '<input type="search" class="od-api-key-search" placeholder="Search API keys by name or category…" aria-label="Search API keys" autocomplete="off">' +
      '<span class="od-api-key-count" aria-live="polite"></span>';
    var search = filterBar.querySelector('.od-api-key-search'), count = filterBar.querySelector('.od-api-key-count');
    function applyKeyFilter() {
      var q = (search.value || '').trim().toLowerCase(), shown = 0;
      keyFields.forEach(function (f) {
        var txt = ((f.fg.textContent || '') + ' ' + f.inp.id).toLowerCase();
        var hit = !q || txt.indexOf(q) >= 0;
        f.fg.hidden = !hit; if (hit) shown++;
      });
      count.textContent = q ? (shown + ' of ' + keyFields.length + ' keys') : (keyFields.length + ' keys');
    }
    search.addEventListener('input', applyKeyFilter);
    search.addEventListener('keydown', function (e) { if (e.key === 'Escape') { search.value = ''; applyKeyFilter(); } });
    applyKeyFilter();

    var nav = document.createElement('div'); nav.className = 'od-subtabs'; nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'API settings sections');
    var tabs = {}, panels = [], order = [];
    function addTab(id, label, els, onShow) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'od-subtab'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', 'false'); b.tabIndex = -1; b.setAttribute('data-od-api-tab', id); b.textContent = label;
      var p = document.createElement('div');
      p.className = 'od-api-panel'; p.setAttribute('role', 'tabpanel'); p.setAttribute('data-od-api-panel', id); p.hidden = true; p.setAttribute('aria-label', label);
      els.filter(Boolean).forEach(function (x) { p.appendChild(x); });
      nav.appendChild(b); panels.push(p); order.push(id); tabs[id] = { btn: b, panel: p, onShow: onShow };
    }
    function select(id) {
      if (!tabs[id]) id = order[0];
      order.forEach(function (k) {
        var t = tabs[k], on = k === id;
        t.panel.hidden = !on; t.btn.setAttribute('aria-selected', on ? 'true' : 'false'); t.btn.tabIndex = on ? 0 : -1;
        if (on && t.onShow) t.onShow();
      });
    }
    addTab('proxy', 'Proxy & live', [proxy, liveGrid, pivot, results]);
    addTab('custom', 'Custom APIs', [custom]);
    addTab('keys', 'API keys', [filterBar, keyGrid, keysTools], function () { syncAll(); });
    if (bridgeCard) { bridgeCard.classList.remove('card'); addTab('bridge', 'Desktop bridge', [bridgeCard]); }
    addTab('backup', 'Backup & lock', [applock, backup]);
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-od-api-tab]'); if (b) select(b.getAttribute('data-od-api-tab'));
    });
    nav.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var cur = order.indexOf((nav.querySelector('[aria-selected="true"]') || {}).getAttribute ? nav.querySelector('[aria-selected="true"]').getAttribute('data-od-api-tab') : '');
      if (cur < 0) cur = 0;
      var next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
      select(order[next]);
      if (tabs[order[next]]) tabs[order[next]].btn.focus();
      e.preventDefault();
    });
    if (title && title.parentNode === card) card.insertBefore(nav, title.nextSibling); else card.insertBefore(nav, card.firstChild);
    panels.forEach(function (p) { card.appendChild(p); });
    select('proxy');
    var pBtn = sec.querySelector('#od-keys-persist-btn');
    if (pBtn) pBtn.addEventListener('click', function () { setTimeout(syncAll, 180); });
    var impFile = sec.querySelector('#od-keys-imp-file');
    if (impFile) impFile.addEventListener('change', function () { setTimeout(syncAll, 1500); });
    sec.addEventListener('click', function () { setTimeout(syncAll, 80); });
  }

  /* ---------- Connection Graph: hideable tools side panel (v9.694) ---------- */
  function enhanceGraphTools() {
    var tab = $('#er-map-tab'); if (!tab) return;
    var layout = tab.querySelector('.er-layout'), actions = tab.querySelector('.er-toolbar-actions');
    if (!layout || !actions || actions.querySelector('.od-er-tools-toggle')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn btn-secondary btn-sm od-er-tools-toggle';
    btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Hide tools';
    actions.appendChild(btn);
    btn.addEventListener('click', function () {
      var hidden = layout.classList.toggle('er-tools-hidden');
      btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
      btn.textContent = hidden ? 'Show tools' : 'Hide tools';
      try { if (window.huginERRender) window.huginERRender(); } catch (e) {}
    });
  }

  /* ---------- theme: light/dark (v9.695) ---------- */
  function odThemeApply(theme) {
    var light = theme === 'light';
    document.body.classList.toggle('light-theme', light);
    document.documentElement.classList.toggle('light-theme', light);
    try { localStorage.setItem('dork_engine_theme', light ? 'light' : 'dark'); localStorage.setItem('hugin_theme_v2', light ? 'light' : 'dark'); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', light ? '#eef4fb' : '#02070c');
    var btn = document.getElementById('od-theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', light ? 'true' : 'false');
      btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      btn.title = light ? 'Switch to dark theme' : 'Switch to light theme';
    }
  }
  function odThemeToggle() {
    var light = document.body.classList.contains('light-theme') || document.documentElement.classList.contains('light-theme');
    odThemeApply(light ? 'dark' : 'light');
  }
  function initTheme() {
    var saved = 'light';
    try { saved = localStorage.getItem('hugin_theme_v2') || 'light'; } catch (e) {}
    odThemeApply(saved === 'dark' ? 'dark' : 'light');
  }
  window.odThemeApply = odThemeApply;
  window.odThemeToggle = odThemeToggle;

  /* ---------- misc: fold-all button label ---------- */
  function enhanceMisc() {
    var fold = $('#od-foldall-btn');
    if (fold && !fold.getAttribute('aria-label')) fold.setAttribute('aria-label', 'Expand or collapse all cards');
  }

  function boot() {
    try { initTheme(); } catch (e) {}
    try { initMenus(); } catch (e) {}
    try { enhanceDashboard(); } catch (e) {}
    try { initFilters(); } catch (e) {}
    try { initTabSwitch(); } catch (e) {}
    try { enhanceAi(); } catch (e) {}
    try { enhanceUserTab(); } catch (e) {}
    try { enhanceCase(); } catch (e) {}
    try { enhanceGraph(); } catch (e) {}
    try { enhanceApi(); } catch (e) {}
    try { enhanceGraphTools(); } catch (e) {}
    try { enhanceMisc(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () {
    setTimeout(function () {
      try { initTheme(); } catch (e) {}
      try { enhanceDashboard(); } catch (e) {}
      try { initFilters(); } catch (e) {}
      try { enhanceAi(); } catch (e) {}
      try { enhanceUserTab(); } catch (e) {}
      try { enhanceCase(); } catch (e) {}
      try { enhanceGraph(); } catch (e) {}
      try { enhanceApi(); } catch (e) {}
      try { enhanceGraphTools(); } catch (e) {}
      try { enhanceMisc(); } catch (e) {}
    }, 400);
  });
  window.odUiUxRefresh = boot;
})();
