
        /* v8.95: Om-modal + Dashboard-knap i headeren */
        function aabnOmModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            m.classList.add('od-open');
            document.body.style.overflow = 'hidden';
            var v = document.getElementById('od-foot-ver');
            if (v && !v.textContent) v.textContent = 'v' + HUGIN_VERSION;
            var diag = document.getElementById('diag-section');
            if (diag && !diag.open) {
                diag.open = true;
                setTimeout(function () { try { if (typeof odSysDiagRun === 'function') odSysDiagRun(); } catch (e) {} }, 120);
            }
        }
        function lukOmModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            m.classList.remove('od-open');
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
 