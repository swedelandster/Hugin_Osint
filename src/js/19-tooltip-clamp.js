
/* v9.471: keep tooltips on screen - edge and top flip */
(function () {
  function clampTip(el) {
    if (!el || !el.classList || !el.classList.contains('has-tip')) return;
    el.classList.remove('od-tip-edge-r', 'od-tip-edge-l', 'od-tip-down');
    var r = el.getBoundingClientRect();
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var est = 280; /* approximate tooltip width (max-width) */
    if (r.left + r.width / 2 + est / 2 > vw - 8) el.classList.add('od-tip-edge-r');
    else if (r.left + r.width / 2 - est / 2 < 8) el.classList.add('od-tip-edge-l');
    if (r.top < 120) el.classList.add('od-tip-down');
  }
  function pick(e) { var t = e.target; return t && t.closest ? t.closest('.has-tip[data-tip]') : null; }
  document.addEventListener('mouseover', function (e) { var el = pick(e); if (el) clampTip(el); }, true);
  document.addEventListener('focusin', function (e) { var el = pick(e); if (el) clampTip(el); }, true);
})();

/* v9.529: top-menu tooltips are rendered in a fixed layer (portal) instead of ::after.
   This gives a fully opaque background, a higher z-index than everything else and no
   clipping from .main-tabs/overflow or the sticky topbar. */
(function () {
  'use strict';
  var canHover = !window.matchMedia || window.matchMedia('(hover: hover)').matches;
  var tip = null, cur = null;

  function ensureTip() {
    if (tip && tip.parentNode) return tip;
    tip = document.createElement('div');
    tip.id = 'od-tip-portal';
    tip.setAttribute('role', 'tooltip');
    tip.style.cssText = 'position:fixed;z-index:2147483000;box-sizing:border-box;' +
      'max-width:300px;min-width:120px;width:max-content;' +
      'background:#16181d;color:#fff;border:1px solid var(--accent,#22d3ee);' +
      'border-radius:6px;padding:8px 10px;font-size:12px;line-height:1.45;' +
      'box-shadow:0 12px 32px rgba(0,0,0,.9);pointer-events:none;' +
      'opacity:0;transition:opacity .12s ease;';
    document.body.appendChild(tip);
    return tip;
  }

  /* Only the top menu uses the portal; the rest keeps the lightweight CSS tooltips. */
  function sourceOf(e) {
    var t = e.target;
    if (!t || !t.closest) return null;
    var el = t.closest('.has-tip[data-tip]');
    if (!el || (!el.closest('.topbar') && !el.closest('#od-desktop'))) return null;
    if (!(el.getAttribute('data-tip') || '').trim()) return null;
    return el;
  }

  function place(el) {
    var t = ensureTip();
    var vw = document.documentElement.clientWidth || window.innerWidth || 0;
    var vh = document.documentElement.clientHeight || window.innerHeight || 0;
    var r = el.getBoundingClientRect();
    var tw = t.offsetWidth, th = t.offsetHeight;
    var left = Math.round(r.left + r.width / 2 - tw / 2);
    left = Math.max(8, Math.min(left, vw - tw - 8));
    var top = Math.round(r.bottom + 10);
    var below = top + th <= vh - 8;
    if (!below) top = Math.round(r.top - th - 10);
    top = Math.max(8, Math.min(top, vh - th - 8));
    t.style.left = left + 'px';
    t.style.top = top + 'px';
    t.setAttribute('data-od-tip-below', below ? '1' : '0');
  }

  function show(el) {
    if (cur === el) { place(el); return; }
    hide();
    cur = el;
    el.setAttribute('data-od-tip-portal', '1');
    var t = ensureTip();
    t.textContent = el.getAttribute('data-tip') || '';
    t.style.display = 'block';
    t.style.transition = 'opacity .12s ease';
    t.style.opacity = '0';
    place(el);
    void t.offsetWidth; /* force layout so fade-in works */
    t.style.opacity = '1';
  }

  function hide() {
    if (cur) { cur.removeAttribute('data-od-tip-portal'); cur = null; }
    if (tip) { tip.style.transition = 'none'; tip.style.opacity = '0'; }
  }

  if (canHover) {
    document.addEventListener('mouseover', function (e) { var el = sourceOf(e); if (el) show(el); }, true);
    document.addEventListener('mouseout', function (e) {
      if (!cur) return;
      var to = e.relatedTarget;
      if (to && cur.contains(to)) return;
      hide();
    }, true);
  }
  document.addEventListener('focusin', function (e) { var el = sourceOf(e); if (el) show(el); }, true);
  document.addEventListener('focusout', function (e) { if (cur && e.target === cur) hide(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); }, true);
  window.addEventListener('scroll', function () { if (cur) hide(); }, true);
  window.addEventListener('resize', function () { if (cur) place(cur); });
})();

/* v9.622: uniform tooltips - native title attributes become the app's has-tip/data-tip style,
   so no control uses the browser's system tooltip. Also catches titles set dynamically by i18n. */
(function () {
  'use strict';
  var SKIP = /^(IFRAME|TITLE|SCRIPT|STYLE|LINK|META)$/;
  var LABELABLE = /^(BUTTON|A|INPUT|SELECT|SUMMARY|TEXTAREA)$/;
  function unifyEl(el) {
    if (!el || el.nodeType !== 1 || SKIP.test(el.tagName)) return;
    var t = el.getAttribute('title');
    if (t == null) return;
    el.removeAttribute('title');
    t = t.replace(/\s+/g, ' ').trim();
    if (t.length < 2) return;
    el.setAttribute('data-tip', t);
    if (el.classList) el.classList.add('has-tip');
    /* v9.697: only icon-only controls may get aria-label from the tooltip text.
       Otherwise the element's visible text is overwritten as the accessible name (WCAG 2.5.3). */
    var hasText = (el.textContent || '').replace(/\s+/g, ' ').trim().length > 0;
    if (LABELABLE.test(el.tagName) && !hasText && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', t);
  }
  function unify() {
    var els = document.querySelectorAll('[title]');
    for (var i = 0; i < els.length; i++) unifyEl(els[i]);
  }
  function run() { try { unify(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('load', run);
  try {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'attributes' && m.attributeName === 'title') { try { unifyEl(m.target); } catch (e) {} }
        else if (m.type === 'childList') {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var n = m.addedNodes[j];
            if (!n || n.nodeType !== 1) continue;
            try {
              if (n.hasAttribute && n.hasAttribute('title')) unifyEl(n);
              if (n.querySelectorAll) { var sub = n.querySelectorAll('[title]'); for (var k = 0; k < sub.length; k++) unifyEl(sub[k]); }
            } catch (e) {}
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['title'] });
  } catch (e) {}
})();
