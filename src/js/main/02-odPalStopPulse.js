        function odPalStopPulse() { /* v9.249: JS-interval-blink, immun over for prefers-reduced-motion og animation:!important */
            if (odPalPulseTimer) { clearInterval(odPalPulseTimer); odPalPulseTimer = null; }
            if (odPalPulseEl) { try { odPalPulseEl.style.boxShadow = ''; odPalPulseEl.style.animation = ''; odPalPulseEl.style.borderRadius = ''; } catch (e) { } odPalPulseEl = null; }
        }
        function odPalTabNavli(secId) {
            var lis = document.querySelectorAll('.main-tabs li');
            for (var j = 0; j < lis.length; j++) { var oc = lis[j].getAttribute('onclick') || ''; if (oc.indexOf("'" + secId + "'") > -1) return lis[j]; }
            return null;
        }
        function odPalTabName(sec) {
            if (!sec || !sec.id) return 'Global';
            if (sec.id === 'om-tab') return odCaseI18N('om-pal-name', 'Om Hugin'); /* v9.259: Om Hugin er en modal, ikke en fane - vis navnet i stedet for 'Global' */
            var li = odPalTabNavli(sec.id);
            return li ? ((li.innerText || '').replace(/\s+/g, ' ').trim() || sec.id) : 'Global';
        }
        function odPalCollect() {
            var items = [], seen = {};
            function push(label, tab, el) {
                label = (label || '').replace(/\s+/g, ' ').trim();
                if (!label || seen[label + '\u00a7' + tab]) return;
                seen[label + '\u00a7' + tab] = 1; items.push({ label: label, tab: tab, el: el });
            }
            document.querySelectorAll('.main-tabs li').forEach(function (li) {
                var lb = (li.innerText || '').replace(/\s+/g, ' ').trim();
                if (!lb || !/[a-zA-Z0-9\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5\u4e00-\u9fff\u0400-\u04FF]/.test(lb)) lb = odCaseI18N('tab-user', lb || '');
                push(lb, 'Fane', li);
            });
            document.querySelectorAll('[onclick], button[type=submit], #od-user-clear, #od-user-preset-save, #od-user-preset-del, details > summary, .card > h3').forEach(function (el) {
                if (el.closest('#od-palette') || el.closest('#od-triage') || el.closest('.main-tabs') || el.disabled) return;
                if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) return; /* v9.244: dekor/bannere ud */
                if (el.id === 'od-hist-btn') { /* v9.244: knappen viser dynamisk den valgte historikpost (datoer+soegemaskiner) - brug fast, oversat label */
                    push(odCaseI18N('opt-hist-default', 'Tidligere genererede dorks...'), odPalTabName(el.closest('.tab-content')), el); return;
                }
                if (el.id === 'om-open-btn') { /* v9.259: knappen viser kun et emoji - giv den et meningsfuldt, oversat label i paletten */
                    push(odCaseI18N('om-pal-doc', 'Om Hugin – Dokumentation'), odCaseI18N('om-pal-name', 'Om Hugin'), el); return;
                }
                if (el.id === 'od-memo-btn') { /* v9.323: ikon-knap med meningsfuldt, oversat palettenavn */
                    push(odCaseI18N('memo-pal', 'Huskeliste / noter'), odCaseI18N('om-pal-name', 'Om Hugin'), el); return;
                }
                if (el.getAttribute('onclick') === 'huginCaseDemoLoad()') { /* v9.698: demo case always reachable from palette */
                    push('Try a demo case', 'Cases', el); return;
                }
                if (el.id === 'od-density-btn') { push('Toggle compact density', 'Interface', el); return; }
                var label = '';
                if (el.querySelector && el.querySelector('.eng-type-badge')) { /* v9.243: engine-knappens API/URL-badge er dekor, ikke label */
                    var cl = el.cloneNode(true); var bg = cl.querySelector('.eng-type-badge'); if (bg) bg.remove();
                    label = (cl.textContent || '').replace(/\s+/g, ' ').trim();
                }
                label = label || (el.innerText || '').replace(/\s+/g, ' ').trim() || el.getAttribute('title') || el.getAttribute('aria-label') || el.value || '';
                if (label.length > 100) { /* v9.244: wrapper-elementer der samler dynamisk/hel tekst er ikke diskrete funktioner */
                    label = (el.getAttribute('title') || '').replace(/\s+/g, ' ').trim() || (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim() || '';
                    if (!label || label.length > 100) return;
                }
                push(label, odPalTabName(el.closest('.tab-content')), el);
            });
            return items;
        }
        function odPalNorm(x) { /* v9.252: bindestreger, skraa streg og lignende er lig mellemrum i soegning - 'hash generator' skal ramme 'Hash-generator' */
            return (x || '').toLowerCase().replace(/[^a-z0-9\u00e6\u00f8\u00e5\u00e0-\u024f\u03a0-\u04ff\u4e00-\u9fff]+/g, ' ').replace(/\s+/g, ' ').trim();
        }
        function odPalMatch(q, s) {
            s = odPalNorm(s); q = odPalNorm(q);
            if (!q) return 2;
            if (s.indexOf(q) > -1) return 2;
            var i = 0;
            for (var j = 0; j < s.length && i < q.length; j++) { if (s.charAt(j) === q.charAt(i)) i++; }
            return i === q.length ? 1 : 0;
        }
        function odPalRender(q) {
            var list = document.getElementById('od-palette-list');
            var scored = [];
            odPalCollect().forEach(function (it) { var sc = odPalMatch(q, it.label + ' ' + it.tab); if (sc) scored.push({ it: it, sc: sc }); });
            scored.sort(function (a, b) { return (b.sc - a.sc) || a.it.label.localeCompare(b.it.label); });
            odPalItems = scored.slice(0, 60); odPalSel = 0; list.innerHTML = '';
            if (!odPalItems.length) { var li = document.createElement('li'); li.className = 'od-palette-empty'; li.setAttribute('role', 'option'); li.setAttribute('aria-disabled', 'true'); li.textContent = odCaseI18N('od-pal-empty', 'No functions match'); list.appendChild(li); return; }
            odPalItems.forEach(function (o, i) {
                var li = document.createElement('li'); li.textContent = o.it.label; li.id = 'od-pal-opt-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
                var b = document.createElement('span'); b.className = 'od-palette-tab'; b.textContent = o.it.tab; li.appendChild(b);
                li.onmousedown = function (ev) { ev.preventDefault(); odPalRun(o.it, true); }; /* v9.246: ogsaa mus-klik pulserer indtil aabnet */
                list.appendChild(li);
            });
            odPalPaint();
        }
        function odPalPaint() {
            var list = document.getElementById('od-palette-list'); var els = list.querySelectorAll('li');
            for (var i = 0; i < els.length; i++) { els[i].classList.toggle('od-palette-sel', i === odPalSel); els[i].setAttribute('aria-selected', i === odPalSel ? 'true' : 'false'); if (i === odPalSel) { try { els[i].scrollIntoView({ block: 'nearest' }); } catch (e) { } } }
            var inp0 = document.getElementById('od-palette-input'); if (inp0) inp0.setAttribute('aria-activedescendant', els[odPalSel] && els[odPalSel].id ? els[odPalSel].id : '');
        }
        function odPalRun(it, kunFokus) {
            odPalClose();
            var sec = it.el.closest ? it.el.closest('.tab-content') : null;
            if (it.el.id === 'om-open-btn') { try { it.el.click(); } catch (e) { } return; } /* v9.259: Om Hugin-knappen aabner modalen direkte - ikke puls */
            if (it.el.id === 'od-density-btn') { try { odDensityToggle(); } catch (e) { } return; } /* v9.600: run the density toggle directly */
            if (it.el.getAttribute && it.el.getAttribute('onclick') === 'huginCaseDemoLoad()') { try { window.huginCaseDemoLoad(); } catch (e) { } return; } /* v9.698: load demo case directly */
            if (sec && sec.id === 'om-tab') { var omb = document.getElementById('om-open-btn'); if (omb) { try { omb.click(); } catch (e) { } } } /* v9.259: maal inde i Om Hugin-modalen - aabn modalen foerst, ellers er elementet skjult */
            else if (sec && !sec.classList.contains('active')) { var li = odPalTabNavli(sec.id); if (li) li.click(); }
            setTimeout(function () {
                try { it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { it.el.scrollIntoView(); } catch (e2) { } }
                if (kunFokus) { /* v9.247: Enter/mus-klik i paletten: fokus + vedholdende pulsering indtil aabnet. Inline-style slaa'r CSS-kaskaden */
                    try { it.el.focus(); } catch (e) { }
                    var det = it.el.closest ? it.el.closest('details') : null;
                    var maal = (det && !det.open) ? (det.querySelector('summary') || det) : it.el;
                    try { odPalStopPulse(); } catch (e) { }
                    odPalPulseEl = maal;
                    var pOn = true;
                    try { maal.style.borderRadius = '14px'; maal.style.boxShadow = '0 0 0 8px rgba(56,189,248,.3)'; } catch (e) { } /* v9.257: ringen foelger kortets afrundede hjørner */
                    odPalPulseTimer = setInterval(function () { pOn = !pOn; try { maal.style.boxShadow = pOn ? '0 0 0 8px rgba(56,189,248,.3)' : '0 0 0 0 rgba(56,189,248,0)'; } catch (e) { } }, 1300); /* v9.254: yderligere langsommere puls efter oenske - ca. 1,3 sekund pr. takt - og ringen er nu tyndere (4px i stedet for 8px) */
                    if (det && !det.open) { det.addEventListener('toggle', function h() { if (det.open) { odPalStopPulse(); det.removeEventListener('toggle', h); } }); }
                    maal.addEventListener('click', odPalStopPulse, { once: true });
                    document.addEventListener('mousedown', odPalStopPulse, { once: true });
                    return;
                }
                it.el.classList.remove('od-flash'); void it.el.offsetWidth; it.el.classList.add('od-flash');
                setTimeout(function () { it.el.classList.remove('od-flash'); }, 1500);
                try { it.el.click(); } catch (e) { }
            }, 90);
        }
        function odPalOpen() {
            var p = document.getElementById('od-palette'), inp = document.getElementById('od-palette-input');
            window.odPalReturnFocus = document.activeElement;
            p.hidden = false; inp.value = '';
            inp.placeholder = odCaseI18N('od-pal-ph', 'S\u00f8g i alle funktioner\u2026');
            document.getElementById('od-palette-hint').textContent = odCaseI18N('od-pal-hint', '\u2191\u2193 v\u00e6lg \u00b7 Enter k\u00f8r \u00b7 Esc luk');
            odPalRender(''); inp.focus(); try { inp.scrollIntoView({ block: 'center' }); } catch (e) { } /* v9.250: sikkerhed hvis paletten ikke er i viewport */
        }
        function odPalClose() { var p = document.getElementById('od-palette'); if (p) p.hidden = true; window.odPalJustClosedAt = Date.now(); var inp = document.getElementById('od-palette-input'); if (inp) inp.blur(); var rf = window.odPalReturnFocus; window.odPalReturnFocus = null; if (rf && rf.focus) { try { rf.focus({ preventScroll: true }); } catch (e) { try { rf.focus(); } catch (e2) {} } } }
        window.odPalOpen = odPalOpen; window.odPalClose = odPalClose;
        function odPalInit() {
            var inp = document.getElementById('od-palette-input');
            if (!inp) return;
            inp.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') { e.preventDefault(); odPalSel = Math.min(odPalSel + 1, odPalItems.length - 1); odPalPaint(); }
                else if (e.key === 'ArrowUp') { e.preventDefault(); odPalSel = Math.max(odPalSel - 1, 0); odPalPaint(); }
                else if (e.key === 'Enter') { e.preventDefault(); if (odPalItems[odPalSel]) odPalRun(odPalItems[odPalSel].it, true); }
            });
            inp.addEventListener('input', function () { odPalRender(inp.value); });
            document.getElementById('od-palette').addEventListener('mousedown', function (e) { if (e.target.id === 'od-palette') odPalClose(); });
            document.addEventListener('keydown', function (e) {
                var p = document.getElementById('od-palette');
                if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (p && !p.hidden) odPalClose(); else odPalOpen(); }
                else if (p && !p.hidden && e.key === 'Escape') { odPalClose(); e.stopPropagation(); }
            }, true);
        }
        document.addEventListener('keydown', function (e) {
            var p = document.getElementById('od-palette');
            if (!p || p.hidden || e.key !== 'Tab') return;
            var f = [document.getElementById('od-palette-input'), document.getElementById('od-palette-list')].filter(Boolean);
            if (!f.length) return;
            var i = f.indexOf(document.activeElement);
            var next = i < 0 ? (e.shiftKey ? f[f.length - 1] : f[0]) : f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length];
            e.preventDefault(); next.focus();
        });
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odPalInit); else odPalInit();
        })();

        /* ===== v9.157: "Luk/Åbn alt"-knap i header (efter tegnestiften) ===== */
        /* v9.371: knappen spurgte "er nogen lukket?" – Geo's Radius/Rute-vagt holder altid ét kort lukket,
           så den kunne aldrig lukke. Nu: er nogen ÅBEN, luk alle – ellers åbn alle. */
        function odFoldAllToggle() {
            var dets = document.querySelectorAll('main.workspace details.card, details.om-subsection');
            var anyOpen = false;
            dets.forEach(function (d) { if (d.open) anyOpen = true; });
            dets.forEach(function (d) {
                if (anyOpen) d.removeAttribute('open'); else d.setAttribute('open', '');
            });
            odFoldAllSync();
            /* toggle-events opdaterer v9.154-persistensen automatisk; værdier/inputs røres ikke */
        }
        function odFoldAllSync() {
            var btn = document.getElementById('od-foldall-btn');
            if (!btn) return;
            var anyOpen = false;
            document.querySelectorAll('main.workspace details.card, details.om-subsection').forEach(function (d) { if (d.open) anyOpen = true; });
            btn.classList.toggle('od-foldall-open', anyOpen);
            btn.classList.toggle('od-foldall-closed', !anyOpen);
            btn.setAttribute('aria-pressed', String(anyOpen));
            var lang = (document.getElementById('languageSelect') || {}).value || 'da';
            var tr = (typeof translations !== 'undefined' && translations[lang]) || {};
            var tipText = anyOpen
                ? (tr['tab-foldall-close'] || 'Lukker alle åbne kort – dine værdier og indtastninger bevares.')
                : (tr['tab-foldall-tip'] || 'Åbn alle kort – dine værdier og indtastninger bevares.');
            /* v9.468: samme custom tooltip-stil som de øvrige topbar-kontroller - ingen native title */
            if (btn.getAttribute('data-tip') !== tipText) btn.setAttribute('data-tip', tipText);
            btn.classList.add('has-tip');
            btn.removeAttribute('title');
        }
        function odFoldAllTip() { odFoldAllSync(); }
        window.odFoldAllToggle = odFoldAllToggle;
        window.odFoldAllSync = odFoldAllSync;
        (function () {
            function init() {
                odFoldAllSync();
                var sel = document.getElementById('languageSelect');
                if (sel) sel.addEventListener('change', odFoldAllSync);
                document.addEventListener('toggle', function (e) {
                    var t = e.target;
                    if (t && t.tagName === 'DETAILS' && (t.matches('main.workspace details.card') || t.matches('details.om-subsection'))) odFoldAllSync();
                }, true);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();

        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(odUserInit, 0); });
        else setTimeout(odUserInit, 0);

        /* ===== v9.86: tastaturgenveje ===== */
        (function () {
            var OD_TABS = ['generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'api-tab', 'er-map-tab', 'tools-tab', 'dashboard-tab', 'case-tab', 'ai-tab', 'user-tab']; /* v9.350: dashboard efter forbindelsesgraf */
            try {
                document.addEventListener('keydown', function (e) {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        var odKdTgt = e.target;
                        var odKdInField = odKdTgt && (odKdTgt.tagName === 'INPUT' || odKdTgt.tagName === 'TEXTAREA' || odKdTgt.isContentEditable === true);
                        if (!odKdInField) { e.preventDefault(); if (typeof copyDork === 'function') { copyDork(); } return; }
                    }
                    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
                        var m = /^Digit([0-9])$/.exec(e.code || '') || /^([0-9])$/.exec(e.key || '');
                        if (m) {
                            var n = parseInt(m[1], 10);
                            if (n >= 1 && n <= OD_TABS.length) {
                                e.preventDefault();
                                var lis = document.querySelectorAll('.main-tabs li');
                                if (typeof skiftFane === 'function') { skiftFane(OD_TABS[n - 1], lis[n - 1] || null); }
                            }
                        }
                        return;
                    }
                    if (e.key === '/' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
                        var t = e.target;
                        var inField = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable === true);
                        if (!inField) { e.preventDefault(); var inp = document.getElementById('dork-quick'); if (inp && inp.focus) { inp.focus(); } }
                    }
                });
            } catch (e) {}
        })();

        function copyText(text) {
            if (navigator.clipboard && window.isSecureContext) {
                return navigator.clipboard.writeText(text);
            }
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
            return Promise.resolve();
        }

        function b64EncodeUnicode(str) {
            const bytes = new TextEncoder().encode(str);
            let binary = '';
            bytes.forEach(b => binary += String.fromCharCode(b));
            return btoa(binary);
        }
        function b64DecodeUnicode(str) {
            const binary = atob(str);
            const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
            return new TextDecoder().decode(bytes);
        }

        let apiNoticeMsg = '';
        function showApiNotice(msg) {
            apiNoticeMsg = msg;
            const container = document.getElementById('api-results-container');
            container.style.display = 'block';
            container.innerHTML = `<p style="color: #f59e0b;">${esc(msg)}</p>`;
        }

        /* Live preview af hvordan API-URL'er wrappes med CORS-proxyn */
        function updateProxyPreview() {
            const pv = document.getElementById('proxy-preview');
            if (!pv) return;
            const proxyUrl = document.getElementById('api-proxy-url').value.trim();
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            if (!proxyUrl) {
                pv.textContent = dict['proxy-preview-none'] || 'Ingen proxy - forespørgsler sendes direkte';
                return;
            }
            const example = proxyUrl + encodeURIComponent('https://crt.sh/?q=example.com&output=json');
            const shown = example.length > 110 ? example.slice(0, 110) + '…' : example;
            pv.innerHTML = (dict['proxy-preview-used'] || 'Forespørgsler sendes via: {url}').replace('{url}', esc(shown))
                + '<br> ' + esc(dict['proxy-preview-warn'] || 'Offentlige proxy-udbydere kan aflæse al trafik – og de videresender sjældent Authorization/APIKEY/x-apikey-headere, så nøgle-baserede API\'er (Shodan, Censys, SecurityTrails, VirusTotal, GitHub) fejler ofte igennem en proxy. Overvej din egen proxy.');
        }
        window.updateProxyPreview = updateProxyPreview;

        /* Synliggør HTTP-fejl (401 = forkert nøgle, 403 = rate limit/blokering, 5xx = server) i resultatlisten */
        function pushApiError(provider, status) {
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            const msg = (dict['api-err-http'] || '→ HTTP {s} – tjek API-nøgle, rate limit eller CORS-proxy').replace('{s}', status);
            rawApiItems.push({ html: `<div class="api-item"><p style="color:#f59e0b;">[!] ${esc(provider)} ${esc(msg)}</p></div>`, searchableText: `HTTP ${status} ${provider}` });
        }

        function splitExclusions(value) {
            return value.split(/[\s,]+/).map(v => v.trim()).filter(Boolean);
        }

        const DOMAIN_REGEX = /^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9_-]{2,63})+$/i;
        function isValidDomain(d) { return DOMAIN_REGEX.test(d); }

        function cleanQuery(str) {
            let out = str.replace(/\s+/g, ' ').trim();
            let prev;
            do {
                prev = out;
                out = out.replace(/\b(AND|OR)(\s+\1\b)+/gi, '$1');
            } while (out !== prev);
            return out.trim();
        }

        window.addEventListener('DOMContentLoaded', () => {
            try {
                var __odLight = (localStorage.getItem('hugin_theme_v2') || 'light') !== 'dark';
                document.body.classList.toggle('light-theme', __odLight);
            } catch (e) {}

            try { updateDashboardChart(); } catch(e) { console.warn('updateDashboardChart fejlede ved start:', e); }

            const savedLang = odLsGet('dork_engine_lang') || 'en';
            if (document.getElementById('languageSelect')) {
                document.getElementById('languageSelect').value = savedLang;
            }
            skiftSprog(savedLang);
            /* v9.19: sprog-auto-detektion ved opstart - browser-sprog foerst, landekode sekundaert, engelsk sidste default (manuelt valg vinder) */
            odDetectCountryLang();
            /* v9.116: ren boot - soegehiorikken genoprettes ikke; lagret ryddes saa boot altid er default */
            try { odLsDel('dork_engine_history'); } catch (e) {}
            historyList = [];
            renderHistory();
            /* v9.04: ingen browser-dialog ved reload - chippen pulserer, hvis ingen session er aktiv */
            anvendDorkHash();
            updateProxyPreview();

            /* v9.354: sundhedstjekket koerer IKKE laengere automatisk ved boot.
               Det sendte ~20 tredjeparts-kald (crt.sh, Censys, Shodan, Hunter, VirusTotal, ...)
               med dummy-noegler, foer brugeren havde gjort noget som helst. Tjekket koeres nu
               naar Opdateringer-fanen aabnes, eller via knappen "Koer tjek nu". */
            if (typeof updBadgeSet === 'function') updBadgeSet('idle');

            /* v9.340: praecis understregning i hovedmenuen - uafhaengig af :has() og ::after.
               Kun ÉN fane er understreget ad gangen: den hoverede, eller - naar Sessioner-
               popoveret er aabent - Sessioner, ellers den aktive fane. */
            (function () {
                const bar = document.querySelector('.main-tabs');
                if (!bar) return;
                let hoverLi = null;
                function sync() {
                    const lis = Array.prototype.slice.call(bar.querySelectorAll('li'));
                    let target = hoverLi;
                    if (!target || !bar.contains(target)) target = bar.querySelector('li.active');
                    lis.forEach(function (li) {
                        const on = (li === target);
                        li.classList.toggle('od-ul-on', on);
                        li.classList.toggle('od-ul-off', !on);
                    });
                }
                bar.addEventListener('mouseover', function (e) {
                    const li = e.target && e.target.closest ? e.target.closest('li') : null;
                    if (li && bar.contains(li)) { hoverLi = li; sync(); }
                });
                bar.addEventListener('mouseout', function (e) {
                    const li = e.target && e.target.closest ? e.target.closest('li') : null;
                    /* v9.341: ryd kun hover - kald ikke sync her. Ellers naar understregningen
                       at hoppe tilbage til den aktive fane i det par ms, der gaar, mens musen
                       flytter sig fra Sagsstyring til Sessioner (det saa ud som et ryk). */
                    if (li && (!e.relatedTarget || !li.contains(e.relatedTarget))) hoverLi = null;
                });
                bar.addEventListener('mouseleave', function () { hoverLi = null; sync(); });
                bar.addEventListener('click', function () { setTimeout(sync, 0); });

                if (window.MutationObserver) {
                    const mo = new MutationObserver(function () { sync(); });
                    mo.observe(bar, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });

                }
                sync();
                window.odSyncTabUnderline = sync;
            })();

            /* v9.697: fuld tab-semantik - roving tabindex, piletaster, aria-controls/tabpanel */
            (function () {
                var tabs = Array.prototype.slice.call(document.querySelectorAll('.main-tabs li'));
                if (!tabs.length) return;
                function sectionId(tab) { var m = (tab.getAttribute('onclick') || '').match(/skiftFane\('([^']+)'/); return m ? m[1] : ''; }
                function vis() { return tabs.filter(function (t) { return t.getClientRects().length > 0; }); }
                function sync() {
                    var v = vis(); if (!v.length) return;
                    var active = v.filter(function (t) { return t.classList.contains('active') || t.getAttribute('aria-selected') === 'true'; })[0] || v[0];
                    tabs.forEach(function (t) { t.tabIndex = (t === active) ? 0 : -1; });
                }
                tabs.forEach(function (tab) {
                    var sid = sectionId(tab);
                    tab.setAttribute('role', 'tab');
                    if (!tab.id) tab.id = 'od-tab-' + sid;
                    if (sid) {
                        tab.setAttribute('aria-controls', sid);
                        var sec = document.getElementById(sid);
                        if (sec) { sec.setAttribute('role', 'tabpanel'); sec.setAttribute('aria-labelledby', tab.id); }
                    }
                    tab.addEventListener('keydown', function (e) {
                        var v = vis(); if (!v.length) return;
                        var i = v.indexOf(tab); if (i < 0) i = 0;
                        var n = -1;
                        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % v.length;
                        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + v.length) % v.length;
                        else if (e.key === 'Home') n = 0;
                        else if (e.key === 'End') n = v.length - 1;
                        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tab.click(); return; }
                        if (n >= 0) { e.preventDefault(); v[n].focus(); v[n].click(); }
                    });
                    tab.addEventListener('click', function () { setTimeout(sync, 0); });
                });
                sync();
                window.odTabsA11ySync = sync;
            })();
        });

        function odUiIcon(name) {
            var P = { key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>', 'import': '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>' };
            return '<svg class="od-ui-ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || '') + '</svg>';
        }
        function odUiBtnLabel(btn, icon, text) {
            btn.innerHTML = odUiIcon(icon) + '<span></span>';
            btn.querySelector('span').textContent = ' ' + String(text).trim();
        }

        var OD_SNAP_T = {
            title: {da:'Snapshot', en:'Snapshot', de:'Snapshot', es:'Instantánea', zh:'快照', ru:'Снимок'},
            save: {da:'Gem snapshot nu', en:'Save snapshot now', de:'Snapshot jetzt speichern', es:'Guardar instantánea ahora', zh:'立即保存快照', ru:'Сохранить снимок сейчас'},
            restore: {da:'Gendan seneste snapshot', en:'Restore latest snapshot', de:'Letzten Snapshot wiederherstellen', es:'Restaurar última instantánea', zh:'恢复最新快照', ru:'Восстановить последний снимок'},
            exportj: {da:'Eksportér snapshot (JSON)', en:'Export snapshot (JSON)', de:'Snapshot exportieren (JSON)', es:'Exportar instantánea (JSON)', zh:'导出快照 (JSON)', ru:'Экспорт снимка (JSON)'},
            importj: {da:'Importér snapshot', en:'Import snapshot', de:'Snapshot importieren', es:'Importar instantánea', zh:'导入快照', ru:'Импорт снимка'},
            note: {da:'API-nøgler og hemmeligheder indgår ikke.', en:'API keys and secrets are not included.', de:'API-Schlüssel und Geheimnisse sind nicht enthalten.', es:'Las claves API y secretos no se incluyen.', zh:'不包含 API 密钥和机密信息。', ru:'API-ключи и секреты не включаются.'},
            saved: {da:'Snapshot gemt', en:'Snapshot saved', de:'Snapshot gespeichert', es:'Instantánea guardada', zh:'快照已保存', ru:'Снимок сохранён'},
            restored: {da:'Snapshot gendannet', en:'Snapshot restored', de:'Snapshot wiederhergestellt', es:'Instantánea restaurada', zh:'快照已恢复', ru:'Снимок восстановлен'},
            none: {da:'Intet snapshot gemt endnu', en:'No snapshot saved yet', de:'Noch kein Snapshot gespeichert', es:'Aún no hay instantánea guardada', zh:'尚未保存快照', ru:'Снимок ещё не сохранён'},
            invalid: {da:'Ikke en gyldig Hugin-snapshotfil', en:'Not a valid Hugin snapshot file', de:'Keine gültige Hugin-Snapshot-Datei', es:'No es un archivo de instantánea de Hugin válido', zh:'不是有效的 Hugin 快照文件', ru:'Это не файл снимка Hugin'}
        };
