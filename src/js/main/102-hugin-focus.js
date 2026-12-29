/* Hugin Focus: modern workspace shell with a grouped module sidebar,
   a compact command bar, the investigation canvas and a right-hand page
   inspector. Only loaded by the Hugin_Focus.html build. It rearranges the
   existing topbar/tabs/workspace nodes without touching legacy ids, onclick
   handlers, build slots or data contracts. */
(function () {
  'use strict';

  if (!document.body || document.body.getAttribute('data-hugin-focus') === '1') return;
  document.body.setAttribute('data-hugin-focus', '1');
  document.documentElement.classList.add('hugin-focus');
  document.body.classList.add('hugin-focus');

  var TABS = {
    'dashboard-tab': {
      key: 'dashboard',
      group: 'Overview',
      title: 'Dashboard',
      sub: 'Overview of cases, findings and monitoring',
      icon: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
    },
    'generator-tab': {
      key: 'generator',
      group: 'Discover',
      title: 'Dork Generator',
      sub: 'Build precise search queries across engines and presets',
      icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'
    },
    'geo-tab': {
      key: 'geo',
      group: 'Analysis',
      title: 'Geo Location',
      sub: 'Geocode, map and analyze places and routes',
      icon: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
    },
    'bc-net-tab': {
      key: 'network',
      group: 'Analysis',
      title: 'Network',
      sub: 'DNS, IP, domains and infrastructure lookups',
      icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'
    },
    'bc-img-tab': {
      key: 'images',
      group: 'Analysis',
      title: 'Images',
      sub: 'Verify images, metadata and reverse image search',
      icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 3 3-2.5L20 17"/>'
    },
    'bc-id-tab': {
      key: 'identity',
      group: 'Analysis',
      title: 'Identity',
      sub: 'Usernames, emails and public profile discovery',
      icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-3.7 4.5-5.5 8-5.5s6.6 1.8 8 5.5"/>'
    },
    'er-map-tab': {
      key: 'graph',
      group: 'Analysis',
      title: 'Graph',
      sub: 'Map entities and relationships across the investigation',
      icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="11" cy="18" r="2.5"/><path d="M8.2 6.3l7.3 1.3M7.2 8.2l2.8 7.6M16.6 10.1l-4.2 6"/>'
    },
    'case-tab': {
      key: 'cases',
      group: 'Workflow',
      title: 'Cases',
      sub: 'Manage investigations, evidence and collaboration',
      icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12h18"/>'
    },
    'ai-tab': {
      key: 'ai',
      group: 'Workflow',
      title: 'AI Agent',
      sub: 'Plan and run tool-assisted analysis on your terms',
      icon: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15z"/>'
    },
    'api-tab': {
      key: 'api',
      group: 'System',
      title: 'API & Proxy',
      sub: 'Configure providers, keys and local helper services',
      icon: '<path d="M20 5l-5 5M14 4l6 6M4 20l6-6M9 11l-4 1.5L3.5 11 7 7.5 5.5 5.5 7 4l1.5 1.5L10 4l6 6-6 6-3.5-3.5"/>'
    },
    'user-tab': {
      key: 'pins',
      group: 'System',
      title: 'My Pins',
      sub: 'Pinned modules and saved workspace layouts',
      icon: '<path d="M12 17v5M6 3h12l-1.5 5 2.5 4H5l2.5-4L6 3z"/>'
    },
    'tools-tab': {
      key: 'tools',
      group: 'System',
      title: 'Quick Tools',
      sub: 'Local utilities for encoding, hashing and transforms',
      icon: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/><path d="M6 6l3 3M4 9l3-3"/>'
    }
  };
  var TAB_ORDER = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab'];
  var GROUP_START = { 'dashboard-tab': true, 'generator-tab': true, 'geo-tab': true, 'case-tab': true, 'api-tab': true };

  function iconSvg(paths) {
    return '<svg class="fx-nav-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function cleanText(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  var isMacPlatform = /Mac|iPhone|iPad|iPod/i.test((navigator.platform || navigator.userAgent || ''));

  var header = document.querySelector('header.topbar');
  var brandRow = header && header.querySelector('.topbar-brand');
  var tabList = document.getElementById('tab-list');
  var workspace = document.querySelector('main.workspace');
  if (!header || !brandRow || !tabList || !workspace) return;

  /* ---------- App shell: module rail + main column ---------- */
  header.classList.add('fx-topbar');

  var app = document.createElement('div');
  app.id = 'fx-app';
  app.className = 'fx-app';
  document.body.insertBefore(app, document.body.firstChild);

  var mainCol = document.createElement('div');
  mainCol.id = 'fx-main';
  mainCol.className = 'fx-main';

  var sidebar = document.createElement('aside');
  sidebar.id = 'fx-sidebar';
  sidebar.className = 'fx-sidebar';
  sidebar.setAttribute('aria-label', 'Modules');
  var sidebarPanel = document.createElement('div');
  sidebarPanel.className = 'fx-sidebar-panel';
  sidebar.appendChild(sidebarPanel);
  app.appendChild(sidebar);
  app.appendChild(mainCol);
  mainCol.appendChild(header);

  var sideBrand = document.createElement('div');
  sideBrand.className = 'fx-side-brand';
  sidebarPanel.appendChild(sideBrand);

  var brand = document.createElement('div');
  brand.className = 'fx-brand';
  brand.innerHTML =
    '<span class="fx-brand-mark" aria-hidden="true">' +
      '<svg viewBox="0 0 40 40">' +
        '<defs><linearGradient id="fx-brand-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14b8a6"/><stop offset="0.55" stop-color="#0d9488"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs>' +
        '<rect x="1" y="1" width="38" height="38" rx="11" fill="url(#fx-brand-grad)"/>' +
        '<path d="M20 7l3.4 8.6L32 19l-8.6 3.4L20 31l-3.4-8.6L8 19l8.6-3.4z" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<circle cx="20" cy="19" r="2.6" fill="#fff"/>' +
      '</svg>' +
    '</span>' +
    '<span class="fx-brand-copy">' +
      '<span class="fx-brand-name">Hugin <span class="fx-brand-badge">Focus</span></span>' +
      '<span class="fx-brand-tag">Fieldwork workspace</span>' +
    '</span>';
  sideBrand.appendChild(brand);

  var menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.id = 'fx-menu-btn';
  menuBtn.className = 'fx-menu-btn';
  menuBtn.setAttribute('aria-label', 'Open module navigation');
  menuBtn.setAttribute('aria-controls', 'fx-sidebar');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.innerHTML = '<span></span><span></span><span></span>';
  brandRow.insertBefore(menuBtn, brandRow.firstChild);

  var crumb = document.createElement('div');
  crumb.className = 'fx-crumb';
  crumb.innerHTML = '<span class="fx-crumb-root">Workspace</span><span class="fx-crumb-sep" aria-hidden="true">/</span><span class="fx-crumb-current" id="fx-crumb-current">Dashboard</span>';
  brandRow.insertBefore(crumb, menuBtn.nextSibling);

  var controls = brandRow.querySelector('.topbar-controls');
  var headActions = header.querySelector('.od-head-bottom-actions');
  if (headActions) {
    if (controls) brandRow.insertBefore(headActions, controls);
    else brandRow.appendChild(headActions);
  }

  var palBtn = document.getElementById('od-pal-open-btn');
  if (palBtn) {
    palBtn.classList.add('fx-cmd');
    palBtn.removeAttribute('aria-label');
    palBtn.setAttribute('title', 'Search all functions (Ctrl+K)');
    if (!palBtn.querySelector('.fx-cmd-label')) {
      var cmdLabel = document.createElement('span');
      cmdLabel.className = 'fx-cmd-label';
      cmdLabel.id = 'fx-cmd-label';
      cmdLabel.textContent = 'Jump to\u2026';
      var cmdKbd = document.createElement('kbd');
      cmdKbd.className = 'fx-cmd-kbd';
      cmdKbd.id = 'fx-cmd-kbd';
      cmdKbd.textContent = isMacPlatform ? '\u2318 K' : 'Ctrl K';
      palBtn.appendChild(cmdLabel);
      palBtn.appendChild(document.createTextNode(' '));
      palBtn.appendChild(cmdKbd);
    }
    palBtn.setAttribute('aria-labelledby', 'fx-cmd-label fx-cmd-kbd');
  }

  var foldBtn = document.getElementById('od-foldall-btn');
  if (foldBtn && controls) {
    foldBtn.classList.remove('od-foldall-float');
    foldBtn.setAttribute('aria-label', 'Expand or collapse all cards');
    foldBtn.setAttribute('title', 'Expand or collapse all cards');
    controls.appendChild(foldBtn);
  }

  /* ---------- Left module rail ---------- */
  tabList.classList.add('fx-module-nav');
  tabList.setAttribute('aria-orientation', 'vertical');
  var sideLabel = document.createElement('div');
  sideLabel.className = 'fx-side-label';
  sideLabel.innerHTML = '<span>Modules</span><span class="fx-side-label-hint" id="fx-module-count">12 modules</span>';
  sidebarPanel.appendChild(sideLabel);
  sidebarPanel.appendChild(tabList);

  var scrim = document.createElement('div');
  scrim.id = 'fx-scrim';
  scrim.className = 'fx-scrim';
  app.appendChild(scrim);
  function setNavOpen(open) {
    document.body.classList.toggle('fx-nav-open', !!open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  menuBtn.addEventListener('click', function () { setNavOpen(!document.body.classList.contains('fx-nav-open')); });
  scrim.addEventListener('click', function () { setNavOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('fx-nav-open')) setNavOpen(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024 && document.body.classList.contains('fx-nav-open')) setNavOpen(false);
  });

  /* ---------- Module rail items ---------- */
  Array.prototype.forEach.call(tabList.children, function (li) {
    if (!li || li.tagName !== 'LI') return;
    var oc = li.getAttribute('onclick') || '';
    var m = oc.match(/odSwitchTab\('([^']+)'/);
    var sid = m ? m[1] : '';
    var info = TABS[sid] || null;
    li.setAttribute('data-fx-tab', (info && info.key) || sid || 'tab');
    if (GROUP_START[sid]) li.classList.add('fx-group-start');
    if (info) li.setAttribute('data-fx-group', info.group);
    /* Sidebar already shows the label; legacy hover tooltips read as ghost text in Focus. */
    li.removeAttribute('data-tip');
    li.removeAttribute('title');
    li.classList.remove('has-tip');
    var svg = li.querySelector('svg');
    if (!svg && info) {
      var holder = document.createElement('span');
      holder.innerHTML = iconSvg(info.icon);
      svg = holder.firstChild;
      li.insertBefore(svg, li.firstChild);
    }
    if (svg) {
      svg.classList.add('fx-nav-ic');
      svg.setAttribute('aria-hidden', 'true');
      if (!svg.getAttribute('fill')) svg.setAttribute('fill', 'none');
    }
  });

  /* Keep the legacy 100 ms hover-to-switch on the rail; the shared tab
     handler (03-odSnapT.js) fires the synthetic click and we just re-sync
     the Focus chrome afterwards. */
  var lastTabClickAt = 0;
  var lastTabClickTrusted = false;
  tabList.addEventListener('click', function (e) {
    lastTabClickAt = Date.now();
    lastTabClickTrusted = !!(e && e.isTrusted);
    setTimeout(function () { syncFocus(); }, 0);
    if (window.matchMedia && window.matchMedia('(max-width: 1024px)').matches) {
      setTimeout(function () { setNavOpen(false); }, 80);
    }
  }, true);

  /* ---------- Canvas + right-hand page inspector ---------- */
  var shell = document.createElement('div');
  shell.id = 'fx-shell';
  shell.className = 'fx-shell';

  var outline = document.createElement('aside');
  outline.id = 'fx-outline';
  outline.className = 'fx-outline';
  outline.setAttribute('aria-label', 'Workspace outline');
  outline.innerHTML =
    '<div class="fx-outline-panel">' +
      '<div class="fx-outline-head">' +
        '<span class="fx-outline-kicker">On this page</span>' +
        '<h2 class="fx-outline-title" id="fx-outline-title">Dashboard</h2>' +
        '<p class="fx-outline-sub" id="fx-outline-sub">Jump to a section in this workspace</p>' +
      '</div>' +
      '<nav class="fx-outline-nav" id="fx-outline-nav" aria-label="Sections in this workspace"></nav>' +
      '<div class="fx-outline-foot">' +
        '<button type="button" class="fx-outline-top" id="fx-outline-top">Back to top</button>' +
      '</div>' +
    '</div>';

  mainCol.appendChild(shell);
  shell.appendChild(workspace);
  shell.appendChild(outline);

  var masthead = document.createElement('header');
  masthead.id = 'fx-masthead';
  masthead.className = 'fx-masthead';
  masthead.innerHTML =
    '<div class="fx-masthead-eyebrow">' +
      '<span id="fx-masthead-index">01</span>' +
      '<span class="fx-eyebrow-sep" aria-hidden="true">/</span>' +
      '<span id="fx-masthead-group">Overview</span>' +
      '<span class="fx-masthead-tag">Local-first</span>' +
    '</div>' +
    '<h1 class="fx-masthead-title" id="fx-masthead-title">Dashboard</h1>' +
    '<p class="fx-masthead-sub" id="fx-masthead-sub">Overview of cases, findings and monitoring</p>';
  workspace.insertBefore(masthead, workspace.firstChild);

  /* ---------- Sidebar footer: local-first card + status ---------- */
  var statusbar = document.createElement('div');
  statusbar.id = 'fx-statusbar';
  statusbar.className = 'fx-statusbar';
  statusbar.innerHTML =
    '<span class="fx-status-dot" aria-hidden="true"></span>' +
    '<span id="fx-status-module">Dashboard</span>' +
    '<span class="fx-status-sep" aria-hidden="true">/</span>' +
    '<span id="fx-status-group">Overview</span>' +
    '<span class="fx-status-spacer"></span>' +
    '<span class="fx-status-hint">' + (isMacPlatform ? '<kbd>\u2318</kbd> <kbd>K</kbd>' : '<kbd>Ctrl</kbd> <kbd>K</kbd>') + '</span>';
  var sideFoot = document.createElement('div');
  sideFoot.className = 'fx-side-foot';
  sideFoot.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-2.9 8.4-7 10-4.1-1.6-7-5.5-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>' +
    '<div><strong>Local-first</strong><span>Data stays in this browser</span></div>';
  sidebarPanel.appendChild(sideFoot);
  sidebarPanel.appendChild(statusbar);

  /* Footer lives under the main column, not as a sibling of the app shell. */
  var siteFooter = document.querySelector('.site-footer');
  if (siteFooter) mainCol.appendChild(siteFooter);

  /* Keep the sticky outline offset and scroll-spy line in sync with the real
     topbar height (the ribbon wraps on narrow viewports). */
  function measureTopbar() {
    var h = Math.round(header.getBoundingClientRect().height || 0);
    if (h > 0) document.documentElement.style.setProperty('--fx-top-h', h + 'px');
  }
  measureTopbar();
  window.addEventListener('resize', measureTopbar);
  if (window.ResizeObserver) {
    try { new ResizeObserver(measureTopbar).observe(header); } catch (e) { }
  }

  /* ---------- Active tab metadata ---------- */
  function activeTabInfo() {
    var active = document.querySelector('#tab-list > li.active');
    var sid = '';
    if (active) {
      var m = (active.getAttribute('onclick') || '').match(/odSwitchTab\('([^']+)'/);
      if (m) sid = m[1];
    }
    if (!sid) {
      var sec = document.querySelector('main.workspace > .tab-content.active');
      if (sec) sid = sec.id;
    }
    if ((sid === 'dashboard-tab' || sid === 'user-tab')) {
      var dashEl = document.getElementById('dashboard-tab');
      if (dashEl && dashEl.classList.contains('od-show-pins')) sid = 'user-tab';
    }
    var info = TABS[sid] || { key: sid, group: 'Workspace', title: 'Workspace', sub: 'Local-first investigation workbench' };
    return { sid: sid, key: info.key, group: info.group, title: info.title, sub: info.sub };
  }

  function activeSection() {
    return document.querySelector('main.workspace > section.tab-content.active') || document.querySelector('main.workspace > .tab-content.active');
  }

  /* ---------- Contextual outline ---------- */
  var outlineNav = document.getElementById('fx-outline-nav');
  var outlineGroups = [];
  var lastOutlineSig = '';
  var lastSection = null;
  var ignoreScrollUntil = 0;
  var outlineTopBtn = document.getElementById('fx-outline-top');
  if (outlineTopBtn) {
    outlineTopBtn.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, left: 0, behavior: (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth' }); }
      catch (e) { window.scrollTo(0, 0); }
    });
  }

  function isHiddenEl(el) {
    try {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return true;
    } catch (e) { }
    return !el.getClientRects || !el.getClientRects().length;
  }

  function cardTitle(el) {
    if (el.matches('details')) {
      var sum = el.querySelector(':scope > summary');
      if (!sum) return '';
      var h = sum.querySelector('h3');
      if (h && cleanText(h.textContent)) return cleanText(h.textContent);
      var span = sum.querySelector(':scope > span:not([class])');
      if (span && cleanText(span.textContent)) return cleanText(span.textContent).replace(/\s+\d+\s*$/, '');
      var clone = sum.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll('button, svg, .od-blk-ic, .od-sum-count, .od-hub-count, .od-pin-btn'), function (n) { n.remove(); });
      return cleanText(clone.textContent).replace(/\s+\d+\s*$/, '').slice(0, 80);
    }
    var direct = el.querySelector(':scope > h3, :scope > .od-ov-head h3, :scope > .hc-list-head h3, :scope > .card-head h3, :scope > h2');
    if (direct && cleanText(direct.textContent)) return cleanText(direct.textContent);
    var any = el.querySelector('h3, h2, h4');
    return any ? cleanText(any.textContent).slice(0, 80) : '';
  }

  function collectOutline(sec) {
    var items = [];
    if (!sec) return items;
    var nodes = sec.querySelectorAll('details.od-hub, details.card, div.card');
    Array.prototype.forEach.call(nodes, function (el) {
      if (items.length >= 22) return;
      if (el.closest('.od-hub-panel') || el.closest('.od-hub-slot')) return;
      var parentCard = el.parentElement ? el.parentElement.closest('details.card, div.card') : null;
      if (parentCard) return;
      if (isHiddenEl(el)) return;
      var title = cardTitle(el);
      if (!title) return;
      var subs = [];
      if (el.matches('details.od-hub')) {
        Array.prototype.forEach.call(el.querySelectorAll('.od-hub-tab'), function (t) {
          var st = cleanText(t.textContent);
          if (st) subs.push({ el: t, label: st });
        });
      }
      items.push({ el: el, title: title, subs: subs });
    });
    return items;
  }

  function outlineSignature(sec, items) {
    return (sec ? sec.id : '') + '|' + items.map(function (it) {
      return (it.el.id || it.title) + ':' + it.subs.map(function (s) { return s.label; }).join(',');
    }).join('~');
  }

  function openOutlineTarget(el) {
    if (!el) return;
    if (el.tagName === 'DETAILS' && el.classList && el.classList.contains('card')) el.open = true;
    try {
      el.scrollIntoView({ behavior: (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth', block: 'start' });
    } catch (e) { try { el.scrollIntoView(); } catch (e2) { } }
    el.classList.add('fx-target-flash');
    setTimeout(function () { el.classList.remove('fx-target-flash'); }, 1300);
  }

  function buildOutline(sec, info) {
    if (!outlineNav) return;
    var items = collectOutline(sec);
    var outlineSub = document.getElementById('fx-outline-sub');
    outlineGroups = [];
    outlineNav.innerHTML = '';
    if (!items.length) {
      if (outlineSub) outlineSub.textContent = 'No sections found in this workspace';
      var empty = document.createElement('p');
      empty.className = 'fx-outline-empty';
      empty.textContent = 'No sections found in this workspace.';
      outlineNav.appendChild(empty);
      lastOutlineSig = (sec ? sec.id : '') + '|empty';
      return;
    }
    if (outlineSub) outlineSub.textContent = items.length + (items.length === 1 ? ' section' : ' sections') + ' in this workspace';
    items.forEach(function (item, idx) {
      var group = document.createElement('div');
      group.className = 'fx-outline-group';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fx-outline-item';
      btn.setAttribute('data-fx-outline', item.el.id || '');
      var num = document.createElement('span');
      num.className = 'fx-outline-idx';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = pad2(idx + 1);
      var label = document.createElement('span');
      label.className = 'fx-outline-label';
      label.textContent = item.title;
      btn.title = item.title;
      btn.appendChild(num);
      btn.appendChild(label);
      if (item.subs.length) {
        var caret = document.createElement('span');
        caret.className = 'fx-outline-caret';
        caret.setAttribute('aria-hidden', 'true');
        caret.textContent = '\u25b8';
        btn.appendChild(caret);
      }
      btn.addEventListener('click', function () {
        ignoreScrollUntil = Date.now() + 700;
        openOutlineTarget(item.el);
        updateOutlineState();
        setTimeout(updateOutlineState, 760);
      });
      group.appendChild(btn);
      var subBtns = [];
      if (item.subs.length) {
        var subWrap = document.createElement('div');
        subWrap.className = 'fx-outline-subs';
        item.subs.forEach(function (sub) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'fx-outline-sub';
          sb.textContent = sub.label;
          sb.title = sub.label;
          sb.addEventListener('click', function () {
            ignoreScrollUntil = Date.now() + 700;
            if (item.el.tagName === 'DETAILS') item.el.open = true;
            try { sub.el.click(); } catch (e) { }
            openOutlineTarget(item.el);
            setTimeout(updateOutlineState, 30);
            setTimeout(updateOutlineState, 160);
            setTimeout(updateOutlineState, 760);
          });
          subWrap.appendChild(sb);
          subBtns.push({ btn: sb, el: sub.el });
        });
        group.appendChild(subWrap);
      }
      outlineNav.appendChild(group);
      outlineGroups.push({ btn: btn, group: group, target: item.el, subs: subBtns });
    });
    lastOutlineSig = outlineSignature(sec, items);
    updateOutlineState();
  }

  function updateOutlineState() {
    if (!outlineGroups.length) return;
    var topbar = document.querySelector('.topbar');
    var topBottom = topbar ? topbar.getBoundingClientRect().bottom : 110;
    var line = Math.max(topBottom + 70, 150);
    var activeIdx = -1;
    outlineGroups.forEach(function (g, i) {
      var r = g.target.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.top <= line) activeIdx = i;
      g.group.classList.toggle('is-open', g.target.tagName === 'DETAILS' && !!g.target.open);
    });
    if (activeIdx < 0) {
      for (var i = 0; i < outlineGroups.length; i++) {
        var r = outlineGroups[i].target.getBoundingClientRect();
        if (r.width !== 0 || r.height !== 0) { activeIdx = i; break; }
      }
    }
    outlineGroups.forEach(function (g, i) {
      var on = i === activeIdx;
      g.btn.classList.toggle('is-active', on);
      if (on) g.btn.setAttribute('aria-current', 'location');
      else g.btn.removeAttribute('aria-current');
      g.subs.forEach(function (s) {
        var sel = s.el.getAttribute('aria-selected') === 'true';
        s.btn.classList.toggle('is-active', sel);
        s.btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
      });
    });
  }

  var outlineRaf = null;
  function syncTopbarScroll() {
    header.classList.toggle('fx-scrolled', (window.scrollY || 0) > 8);
  }
  syncTopbarScroll();
  window.addEventListener('scroll', function () {
    syncTopbarScroll();
    if (Date.now() < ignoreScrollUntil) return;
    if (outlineRaf) return;
    outlineRaf = requestAnimationFrame(function () {
      outlineRaf = null;
      if (Date.now() < ignoreScrollUntil) return;
      updateOutlineState();
    });
  }, { passive: true });

  /* ---------- Header / masthead sync ---------- */
  var lastTitle = '';

  function updateModuleCount() {
    var el = document.getElementById('fx-module-count');
    if (!el) return;
    var visible = 0;
    Array.prototype.forEach.call(tabList.children, function (li) {
      if (!li || li.tagName !== 'LI') return;
      try {
        if (getComputedStyle(li).display !== 'none' && !li.hidden) visible++;
      } catch (e) { visible++; }
    });
    var label = visible + (visible === 1 ? ' module' : ' modules');
    if (el.textContent !== label) el.textContent = label;
  }

  function syncFocus(forceOutline) {
    var info = activeTabInfo();
    /* Defensive: shared code can re-add legacy tooltips to nav items (ghost text on hover). */
    for (var i = 0; i < tabList.children.length; i++) {
      var li = tabList.children[i];
      if (li && (li.getAttribute('data-tip') || li.classList.contains('has-tip'))) {
        li.removeAttribute('data-tip');
        li.removeAttribute('title');
        li.classList.remove('has-tip');
      }
    }
    var idx = TAB_ORDER.indexOf(info.sid);
    if (idx < 0) idx = TAB_ORDER.map(function (s) { return TABS[s] && TABS[s].key; }).indexOf(info.key);
    var orderNum = pad2((idx < 0 ? 0 : idx) + 1);

    var crumbEl = document.getElementById('fx-crumb-current');
    if (crumbEl && crumbEl.textContent !== info.title) crumbEl.textContent = info.title;
    var mTitle = document.getElementById('fx-masthead-title');
    if (mTitle && mTitle.textContent !== info.title) mTitle.textContent = info.title;
    var mSub = document.getElementById('fx-masthead-sub');
    if (mSub && mSub.textContent !== info.sub) mSub.textContent = info.sub;
    var mGroup = document.getElementById('fx-masthead-group');
    if (mGroup && mGroup.textContent !== info.group) mGroup.textContent = info.group;
    var mIndex = document.getElementById('fx-masthead-index');
    if (mIndex && mIndex.textContent !== orderNum) mIndex.textContent = orderNum;
    var oTitle = document.getElementById('fx-outline-title');
    if (oTitle && oTitle.textContent !== info.title) oTitle.textContent = info.title;
    var sModule = document.getElementById('fx-status-module');
    if (sModule && sModule.textContent !== info.title) sModule.textContent = info.title;
    var sGroup = document.getElementById('fx-status-group');
    if (sGroup && sGroup.textContent !== info.group) sGroup.textContent = info.group;
    updateModuleCount();

    try {
      Array.prototype.forEach.call(tabList.children, function (li) {
        if (!li || li.tagName !== 'LI') return;
        if (li.classList.contains('active')) li.setAttribute('aria-current', 'page');
        else li.removeAttribute('aria-current');
      });
    } catch (e) { }

    if (info.title !== lastTitle) {
      lastTitle = info.title;
      document.title = info.title + ' \u00b7 Hugin Focus';
    }
    if (document.body.getAttribute('data-fx-tab') !== info.key) document.body.setAttribute('data-fx-tab', info.key);

    /* Keep the active module in view when the rail scrolls vertically. */
    try {
      var activeLi = tabList.querySelector(':scope > li.active');
      if (activeLi && tabList.scrollHeight > tabList.clientHeight + 2) {
        var liRect = activeLi.getBoundingClientRect();
        var listRect = tabList.getBoundingClientRect();
        if (liRect.top < listRect.top + 8) tabList.scrollTop += liRect.top - listRect.top - 16;
        else if (liRect.bottom > listRect.bottom - 8) tabList.scrollTop += liRect.bottom - listRect.bottom + 16;
      }
    } catch (e) { }

    var sec = activeSection();
    var items = collectOutline(sec);
    var sig = outlineSignature(sec, items);
    if (forceOutline || sec !== lastSection || sig !== lastOutlineSig) {
      lastSection = sec;
      buildOutline(sec, info);
    } else {
      updateOutlineState();
    }
  }
  window.odFocusSyncHeader = syncFocus;

  /* Wrap tab switch + observe dashboard modes. */
  var origSwitch = window.odSwitchTab;
  if (typeof origSwitch === 'function' && !origSwitch.__fxFocus) {
    var wrappedSwitch = function () {
      var prev = activeSection();
      var r = origSwitch.apply(this, arguments);
      var next = activeSection();
      /* Reset scroll when switching to a different module, except for untrusted
         hover-switch clicks from the sidebar (which would make hover feel jumpy). */
      if (prev !== next) {
        var fromTabList = (Date.now() - lastTabClickAt) < 700;
        var hoverSwitch = fromTabList && !lastTabClickTrusted;
        if (!hoverSwitch) {
          try { window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
        }
      }
      setTimeout(function () { syncFocus(true); }, 0);
      setTimeout(function () { syncFocus(); }, 120);
      return r;
    };
    wrappedSwitch.__fxFocus = true;
    window.odSwitchTab = wrappedSwitch;
  }

  var dashEl = document.getElementById('dashboard-tab');
  if (dashEl && window.MutationObserver) {
    try {
      new MutationObserver(function () { syncFocus(); }).observe(dashEl, { attributes: true, attributeFilter: ['class'] });
    } catch (e) { }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#tab-list, .od-dash-switch, .od-hub-tab, .fx-outline, .od-ui-mode-opt')) {
      setTimeout(function () { syncFocus(); }, 20);
      setTimeout(updateOutlineState, 180);
    }
    if (t.closest('main.workspace details > summary')) {
      setTimeout(updateOutlineState, 40);
      setTimeout(function () { syncFocus(); }, 80);
    }
  }, true);

  ['data-ui-mode'].forEach(function (attr) {
    [document.documentElement, document.body].forEach(function (node) {
      if (!node || !window.MutationObserver) return;
      try {
        new MutationObserver(function () { syncFocus(); }).observe(node, { attributes: true, attributeFilter: [attr] });
      } catch (e) { }
    });
  });

  /* Continuous guard: shared code (odApplyTooltips, language switch, preset render)
     can re-add legacy data-tip tooltips to sidebar nav items, which shows as ghost
     text on hover in Focus. Strip them the moment they reappear. */
  if (window.MutationObserver) {
    try {
      new MutationObserver(function (mutations) {
        var changed = false;
        mutations.forEach(function (m) {
          if (m.type === 'attributes' && (m.attributeName === 'data-tip' || m.attributeName === 'class' || m.attributeName === 'title')) {
            var el = m.target;
            if (el.tagName === 'LI' && (el.getAttribute('data-tip') || el.classList.contains('has-tip') || el.getAttribute('title'))) {
              el.removeAttribute('data-tip');
              el.removeAttribute('title');
              el.classList.remove('has-tip');
              changed = true;
            }
          } else if (m.type === 'childList') {
            m.addedNodes.forEach(function (n) {
              if (n.tagName === 'LI') {
                n.removeAttribute('data-tip');
                n.removeAttribute('title');
                n.classList.remove('has-tip');
                changed = true;
              }
            });
          }
        });
        if (changed) syncFocus();
      }).observe(tabList, { attributes: true, attributeFilter: ['data-tip', 'class', 'title'], childList: true, subtree: true });
    } catch (e) { }
  }

  var filterTimer = null;
  document.addEventListener('input', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('od-tab-filter-input')) {
      clearTimeout(filterTimer);
      filterTimer = setTimeout(function () { syncFocus(true); }, 130);
    }
  });

  /* Team access button is injected after boot; give it the same topbar tooltip
     treatment as its neighbours and keep it as the last topbar control. */
  function ensureTeamAuthTooltip() {
    var btn = document.getElementById('od-teamauth-btn');
    if (!btn) return;
    btn.classList.add('has-tip');
    if (!btn.getAttribute('data-tip')) {
      btn.setAttribute('data-tip', 'Team access and audit \u2013 compartments, approvals, passkeys and signed handover.');
    }
    var ctrl = btn.parentNode;
    if (ctrl && ctrl.lastElementChild !== btn) ctrl.appendChild(btn);
  }
  ensureTeamAuthTooltip();
  var controlsEl = document.querySelector('.topbar-controls') || document.getElementById('topbar-controls');
  if (controlsEl && window.MutationObserver) {
    try {
      new MutationObserver(ensureTeamAuthTooltip).observe(controlsEl, { childList: true, subtree: true });
    } catch (e) { }
  }

  syncFocus(true);
  setTimeout(function () { syncFocus(); }, 120);
  setTimeout(function () { syncFocus(true); }, 700);
  setTimeout(function () { syncFocus(true); }, 2000);
})();
