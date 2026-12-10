
/* ===== v9.49: advarsels-popup for .warn-tri (GDPR/sporing) — KUN ved klik =====
   Første forsøg (hover-popup) dækkede stadig nabo-knapperne i motor-gridet.
   Nu:  aabner advarslen ved klik (stopperPropagation så motoren ikke toggles),
   popuppen er position:fixed og clamples mod viewport-kanterne. Lukkes ved klik
   udenfor, nyt klik på  eller Escape. Hover udløser INTET længere. */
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
        /* popuppen maa gerne kunne lukkes med klik på den selv */
        odWarnPop.style.pointerEvents = 'auto';
        odWarnPop.textContent = txt;
        document.body.appendChild(odWarnPop);
        var r = el.getBoundingClientRect();
        var pw = odWarnPop.offsetWidth, ph = odWarnPop.offsetHeight;
        /* venstrekant clampes mellem 8px og (viewport - bredde - 8px) */
        var left = Math.min(Math.max(8, r.right - pw), window.innerWidth - pw - 8);
        /* foretræk ovenfor; flip nedenunder hvis der er mindre end 8px plads */
        var top = r.top - ph - 8;
        if (top < 8) { top = Math.min(r.bottom + 8, window.innerHeight - ph - 8); }
        odWarnPop.style.left = left + 'px';
        odWarnPop.style.top = top + 'px';
    }
    document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('.warn-tri[data-tip]') : null;
        if (t) {
            /*  ligger inde i motorknappen - undgå at klikket toggler motoren */
            e.preventDefault();
            e.stopPropagation();
            if (odWarnPop) { odWarnHide(); } else { odWarnShow(t); }
            return;
        }
        if (!odWarnPop) return;
        /* klik udenfor lukker (popuppen selv tæller som "indenfor") */
        if (odWarnPop.contains(e.target)) return;
        odWarnHide();
    }, true);
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') odWarnHide();
    });
    window.addEventListener('scroll', odWarnHide, true);
    window.addEventListener('resize', odWarnHide);
})();
