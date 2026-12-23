        function odPalStopPulse() { /* v9.249: JS interval blink, immune to prefers-reduced-motion and animation:!important */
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
            if (sec.id === 'om-tab') return odCaseI18N('om-pal-name', 'About Hugin'); /* v9.259: About Hugin is a modal, not a tab - show the name instead of 'Global' */
            var li = odPalTabNavli(sec.id);
            return li ? ((li.innerText || '').replace(/\s+/g, ' ').trim() || sec.id) : 'Global';
        }
        function odPalCollect(q) {
            var items = [], seen = {};
            function push(label, tab, el, toolId) {
                label = (label || '').replace(/\s+/g, ' ').trim();
                var key = label + '\u00a7' + tab + '\u00a7' + (toolId || '');
                if (!label || seen[key]) return;
                seen[key] = 1; items.push({ label: label, tab: tab, el: el, toolId: toolId || null });
            }
            document.querySelectorAll('.main-tabs li').forEach(function (li) {
                var lb = (li.innerText || '').replace(/\s+/g, ' ').trim();
                if (!lb || !/[a-zA-Z0-9\u00e6\u00f8\u00e5\u00c6\u00d8\u00c5\u4e00-\u9fff\u0400-\u04FF]/.test(lb)) lb = odCaseI18N('tab-user', lb || '');
                push(lb, 'Tab', li);
            });
            document.querySelectorAll('[onclick], button[type=submit], #od-user-clear, #od-user-preset-save, #od-user-preset-del, details > summary, .card > h3').forEach(function (el) {
                if (el.closest('#od-palette') || el.closest('#od-triage') || el.closest('#od-shortcuts-modal') || el.closest('#od-om-modal') || el.closest('.main-tabs') || el.disabled) return;
                if (el.getAttribute('aria-hidden') === 'true' || el.closest('[aria-hidden="true"]')) return; /* v9.244: hide decoration/banners */
                if (el.id === 'od-hist-btn') { /* v9.244: the button dynamically shows the selected history item (dates+search engines) - use a fixed, translated label */
                    push(odCaseI18N('opt-hist-default', 'Previously generated dorks...'), odPalTabName(el.closest('.tab-content')), el); return;
                }
                if (el.id === 'om-open-btn') { /* v9.259: the button shows only an emoji - give it a meaningful, translated label in the palette */
                    push(odCaseI18N('om-pal-doc', 'About Hugin – Documentation'), odCaseI18N('om-pal-name', 'About Hugin'), el); return;
                }
                if (el.id === 'od-shortcuts-btn') {
                    push('Keyboard shortcuts', 'Global', el); return;
                }
                if (el.id === 'od-memo-btn') { /* v9.323: icon button with a meaningful, translated palette name */
                    push(odCaseI18N('memo-pal', 'Checklist / notes'), odCaseI18N('om-pal-name', 'About Hugin'), el); return;
                }
                if (el.getAttribute('onclick') === 'huginCaseDemoLoad()') { /* v9.698: demo case always reachable from palette */
                    push('Try a demo case', 'Cases', el); return;
                }
                var label = '';
                if (el.querySelector && el.querySelector('.eng-type-badge')) { /* v9.243: the engine button's API/URL badge is decoration, not a label */
                    var cl = el.cloneNode(true); var bg = cl.querySelector('.eng-type-badge'); if (bg) bg.remove();
                    label = (cl.textContent || '').replace(/\s+/g, ' ').trim();
                }
                label = label || (el.innerText || '').replace(/\s+/g, ' ').trim() || el.getAttribute('title') || el.getAttribute('aria-label') || el.value || '';
                if (label.length > 100) { /* v9.244: wrapper elements that gather dynamic/whole text are not discrete functions */
                    label = (el.getAttribute('title') || '').replace(/\s+/g, ' ').trim() || (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim() || '';
                    if (!label || label.length > 100) return;
                }
                push(label, odPalTabName(el.closest('.tab-content')), el);
            });
            if (odPalNorm(q || '')) {
                document.querySelectorAll('.od-hub').forEach(function (hub) {
                    var hs = hub.querySelector(':scope > summary h3, :scope > summary > span');
                    var hubTitle = hs ? (hs.textContent || '').replace(/\s+/g, ' ').trim() : 'Hub';
                    hub.querySelectorAll(':scope > .od-hub-tabs > .od-hub-tab').forEach(function (btn) {
                        var panel = btn.getAttribute('aria-controls') ? document.getElementById(btn.getAttribute('aria-controls')) : null;
                        var card = panel ? panel.querySelector(':scope > .od-hub-slot > *') : null;
                        if (card && card.id) push((btn.textContent || '').trim(), hubTitle, btn, card.id);
                    });
                });
            }
            /* every card is reachable: hub members beyond the first card and standalone cards */
            document.querySelectorAll('.tab-content .card[id]').forEach(function (card) {
                if (items.some(function (it) { return it.toolId === card.id || (it.el && it.el.closest && it.el.closest('#' + card.id)); })) return;
                var t = card.querySelector(':scope > h3, :scope > summary h3, h3, summary');
                var lb = t ? String(t.textContent || '').replace(/\s+/g, ' ').trim() : '';
                push((lb || card.id).slice(0, 80), odPalTabName(card.closest('.tab-content')), card, card.id);
            });
            return items;
        }
        window.odPalCollectAll = function () { return odPalCollect(''); };
        function odPalNorm(x) { /* v9.252: hyphens, slashes and the like equal spaces in search - 'hash generator' must hit 'Hash-generator' */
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
            odPalCollect(q).forEach(function (it) { var sc = odPalMatch(q, it.label + ' ' + it.tab); if (sc) scored.push({ it: it, sc: sc }); });
            scored.sort(function (a, b) { return (b.sc - a.sc) || a.it.label.localeCompare(b.it.label); });
            odPalItems = scored.slice(0, 60); odPalSel = 0; list.innerHTML = '';
            if (!odPalItems.length) { var li = document.createElement('li'); li.className = 'od-palette-empty'; li.setAttribute('role', 'option'); li.setAttribute('aria-disabled', 'true'); li.textContent = odCaseI18N('od-pal-empty', 'No functions match'); list.appendChild(li); return; }
            odPalItems.forEach(function (o, i) {
                var li = document.createElement('li'); li.textContent = o.it.label; li.id = 'od-pal-opt-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
                var b = document.createElement('span'); b.className = 'od-palette-tab'; b.textContent = o.it.tab; li.appendChild(b);
                li.onmousedown = function (ev) { ev.preventDefault(); odPalRun(o.it, true); }; /* v9.246: mouse clicks also pulse until opened */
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
            if (it.toolId) {
                setTimeout(function () {
                    try { if (window.odOpenTool) window.odOpenTool(it.toolId, {}); else if (window.odHubShowCard) window.odHubShowCard(it.toolId); } catch (e) { }
                    try { it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { it.el.scrollIntoView(); } catch (e2) { } }
                    if (kunFokus) {
                        try { it.el.focus(); } catch (e) { }
                        try { odPalStopPulse(); } catch (e) { }
                        odPalPulseEl = it.el;
                        var pOn = true;
                        try { it.el.style.borderRadius = '14px'; it.el.style.boxShadow = '0 0 0 8px rgba(56,189,248,.3)'; } catch (e) { }
                        odPalPulseTimer = setInterval(function () { pOn = !pOn; try { it.el.style.boxShadow = pOn ? '0 0 0 8px rgba(56,189,248,.3)' : '0 0 0 0 rgba(56,189,248,0)'; } catch (e) { } }, 1300);
                        it.el.addEventListener('click', odPalStopPulse, { once: true });
                        document.addEventListener('mousedown', odPalStopPulse, { once: true });
                    } else {
                        try { it.el.classList.remove('od-flash'); void it.el.offsetWidth; it.el.classList.add('od-flash'); setTimeout(function () { it.el.classList.remove('od-flash'); }, 1500); } catch (e) { }
                    }
                }, 90);
                return;
            }
            if (it.el.id === 'om-open-btn') { try { it.el.click(); } catch (e) { } return; } /* v9.259: the About Hugin button opens the modal directly - no pulse */
            if (it.el.getAttribute && it.el.getAttribute('onclick') === 'huginCaseDemoLoad()') { try { window.huginCaseDemoLoad(); } catch (e) { } return; } /* v9.698: load demo case directly */
            if (sec && sec.id === 'om-tab') { var omb = document.getElementById('om-open-btn'); if (omb) { try { omb.click(); } catch (e) { } } } /* v9.259: measure inside the About Hugin modal - open the modal first, otherwise the element is hidden */
            else if (sec && !sec.classList.contains('active')) { var li = odPalTabNavli(sec.id); if (li) li.click(); }
            setTimeout(function () {
                try { it.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { try { it.el.scrollIntoView(); } catch (e2) { } }
                if (kunFokus) { /* v9.247: Enter/mouse click in the palette: focus + persistent pulsing until opened. Inline style overrides the CSS cascade */
                    try { it.el.focus(); } catch (e) { }
                    var det = it.el.closest ? it.el.closest('details') : null;
                    var pulseTarget = (det && !det.open) ? (det.querySelector('summary') || det) : it.el;
                    try { odPalStopPulse(); } catch (e) { }
                    odPalPulseEl = pulseTarget;
                    var pOn = true;
                    try { pulseTarget.style.borderRadius = '14px'; pulseTarget.style.boxShadow = '0 0 0 8px rgba(56,189,248,.3)'; } catch (e) { } /* v9.257: the ring follows the card's rounded corners */
                    odPalPulseTimer = setInterval(function () { pOn = !pOn; try { pulseTarget.style.boxShadow = pOn ? '0 0 0 8px rgba(56,189,248,.3)' : '0 0 0 0 rgba(56,189,248,0)'; } catch (e) { } }, 1300); /* v9.254: further slower pulse on request - about 1.3 seconds per beat - and the ring is now thinner (4px instead of 8px) */
                    if (det && !det.open) { det.addEventListener('toggle', function h() { if (det.open) { odPalStopPulse(); det.removeEventListener('toggle', h); } }); }
                    pulseTarget.addEventListener('click', odPalStopPulse, { once: true });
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
            inp.placeholder = odCaseI18N('od-pal-ph', 'Search all features…');
            document.getElementById('od-palette-hint').textContent = odCaseI18N('od-pal-hint', '\u2191\u2193 select \u00b7 Enter run \u00b7 Esc close');
            odPalRender(''); inp.focus(); try { inp.scrollIntoView({ block: 'center' }); } catch (e) { } /* v9.250: safety in case the palette is not in the viewport */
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

        /* ===== v9.157: "Close/Open all" button in the header (after the pin) ===== */
        /* v9.371: the button asked "is anything closed?" – Geo's Radius/Route guard always keeps one card closed,
           so it could never close. Now: if anything is OPEN, close all – otherwise open all. */
        function odFoldAllToggle() {
            var dets = Array.prototype.slice.call(document.querySelectorAll('main.workspace details.card, details.om-subsection')).filter(function (d) { return !d.hasAttribute('data-od-hub-member'); });
            var anyOpen = false;
            dets.forEach(function (d) { if (d.open) anyOpen = true; });
            dets.forEach(function (d) {
                if (anyOpen) d.removeAttribute('open'); else d.setAttribute('open', '');
            });
            odFoldAllSync();
            /* toggle events update the v9.154 persistence automatically; values/inputs are not touched */
        }
        function odFoldAllSync() {
            var btn = document.getElementById('od-foldall-btn');
            if (!btn) return;
            var anyOpen = false;
            document.querySelectorAll('main.workspace details.card:not([data-od-hub-member]), details.om-subsection').forEach(function (d) { if (d.open) anyOpen = true; });
            btn.classList.toggle('od-foldall-open', anyOpen);
            btn.classList.toggle('od-foldall-closed', !anyOpen);
            btn.setAttribute('aria-pressed', String(anyOpen));
            var lang = (document.getElementById('languageSelect') || {}).value || 'en';
            var tr = (typeof translations !== 'undefined' && translations[lang]) || {};
            var tipText = anyOpen
                ? (tr['tab-foldall-close'] || 'Closes all open cards – your values and input are preserved.')
                : (tr['tab-foldall-tip'] || 'Opens all cards – your values and input are preserved.');
            /* v9.468: same custom tooltip style as the other topbar controls - no native title */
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

        /* ===== v9.86: keyboard shortcuts ===== */
        (function () {
            var OD_TABS = ['dashboard-tab', 'generator-tab', 'geo-tab', 'bc-net-tab', 'bc-img-tab', 'bc-id-tab', 'er-map-tab', 'case-tab', 'ai-tab', 'api-tab', 'user-tab', 'tools-tab']; /* dashboard first: it is the landing overview */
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
                                if (typeof odSwitchTab === 'function') { odSwitchTab(OD_TABS[n - 1], lis[n - 1] || null); }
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

        /* Live preview of how API URLs are wrapped with the CORS proxy */
        function updateProxyPreview() {
            const pv = document.getElementById('proxy-preview');
            if (!pv) return;
            const proxyUrl = document.getElementById('api-proxy-url').value.trim();
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            if (!proxyUrl) {
                pv.textContent = dict['proxy-preview-none'] || 'No proxy – requests are sent directly';
                return;
            }
            const example = proxyUrl + encodeURIComponent('https://crt.sh/?q=example.com&output=json');
            const shown = example.length > 110 ? example.slice(0, 110) + '…' : example;
            pv.innerHTML = (dict['proxy-preview-used'] || 'Requests are sent via: {url}').replace('{url}', esc(shown))
                + '<br> ' + esc(dict['proxy-preview-warn'] || 'Public proxy providers can read all traffic – and they rarely forward Authorization/APIKEY/x-apikey headers, so key-based APIs (Shodan, Censys, SecurityTrails, VirusTotal, GitHub) often fail through a proxy. Consider your own proxy.');
        }
        window.updateProxyPreview = updateProxyPreview;

        /* Surface HTTP errors (401 = wrong key, 403 = rate limit/block, 5xx = server) in the result list */
        function pushApiError(provider, status) {
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            const msg = (dict['api-err-http'] || '→ HTTP {s} – check API key, rate limit or CORS proxy').replace('{s}', status);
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

            try { updateDashboardChart(); } catch(e) { console.warn('updateDashboardChart failed at startup:', e); }

            const savedLang = odLsGet('dork_engine_lang') || 'en';
            if (document.getElementById('languageSelect')) {
                document.getElementById('languageSelect').value = savedLang;
            }
            switchLanguage(savedLang);
            /* v9.19: language auto-detection at startup - browser language first, country code second, English as last default (manual choice wins) */
            odApplyEnglish();
            /* v9.116: clean boot - search history is not restored; storage is cleared so boot is always default */
            try { odLsDel('dork_engine_history'); } catch (e) {}
            historyList = [];
            renderHistory();
            /* v9.04: no browser dialog on reload - the chip pulses if no session is active */
            anvendDorkHash();
            updateProxyPreview();

            /* v9.354: the health check no longer runs automatically at boot.
               It sent ~20 third-party calls (crt.sh, Censys, Shodan, Hunter, VirusTotal, ...)
               with dummy keys before the user had done anything. The check now runs
               when the Updates tab is opened, or via the "Run check now" button. */
            if (typeof updBadgeSet === 'function') updBadgeSet('idle');

            /* v9.340: precise underline in the main menu - independent of :has() and ::after.
               Only ONE tab is underlined at a time: the hovered one, or - when the Sessions
               popover is open - Sessions, otherwise the active tab. */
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
                    /* v9.341: clear hover only - do not call sync here. Otherwise the underline
                       would jump back to the active tab in the few ms it takes while the mouse
                       moves from Case Management to Sessions (it looked like a jolt). */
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

            /* v9.697: full tab semantics - roving tabindex, arrow keys, aria-controls/tabpanel */
            (function () {
                var tabs = Array.prototype.slice.call(document.querySelectorAll('.main-tabs li'));
                if (!tabs.length) return;
                function sectionId(tab) { var m = (tab.getAttribute('onclick') || '').match(/odSwitchTab\('([^']+)'/); return m ? m[1] : ''; }
                function visibleTabs() { return tabs.filter(function (t) { return t.getClientRects().length > 0; }); }
                function sync() {
                    var v = visibleTabs(); if (!v.length) return;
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
                        var v = visibleTabs(); if (!v.length) return;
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
            title: {en:'Snapshot'},
            save: {en:'Save snapshot now'},
            restore: {en:'Restore latest snapshot'},
            exportj: {en:'Export snapshot (JSON)'},
            importj: {en:'Import snapshot'},
            note: {en:'API keys and secrets are not included.'},
            saved: {en:'Snapshot saved'},
            restored: {en:'Snapshot restored'},
            none: {en:'No snapshot saved yet'},
            invalid: {en:'Not a valid Hugin snapshot file'}
        };
