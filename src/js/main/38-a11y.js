/* v9.519: accessibility + lazy dashboard render. */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function initSkip() {
    if (document.querySelector('.skip-link')) return;
    var main = document.querySelector('main.workspace');
    if (main && !main.id) main.id = 'main-workspace';
    if (main) main.setAttribute('tabindex', '-1');
    var a = document.createElement('a');
    a.className = 'skip-link'; a.href = '#main-workspace'; a.textContent = 'Skip to content';
    document.body.insertBefore(a, document.body.firstChild);
  }
  function initTabs() {
    var list = document.getElementById('tab-list'); if (!list) return;
    var lis = Array.prototype.slice.call(list.querySelectorAll('li'));
    lis.forEach(function (li) {
      var m = String(li.getAttribute('onclick') || '').match(/skiftFane\('([^']+)'/);
      var sec = m ? m[1] : '';
      li.setAttribute('role', 'tab');
      li.setAttribute('tabindex', '0');
      if (sec) { li.setAttribute('aria-controls', sec); if (!li.id) li.id = 'tabbtn-' + sec; }
      if (!li.getAttribute('aria-selected')) li.setAttribute('aria-selected', li.classList.contains('active') ? 'true' : 'false');
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var i = lis.indexOf(li), n = e.key === 'ArrowRight' ? (i + 1) % lis.length : (i - 1 + lis.length) % lis.length;
          lis[n].focus();
        }
      });
    });
    sync();
    var orig = window.skiftFane;
    if (typeof orig === 'function' && !orig.__a11yWrapped) {
      var wrapped = function () { var r = orig.apply(this, arguments); setTimeout(sync, 0); return r; };
      wrapped.__a11yWrapped = true; window.skiftFane = wrapped;
    }
  }
  function sync() {
    var list = document.getElementById('tab-list'); if (!list) return;
    list.querySelectorAll('li').forEach(function (li) {
      var sec = li.getAttribute('aria-controls');
      var active = sec ? !!document.getElementById(sec) && document.getElementById(sec).classList.contains('active') : li.classList.contains('active');
      li.setAttribute('aria-selected', active ? 'true' : 'false');
      li.setAttribute('tabindex', active ? '0' : '-1');
      if (active) li.classList.add('active'); else li.classList.remove('active');
    });
  }
  function trap(e) {
    if (e.key !== 'Tab') return;
    var ov = document.querySelector('.od-enc-overlay.on, #od-lock-screen');
    if (!ov) return;
    var f = Array.prototype.slice.call(ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function labels() {
    document.querySelectorAll('button.transparent-control').forEach(function (b) {
      if (!b.getAttribute('aria-label') && b.title) b.setAttribute('aria-label', b.title);
    });
  }
  function lazyDashboard(e) {
    var li = e.target && e.target.closest ? e.target.closest('#tab-list li') : null;
    if (!li) return;
    if (String(li.getAttribute('onclick') || '').indexOf('dashboard-tab') < 0) return;
    setTimeout(function () {
      var run = function () { try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (err) { } };
      if (typeof window.odLoadVendor === 'function') window.odLoadVendor('chart').then(run, run); else run();
    }, 90);
  }
  ready(function () { initSkip(); initTabs(); labels(); document.addEventListener('keydown', trap); document.addEventListener('click', lazyDashboard); });
})();
