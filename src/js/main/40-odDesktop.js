/* v9.642: optional Windows 7 style desktop shell.
   Additive layer only: a bottom dock with one icon per tab. Clicking a dock
   icon opens a Win7-like window listing that tab's blocks as icons; clicking
   a block opens the real tab and unfolds the block. The normal tab UI,
   modules and data flow are untouched. */
(function () {
  'use strict';
  var root, dockIcons, clockEl, toggleBtn;
  var built = false, realSkiftFane = null;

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

  /* Block symbols, picked by keyword from the block heading. */
  var BLOCK_ICONS = [
    { re: /map|geo|location|kort/i, p: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    { re: /image|img|photo|billede|ocr|redact/i, p: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5-5 4 4 3-3 6 6"/>' },
    { re: /dns|domain|network|netv|http|url|ip|asn|whois|rdap/i, p: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>' },
    { re: /case|sag|timeline|bundle|arkiv|archive/i, p: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
    { re: /key|api|vault|nøgle|proxy|token/i, p: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3M14 9l2 2"/>' },
    { re: /hash|regex|text|encode|decode|timestamp|jwt/i, p: '<path d="M8 4L6 20M18 4l-2 16M4 9h16M3 15h16"/>' },
    { re: /ai|agent|model/i, p: '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.9 2.3L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.7z"/>' },
    { re: /dork|search|søg/i, p: '<circle cx="11" cy="11" r="6"/><path d="m16 16 5 5"/>' },
    { re: /email|mail/i, p: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>' },
    { re: /graph|node|relation|entity/i, p: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7.7 7.2l2.8 8.2M16.3 8.3l-2.8 7.1M8 6.5l8 .5"/>' }
  ];
  var BLOCK_FALLBACK = '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>';

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }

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
      /* the app already sets a full tooltip (description + Alt shortcut) on each tab */
      var tip = (li.getAttribute('data-tip') || '').trim() || label;
      out.push({ li: li, tab: m[1], label: label, tip: tip, icon: ICONS[m[1]] || FALLBACK });
    });
    return out;
  }

  function blockIcon(label) {
    for (var i = 0; i < BLOCK_ICONS.length; i++) if (BLOCK_ICONS[i].re.test(label)) return BLOCK_ICONS[i].p;
    return BLOCK_FALLBACK;
  }

  function headingOf(c) {
    var h = c.querySelector(':scope > h3, :scope > h4, :scope > summary h3, :scope > summary h4');
    var label = h ? (h.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (!label) {
      var sum = c.querySelector(':scope > summary');
      if (sum) label = (sum.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return label;
  }
  /* Every leaf block in a tab section: cards with a heading are blocks,
     heading-less container cards are descended into so no block is lost. */
  function blocksOf(sec) {
    var out = [];
    if (!sec) return out;
    function walk(container) {
      Array.prototype.forEach.call(container.children, function (c) {
        if (!c.classList || !c.classList.contains('card')) { walk(c); return; }
        var label = headingOf(c);
        if (label) { out.push({ el: c, label: label }); return; }
        walk(c);
      });
    }
    walk(sec);
    return out;
  }

  function renderItems() {
    var items = tabItems();
    var activeLi = document.querySelector('.main-tabs > li.active');
    dockIcons.innerHTML = items.map(function (it, i) {
      return '<button type="button" class="od-desk-icon has-tip' + (it.li === activeLi ? ' active' : '') + '" data-desk-open="' + i + '" data-tab="' + esc(it.tab) + '" data-label="' + esc(it.label) + '" data-tip="' + esc(it.tip) + '" aria-label="Open ' + esc(it.label) + '" style="--c:' + esc(it.icon.c) + '">' +
        '<span class="od-desk-glyph">' + svg(it.icon.p) + '</span></button>';
    }).join('');
    dockIcons.querySelectorAll('[data-desk-open]').forEach(function (b) {
      b.addEventListener('click', function () { openWindow(items[Number(b.getAttribute('data-desk-open'))]); });
    });
  }

  function updateDockState() {
    if (!dockIcons) return;
    dockIcons.querySelectorAll('[data-tab]').forEach(function (b) {
      b.classList.toggle('open', !!document.getElementById('od-win-' + b.getAttribute('data-tab')));
    });
  }

  function tickClock() {
    if (!clockEl) return;
    var d = new Date();
    var time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    var date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    clockEl.innerHTML = esc(time) + '<br>' + esc(date);
  }

  /* ---------- Win7-style windows ---------- */
  var winSeq = 0;
  var winStack = [];
  var movedCards = []; /* { card, ph, win } – real modules shown inside windows */
  function openWindow(item) {
    ensure();
    var id = 'od-win-' + item.tab;
    var win = document.getElementById(id);
    if (win) {
      if (win.hidden) win.hidden = false;
      focusWin(win);
      return;
    }
    var sec = document.getElementById(item.tab);
    var blocks = blocksOf(sec);
    /* keep the hidden tab initialised (map, chart, graph) without leaving the shell */
    if (realSkiftFane && sec && !sec.classList.contains('active')) {
      try { realSkiftFane(item.tab, item.li); } catch (e) {}
    }
    win = document.createElement('div');
    win.className = 'od-desk-win';
    win.id = id;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', item.label);
    var off = (winSeq++) % 6;
    win.style.left = Math.round(70 + off * 34) + 'px';
    win.style.top = Math.round(56 + off * 30) + 'px';
    win.innerHTML =
      '<div class="od-desk-win-bar">' +
        '<span class="od-desk-win-ic" style="--c:' + esc(item.icon.c) + '">' + svg(item.icon.p) + '</span>' +
        '<span class="od-desk-win-title">' + esc(item.label) + '</span>' +
        '<span class="od-desk-win-btns">' +
          '<button type="button" data-win-min aria-label="Minimize">–</button>' +
          '<button type="button" data-win-max aria-label="Maximize">□</button>' +
          '<button type="button" data-win-close aria-label="Close">✕</button>' +
        '</span>' +
      '</div>' +
      '<div class="od-desk-win-body"><div class="od-desk-win-icons">' +
        (blocks.length ? blocks.map(function (b, i) {
          return '<button type="button" class="od-desk-mod" data-block="' + i + '" style="--c:' + esc(item.icon.c) + '">' +
            '<span class="od-desk-mod-ic">' + svg(blockIcon(b.label)) + '</span><span>' + esc(b.label) + '</span></button>';
        }).join('') : '<p class="od-desk-win-empty">No blocks in this tab yet.</p>') +
      '</div></div>';
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { win.hidden = true; });
    win.querySelector('[data-win-max]').addEventListener('click', function () { win.classList.toggle('max'); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    win.querySelectorAll('[data-block]').forEach(function (b) {
      b.addEventListener('click', function () {
        var blk = blocks[Number(b.getAttribute('data-block'))];
        openBlock(blk.el, item.tab, blk.label, item.icon.c);
      });
    });
    makeDrag(win, win.querySelector('.od-desk-win-bar'));
    makeResizable(win);
    focusWin(win);
    updateDockState();
  }
  function focusWin(win) {
    winStack = winStack.filter(function (w) { return w !== win; });
    winStack.push(win);
    winStack.forEach(function (w, i) { w.style.zIndex = String(5 + i); });
  }
  function restoreWin(win) {
    for (var i = movedCards.length - 1; i >= 0; i--) {
      var m = movedCards[i];
      if (m.win !== win) continue;
      if (m.ph && m.ph.parentNode) {
        m.ph.parentNode.insertBefore(m.card, m.ph);
        m.ph.remove();
      }
      movedCards.splice(i, 1);
    }
  }
  function closeWin(win) {
    winStack = winStack.filter(function (w) { return w !== win; });
    restoreWin(win);
    win.remove();
    updateDockState();
  }
  function makeDrag(win, bar) {
    bar.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = win.getBoundingClientRect();
      var ox = e.clientX - r.left, oy = e.clientY - r.top;
      win.classList.add('dragging');
      function move(ev) {
        var x = Math.max(0, Math.min(ev.clientX - ox, window.innerWidth - win.offsetWidth));
        var y = Math.max(0, Math.min(ev.clientY - oy, window.innerHeight - 90));
        win.style.left = Math.round(x) + 'px';
        win.style.top = Math.round(y) + 'px';
      }
      function up() {
        win.classList.remove('dragging');
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
      }
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      e.preventDefault();
    });
  }

  function makeResizable(win) {
    var dirs = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
    dirs.forEach(function (dir) {
      if (win.querySelector('[data-rz="' + dir + '"]')) return;
      var h = document.createElement('span');
      h.className = 'od-desk-win-rz od-rz-' + dir;
      h.setAttribute('data-rz', dir);
      h.setAttribute('aria-hidden', 'true');
      if (dir === 'se') h.setAttribute('data-win-grip', '');
      win.appendChild(h);
    });
    win.querySelectorAll('[data-rz]').forEach(function (h) {
      h.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var dir = h.getAttribute('data-rz');
        var r = win.getBoundingClientRect();
        var sx = e.clientX, sy = e.clientY, sl = r.left, st = r.top, sw = r.width, sh = r.height;
        win.classList.add('resizing');
        function move(ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          var l = sl, t = st, w = sw, hh = sh;
          if (dir.indexOf('e') >= 0) w = sw + dx;
          if (dir.indexOf('s') >= 0) hh = sh + dy;
          if (dir.indexOf('w') >= 0) { w = sw - dx; l = sl + dx; }
          if (dir.indexOf('n') >= 0) { hh = sh - dy; t = st + dy; }
          var MINW = 320, MINH = 200;
          if (w < MINW) { if (dir.indexOf('w') >= 0) l -= (MINW - w); w = MINW; }
          if (hh < MINH) { if (dir.indexOf('n') >= 0) t -= (MINH - hh); hh = MINH; }
          l = Math.max(0, Math.min(l, window.innerWidth - 80));
          t = Math.max(0, Math.min(t, window.innerHeight - 60));
          w = Math.min(w, window.innerWidth - l - 8);
          hh = Math.min(hh, window.innerHeight - t - 8);
          win.style.left = Math.round(l) + 'px';
          win.style.top = Math.round(t) + 'px';
          win.style.width = Math.round(w) + 'px';
          win.style.height = Math.round(hh) + 'px';
        }
        function up() {
          win.classList.remove('resizing');
          document.removeEventListener('pointermove', move);
          document.removeEventListener('pointerup', up);
        }
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
      });
    });
  }

  function openBlock(card, tab, label, color) {
    ensure();
    var existing = movedCards.filter(function (m) { return m.card === card; })[0];
    if (existing) { if (existing.win.hidden) existing.win.hidden = false; focusWin(existing.win); return; }
    if (card.tagName === 'DETAILS') card.open = true;
    var ph = document.createComment('od-desk-slot');
    if (card.parentNode) card.parentNode.insertBefore(ph, card);
    var win = document.createElement('div');
    win.className = 'od-desk-win od-desk-win-block';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', label);
    var off = (winSeq++) % 6;
    win.style.left = Math.round(110 + off * 34) + 'px';
    win.style.top = Math.round(90 + off * 30) + 'px';
    var bar = document.createElement('div');
    bar.className = 'od-desk-win-bar';
    bar.innerHTML = '<span class="od-desk-win-ic" style="--c:' + esc(color) + '">' + svg(blockIcon(label)) + '</span>' +
      '<span class="od-desk-win-title">' + esc(label) + '</span>' +
      '<span class="od-desk-win-btns">' +
        '<button type="button" data-win-min aria-label="Minimize">–</button>' +
        '<button type="button" data-win-max aria-label="Maximize">□</button>' +
        '<button type="button" data-win-close aria-label="Close">✕</button>' +
      '</span>';
    var body = document.createElement('div');
    body.className = 'od-desk-win-body od-desk-win-content';
    body.appendChild(card);
    win.appendChild(bar);
    win.appendChild(body);
    root.appendChild(win);
    win.querySelector('[data-win-close]').addEventListener('click', function () { closeWin(win); });
    win.querySelector('[data-win-min]').addEventListener('click', function () { win.hidden = true; });
    win.querySelector('[data-win-max]').addEventListener('click', function () { win.classList.toggle('max'); });
    win.addEventListener('pointerdown', function () { focusWin(win); });
    makeDrag(win, bar);
    makeResizable(win);
    movedCards.push({ card: card, ph: ph, win: win, tab: tab });
    focusWin(win);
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
      '<div class="od-desk-wall"><div class="od-desk-brand">HUGIN<span>OS</span></div>' +
        '<div class="od-desk-topright"><div class="od-desk-clock" id="od-desk-clock"></div>' +
        '<button type="button" class="od-desk-exit" id="od-desk-exit" aria-label="Exit desktop">✕</button></div>' +
      '</div>' +
      '<div class="od-desk-dock" role="toolbar" aria-label="Applications">' +
        '<div class="od-desk-dock-icons" id="od-desk-icons"></div>' +
      '</div>';
    document.body.appendChild(root);
    dockIcons = $('od-desk-icons');
    clockEl = $('od-desk-clock');
    $('od-desk-exit').addEventListener('click', function () { close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !root.hidden) {
        if (winStack.length) closeWin(winStack[winStack.length - 1]);
        else close();
      }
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
    Array.prototype.slice.call(root.querySelectorAll('.od-desk-win')).forEach(closeWin);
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
    realSkiftFane = window.skiftFane;
    if (typeof realSkiftFane === 'function' && !realSkiftFane.__odDeskWrapped) {
      var wrapped = function (id, element) {
        var res = realSkiftFane.apply(this, arguments);
        try {
          if (root && !root.hidden) {
            var item = tabItems().filter(function (x) { return x.tab === id; })[0];
            if (item) openWindow(item);
          }
        } catch (e) {}
        return res;
      };
      wrapped.__odDeskWrapped = true;
      window.skiftFane = wrapped;
    }
  }
  window.odDesktopToggle = toggle;
  window.odDesktopOpen = open;
  window.odDesktopClose = close;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
