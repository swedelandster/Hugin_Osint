
/* ===== v9.49: warning popup for .warn-tri (GDPR/tracking) — ONLY on click =====
   The first attempt (hover popup) still covered the neighbouring buttons in the engine grid.
   Now: the warning opens on click (stops propagation so the engine is not toggled),
   the popup is position:fixed and clamps to the viewport edges. Closed by clicking
   outside, clicking again on or Escape. Hover no longer triggers ANYTHING. */
(function () {
    var odWarnPop = null;
    function odWarnHide() {
        if (odWarnPop) { odWarnPop.remove(); odWarnPop = null; }
    }
    function odWarnShow(el) {
        odWarnHide();
        var txt = el.getAttribute('data-tip');
        if (!txt) return;
        odWarnPop = document.createElement('div');
        odWarnPop.className = 'od-warn-pop';
        /* the popup should also be closable by clicking it */
        odWarnPop.style.pointerEvents = 'auto';
        odWarnPop.textContent = txt;
        document.body.appendChild(odWarnPop);
        var r = el.getBoundingClientRect();
        var pw = odWarnPop.offsetWidth, ph = odWarnPop.offsetHeight;
        /* left edge clamped between 8px and (viewport - width - 8px) */
        var left = Math.min(Math.max(8, r.right - pw), window.innerWidth - pw - 8);
        /* prefer above; flip below if there is less than 8px of space */
        var top = r.top - ph - 8;
        if (top < 8) { top = Math.min(r.bottom + 8, window.innerHeight - ph - 8); }
        odWarnPop.style.left = left + 'px';
        odWarnPop.style.top = top + 'px';
    }
    document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.warn-tri[data-tip]') : null;
        if (t) {
            /* is inside the engine button - avoid the click toggling the engine */
            e.preventDefault();
            e.stopPropagation();
            if (odWarnPop) { odWarnHide(); } else { odWarnShow(t); }
            return;
        }
        if (!odWarnPop) return;
        /* click outside closes (the popup itself counts as "inside") */
        if (odWarnPop.contains(e.target)) return;
        odWarnHide();
    }, true);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') odWarnHide();
    });
    window.addEventListener('scroll', odWarnHide, true);
    window.addEventListener('resize', odWarnHide);
})();
