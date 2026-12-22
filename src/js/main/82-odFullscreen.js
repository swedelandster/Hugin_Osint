/* v9.727: fullscreen workspace mode.
   Native Fullscreen API where available, with a CSS fallback for browsers or
   embedded views that block it. In fullscreen the shell presents an
   Office-style title bar, ribbon tabs and a slim status bar; Esc exits. */
(function () {
  'use strict';
  var pseudo = false;
  var titleBound = false;

  function $(id) { return document.getElementById(id); }

  function nativeActive() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  }

  function isActive() {
    return nativeActive() || pseudo;
  }

  function activeTabName() {
    var li = document.querySelector('#tab-list li.active');
    if (!li) return '';
    return (li.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function renderTitle() {
    var t = $('od-fs-title');
    if (!t) return;
    var tab = activeTabName();
    t.textContent = '';
    var brand = document.createElement('span');
    brand.className = 'od-fs-brand';
    brand.textContent = 'Hugin OSINT';
    t.appendChild(brand);
    if (tab) {
      var sep = document.createElement('span');
      sep.className = 'od-fs-sep';
      sep.textContent = '/';
      t.appendChild(sep);
      var nm = document.createElement('span');
      nm.className = 'od-fs-tab';
      nm.textContent = tab;
      t.appendChild(nm);
    }
    var st = $('od-fs-status-tab');
    if (st) st.textContent = tab || 'Hugin OSINT';
  }

  function ensureStatusBar() {
    if ($('od-fs-statusbar')) return;
    var bar = document.createElement('div');
    bar.id = 'od-fs-statusbar';
    bar.className = 'od-fs-statusbar';
    bar.setAttribute('role', 'status');
    var left = document.createElement('span');
    left.className = 'od-fs-status-left';
    var tab = document.createElement('span');
    tab.id = 'od-fs-status-tab';
    left.appendChild(tab);
    var right = document.createElement('span');
    right.className = 'od-fs-status-right';
    var hint = document.createElement('span');
    hint.className = 'od-fs-status-hint';
    var kbd = document.createElement('kbd');
    kbd.textContent = 'Esc';
    hint.appendChild(kbd);
    hint.appendChild(document.createTextNode(' Exit fullscreen'));
    var sep = document.createElement('span');
    sep.className = 'od-fs-status-sep';
    sep.textContent = '\u00b7';
    var brand = document.createElement('span');
    brand.textContent = 'Hugin OSINT';
    right.appendChild(hint);
    right.appendChild(sep);
    right.appendChild(brand);
    bar.appendChild(left);
    bar.appendChild(right);
    document.body.appendChild(bar);
  }

  function syncButton() {
    var btn = $('od-fullscreen-btn');
    if (!btn) return;
    var on = isActive();
    btn.classList.toggle('od-fs-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var label = on ? 'Exit fullscreen (Esc)' : 'Enter fullscreen (Ctrl+Shift+F)';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('data-tip', label);
    btn.classList.add('has-tip');
    btn.removeAttribute('title');
  }

  function apply(on) {
    document.documentElement.classList.toggle('od-fullscreen', !!on);
    if (document.body) document.body.classList.toggle('od-fullscreen', !!on);
    if (on) ensureStatusBar();
    syncButton();
    renderTitle();
  }

  function enter() {
    if (isActive()) return;
    var el = document.documentElement;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!fn) { pseudo = true; apply(true); return; }
    var res;
    try { res = fn.call(el); } catch (e) { pseudo = true; apply(true); return; }
    if (res && typeof res.then === 'function') {
      res.then(function () { apply(true); }, function () { pseudo = true; apply(true); });
    } else {
      /* Legacy API without a promise: wait briefly for fullscreenchange, fall back if blocked. */
      setTimeout(function () {
        if (nativeActive()) apply(true);
        else { pseudo = true; apply(true); }
      }, 120);
    }
  }

  function exit() {
    if (nativeActive()) {
      var fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (fn) {
        try {
          var res = fn.call(document);
          if (res && typeof res.catch === 'function') res.catch(function () { pseudo = false; apply(false); });
          return;
        } catch (e) { /* fall through to local reset */ }
      }
    }
    pseudo = false;
    apply(false);
  }

  function toggle() {
    if (isActive()) exit(); else enter();
  }

  function onFsChange() {
    if (nativeActive()) {
      pseudo = false;
      apply(true);
    } else if (!pseudo) {
      apply(false);
    }
  }

  function hasOpenOverlay() {
    var nodes = document.querySelectorAll('[role="dialog"], .od-modal, #od-palette, #od-triage, #od-guide-overlay');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') continue;
      if (el.id === 'od-fs-statusbar') continue;
      var cs = window.getComputedStyle(el);
      if (cs.display !== 'none' && cs.visibility !== 'hidden') {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return true;
      }
    }
    return false;
  }

  function onKey(e) {
    var key = e.key || '';
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'F' || key === 'f')) {
      e.preventDefault();
      toggle();
      return;
    }
    if (key === 'Escape' && isActive()) {
      if (pseudo && hasOpenOverlay()) return; /* let the open dialog close first */
      if (nativeActive()) {
        /* The browser also exits native fullscreen on Esc; make it explicit. */
        exit();
      } else {
        exit();
      }
    }
  }

  function bindTabs() {
    if (titleBound) return;
    titleBound = true;
    var list = $('tab-list');
    if (list) {
      list.addEventListener('click', function () { setTimeout(renderTitle, 0); });
      if (window.MutationObserver) {
        try {
          new MutationObserver(function () { renderTitle(); }).observe(list, { subtree: true, attributes: true, attributeFilter: ['class'] });
        } catch (e) { /* ignore */ }
      }
    }
  }

  function init() {
    bindTabs();
    apply(false);
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('MSFullscreenChange', onFsChange);
    document.addEventListener('keydown', onKey);
  }

  window.odFullscreenToggle = toggle;
  window.odFullscreenEnter = enter;
  window.odFullscreenExit = exit;
  window.odFullscreenIsActive = isActive;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
