/* Hugin Studio: modern workspace shell.
   This layer is only loaded in the Studio build. It rearranges the existing
   topbar/tabs into a sidebar + command topbar while keeping every original
   element id, onclick handler, build slot and data contract intact. */
(function () {
  'use strict';

  if (!document.body || document.body.getAttribute('data-hugin-studio') === '1') return;
  document.body.setAttribute('data-hugin-studio', '1');
  document.documentElement.classList.add('hugin-studio');
  document.body.classList.add('hugin-studio');

  var TABS = {
    'dashboard-tab': {
      key: 'dashboard',
      title: 'Dashboard',
      sub: 'Overview of cases, findings and monitoring',
      icon: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
    },
    'generator-tab': {
      key: 'generator',
      title: 'Dork Generator',
      sub: 'Build precise search queries across engines and presets',
      icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'
    },
    'geo-tab': {
      key: 'geo',
      title: 'Geo Location',
      sub: 'Geocode, map and analyze places and routes',
      icon: '<path d="M12 21s7-5.3 7-11a7 7 0 1 0-14 0c0 5.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'
    },
    'bc-net-tab': {
      key: 'network',
      title: 'Network',
      sub: 'DNS, IP, domains and infrastructure lookups',
      icon: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>'
    },
    'bc-img-tab': {
      key: 'images',
      title: 'Images',
      sub: 'Verify images, metadata and reverse image search',
      icon: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4 3.5 3 3-2.5L20 17"/>'
    },
    'bc-id-tab': {
      key: 'identity',
      title: 'Identity',
      sub: 'Usernames, emails and public profile discovery',
      icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.4-3.7 4.5-5.5 8-5.5s6.6 1.8 8 5.5"/>'
    },
    'er-map-tab': {
      key: 'graph',
      title: 'Graph',
      sub: 'Map entities and relationships across the investigation',
      icon: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="11" cy="18" r="2.5"/><path d="M8.2 6.3l7.3 1.3M7.2 8.2l2.8 7.6M16.6 10.1l-4.2 6"/>'
    },
    'case-tab': {
      key: 'cases',
      title: 'Cases',
      sub: 'Manage investigations, evidence and collaboration',
      icon: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12h18"/>'
    },
    'ai-tab': {
      key: 'ai',
      title: 'AI Agent',
      sub: 'Plan and run tool-assisted analysis on your terms',
      icon: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9L18 15z"/>'
    },
    'api-tab': {
      key: 'api',
      title: 'API & Proxy',
      sub: 'Configure providers, keys and local helper services',
      icon: '<path d="M20 5l-5 5M14 4l6 6M4 20l6-6M9 11l-4 1.5L3.5 11 7 7.5 5.5 5.5 7 4l1.5 1.5L10 4l6 6-6 6-3.5-3.5"/>'
    },
    'user-tab': {
      key: 'pins',
      title: 'My Pins',
      sub: 'Pinned modules and saved workspace layouts',
      icon: '<path d="M12 17v5M6 3h12l-1.5 5 2.5 4H5l2.5-4L6 3z"/>'
    },
    'tools-tab': {
      key: 'tools',
      title: 'Quick Tools',
      sub: 'Local utilities for encoding, hashing and transforms',
      icon: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7z"/><path d="M6 6l3 3M4 9l3-3"/>'
    }
  };

  var GROUP_START = { 'dashboard-tab': true, 'generator-tab': true, 'geo-tab': true, 'case-tab': true, 'api-tab': true };
  var GROUP_LABEL = { 'dashboard-tab': 'Overview', 'generator-tab': 'Discover', 'geo-tab': 'Analysis', 'case-tab': 'Workflow', 'api-tab': 'System' };

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function iconSvg(paths) {
    return '<svg class="st-nav-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + paths + '</svg>';
  }

  var header = document.querySelector('header.topbar');
  var brandRow = header && header.querySelector('.topbar-brand');
  var tabList = document.getElementById('tab-list');
  if (!header || !brandRow || !tabList) return;

  /* ---------- Sidebar ---------- */
  var sidebar = document.createElement('aside');
  sidebar.id = 'st-sidebar';
  sidebar.className = 'st-sidebar';
  sidebar.setAttribute('aria-label', 'Primary navigation');
  sidebar.innerHTML =
    '<div class="st-brand">' +
      '<span class="st-brand-mark" aria-hidden="true">' +
        '<svg viewBox="0 0 40 40" role="img">' +
          '<defs><linearGradient id="st-brand-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>' +
          '<rect x="1" y="1" width="38" height="38" rx="12" fill="url(#st-brand-grad)"/>' +
          '<path d="M12.5 11.5v17M27.5 11.5v17M12.5 20h15" fill="none" stroke="#fff" stroke-width="2.7" stroke-linecap="round"/>' +
          '<circle cx="27.5" cy="11.5" r="2.7" fill="#fff"/>' +
        '</svg>' +
      '</span>' +
      '<div class="st-brand-copy">' +
        '<span class="st-brand-name">Hugin<span class="st-brand-badge">Studio</span></span>' +
        '<span class="st-brand-tag">Investigation workspace</span>' +
      '</div>' +
      '<button type="button" class="st-side-close" id="st-side-close" aria-label="Close navigation">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '</button>' +
    '</div>' +
    '<div class="st-nav-wrap" id="st-nav-wrap"></div>' +
    '<div class="st-side-foot">' +
      '<div class="st-local-card">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-2.9 8.4-7 10-4.1-1.6-7-5.5-7-10V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>' +
        '<div><strong>Local-first</strong><span>Data stays in this browser</span></div>' +
      '</div>' +
    '</div>';

  var logoSlot = document.getElementById('topbar-logo-slot');
  if (logoSlot) sidebar.querySelector('.st-brand').appendChild(logoSlot);

  var navWrap = sidebar.querySelector('#st-nav-wrap');
  navWrap.appendChild(tabList);
  tabList.classList.add('st-nav');

  var headActions = header.querySelector('.od-head-bottom-actions');
  if (headActions) sidebar.querySelector('.st-side-foot').appendChild(headActions);

  document.body.insertBefore(sidebar, document.body.firstChild);

  /* Tab icons + metadata hooks used by the Studio CSS */
  Array.prototype.forEach.call(tabList.children, function (li) {
    if (!li || li.tagName !== 'LI') return;
    var oc = li.getAttribute('onclick') || '';
    var m = oc.match(/odSwitchTab\('([^']+)'/);
    var sid = m ? m[1] : '';
    var info = TABS[sid] || null;
    li.setAttribute('data-st-tab', (info && info.key) || sid || 'tab');
    if (GROUP_START[sid]) li.classList.add('st-group-start');
    if (GROUP_LABEL[sid]) li.setAttribute('data-st-group', GROUP_LABEL[sid]);
    var svg = li.querySelector('svg');
    if (!svg && info) {
      var holder = document.createElement('span');
      holder.innerHTML = iconSvg(info.icon);
      svg = holder.firstChild;
      li.insertBefore(svg, li.firstChild);
    }
    if (svg) {
      svg.classList.add('st-nav-ic');
      svg.setAttribute('aria-hidden', 'true');
      if (!svg.getAttribute('fill')) svg.setAttribute('fill', 'none');
    }
  });

  /* ---------- Topbar ---------- */
  var fsTitle = document.getElementById('od-fs-title');
  if (fsTitle) fsTitle.setAttribute('aria-hidden', 'true');

  var menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.id = 'st-menu-btn';
  menuBtn.className = 'st-menu-btn';
  menuBtn.setAttribute('aria-label', 'Open navigation');
  menuBtn.setAttribute('aria-controls', 'st-sidebar');
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

  var pageHead = document.createElement('div');
  pageHead.className = 'st-page-head';
  pageHead.innerHTML = '<h1 class="st-page-title" id="st-page-title">Dashboard</h1><p class="st-page-sub" id="st-page-sub">Overview of cases, findings and monitoring</p>';

  brandRow.insertBefore(pageHead, brandRow.firstChild);
  brandRow.insertBefore(menuBtn, brandRow.firstChild);

  var controls = brandRow.querySelector('.topbar-controls');
  var palBtn = document.getElementById('od-pal-open-btn');
  if (palBtn) {
    palBtn.classList.add('st-cmd');
    palBtn.setAttribute('aria-label', 'Search commands Ctrl K');
    var palSvg = palBtn.querySelector('svg');
    var label = document.createElement('span');
    label.className = 'st-cmd-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = 'Search commands';
    var kbd = document.createElement('kbd');
    kbd.className = 'st-cmd-kbd';
    kbd.setAttribute('aria-hidden', 'true');
    kbd.textContent = 'Ctrl K';
    if (palSvg) {
      palBtn.insertBefore(label, palSvg.nextSibling);
      palBtn.insertBefore(document.createTextNode(' '), label.nextSibling);
      palBtn.insertBefore(kbd, label.nextSibling.nextSibling);
    } else {
      palBtn.appendChild(label);
      palBtn.appendChild(kbd);
    }
    if (controls) controls.insertBefore(palBtn, controls.firstChild);
  }

  var foldBtn = document.getElementById('od-foldall-btn');
  if (foldBtn && controls) {
    foldBtn.classList.remove('od-foldall-float');
    controls.appendChild(foldBtn);
  }

  /* ---------- Mobile scrim ---------- */
  var scrim = document.createElement('div');
  scrim.id = 'st-scrim';
  scrim.className = 'st-scrim';
  scrim.setAttribute('aria-hidden', 'true');
  document.body.appendChild(scrim);

  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 1024px)') : null;
  function isMobile() { return mqMobile ? mqMobile.matches : window.innerWidth <= 1024; }
  function setDrawer(open) {
    var on = !!open && isMobile();
    document.body.classList.toggle('st-nav-open', on);
    menuBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', on ? 'Close navigation' : 'Open navigation');
    scrim.classList.toggle('on', on);
    try { sidebar.inert = !!isMobile() && !on; } catch (e) { }
  }
  function syncDrawerMode() {
    if (!isMobile()) {
      document.body.classList.remove('st-nav-open');
      scrim.classList.remove('on');
      menuBtn.setAttribute('aria-expanded', 'false');
      try { sidebar.inert = false; } catch (e) { }
    } else {
      var open = document.body.classList.contains('st-nav-open');
      try { sidebar.inert = !open; } catch (e) { }
    }
  }
  menuBtn.addEventListener('click', function () { setDrawer(!document.body.classList.contains('st-nav-open')); });
  scrim.addEventListener('click', function () { setDrawer(false); });
  var closeBtn = sidebar.querySelector('#st-side-close');
  if (closeBtn) closeBtn.addEventListener('click', function () { setDrawer(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('st-nav-open')) setDrawer(false);
  });
  if (mqMobile) {
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', syncDrawerMode);
    else if (mqMobile.addListener) mqMobile.addListener(syncDrawerMode);
  }
  syncDrawerMode();

  /* ---------- Neutralize legacy hover-to-switch tabs (sidebar navigation should not jump on hover) ---------- */
  Array.prototype.forEach.call(tabList.children, function (li) {
    if (!li || li.tagName !== 'LI') return;
    li.addEventListener('mouseenter', function () {
      li.__stHoverArmed = Date.now() + 240;
    });
    li.addEventListener('mouseleave', function () {
      li.__stHoverArmed = 0;
    });
  });
  tabList.addEventListener('click', function (e) {
    var li = e.target && e.target.closest ? e.target.closest('li') : null;
    if (!li || !tabList.contains(li)) return;
    if (!e.isTrusted && li.__stHoverArmed && Date.now() < li.__stHoverArmed) {
      /* never let the 100 ms hover timer change the active workspace tab */
      li.__stHoverArmed = 0;
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (e.preventDefault) e.preventDefault();
      return;
    }
    setTimeout(function () { setDrawer(false); syncHeader(); }, 0);
  }, true);

  /* ---------- Header title/subtitle sync ---------- */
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
    if (sid === 'dashboard-tab' || sid === 'user-tab') {
      var dash = document.getElementById('dashboard-tab');
      if (dash && dash.classList.contains('od-show-pins')) return { key: 'pins', title: 'My Pins', sub: TABS['user-tab'].sub };
    }
    return TABS[sid] || { key: sid, title: 'Workspace', sub: 'Local-first investigation workbench' };
  }

  var lastTitle = '';
  function syncHeader() {
    var info = activeTabInfo();
    var titleEl = document.getElementById('st-page-title');
    var subEl = document.getElementById('st-page-sub');
    if (titleEl && titleEl.textContent !== info.title) titleEl.textContent = info.title;
    if (subEl && subEl.textContent !== info.sub) subEl.textContent = info.sub;
    if (info.title !== lastTitle) {
      lastTitle = info.title;
      document.title = info.title + ' \u00b7 Hugin Studio';
    }
    if (document.body.getAttribute('data-st-tab') !== info.key) {
      document.body.setAttribute('data-st-tab', info.key);
    }
    refreshHubNav();
  }
  window.odStudioSyncHeader = syncHeader;

  /* ---------- Per-tab section navigator (hub jump bar) ---------- */
  function hubTitle(hub) {
    var summary = hub && hub.querySelector(':scope > summary');
    if (!summary) return '';
    var h = summary.querySelector('h3');
    if (h && h.textContent.trim()) return h.textContent.trim();
    var spans = summary.querySelectorAll(':scope > span:not([class])');
    if (spans.length && spans[0].textContent.trim()) return spans[0].textContent.trim();
    return summary.textContent.trim().replace(/\d+$/, '').trim();
  }

  function refreshHubNav() {
    var active = document.querySelector('main.workspace > .tab-content.active');
    if (!active) return;
    if (!active.querySelector('.od-tab-filter')) return;
    var hubs = Array.prototype.slice.call(active.querySelectorAll('details.od-hub'));
    if (hubs.length < 2) return;
    var existing = active.querySelector('.st-hub-nav');
    var host = active.querySelector('.od-masonry, .od-grid-single, .grid-2');
    if (!host) return;
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'st-hub-nav';
      existing.setAttribute('role', 'navigation');
      existing.setAttribute('aria-label', 'Sections in this workspace');
      var lbl = document.createElement('span');
      lbl.className = 'st-hub-nav-lbl';
      lbl.textContent = 'Sections';
      existing.appendChild(lbl);
      host.parentNode.insertBefore(existing, host);
      active.classList.add('st-has-hubnav');
    }
    var chips = existing.querySelectorAll('.st-hub-chip');
    var same = chips.length === hubs.length;
    if (same) {
      for (var i = 0; i < hubs.length; i++) {
        if (chips[i].getAttribute('data-st-hub') !== (hubs[i].id || '')) { same = false; break; }
      }
    }
    if (!same) {
      Array.prototype.slice.call(existing.querySelectorAll('.st-hub-chip')).forEach(function (c) { c.remove(); });
      hubs.forEach(function (hub, idx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'st-hub-chip';
        btn.setAttribute('data-st-hub', hub.id || '');
        var dot = document.createElement('span');
        dot.className = 'st-hub-chip-dot';
        btn.appendChild(dot);
        btn.appendChild(document.createTextNode(hubTitle(hub) || ('Section ' + (idx + 1))));
        btn.addEventListener('click', function () {
          hub.open = true;
          hub.scrollIntoView({ behavior: 'smooth', block: 'start' });
          syncHubChips(existing, hubs);
        });
        existing.appendChild(btn);
      });
      hubs.forEach(function (hub) {
        if (!hub.__stHubBound) {
          hub.__stHubBound = true;
          hub.addEventListener('toggle', function () { syncHubChips(existing, hubs); });
        }
      });
      active.__stHubNavBound = true;
    }
    syncHubChips(existing, hubs);
  }

  function syncHubChips(nav, hubs) {
    var chips = nav.querySelectorAll('.st-hub-chip');
    for (var i = 0; i < chips.length && i < hubs.length; i++) {
      var hub = hubs[i];
      var active = hub.open && !hub.hidden && getComputedStyle(hub).display !== 'none';
      chips[i].classList.toggle('od-active', !!active);
      chips[i].setAttribute('aria-current', active ? 'true' : 'false');
      chips[i].hidden = hub.hidden || getComputedStyle(hub).display === 'none';
    }
  }

  var origSwitch = window.odSwitchTab;
  if (typeof origSwitch === 'function' && !origSwitch.__stStudio) {
    var wrappedSwitch = function () {
      var r = origSwitch.apply(this, arguments);
      setTimeout(syncHeader, 0);
      return r;
    };
    wrappedSwitch.__stStudio = true;
    window.odSwitchTab = wrappedSwitch;
  }

  var dash = document.getElementById('dashboard-tab');
  if (dash && window.MutationObserver) {
    try {
      new MutationObserver(function () { syncHeader(); }).observe(dash, { attributes: true, attributeFilter: ['class'] });
    } catch (e) { }
  }
  var workspace = document.querySelector('main.workspace');
  if (workspace && window.MutationObserver) {
    try {
      var raf = null;
      new MutationObserver(function () {
        if (raf) return;
        raf = setTimeout(function () { raf = null; syncHeader(); }, 0);
      }).observe(workspace, { attributes: true, attributeFilter: ['class'], subtree: true });
    } catch (e) { }
  }
  document.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('#tab-list, .od-dash-switch')) setTimeout(syncHeader, 0);
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('od-tab-filter-input')) {
      setTimeout(refreshHubNav, 80);
    }
  });

  syncHeader();
  setTimeout(syncHeader, 120);
  setTimeout(syncHeader, 700);
  setTimeout(refreshHubNav, 1800);
  setTimeout(refreshHubNav, 2800);
})();
