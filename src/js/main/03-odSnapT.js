        function odSnapT(k) {
            var L = odLsGet('dork_engine_lang') || 'da';
            var d = OD_SNAP_T[k] || {};
            return d[L] || d.en || d.en || k;
        }
        var OD_SNAP_LS_KEYS = ['dork_engine_theme', 'dork_engine_lang', 'dork_engine_lang_manual', 'dash_period', 'od_tools_group', 'od_sandbox', 'od-tips-off', 'od_local_tool'];
        var OD_SNAP_SECRET = /key|token|secret|pass/i;
        function odSnapCollect() {
            var ls = {};
            OD_SNAP_LS_KEYS.forEach(function (k) { var v = odLsGet(k); if (v !== null) ls[k] = v; });
            try {
                for (var i = 0; i < localStorage.length; i++) {
                    var k = localStorage.key(i);
                    if (k && k.indexOf('od_eng_open_') === 0) ls[k] = localStorage.getItem(k);
                }
            } catch (e) { }
            var form = {};
            document.querySelectorAll('select[id], input[id]').forEach(function (el) {
                if (!el.id || el.id === 'languageSelect' || OD_SNAP_SECRET.test(el.id)) return;
                var t = (el.type || '').toLowerCase();
                if (el.tagName === 'SELECT') { form[el.id] = { v: el.value }; return; }
                if (t === 'checkbox' || t === 'radio') { form[el.id] = { c: !!el.checked }; return; }
                if (t === 'number' || t === 'range') form[el.id] = { v: el.value };
            });
            return { ls: ls, form: form };
        }
        function odSnapApply(data) {
            var ls = (data && data.ls) || {}, form = (data && data.form) || {};
            Object.keys(ls).forEach(function (k) { if (!OD_SNAP_SECRET.test(k)) odLsSet(k, ls[k]); });
            var langSel = document.getElementById('languageSelect');
            if (langSel && langSel.value !== 'en') {
                langSel.value = 'en';
                skiftSprog('en', true);
            }
            Object.keys(form).forEach(function (id) {
                var el = document.getElementById(id), f = form[id];
                if (!el || !f) return;
                if (el.tagName === 'SELECT' && f.v !== undefined) {
                    if (Array.prototype.some.call(el.options, function (o) { return o.value === f.v; })) { el.value = f.v; el.dispatchEvent(new Event('change', { bubbles: true })); }
                } else if (f.c !== undefined) { el.checked = f.c; el.dispatchEvent(new Event('change', { bubbles: true })); }
                else if (f.v !== undefined) { el.value = f.v; el.dispatchEvent(new Event('change', { bubbles: true })); }
            });
            try { if (typeof odCsSyncAll === 'function') odCsSyncAll(); } catch (e) { }
        }
        function odSnapSave() {
            var snap = odSnapCollect();
            snap.at = Date.now();
            odLsSet('od_snapshot_last', JSON.stringify(snap));
            odToast(odSnapT('saved'));
        }
        function odSnapRestore() {
            var raw = odLsGet('od_snapshot_last');
            if (!raw) { odToast(odSnapT('none')); return; }
            try { odSnapApply(JSON.parse(raw)); odToast(odSnapT('restored')); }
            catch (e) { odToast(odSnapT('invalid')); }
        }
        function odSnapExport() {
            var doc = { app: 'Hugin', type: 'snapshot', created: new Date().toISOString(), data: odSnapCollect() };
            var blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-snapshot-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        }
        function odSnapImportFile(input) {
            var f = input && input.files && input.files[0];
            if (!f) return;
            var reader = new FileReader();
            reader.onload = function () {
                try {
                    var doc = JSON.parse(reader.result);
                    if (!doc || doc.app !== 'Hugin' || doc.type !== 'snapshot' || !doc.data) throw new Error('invalid');
                    odSnapApply(doc.data);
                    odLsSet('od_snapshot_last', JSON.stringify(Object.assign({ at: Date.now() }, doc.data)));
                    odToast(odSnapT('restored'));
                } catch (e) { odToast(odSnapT('invalid')); }
                input.value = '';
            };
            reader.readAsText(f);
        }
        function odSnapBuildMenu() {
            if (document.getElementById('od-snap-pop')) return;
            var pop = document.createElement('div');
            pop.id = 'od-snap-pop';
            pop.className = 'od-snap-pop';
            pop.setAttribute('role', 'menu');
            pop.innerHTML =
                '<button type="button" role="menuitem" data-snap="save"></button>' +
                '<button type="button" role="menuitem" data-snap="restore"></button>' +
                '<div class="od-snap-sep"></div>' +
                '<button type="button" role="menuitem" data-snap="export"></button>' +
                '<button type="button" role="menuitem" data-snap="import"></button>' +
                '<div class="od-snap-note"></div>';
            document.body.appendChild(pop);
            pop.addEventListener('click', function (e) {
                var b = e.target.closest('button[data-snap]');
                if (!b) return;
                var a = b.getAttribute('data-snap');
                odSnapClose();
                if (a === 'save') odSnapSave();
                else if (a === 'restore') odSnapRestore();
                else if (a === 'export') odSnapExport();
                else if (a === 'import') document.getElementById('od-snap-file').click();
            });
            document.addEventListener('click', function (e) {
                if (!pop.contains(e.target) && !(document.getElementById('od-snap-btn') || {}).contains(e.target)) odSnapClose();
            });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') odSnapClose(); });
        }
        function odSnapLabels() {
            var pop = document.getElementById('od-snap-pop');
            if (!pop) return;
            var L = { save: 'save', restore: 'restore', export: 'exportj', import: 'importj' };
            Object.keys(L).forEach(function (k) {
                var b = pop.querySelector('button[data-snap="' + k + '"]');
                if (b) b.textContent = odSnapT(L[k]);
            });
            var n = pop.querySelector('.od-snap-note');
            if (n) n.textContent = odSnapT('note');
            var btn = document.getElementById('od-snap-btn');
            if (btn) btn.setAttribute('aria-label', odSnapT('title'));
        }
        function odSnapClose() {
            var pop = document.getElementById('od-snap-pop');
            if (pop) pop.style.display = 'none';
        }
        function odSnapToggle(ev) {
            if (ev) ev.stopPropagation();
            odSnapBuildMenu();
            var pop = document.getElementById('od-snap-pop');
            var btn = document.getElementById('od-snap-btn');
            if (!pop || !btn) return;
            if (pop.style.display === 'block') { pop.style.display = 'none'; return; }
            odSnapLabels();
            var r = btn.getBoundingClientRect();
            pop.style.top = (r.bottom + 8) + 'px';
            pop.style.left = Math.max(8, r.right - 260) + 'px';
            pop.style.display = 'block';
        }
        window.odSnapToggle = odSnapToggle;
        window.odSnapImportFile = odSnapImportFile;
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odSnapBuildMenu); else odSnapBuildMenu();
        function odTabsReveal(element) {
            try {
                var bar = element && element.closest ? element.closest('.main-tabs') : null;
                if (!bar) return;
                var left = element.offsetLeft;
                var right = left + element.offsetWidth;
                if (left < bar.scrollLeft) bar.scrollLeft = Math.max(0, left - 8);
                else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth + 8;
            } catch (e) {}
        }
        window.odTabsReveal = odTabsReveal;

        var OD_UI_MODE_KEY = 'hugin_ui_mode';
        function odUiModeGet() {
            try { var v = localStorage.getItem(OD_UI_MODE_KEY); if (v === 'basic' || v === 'advanced') return v; } catch (e) {}
            return 'advanced';
        }
        function odUiModeT(key, fallback) {
            try {
                var lang = (localStorage.getItem('dork_engine_lang') || (document.getElementById('languageSelect') || {}).value || 'en');
                var D = (typeof OD_TRANSLATIONS !== 'undefined' && OD_TRANSLATIONS) ? OD_TRANSLATIONS
                      : (window.OD_TRANSLATIONS || (typeof translations !== 'undefined' && translations) || {});
                var d = D[lang] || D.en || D.en || {};
                if (d && d[key]) return d[key];
            } catch (e) {}
            return fallback;
        }
        function odUiModeApply(mode, opts) {
            var m = (mode === 'advanced') ? 'advanced' : 'basic';
            var prev = '';
            try { prev = document.documentElement.getAttribute('data-ui-mode') || (document.body && document.body.getAttribute('data-ui-mode')) || ''; } catch (e) {}
            try { document.documentElement.setAttribute('data-ui-mode', m); } catch (e) {}
            try { if (document.body) document.body.setAttribute('data-ui-mode', m); } catch (e) {}
            // Når der skiftes til basis, luk alle åbne blokke
            if (m === 'basic' && prev !== 'basic' && !(opts && opts.noStore)) {
                try { document.querySelectorAll('details[open]').forEach(function(d){ d.open = false; d.removeAttribute('open'); }); } catch (e) {}
                try { if (typeof odCardStateSync === 'function') odCardStateSync(document.querySelector('.tab-content.active')); } catch (e) {}
            }
            var bBasic = document.getElementById('od-ui-mode-basic');
            var bAdv = document.getElementById('od-ui-mode-adv');
            var wrap = document.getElementById('od-ui-mode');
            var labelBasic = odUiModeT('ui-mode-basic', 'Basis');
            var labelAdv = odUiModeT('ui-mode-adv', 'Avanceret');
            if (bBasic) { bBasic.textContent = labelBasic; bBasic.setAttribute('aria-pressed', m === 'basic' ? 'true' : 'false'); bBasic.classList.toggle('active', m === 'basic'); }
            if (bAdv) { bAdv.textContent = labelAdv; bAdv.setAttribute('aria-pressed', m === 'advanced' ? 'true' : 'false'); bAdv.classList.toggle('active', m === 'advanced'); }
            if (wrap) { wrap.title = odUiModeT('ui-mode-title', 'Skift mellem Basis og Avanceret visning'); wrap.setAttribute('aria-label', odUiModeT('ui-mode-title', 'Skift mellem Basis og Avanceret visning')); }
            var banner = document.getElementById('od-basic-banner');
            if (banner) banner.style.display = (m === 'basic') ? 'block' : 'none';
            // If active tab is hidden in basic mode, switch to generator
            if (m === 'basic') {
                try {
                    var active = document.querySelector('.main-tabs li.active');
                    if (active && active.getAttribute('data-ui') === 'adv') {
                        var gen = document.querySelector('.main-tabs li[data-key="tab-gen"]');
                        if (gen) skiftFane('generator-tab', gen);
                    }
                } catch (e) {}
            }
            if (!(opts && opts.noStore)) {
                try { localStorage.setItem(OD_UI_MODE_KEY, m); } catch (e) {}
            }
        }
        function odUiModeToggle() {
            odUiModeApply(odUiModeGet() === 'advanced' ? 'basic' : 'advanced');
        }
        window.odUiModeToggle = odUiModeToggle;
        window.odUiModeApply = odUiModeApply;
        window.odUiModeGet = odUiModeGet;

        function odUiModeInit() { try { odUiModeApply(odUiModeGet(), { noStore: true }); } catch (e) {} }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', odUiModeInit); else odUiModeInit();

        /* v9.600: compact/comfortable density, exposed in the Ctrl+K palette */
        var OD_DENSITY_KEY = 'od-density';
        function odDensityGet() { try { return localStorage.getItem(OD_DENSITY_KEY) === 'compact' ? 'compact' : 'comfortable'; } catch (e) { return 'comfortable'; } }
        function odDensityApply(d, noStore) {
            var v = d === 'compact' ? 'compact' : 'comfortable';
            try { document.documentElement.setAttribute('data-density', v); } catch (e) {}
            try { if (document.body) document.body.setAttribute('data-density', v); } catch (e) {}
            var btn = document.getElementById('od-density-btn');
            if (btn) btn.textContent = v === 'compact' ? 'Use comfortable density' : 'Use compact density';
            if (!noStore) { try { localStorage.setItem(OD_DENSITY_KEY, v); } catch (e) {} }
        }
        function odDensityToggle() { odDensityApply(odDensityGet() === 'compact' ? 'comfortable' : 'compact'); }
        window.odDensityToggle = odDensityToggle;
        window.odDensityApply = odDensityApply;
        window.odDensityGet = odDensityGet;
        (function () { var init = function () { odDensityApply(odDensityGet(), true); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init(); })();

        /* v9.609: every card collapses/expands the same way and remembers its state per tab.
           The first card opens by default so a tab never starts as empty bars. */
        var OD_CARD_STATE_KEY = 'od-card-state-v1';
        function odCardStateLoad() { try { var o = JSON.parse(localStorage.getItem(OD_CARD_STATE_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
        function odCardStateSync(tab) {
            if (!tab || !tab.id) return;
            var store = odCardStateLoad();
            var cards = tab.querySelectorAll('details.card');
            cards.forEach(function (card, i) {
                var key = tab.id + ':' + (card.id || i);
                if (store[key] == null) { card.open = i === 0 && tab.id !== 'er-map-tab'; }
                else card.open = !!store[key];
                if (!card.dataset.odCardBound) {
                    card.dataset.odCardBound = '1';
                    card.addEventListener('toggle', function () {
                        var st = odCardStateLoad(); st[key] = !!card.open;
                        try { localStorage.setItem(OD_CARD_STATE_KEY, JSON.stringify(st)); } catch (e) { }
                    });
                }
            });
        }
        window.odCardStateSync = odCardStateSync;
        (function () {
            /* run after the legacy fold-init, which closes every card at startup */
            var init = function () { setTimeout(function () { var active = document.querySelector('.tab-content.active'); if (active) odCardStateSync(active); }, 120); };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
        })();
        function skiftFane(faneId, element) {
            try {
                var maalFane = document.getElementById(faneId);
                if (!maalFane) { if (typeof odToast === 'function') odToast(odCaseI18N('case-err-tab', 'Fanen findes ikke: ') + faneId, 'warn'); return; }
                // Basic/Advanced: tabs are hidden via CSS in basic mode; allow programmatic switches.
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                document.querySelectorAll('.main-tabs li').forEach(function(t){
                    t.classList.remove('active');
                    t.setAttribute('aria-selected', 'false');
                });
                maalFane.classList.add('active');
                try { maalFane.style.animation = 'none'; void maalFane.offsetWidth; maalFane.style.animation = ''; } catch (e) {}
                if (element && element.classList) {
                    element.classList.add('active');
                    element.setAttribute('aria-selected', 'true');
                    odTabsReveal(element);
                    setTimeout(function () { odTabsReveal(element); }, 0);
                }
                if (faneId === 'geo-tab') { setTimeout(function () { try { Promise.resolve(gtEnsureMap()).then(function () { if (window.gtRefreshMap) gtRefreshMap(); }).catch(function () {}); } catch (e) {} }, 150); }
                if (faneId === 'er-map-tab') { setTimeout(function () { if (window.huginERRender) window.huginERRender(); }, 80); }
                if (faneId === 'case-tab') { setTimeout(function () { if (window.huginCaseRender) window.huginCaseRender(); }, 60); }
                if (faneId === 'dashboard-tab') { if (window.odLoadVendor) window.odLoadVendor('chart'); setTimeout(function () { if (window.odCaseDiag) window.odCaseDiag(); }, 200); } /* v9.159: Personlig opsætning bor nu her - diagnostik koeres ved aabning */ /* v9.139: diagnostik naar sagen aabnes */
                odCardStateSync(maalFane); /* v9.609: consistent, remembered card open state */
                try { if (window.odPluginEmit) window.odPluginEmit('tab-change', { tab: faneId, element: element || null }); } catch (e) {}
            } catch (e) {
                if (typeof odToast === 'function') odToast(odCaseI18N('case-err-switch', 'Fanen kunne ikke skiftes: ') + e.message, 'warn');
            }
        }
        /* v9.354: tablist/tab-semantik for skaermlaesere */
        (function(){
            var lis = document.querySelectorAll('#tab-list > li');
            Array.prototype.forEach.call(lis, function(li){
                li.setAttribute('role', 'tab');
                li.setAttribute('aria-selected', li.classList.contains('active') ? 'true' : 'false');
            });
        })();

        /* ===== v9.65: hover over en header-fane skifter til den (140 ms forsinkelse, klik virker stadig) ===== */
        (function () {
            var ul = document.getElementById('tab-list');
            if (!ul) return;
            var tmr = null;
            Array.prototype.forEach.call(ul.children, function (li) {
                li.addEventListener('mouseenter', function () {
                    clearTimeout(tmr);
                    /* v9.251: museenter genudloeses naar paletten lukker under markoeren og kaprer ellers fane-skiftet */
                    var pal = document.getElementById('od-palette');
                    var lukket = window.odPalJustClosedAt || 0;
                    if ((pal && !pal.hidden) || (Date.now() - lukket) < 700) return;
                    tmr = setTimeout(function () {
                        /* v9.344: er Sessioner-panelet aabent, maa hover-skiftet ikke sende et kunstigt klik.
                           Klikket boblede op til dokumentets "klik udenfor"-handler, som lukkede panelet, saa
                           understregningen sprang tilbage til den aktive fane (Sagsstyring), naar musen
                           strejfede en anden fane paa vej ned til panelet. */

                        li.click();
                    }, 100);
                });
            });
            ul.addEventListener('mouseleave', function () { clearTimeout(tmr); });
        })();

        /* ===== v9.136: SAG & MÅL - alt arbejde om ét mål samles automatisk på tværs af faner ===== */
        function odCaseI18N(noegle, fald) {
            var lang = document.getElementById('languageSelect') ? document.getElementById('languageSelect').value : 'da';
            var d = (typeof translations === 'object' && translations) ? (translations[lang] || translations['en'] || {}) : {};
            return d[noegle] || fald || noegle;
        }
        function odCases() { try { return JSON.parse(odLsGet('od-cases')) || []; } catch (e) { return []; } }
        function odCasesGem(liste) {
            var ok = false;
            try { ok = odLsSet('od-cases', JSON.stringify(liste.slice(0, 50))); } catch (e) { ok = false; }
            if (!ok && typeof odToast === 'function') {
                var L = (document.getElementById('languageSelect') || {}).value || 'da';
                var msg = (typeof translations !== 'undefined' && translations[L] && translations[L]['storage-full'])
                    || 'Kunne ikke gemme – browserens lager er fuldt. Eksportér dine sager som JSON.';
                odToast(msg, 'err');
            }
            return ok;
        }
        function odCaseFind(id) { return odCases().find(function (c) { return c.id === id; }) || null; }
        function odCaseGemEn(c) { var l = odCases(); var i = l.findIndex(function (x) { return x.id === c.id; }); if (i > -1) { l[i] = c; odCasesGem(l); } }
        function odCaseOpret() {
            var navn = (document.getElementById('od-case-name') || {}).value || '';
            var maal = (document.getElementById('od-case-target') || {}).value || '';
            navn = String(navn).trim(); maal = String(maal).trim();
            if (!navn) { /* v9.145: tomt felt -> aabn browser-dialogen, saa oprettelse altid virker */
                if (typeof odCaseOpretDialog === 'function') { return odCaseOpretDialog(); }
                odToast(odCaseI18N('case-err-name', 'Angiv et sag-navn.'), 'warn'); return; }
            var c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), navn: navn, maal: maal, noter: '', oprettet: Date.now(), opdateret: Date.now(), log: [] };
            var l = odCases(); l.unshift(c); odCasesGem(l);
            odLsSet('od-case-active', c.id);
            if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id, c.navn);
            document.getElementById('od-case-name').value = ''; document.getElementById('od-case-target').value = '';
            odCaseRender();
            odToast('' + navn, 'ok');
        }
        window.odCaseOpret = odCaseOpret;
        function odCaseAktiver(id) { odLsSet('od-case-active', id); if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(id); odCaseRender(); }
        window.odCaseAktiver = odCaseAktiver;
        function odCaseSletNu(id) {
            var l = odCases().filter(function (c) { return c.id !== id; });
            odCasesGem(l);
            if (odLsGet('od-case-active') === id) odLsDel('od-case-active');
            odCaseRender();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-del-done', 'Opsætningen er slettet'), 'ok');
        }
        window.odCaseSletNu = odCaseSletNu;
        /* ===== v9.151: slet-enkel uden confirm()-dialog (Brave kan blokere dialogbokse, saa confirm altid svarer nej) - dobbeltklik som Slet alle ===== */
        function odCaseSletArm(id, btn) {
            if (!btn) { odCaseSletNu(id); return; }
            if (btn.getAttribute('data-arm') === '1') {
                btn.removeAttribute('data-arm');
                var g = btn.getAttribute('data-gammel'); if (g) btn.innerHTML = g;
                odCaseSletNu(id);
                return;
            }
            var cSlet = odCaseFind(id);
            btn.setAttribute('data-arm', '1');
            btn.setAttribute('data-gammel', btn.innerHTML);
            btn.innerHTML = odCaseI18N('case-del-again', ' Klik igen') + ' ' + esc((cSlet && cSlet.navn) || id);
            setTimeout(function () { try { btn.removeAttribute('data-arm'); var g2 = btn.getAttribute('data-gammel'); if (g2) btn.innerHTML = g2; } catch (e) {} }, 4000);
        }
        window.odCaseSletArm = odCaseSletArm;
        async function odCaseSlet(id) {
            /* v9.147: bekraeftelsen naevner navnet - bruges kun hvis nogen kalder odCaseSlet direkte */
            var cSlet = odCaseFind(id);
            var odDelMsg = odCaseI18N('case-confirm-del', 'Slet opsætningen {r} og dens log?').replace('{r}', (cSlet && cSlet.navn) ? cSlet.navn : id);
            var odDelOk = window.odAsk ? await window.odAsk(odDelMsg, { danger: true, title: 'Delete case' }) : window.confirm(odDelMsg);
            if (!odDelOk) return;
            odCaseSletNu(id);
        }
        window.odCaseSlet = odCaseSlet;
        function odCaseNoterGem(v) { var c = odCaseFind(odLsGet('od-case-active')); if (!c) return; c.noter = String(v || '').slice(0, 8000); c.opdateret = Date.now(); odCaseGemEn(c); }
        window.odCaseNoterGem = odCaseNoterGem;
        var odCaseLogFilter = '';
        window.odCaseLogFilterSet = function (v) { odCaseLogFilter = String(v || ''); odCaseRender(); };
        function odCaseRydLog() { var c = odCaseFind(odLsGet('od-case-active')); if (!c) return; c.log = []; c.opdateret = Date.now(); odCaseGemEn(c); odCaseRender(); }
        window.odCaseRydLog = odCaseRydLog;
        function odCaseEksport() {
            var c = odCaseFind(odLsGet('od-case-active')); if (!c) return;
            var blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-sag-' + String(c.navn).replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) + '-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        }
        window.odCaseEksport = odCaseEksport;
        /* v9.276: Trussels-omdoemme - aabner gratis eksterne tjenester med aktivt maaI og logger i sagen */
        window.huginRepOpen = function (tool) {
            var el = document.getElementById(String.fromCharCode(114,101,112,45,116,97,114,103,101,116));
            var t = (el && el.value || String()).trim();
            var L = (document.getElementById(String.fromCharCode(108,97,110,103,117,97,103,101,83,101,108,101,99,116)) || {}).value || String.fromCharCode(101,110);
            var dict = (typeof translations === "object" && translations[L]) || (typeof translations === "object" && translations["en"]) || {};
            if (!t) { if (window.odToast) odToast(dict["rep-empty"] || "Enter a target first", "warn"); return; }
            var host = t;
            var schemeAt = host.indexOf("://");
            if (schemeAt > -1) host = host.slice(schemeAt + 3);
            var slashAt = host.indexOf("/");
            if (slashAt > -1) host = host.slice(0, slashAt);
            var colonAt = host.lastIndexOf(":");
            if (colonAt > -1 && host.indexOf("]") === -1) host = host.slice(0, colonAt); /* behold IPv6 med [...] */
            var isIP = host.split("").every(function (c) { return "0123456789.".indexOf(c) > -1; }) && host.split(".").length === 4;
            var url = "";
            var clipTool = "";
            if (tool === "vt") { url = "https://www.virustotal.com/gui/search/" + encodeURIComponent(t); }
            else if (tool === "xf") {
                var u = t; if (u.indexOf("://") === -1) u = (isIP ? u : "http://" + u);
                url = "https://exchange.xforce.ibmcloud.com/" + (isIP ? "ip/" : "url/") + encodeURIComponent(u);
            }
            else if (tool === "sh") { url = "https://securityheaders.com/?q=" + encodeURIComponent(host); }
            else if (tool === "us") { url = "https://urlscan.io/search?q=" + encodeURIComponent("domain:" + host); }
            else if (tool === "ti") { url = "https://security.microsoft.com/threatintelligence"; clipTool = "Defender TI"; }
            else if (tool === "deps") { url = "https://deps.dev/"; clipTool = "deps.dev"; }
            window.open(url, "_blank", "noopener");
            if (clipTool) { try { navigator.clipboard.writeText(t); } catch (e2) {} if (window.odToast) odToast((dict["rep-copied"] || "Kopieret: {t}").replace("{t}", clipTool), "info"); }
            var btnKey = { vt: "rep-btn-vt", xf: "rep-btn-xf", sh: "rep-btn-sh", us: "rep-btn-us", ti: "rep-btn-ti", deps: "rep-btn-deps" }[tool] || tool;
            var label = dict[btnKey] || tool;
            if (typeof odCaseLog === "function") { try { odCaseLog(dict["rep-log"] || "Trussels-omdømme", label + " → " + t, url); } catch (e3) {} }
        };

        function odCaseLog(kilde, tekst, detalje) {
            /* v9.302: hver søgning gemmes ogsaa som fund i den aktive sag */
            var k = String(kilde || '').slice(0, 40), t = String(tekst || '').slice(0, 300), d = String(detalje || '').slice(0, 900);
            try { window.huginCaseLast = { kilde: k, tekst: t, detalje: d, ts: Date.now() }; } catch (eL) { }
            try { odLsSet('od-case-last', JSON.stringify(window.huginCaseLast)); } catch (eL2) { }
            try { if (k !== 'API→sag' && typeof window.huginCaseCapture === 'function') window.huginCaseCapture(k, t, d, ''); } catch (eC) { }
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) return false;
            c.log.unshift({ ts: Date.now(), kilde: k.slice(0, 24), tekst: t, detalje: d.slice(0, 600) });
            if (c.log.length > 500) c.log.length = 500;
            c.opdateret = Date.now();
            odCaseGemEn(c);
            odCaseRender();
            return true;
        }
        window.odCaseLog = odCaseLog;
        function odCaseFraSession(navn) {
            /* v9.137: sagen følger sessionen - aktiveres (og oprettes evt.) automatisk når en session aktiveres */
            navn = String(navn || '').trim();
            if (!navn) return;
            var l = odCases();
            var c = l.find(function (x) { return x.navn === navn; });
            if (!c) {
                c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), navn: navn, maal: '', noter: '', oprettet: Date.now(), opdateret: Date.now(), log: [] };
                l.unshift(c); odCasesGem(l);
            }
            odLsSet('od-case-active', c.id);
            if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id, c.navn);
            odCaseRender();
        }
        window.odCaseFraSession = odCaseFraSession;
        function odCaseValgt() {
            var sel = document.getElementById('od-case-sel');
            var id = sel ? sel.value : '';
            return (id && odCaseFind(id)) ? id : '';
        }
        function odCaseIndlaes() {
            var id = odCaseValgt();
            if (id) { odCaseAktiver(id); return; } /* v9.138: load/save-stil som sessioner og dork-arkiv */
            /* v9.145: ingen sag valgt -> forklar synligt i stedet for intet svar */
            var stat = document.getElementById('od-case-status');
            if (stat) stat.textContent = odCaseI18N('case-none-yet', 'Ingen opsætninger endnu - tryk Opret opsætning eller Dialog for at oprette den første.');
            if (typeof odToast === 'function') odToast(odCaseI18N('case-none-yet', 'Ingen opsætninger endnu - tryk Opret opsætning eller Dialog for at oprette den første.'), 'warn');
        }
        window.odCaseIndlaes = odCaseIndlaes;
        function odCaseSletValgt(btn) {
            var id = odCaseValgt();
            if (!id) { if (typeof odToast === 'function') odToast(odCaseI18N('case-del-need-pick', 'Vælg først en opsætning i dropdown-listen'), 'warn'); return; }
            odCaseSletArm(id, btn);
        }
        window.odCaseSletValgt = odCaseSletValgt;
        /* ===== v9.150: Slet alle - dobbelt-klik-bekraeftelse i stil med Ryd fane ===== */
        function odCaseSletAlt(btn) {
            if (!btn) return;
            if (btn.getAttribute('data-arm') === '1') {
                var antal = odCases().length;
                odCasesGem([]);
                odLsDel('od-case-active');
                odCaseRender();
                if (typeof odToast === 'function') odToast(odCaseI18N('case-del-all-done', 'Alle opsætninger slettet') + ' (' + antal + ')', 'ok');
                return;
            }
            var antal = odCases().length;
            if (!antal) { if (typeof odToast === 'function') odToast(odCaseI18N('case-del-all-none', 'Der er ingen gemte opsætninger at slette'), 'warn'); return; }
            btn.setAttribute('data-arm', '1');
            btn.innerHTML = odCaseI18N('case-del-all-confirm', ' Klik igen: slet ALLE');
            setTimeout(function () { try { btn.removeAttribute('data-arm'); btn.innerHTML = odCaseI18N('case-del-all', 'Slet alle'); } catch (e) {} }, 4000);
        }
        window.odCaseSletAlt = odCaseSletAlt;
