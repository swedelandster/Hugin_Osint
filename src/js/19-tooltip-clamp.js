
/* v9.471: hold tooltips inde paa skaermen - kant- og top-flip */
(function () {
  function clampTip(el) {
    if (!el || !el.classList || !el.classList.contains('has-tip')) return;
    el.classList.remove('od-tip-edge-r', 'od-tip-edge-l', 'od-tip-down');
    var r = el.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var est = 280; /* omtrentlig tooltip-bredde (max-width) */
    if (r.left + r.width / 2 + est / 2 > vw - 8) el.classList.add('od-tip-edge-r');
    else if (r.left + r.width / 2 - est / 2 < 8) el.classList.add('od-tip-edge-l');
    if (r.top < 120) el.classList.add('od-tip-down');
  }
  function pick(e) { var t = e.target; return t && t.closest ? t.closest('.has-tip[data-tip]') : null; }
  document.addEventListener('mouseover', function (e) { var el = pick(e); if (el) clampTip(el); }, true);
  document.addEventListener('focusin', function (e) { var el = pick(e); if (el) clampTip(el); }, true);
})();
