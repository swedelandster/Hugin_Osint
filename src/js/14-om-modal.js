
        /* v8.95: Om-modal + Dashboard-knap i headeren */
        /* v9.697: laas modalens top ved aabning, saa en udfoldet blok altid aabner
           NEDAD i stedet for at flex-centreringen skubber hele vinduet op over topmenuen */
        function odOmLockTop() {
            var m = document.getElementById('od-om-modal');
            if (!m || !m.classList.contains('od-open')) return;
            var inner = m.querySelector('.od-om-modal-inner');
            if (!inner) return;
            var pad = 30; /* .od-om-modal padding-top/bottom */
            var free = m.clientHeight - pad * 2 - inner.offsetHeight;
            inner.style.marginTop = Math.max(0, Math.round(free / 2)) + 'px';
        }
        function aabnOmModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            m.classList.add('od-open');
            document.body.style.overflow = 'hidden';
            odOmLockTop();
            var v = document.getElementById('od-foot-ver');
            if (v && !v.textContent) v.textContent = 'v' + HUGIN_VERSION;
        }
        function lukOmModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            m.classList.remove('od-open');
            var inner = m.querySelector('.od-om-modal-inner');
            if (inner) inner.style.marginTop = '';
            document.body.style.overflow = '';
        }
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lukOmModal(); });
        /* v9.27: klik paa Opdateret/chippet aabner Opdateringer-modulet direkte */
        function odOpenUpdateModule() {
            aabnOmModal();
            setTimeout(function () {
                var u = document.getElementById('update-tab');
                if (u) u.open = true;
                if (u && u.scrollIntoView) u.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
        }
        (function () {
            var v = document.getElementById('od-foot-ver'); if (v) v.textContent = 'v' + HUGIN_VERSION;
            /* v9.50d: versionschippet findes ikke laengere - intet at saette op */
        })();
 