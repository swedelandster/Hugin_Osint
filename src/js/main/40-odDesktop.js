/* v9.639: optional Windows 7 style desktop shell.
   Additive layer only: a bottom dock with one icon per tab;
   the normal tab UI, modules and data flow are untouched. */
(function () {
  'use strict';
  var root, dockIcons, clockEl, toggleBtn;
  var built = false;

  /* Symbols that represent each tab's content (Windows-style dock icons). */
  var ICONS = {
    'generator-tab': { c: '#22d3ee', p: '<circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/>' },
    'geo-tab': { c: '#4ade80', p: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    'bc-net-tab': { c: '#60a5fa', p: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>' },
    'bc-img-tab': { c: '#fb7185', p: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>' },
    'bc-id-tab': { c: '#fbbf24', p: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.6-1.5 1.8-2.2 3.2-2.2s2.6.7 3.2 2.2M14.5 10h3.5M14.5 14h3.5"/>' },
    'api-tab': { c: '#f87171', p: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>' },
    'er-map-tab': { c: '#a78bfa', p: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2l2.8 8.2M16.3 8.3l-2.8 7.1M8 6.5l8 .5"/>' },
    'tools-tab': { c: '#fb923c', p: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2z"/>' },
    'dashboard-tab': { c: '#34d399', p: '<path d="M5 20V11M12 20V4M19 20v-6"/>' },
    'case-tab': { c: '#eab308', p: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
    'ai-tab': { c: '#c084fc', p: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.9 2.3L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.7z"/>' },
    'user-tab': { c: '#94a3b8', p: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>' }
  };
  var FALLBACK = { c: '#22d3ee', p: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12h8M12 8v8"/>' };

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* One entry per top-level tab, derived from the real tab bar so the
     desktop always follows the app instead of duplicating a list. */
  function tabItems() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll('.main-tabs > li'), function (li) {
      var oc = li.getAttribute('onclick') || '';
      var m = /skiftFane\('([^']+)'/.exec(oc);
      if (!m) return;
      var labelEl = li.querySelector('.od-tab-label') || li;
      var label = (labelEl.textContent || '').replace(/\s+/g, ' ').trim();
      if (!label) label = m[1] === 'user-tab' ? 'My Tab' : m[1];
      out.push({ li: li, tab: m[1], label: label, icon: ICONS[m[1]] || FALLBACK });
    });
    return out;
  }

  function glyph(item) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + item.icon.p + '</svg>';
  }

  function openTab(item) {
    close();
    try { item.li.click(); } catch (e) { }
  }

  function renderItems() {
    var items = tabItems();
    var activeLi = document.querySelector('.main-tabs > li.active');
    dockIcons.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="od-desk-icon' + (it.li === activeLi ? ' active' : '') + '" data-desk-open="' + i + '" data-label="' + esc(it.label) + '" aria-label="Open ' + esc(it.label) + '" style="--c:' + esc(it.icon.c) + '">' +
        '<span class="od-desk-glyph">' + glyph(it) + '</span></button>';
    }).join('');
    dockIcons.querySelectorAll('[data-desk-open]').forEach(function (b) {
      b.addEventListener('click', function () { openTab(items[Number(b.getAttribute('data-desk-open'))]); });
    });
  }

  function tickClock() {
    if (!clockEl) return;
    var d = new Date();
    var time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    var date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    clockEl.innerHTML = esc(time) + '<br>' + esc(date);
  }

  function ensure() {
    if (built) return;
    built = true;
    root = document.createElement('div');
    root.id = 'od-desktop';
    root.hidden = true;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Desktop');
    root.innerHTML =
      '<div class="od-desk-wall"><div class="od-desk-brand">HUGIN<span>OS</span></div></div>' +
      '<div class="od-desk-dock" role="toolbar" aria-label="Applications">' +
        '<div class="od-desk-dock-icons" id="od-desk-icons"></div>' +
        '<div class="od-desk-clock" id="od-desk-clock"></div>' +
        '<button type="button" class="od-desk-exit" id="od-desk-exit" aria-label="Exit desktop">✕</button>' +
      '</div>';
    document.body.appendChild(root);
    dockIcons = $('od-desk-icons');
    clockEl = $('od-desk-clock');
    $('od-desk-exit').addEventListener('click', function () { close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !root.hidden) close();
    });
    tickClock();
    setInterval(tickClock, 20000);
  }

  function open() {
    ensure();
    root.hidden = false;
    document.body.classList.add('od-desktop-open');
    if (toggleBtn) { toggleBtn.classList.add('od-desktop-on'); toggleBtn.setAttribute('aria-pressed', 'true'); }
    renderItems();
  }
  function close() {
    if (!root) return;
    root.hidden = true;
    document.body.classList.remove('od-desktop-open');
    if (toggleBtn) { toggleBtn.classList.remove('od-desktop-on'); toggleBtn.setAttribute('aria-pressed', 'false'); }
  }
  function toggle() {
    ensure();
    if (root.hidden) open(); else close();
  }

  function init() {
    toggleBtn = $('od-desktop-toggle');
    /* the button in the shell already has onclick="odDesktopToggle()" */
  }
  window.odDesktopToggle = toggle;
  window.odDesktopOpen = open;
  window.odDesktopClose = close;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
