
        /* v8.95: About modal + Dashboard button in the header */
        /* v9.697: lock the modal's top on opening so an expanded block always opens
           DOWNWARDS instead of flex centring pushing the whole window up over the top menu */
        function odAboutLockTop() {
            var m = document.getElementById('od-om-modal');
            if (!m || !m.classList.contains('od-open')) return;
            var inner = m.querySelector('.od-om-modal-inner');
            if (!inner) return;
            var pad = 30; /* .od-om-modal padding-top/bottom */
            var free = m.clientHeight - pad * 2 - inner.offsetHeight;
            inner.style.marginTop = Math.max(0, Math.round(free / 2)) + 'px';
        }
        /* v9.697: modal dialog semantics – focus moves in, is trapped in the dialog and
           returned to the opener on close (WCAG 2.4.3 / 2.1.2) */
        var odAboutReturnFocus = null;
        function odAboutFocusables() {
            var m = document.getElementById('od-om-modal');
            if (!m) return [];
            return Array.prototype.slice.call(m.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')).filter(function (el) {
                return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
            });
        }
        function openAboutModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            if (!m.classList.contains('od-open')) odAboutReturnFocus = document.activeElement;
            m.classList.add('od-open');
            document.body.style.overflow = 'hidden';
            odAboutLockTop();
            var v = document.getElementById('od-foot-ver');
            if (v && !v.textContent) v.textContent = 'v' + HUGIN_VERSION;
            setTimeout(function () {
                var inner = m.querySelector('.od-om-modal-inner');
                if (!inner) return;
                inner.setAttribute('tabindex', '-1');
                try { inner.focus({ preventScroll: true }); } catch (e) { try { inner.focus(); } catch (e2) {} }
            }, 30);
        }
        function closeAboutModal() {
            var m = document.getElementById('od-om-modal');
            if (!m) return;
            var wasOpen = m.classList.contains('od-open');
            m.classList.remove('od-open');
            var inner = m.querySelector('.od-om-modal-inner');
            if (inner) inner.style.marginTop = '';
            document.body.style.overflow = '';
            if (wasOpen && odAboutReturnFocus && odAboutReturnFocus.focus) {
                try { odAboutReturnFocus.focus({ preventScroll: true }); } catch (e) { try { odAboutReturnFocus.focus(); } catch (e2) {} }
            }
            odAboutReturnFocus = null;
        }
        document.addEventListener('keydown', function (e) {
            var m = document.getElementById('od-om-modal');
            if (!m || !m.classList.contains('od-open')) return;
            if (e.key === 'Escape') { closeAboutModal(); return; }
            if (e.key !== 'Tab') return;
            var f = odAboutFocusables();
            if (!f.length) return;
            /* deterministic focus trap: compute the next element yourself so focus
               can never escape to the body/background via the browser's default tabbing */
            var i = f.indexOf(document.activeElement);
            var next = i < 0
                ? (e.shiftKey ? f[f.length - 1] : f[0])
                : f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length];
            e.preventDefault();
            try { next.focus({ preventScroll: true }); } catch (e2) { next.focus(); }
        });
        /* v9.27: klik paa Opdateret/chippet aabner Opdateringer-modulet direkte */
        function odOpenUpdateModule() {
            openAboutModal();
            setTimeout(function () {
                var u = document.getElementById('update-tab');
                if (u) u.open = true;
                if (u && u.scrollIntoView) u.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
        }
        (function () {
            var v = document.getElementById('od-foot-ver'); if (v) v.textContent = 'v' + HUGIN_VERSION;
            /* v9.50d: the version chip no longer exists - nothing to set up */
        })();
 