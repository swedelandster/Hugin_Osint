/* v9.637: optional Windows 7 style desktop shell.
   Additive layer only: icons and a start menu launch the existing tabs;
   the normal tab UI, modules and data flow are untouched. */
(function () {
  'use strict';
  var root, iconsBox, tasksBox, startMenu, startList, startInput, clockEl, toggleBtn;
  var built = false;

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
      var label = (labelEl.textContent || '').replace(/\s+/g, ' ').trim() || m[1];
      var svg = li.querySelector('svg');
      out.push({ li: li, tab: m[1], label: label, svg: svg ? svg.cloneNode(true) : null });
    });
    return out;
  }

  function monogram(label) {
    var parts = String(label || '').replace(/[^\w\s&]/g, ' ').split(/\s+/).filter(Boolean);
    var s = parts.slice(0, 2).map(function (p) { return p.charAt(0); }).join('');
    return (s || '?').toUpperCase();
  }

  function glyph(item, mini) {
    if (item.svg) {
      var svg = item.svg.cloneNode(true);
      svg.setAttribute('width', mini ? '14' : '26');
      svg.setAttribute('height', mini ? '14' : '26');
      return svg.outerHTML;
    }
    return '<span>' + esc(monogram(item.label)) + '</span>';
  }

  function openTab(item) {
    closeStart();
    close();
    try { item.li.click(); } catch (e) { }
  }

  function renderItems() {
    var items = tabItems();
    iconsBox.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="od-desk-icon" data-desk-open="' + i + '" aria-label="Open ' + esc(it.label) + '">' +
        '<span class="od-desk-glyph' + (it.svg ? '' : ' od-desk-mono') + '">' + glyph(it, false) + '</span>' +
        '<span class="od-desk-name">' + esc(it.label) + '</span></button>';
    }).join('');
    startList.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="od-desk-start-item" data-desk-start-open="' + i + '">' +
        '<span class="od-desk-mini">' + glyph(it, true) + '</span><span>' + esc(it.label) + '</span></button>';
    }).join('') || '<div class="od-desk-start-empty">No tabs found.</div>';
    if (startInput) startInput.value = '';
    iconsBox.querySelectorAll('[data-desk-open]').forEach(function (b) {
      b.addEventListener('click', function () { openTab(items[Number(b.getAttribute('data-desk-open'))]); });
    });
    startList.querySelectorAll('[data-desk-start-open]').forEach(function (b) {
      b.addEventListener('click', function () { openTab(items[Number(b.getAttribute('data-desk-start-open'))]); });
    });
    var activeLi = document.querySelector('.main-tabs > li.active');
    var active = items.filter(function (it) { return it.li === activeLi; })[0];
    tasksBox.innerHTML = active ? '<button type="button" class="od-desk-task active" id="od-desk-active-task" aria-label="Return to ' + esc(active.label) + '">' + esc(active.label) + '</button>' : '';
    var task = $('od-desk-active-task');
    if (task) task.addEventListener('click', function () { close(); });
  }

  function filterStart() {
    var q = String(startInput && startInput.value || '').toLowerCase();
    startList.querySelectorAll('[data-desk-start-open]').forEach(function (b) {
      b.style.display = !q || b.textContent.toLowerCase().indexOf(q) >= 0 ? '' : 'none';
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
      '<div class="od-desk-icons" id="od-desk-icons"></div>' +
      '<div class="od-desk-start" id="od-desk-start" hidden>' +
        '<div class="od-desk-start-head">Programs<input type="text" id="od-desk-start-q" placeholder="Search tabs…" aria-label="Search tabs"></div>' +
        '<div class="od-desk-start-list" id="od-desk-start-list"></div>' +
      '</div>' +
      '<div class="od-desk-taskbar">' +
        '<button type="button" class="od-desk-start-btn" id="od-desk-start-btn" aria-label="Start menu" aria-expanded="false">H</button>' +
        '<div id="od-desk-tasks" style="display:flex;gap:6px;align-items:center;min-width:0;"></div>' +
        '<button type="button" class="od-desk-exit" id="od-desk-exit">Exit desktop</button>' +
        '<div class="od-desk-clock" id="od-desk-clock"></div>' +
      '</div>';
    document.body.appendChild(root);
    iconsBox = $('od-desk-icons');
    tasksBox = $('od-desk-tasks');
    startMenu = $('od-desk-start');
    startList = $('od-desk-start-list');
    startInput = $('od-desk-start-q');
    clockEl = $('od-desk-clock');
    $('od-desk-start-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleStart();
    });
    $('od-desk-exit').addEventListener('click', function () { close(); });
    startInput.addEventListener('input', filterStart);
    root.addEventListener('click', function (e) {
      if (startMenu && !startMenu.hidden && !startMenu.contains(e.target) && e.target.id !== 'od-desk-start-btn') closeStart();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !root.hidden) {
        if (!startMenu.hidden) closeStart();
        else close();
      }
    });
    tickClock();
    setInterval(tickClock, 20000);
  }

  function toggleStart() {
    var show = startMenu.hidden;
    startMenu.hidden = !show;
    var b = $('od-desk-start-btn');
    if (b) b.setAttribute('aria-expanded', show ? 'true' : 'false');
    if (show) { renderItems(); if (startInput) startInput.focus(); }
  }
  function closeStart() {
    if (startMenu) startMenu.hidden = true;
    var b = $('od-desk-start-btn');
    if (b) b.setAttribute('aria-expanded', 'false');
  }

  function open() {
    ensure();
    root.hidden = false;
    document.body.classList.add('od-desktop-open');
    if (toggleBtn) { toggleBtn.classList.add('od-desktop-on'); toggleBtn.setAttribute('aria-pressed', 'true'); }
    renderItems();
    closeStart();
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
