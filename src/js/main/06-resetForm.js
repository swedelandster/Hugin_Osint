        function resetForm() {
            document.querySelectorAll('#generator-tab input[type="text"], #generator-tab input[type="date"], #generator-tab textarea:not(#session-notes)').forEach(i => i.value = '');
            document.querySelectorAll('#generator-tab select').forEach(s => s.selectedIndex = 0);
            const subChk = document.getElementById('dork-subdomains'); if (subChk) subChk.checked = false;
            ['od-gp-num','od-gp-safe','od-gp-sort'].forEach(function(id){ var c = document.getElementById(id); if (c) c.checked = false; });
            /* Nulstil også til enkelt-søgning og ryd batch-feltets tilstand */
            odSetMode('single');
            const additive = document.getElementById('preset-additive');
            if (additive) additive.checked = false;
            updateDork();
        }

        /* Logo-klik = fuld nulstilling: formular, historik, motorvalg, kategori-filter, kort og API-boks */
        function resetAllParameters() {
            const currentLang = document.getElementById('languageSelect') ? document.getElementById('languageSelect').value : 'da';
            const dict = translations[currentLang] || translations['en'];
            if (!confirm(dict['logo-reset-confirm'] || 'Nulstil alt? Alle felter, motorvalg og filtre ryddes.')) return;
            resetForm();
            if (typeof clearHistory === 'function') clearHistory();
            clearEngineSelection();
            /* Kategori-filter tilbage til default: ALLE motorer vises */
            document.querySelectorAll('#engine-legend .lg-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('#search-engine-list .engine-btn').forEach(b => b.classList.remove('cat-hide'));
            if (typeof gtClearMap === 'function') gtClearMap();
            /* Dokumentations-fanen tilbage til default (foerste sektion + ryddet soegning) */
            if (typeof OD_DOC !== 'undefined' && OD_DOC.length && typeof odDocNav === 'function') {
                try {
                    odDocActive = OD_DOC[0].id;
                    var odDs = document.getElementById('od-doc-search');
                    if (odDs) odDs.value = '';
                    odDocNav();
                    odDocPanel();
                } catch (e) { console.warn('doc-reset:', e); }
            }
            const apiBox = document.getElementById('api-results-container');
            if (apiBox) { apiBox.style.display = 'none'; apiBox.innerHTML = ''; }
            rawApiItems = [];
            apiNoticeMsg = '';
            skiftFane('generator-tab', document.querySelector('.main-tabs li'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function addToHistory(dorkStr) {
            if (!historyList.includes(dorkStr)) {
                historyList.unshift(dorkStr);
                if (historyList.length > 15) historyList.pop();
                renderHistory();
                try { odLsSet('dork_engine_history', JSON.stringify(historyList)); } catch (e) { }
            }
        }

        function renderHistory() {
            const sel = document.getElementById('dork-history');
            if (!sel) return;
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            sel.innerHTML = `<option value="" data-key="opt-hist-default">${dict["opt-hist-default"]}</option>`;
            historyList.forEach(item => {
                const opt = document.createElement('option');
                opt.value = item;
                opt.innerText = item;
                sel.appendChild(opt);
            });
            odHistRefresh();
        }

        /* ===== v9.28: custom Session Historik-dropdown (native select-popup ligger bag indhold paa Linux) ===== */
        function odHistBtnLabel(txt) {
            const bl = document.getElementById('od-hist-btn-txt');
            if (bl) bl.textContent = (txt && txt.length > 70) ? txt.slice(0, 67) + '...' : (txt || '');
        }
        function odHistRefresh() {
            const sel = document.getElementById('dork-history');
            if (!sel) return;
            const o = sel.options[sel.selectedIndex] || sel.options[0];
            odHistBtnLabel(o ? o.text : '');
            odHistRender();
        }
        function odHistRender() {
            const pop = document.getElementById('od-hist-pop');
            const sel = document.getElementById('dork-history');
            if (!pop || !sel) return;
            const selTxt = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
            while (pop.firstChild) pop.removeChild(pop.firstChild);
            if (sel.options.length <= 1) {
                const em = document.createElement('div');
                em.className = 'od-hist-empty';
                em.textContent = sel.options[0] ? sel.options[0].text : '';
                pop.appendChild(em);
                return;
            }
            Array.from(sel.options).forEach(function (opt) {
                if (!opt.value) return;
                const it = document.createElement('div');
                it.className = 'od-hist-item' + (opt.text === selTxt ? ' od-hist-active' : '');
                it.textContent = opt.value;
                it.title = opt.value;
                it.addEventListener('click', function () {
                    const s2 = document.getElementById('dork-history');
                    s2.value = opt.value;
                    loadHistoryItem(s2);
                    odHistBtnLabel(opt.value);
                    odCloseHistPop();
                });
                pop.appendChild(it);
            });
        }
        function odCloseHistPop() {
            const p = document.getElementById('od-hist-pop');
            if (p) p.style.display = 'none';
        }
        function odToggleHistPop(ev) {
            if (ev) ev.stopPropagation();
            let pop = document.getElementById('od-hist-pop');
            const btn = document.getElementById('od-hist-btn');
            if (!btn) return;
            /* v9.48 fix: #od-hist-pop blev aldrig oprettet - popoveren kunne derfor aldrig aabne. Lazy-create her. */
            if (!pop) {
                pop = document.createElement('div');
                pop.id = 'od-hist-pop';
                pop.className = 'od-hist-pop';
                document.body.appendChild(pop);
            }
            if (pop.style.display === 'block') { pop.style.display = 'none'; return; }
            odHistRender();
            if (pop.parentElement !== document.body) document.body.appendChild(pop);
            const r = btn.getBoundingClientRect();
            pop.style.display = 'block';
            pop.style.width = Math.max(r.width, 240) + 'px';
            pop.style.left = Math.min(r.left, window.innerWidth - 260) + 'px';
            odPopPlace(pop, r); /* v9.71 */
        }
        document.addEventListener('click', function (ev) {
            const pop = document.getElementById('od-hist-pop');
            const btn = document.getElementById('od-hist-btn');
            if (!pop || pop.style.display !== 'block') return;
            if (btn && btn.contains(ev.target)) return;
            if (pop.contains(ev.target)) return;
            odCloseHistPop();
        });
        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') odCloseHistPop();
        });
        window.addEventListener('resize', odCloseHistPop);

        /* ===== v9.29: alle resterende native selects -> egen dropdown ===== */
        const OD_CS_IDS = ['languageSelect', 'dork-preset-category', 'dork-filetype', 'api-provider-select', 'dash-compare-select'];
        let odCsCurrent = null;

        /* v9.362: én farve pr. kategori i preset-listen */
        const OD_CS_CAT_COLORS = ['#22d3ee', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#60a5fa', '#f472b6', '#fb923c', '#4ade80', '#2dd4bf', '#c084fc', '#facc15'];
        function odCsSel(id) { return document.getElementById(id); }
        function odCsBtn(id) { return document.getElementById('od-cs-btn-' + id); }
        function odCsLabelOf(sel) {
            const o = sel.options[sel.selectedIndex] || sel.options[0];
            return o ? o.text : '';
        }
        var OD_FLAG_SVG = {
            da: {vb:'0 0 37 28', body:'<rect width="37" height="28" fill="#C8102E"/><rect x="12" width="5" height="28" fill="#fff"/><rect y="11.5" width="37" height="5" fill="#fff"/>'},
            en: {vb:'0 0 60 30', body:'<rect width="60" height="30" fill="#012169"/><path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0L60 30M60 0L0 30" stroke="#C8102E" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/>'},
            de: {vb:'0 0 5 3', body:'<rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#DD0000"/><rect y="2" width="5" height="1" fill="#FFCE00"/>'},
            es: {vb:'0 0 3 2', body:'<rect width="3" height="2" fill="#AA151B"/><rect y="0.5" width="3" height="1" fill="#F1BF00"/>'},
            zh: {vb:'0 0 30 20', body:'<rect width="30" height="20" fill="#DE2910"/><polygon fill="#FFDE00" points="5.00,2.00 5.73,3.99 7.85,4.07 6.19,5.39 6.76,7.43 5.00,6.25 3.24,7.43 3.81,5.39 2.15,4.07 4.27,3.99"/><polygon fill="#FFDE00" points="10.00,1.00 10.24,1.68 10.95,1.69 10.38,2.12 10.59,2.81 10.00,2.40 9.41,2.81 9.62,2.12 9.05,1.69 9.76,1.68"/><polygon fill="#FFDE00" points="11.50,3.00 11.74,3.68 12.45,3.69 11.88,4.12 12.09,4.81 11.50,4.40 10.91,4.81 11.12,4.12 10.55,3.69 11.26,3.68"/><polygon fill="#FFDE00" points="11.50,5.50 11.74,6.18 12.45,6.19 11.88,6.62 12.09,7.31 11.50,6.90 10.91,7.31 11.12,6.62 10.55,6.19 11.26,6.18"/><polygon fill="#FFDE00" points="10.00,7.00 10.24,7.68 10.95,7.69 10.38,8.12 10.59,8.81 10.00,8.40 9.41,8.81 9.62,8.12 9.05,7.69 9.76,7.68"/>'},
            ru: {vb:'0 0 9 6', body:'<rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039A6"/><rect y="4" width="9" height="2" fill="#D52B1E"/>'}
        };
        function odFlagSvg(code) {
            var f = OD_FLAG_SVG[code] || OD_FLAG_SVG.da;
            return '<svg class="od-flag-ic" viewBox="' + f.vb + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + f.body + '</svg>';
        }
        function odCsSyncAll() {
            OD_CS_IDS.forEach(function (id) {
                const sel = odCsSel(id), btn = odCsBtn(id);
                if (sel && btn) {
                    const tx = btn.querySelector('.od-cs-txt');
                    if (tx) {
                        if (id === 'languageSelect') { tx.innerHTML = odFlagSvg(sel.value); btn.setAttribute('aria-label', odCsLabelOf(sel)); btn.removeAttribute('title'); }
                        else tx.textContent = odCsLabelOf(sel);
                    }
                }
            });
        }
        function odCsClose() {
            const p = document.getElementById('od-cs-pop');
            if (p) p.style.display = 'none';
            odCsCurrent = null;
        }
        function odCsRender() {
            const sel = odCsSel(odCsCurrent);
            const pop = document.getElementById('od-cs-pop');
            if (!sel || !pop) return;
            while (pop.firstChild) pop.removeChild(pop.firstChild);
            /* v9.71: soegefelt i toppen af lister med mange valg (presets, API-udbydere) */
            if (sel.options && sel.options.length > 20) {
                const sr = document.createElement('input');
                sr.type = 'search';
                sr.className = 'od-cs-search';
                sr.placeholder = '';
                sr.setAttribute('autocomplete', 'off');
                sr.addEventListener('input', function () {
                    const q = (sr.value || '').trim().toLowerCase();
                    if (window.__odCsCollapsible && odCsCurrent === 'dork-preset-category') {
                        /* v9.187/9.190: accordion-mode med subkategorier: rekursivt soegefilter */
                        function fb(body) {
                            if (!body) return 0;
                            let hits = 0;
                            Array.prototype.forEach.call(body.children, function (it) {
                                const cl = it.className || '';
                                if (cl.indexOf('od-cs-collapsible') > -1) {
                                    const n = fb(it.nextElementSibling);
                                    if (!q) { odCsCollapseGroup(it, false); it.style.display = ''; }
                                    else { it.style.display = n ? '' : 'none'; odCsCollapseGroup(it, n > 0); }
                                    if (n) hits++;
                                } else if (cl.indexOf('od-cs-sub-body') > -1 || cl.indexOf('od-cs-group-body') > -1) {
                                    /* v9.190 rettelse: en body-beholder styres allerede via sin tilhorende header og maa ikke faa display sat som et almindeligt item */
                                } else {
                                    const hit = !q || (it.textContent || '').toLowerCase().indexOf(q) > -1;
                                    it.style.display = hit ? '' : 'none';
                                    if (hit) hits++;
                                }
                            });
                            return hits;
                        }
                        Array.prototype.forEach.call(pop.children, function (ch2) {
                            if (ch2 === sr) return;
                            if ((ch2.className || '').indexOf('od-cs-group') === 0 && (ch2.className || '').indexOf('od-cs-group-body') === -1) {
                                const body = ch2.nextElementSibling;
                                const hits = (body && (body.className || '').indexOf('od-cs-group-body') === 0) ? fb(body) : 0;
                                if (!q) { odCsCollapseGroup(ch2, false); ch2.style.display = ''; return; }
                                ch2.style.display = hits ? '' : 'none';
                                odCsCollapseGroup(ch2, hits > 0);
                            }
                        });
                        return;
                    }
                    let lastGroup = null, lastGroupCount = 0;
                    Array.prototype.forEach.call(pop.children, function (ch2) {
                        if (ch2 === sr) return;
                        if ((ch2.className || '').indexOf('od-cs-group') === 0) {
                            lastGroup = ch2; lastGroupCount = 0; ch2.style.display = 'none'; return;
                        }
                        const hit = !q || (ch2.textContent || '').toLowerCase().indexOf(q) > -1;
                        ch2.style.display = hit ? '' : 'none';
                        if (hit && lastGroup) lastGroupCount++;
                        if (lastGroup) lastGroup.style.display = lastGroupCount ? '' : 'none';
                    });
                });
                sr.addEventListener('keydown', function (e2) { if (e2.key === 'Escape') { sr.value = ''; sr.dispatchEvent(new Event('input')); e2.stopPropagation(); } });
                sr.addEventListener('click', function (e2) { e2.stopPropagation(); });
                pop.appendChild(sr);
            }
            const selTxt = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : '';
            function addItem(opt, target) {
                const tgt = target || pop;
                const it = document.createElement('div');
                it.className = 'od-cs-item' + (opt.text === selTxt ? ' od-cs-active' : '');
                if (odCsCurrent === 'languageSelect') { it.innerHTML = odFlagSvg(opt.value); it.classList.add('od-cs-flagitem'); }
                else it.textContent = opt.text || opt.value; /* v9.71: fald tilbage til value, saa raekken aldrig staar blank */
                it.title = opt.text || opt.value;
                it.addEventListener('click', function () {
                    const s2 = odCsSel(odCsCurrent);
                    s2.value = opt.value;
                    try { s2.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { if (typeof s2.onchange === 'function') s2.onchange.call(s2, { target: s2 }); }
                    odCsSyncAll();
                    odCsClose();
                });
                tgt.appendChild(it);
            }
            /* v9.187: preset-listen viser KUN kategorier; klik folderr gruppen ud (accordion) */
            window.__odCsCollapsible = (odCsCurrent === 'dork-preset-category');
            window.odCsCollapseGroup = function (g, open) {
                const body = g.nextElementSibling;
                g.classList.toggle('od-cs-open', !!open);
                if (body) body.style.display = open ? '' : 'none';
            };
            let odCsGi = 0;
            Array.from(sel.children).forEach(function (ch) {
                if (ch.tagName === 'OPTGROUP') {
                    const g = document.createElement('div');
                    if (window.__odCsCollapsible) {
                        g.className = 'od-cs-group od-cs-collapsible';
                        g.style.setProperty('--cat', OD_CS_CAT_COLORS[odCsGi++ % OD_CS_CAT_COLORS.length]);
                        g.innerHTML = '<span class="od-cs-chev">&#9656;</span> ' + (ch.label || '') + '<span class="od-cs-count">' + ch.children.length + '</span>';
                        g.title = ch.label || '';
                        g.addEventListener('click', function (e2) {
                            e2.stopPropagation();
                            odCsCollapseGroup(g, !g.classList.contains('od-cs-open'));
                        });
                        pop.appendChild(g);
                        const gb = document.createElement('div');
                        gb.className = 'od-cs-group-body';
                        gb.style.display = 'none';
                        pop.appendChild(gb);
                        /* v9.190: optioner med data-sub faar en sammenklappelig subkategori-header (fx Billeder & RAW) */
                        var subKey = null, subHdr = null, subBody = null;
                        Array.from(ch.children).forEach(function (o) {
                            var sk = (o.getAttribute ? o.getAttribute('data-sub') : null);
                            if (sk) {
                                if (sk !== subKey) {
                                    subKey = sk; subHdr = null; subBody = null;
                                    subHdr = document.createElement('div');
                                    subHdr.className = 'od-cs-collapsible od-cs-subgroup';
                                    var lbl = sk;
                                    try { var L0 = document.getElementById('languageSelect').value; lbl = (translations[L0] && translations[L0]['sub-' + sk]) || (translations['da'] && translations['da']['sub-' + sk]) || sk; } catch (e3) {}
                                    subHdr.innerHTML = '<span class="od-cs-chev">&#9656;</span> ' + lbl;
                                    subHdr.addEventListener('click', function (e2) { e2.stopPropagation(); odCsCollapseGroup(subHdr, !subHdr.classList.contains('od-cs-open')); });
                                    gb.appendChild(subHdr);
                                    subBody = document.createElement('div');
                                    subBody.className = 'od-cs-sub-body';
                                    subBody.style.display = 'none';
                                    gb.appendChild(subBody);
                                }
                                addItem(o, subBody);
                            } else {
                                addItem(o, gb);
                            }
                        });
                    } else {
                        g.className = 'od-cs-group';
                        g.textContent = ch.label || '';
                        pop.appendChild(g);
                        Array.from(ch.children).forEach(function (o) { addItem(o); });
                    }
                } else if (ch.tagName === 'OPTION') {
                    addItem(ch);
                }
            });
        }
        /* v9.71: faelles placering af popovers. Foer blev top sat til Math.min(r.bottom + 6, window.innerHeight - 60),
           hvilket klemt popuppen fast i skærmens underkant, naar knappen sad lavt - kun en lille slids var synlig,
           og man kunne hverken scrolle eller vaelge. Nu: fold OP over knappen, hvis der ikke er plads nedenunder. */
        function odPopPlace(pop, r) {
            const ph = pop.offsetHeight || 320;
            let top = r.bottom + 6;
            if (top + ph > window.innerHeight - 12) {
                const up = r.top - 6 - ph;
                top = (up >= 10) ? up : Math.max(12, window.innerHeight - 12 - ph);
            }
            pop.style.top = Math.max(10, top) + 'px';
        }
        function odCsToggle(ev, id) {
            if (ev) ev.stopPropagation();
            const pop = document.getElementById('od-cs-pop');
            const btn = odCsBtn(id);
            if (!pop || !btn) return;
            if (pop.style.display === 'block' && odCsCurrent === id) { odCsClose(); return; }
            odCsCurrent = id;
            odCsRender();
            if (id === 'dork-preset-category') {
                /* v9.363: preset-kategorier er en rigtig dropdown: åbner under feltet og skubber indholdet ned */
                btn.insertAdjacentElement('afterend', pop);
                pop.classList.add('od-cs-inline');
                pop.style.display = 'block';
                pop.style.width = '';
                pop.style.left = '';
                pop.style.top = '';
                return;
            }
            pop.classList.remove('od-cs-inline');
            if (pop.parentElement !== document.body) document.body.appendChild(pop);
            const r = btn.getBoundingClientRect();
            pop.style.display = 'block';
            pop.style.width = Math.max(r.width, 180) + 'px';
            pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - r.width - 16)) + 'px';
            odPopPlace(pop, r); /* v9.71 */
        }
        function odCsBuild() {
            OD_CS_IDS.forEach(function (id) {
                const sel = odCsSel(id);
                if (!sel || sel.dataset.odCs === '1') return;
                sel.dataset.odCs = '1';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.id = 'od-cs-btn-' + id;
                btn.className = 'od-cs-btn';
                var odFlag = (id === 'languageSelect');
                btn.innerHTML = odFlag ? '<span class="od-cs-txt"></span>' : '<span class="od-cs-txt"></span><span class="od-caret">&#9662;</span>';
                if (odFlag) btn.classList.add('od-cs-flag');
                btn.addEventListener('click', function (ev) { odCsToggle(ev, id); });
                sel.insertAdjacentElement('afterend', btn);
                sel.style.display = 'none';
            });
            const pop = document.createElement('div');
            pop.id = 'od-cs-pop';
            pop.className = 'od-cs-pop';
            document.body.appendChild(pop);
            odCsSyncAll();
        }
        document.addEventListener('click', function (ev) {
            const pop = document.getElementById('od-cs-pop');
            if (!pop || pop.style.display !== 'block') { odCsSyncAll(); return; }
            if (ev.target.closest && ev.target.closest('.od-cs-btn')) return;
            if (pop.contains(ev.target)) return;
            odCsClose();
        });
        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape') odCsClose();
        });
        window.addEventListener('resize', odCsClose);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odCsBuild);
        else odCsBuild();

        /* Session-modul fjernet – kun sprog- og kryptohjælpere bevaret til øvrige funktioner */
        var odBakHandle = null;
        async function odBakPerm() { return false; }
