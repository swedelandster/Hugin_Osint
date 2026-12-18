/* v9.697: Dashboard and My Pins share one top-level tab with a two-way switch.
   The old My Pins menu entry stays in the DOM (hidden) so pins, shortcuts,
   the palette and existing code keep working. */
(function () {
  'use strict';
  var dash = document.getElementById('dashboard-tab');
  var user = document.getElementById('user-tab');
  var userLi = document.getElementById('tab-user-li');
  if (!dash || !user || !userLi) return;

  var bar = document.createElement('div');
  bar.className = 'od-dash-switch';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Dashboard views');
  bar.innerHTML = '<button type="button" class="od-dash-switch-btn od-active" data-od-dash-pane="overview" aria-pressed="true">Overview</button>' +
    '<button type="button" class="od-dash-switch-btn" data-od-dash-pane="pins" aria-pressed="false">My Pins</button>';
  var banner = dash.querySelector(':scope > .cy-banner');
  dash.insertBefore(bar, banner ? banner.nextSibling : dash.firstChild);

  userLi.classList.add('od-merged-hidden');

  function paint(name) {
    bar.querySelectorAll('[data-od-dash-pane]').forEach(function (b) {
      var on = b.getAttribute('data-od-dash-pane') === name;
      b.classList.toggle('od-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function showPins() {
    dash.classList.add('od-show-pins');
    user.classList.add('od-pins-visible');
    paint('pins');
  }
  function showOverview() {
    dash.classList.remove('od-show-pins');
    user.classList.remove('od-pins-visible');
    paint('overview');
  }
  window.odDashShowPins = showPins;
  window.odDashShowOverview = showOverview;

  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-od-dash-pane]');
    if (!b) return;
    if (b.getAttribute('data-od-dash-pane') === 'pins') showPins(); else showOverview();
  });

  /* route the old My Pins entry (menu, Alt+12, palette, pins) through Dashboard */
  var orig = window.odSwitchTab;
  if (typeof orig === 'function') {
    window.odSwitchTab = function (id, el) {
      if (id === 'user-tab') {
        var dashLi = document.querySelector('#tab-list li[data-key="tab-dash"]') || document.querySelector('#tab-list li[onclick*="dashboard-tab"]');
        var r = orig('dashboard-tab', dashLi);
        setTimeout(showPins, 0);
        return r;
      }
      if (id !== 'dashboard-tab') showOverview();
      var out = orig(id, el);
      if (id === 'dashboard-tab') setTimeout(showOverview, 0);
      return out;
    };
  }
  showOverview();
})();
