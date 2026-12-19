        function odSnapT(k) {
            var L = odLsGet('dork_engine_lang') || 'en';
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
                switchLanguage('en', true);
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
            // When switching to basic, close all open blocks
            if (m === 'basic' && prev !== 'basic' && !(opts && opts.noStore)) {
                try { document.querySelectorAll('details[open]:not([data-od-hub-member])').forEach(function(d){ d.open = false; d.removeAttribute('open'); }); } catch (e) {}
                try { if (typeof odCardStateSync === 'function') odCardStateSync(document.querySelector('.tab-content.active')); } catch (e) {}
            }
            var bBasic = document.getElementById('od-ui-mode-basic');
            var bAdv = document.getElementById('od-ui-mode-adv');
            var wrap = document.getElementById('od-ui-mode');
            var labelBasic = odUiModeT('ui-mode-basic', 'Basic');
            var labelAdv = odUiModeT('ui-mode-adv', 'Advanced');
            if (bBasic) { bBasic.textContent = labelBasic; bBasic.setAttribute('aria-pressed', m === 'basic' ? 'true' : 'false'); bBasic.classList.toggle('active', m === 'basic'); }
            if (bAdv) { bAdv.textContent = labelAdv; bAdv.setAttribute('aria-pressed', m === 'advanced' ? 'true' : 'false'); bAdv.classList.toggle('active', m === 'advanced'); }
            if (wrap) { wrap.title = odUiModeT('ui-mode-title', 'Switch between Basic and Advanced view'); wrap.setAttribute('aria-label', odUiModeT('ui-mode-title', 'Switch between Basic and Advanced view')); }
            var banner = document.getElementById('od-basic-banner');
            if (banner) banner.style.display = (m === 'basic') ? 'block' : 'none';
            // If active tab is hidden in basic mode, switch to generator
            if (m === 'basic') {
                try {
                    var active = document.querySelector('.main-tabs li.active');
                    if (active && active.getAttribute('data-ui') === 'adv') {
                        var gen = document.querySelector('.main-tabs li[data-key="tab-gen"]');
                        if (gen) odSwitchTab('generator-tab', gen);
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
            var plainSeen = 0, hubSeen = 0;
            cards.forEach(function (card, i) {
                /* v9.707: member cards inside a hub panel are always open - the hub sub-tabs handle switching */
                if (card.closest && card.closest('.od-hub-panel')) { var hp = card.closest('.od-hub-panel'); if (card.tagName === 'DETAILS' && !hp.hidden) card.open = true; return; }
                var key = tab.id + ':' + (card.id || i);
                var isHub = card.classList.contains('od-hub');
                if (store[key] == null) {
                    var dfltOpen = card.getAttribute('data-od-default-open');
                    if (dfltOpen === '0' || dfltOpen === '1') { card.open = dfltOpen === '1'; }
                    else if (isHub) { card.open = (hubSeen === 0); }
                    else { card.open = (plainSeen === 0 && tab.id !== 'er-map-tab'); plainSeen++; }
                } else { card.open = !!store[key]; }
                if (isHub) hubSeen++;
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
        function odSwitchTab(tabId, element) {
            try {
                var targetTab = document.getElementById(tabId);
                if (!targetTab) { if (typeof odToast === 'function') odToast(odCaseI18N('case-err-tab', 'The tab does not exist: ') + tabId, 'warn'); return; }
                // Basic/Advanced: tabs are hidden via CSS in basic mode; allow programmatic switches.
                document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
                document.querySelectorAll('.main-tabs li').forEach(function(t){
                    t.classList.remove('active');
                    t.setAttribute('aria-selected', 'false');
                });
                targetTab.classList.add('active');
                try { targetTab.style.animation = 'none'; void targetTab.offsetWidth; targetTab.style.animation = ''; } catch (e) {}
                if (element && element.classList) {
                    element.classList.add('active');
                    element.setAttribute('aria-selected', 'true');
                    odTabsReveal(element);
                    setTimeout(function () { odTabsReveal(element); }, 0);
                }
                if (tabId === 'geo-tab') { setTimeout(function () { try { Promise.resolve(gtEnsureMap()).then(function () { if (window.gtRefreshMap) gtRefreshMap(); }).catch(function () {}); } catch (e) {} }, 150); }
                if (tabId === 'er-map-tab') { setTimeout(function () { if (window.huginERRender) window.huginERRender(); }, 80); }
                if (tabId === 'case-tab') { setTimeout(function () { if (window.huginCaseRender) window.huginCaseRender(); }, 60); }
                if (tabId === 'dashboard-tab') { if (window.odLoadVendor) window.odLoadVendor('chart'); }
                odCardStateSync(targetTab); /* v9.609: consistent, remembered card open state */
                try { if (window.odPluginEmit) window.odPluginEmit('tab-change', { tab: tabId, element: element || null }); } catch (e) {}
            } catch (e) {
                if (typeof odToast === 'function') odToast(odCaseI18N('case-err-switch', 'Could not switch tab: ') + e.message, 'warn');
            }
        }
        /* v9.354: tablist/tab semantics for screen readers */
        (function(){
            var lis = document.querySelectorAll('#tab-list > li');
            Array.prototype.forEach.call(lis, function(li){
                li.setAttribute('role', 'tab');
                li.setAttribute('aria-selected', li.classList.contains('active') ? 'true' : 'false');
            });
        })();

        /* ===== v9.65: hovering a header tab switches to it (140 ms delay, click still works) ===== */
        (function () {
            var ul = document.getElementById('tab-list');
            if (!ul) return;
            var tmr = null;
            Array.prototype.forEach.call(ul.children, function (li) {
                li.addEventListener('mouseenter', function () {
                    clearTimeout(tmr);
                    /* v9.251: mouseenter is re-triggered when the palette closes under the cursor and would otherwise capture the tab switch */
                    var pal = document.getElementById('od-palette');
                    var isClosed = window.odPalJustClosedAt || 0;
                    if ((pal && !pal.hidden) || (Date.now() - isClosed) < 700) return;
                    tmr = setTimeout(function () {
                        /* v9.344: if the Sessions panel is open, hover switching must not send an artificial click.
                           The click bubbled up to the document's "click outside" handler, which closed the panel, so
                           the underline jumped back to the active tab (Case Management) when the mouse
                           brushed another tab on its way down to the panel. */

                        li.click();
                    }, 100);
                });
            });
            ul.addEventListener('mouseleave', function () { clearTimeout(tmr); });
        })();

        /* ===== v9.136: CASE & TARGET - all work on one target is gathered automatically across tabs ===== */
        function odCaseI18N(keyValue, drop) {
            var lang = document.getElementById('languageSelect') ? document.getElementById('languageSelect').value : 'en';
            var d = (typeof translations === 'object' && translations) ? (translations[lang] || translations['en'] || {}) : {};
            return d[keyValue] || drop || keyValue;
        }
        function odCases() { try { return JSON.parse(odLsGet('od-cases')) || []; } catch (e) { return []; } }
        function odCasesSave(collection) {
            var ok = false;
            try { ok = odLsSet('od-cases', JSON.stringify(collection.slice(0, 50))); } catch (e) { ok = false; }
            if (!ok && typeof odToast === 'function') {
                var L = (document.getElementById('languageSelect') || {}).value || 'en';
                var msg = (typeof translations !== 'undefined' && translations[L] && translations[L]['storage-full'])
                    || 'Could not save – browser storage is full. Export your cases as JSON.';
                odToast(msg, 'err');
            }
            return ok;
        }
        function odCaseFind(id) { return odCases().find(function (c) { return c.id === id; }) || null; }
        function odCaseSaveOne(c) { var l = odCases(); var i = l.findIndex(function (x) { return x.id === c.id; }); if (i > -1) { l[i] = c; odCasesSave(l); } }
        function odCaseCreate() {
            var itemLabel = (document.getElementById('od-case-name') || {}).value || '';
            var goal = (document.getElementById('od-case-target') || {}).value || '';
            itemLabel = String(itemLabel).trim(); goal = String(goal).trim();
            if (!itemLabel) { /* v9.145: empty field -> open the browser dialog so creation always works */
                if (typeof odCaseCreateDialog === 'function') { return odCaseCreateDialog(); }
                odToast(odCaseI18N('case-err-name', 'Enter a case name.'), 'warn'); return; }
            var c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: itemLabel, target: goal, notes: '', created: Date.now(), updated: Date.now(), log: [] };
            var l = odCases(); l.unshift(c); odCasesSave(l);
            odLsSet('od-case-active', c.id);
            if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id, c.name);
            document.getElementById('od-case-name').value = ''; document.getElementById('od-case-target').value = '';
            odCaseRender();
            odToast('' + itemLabel, 'ok');
        }
        window.odCaseCreate = odCaseCreate;
        function odCaseActivate(id) { odLsSet('od-case-active', id); if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(id); odCaseRender(); }
        window.odCaseActivate = odCaseActivate;
        function odCaseDeleteNow(id) {
            var l = odCases().filter(function (c) { return c.id !== id; });
            odCasesSave(l);
            if (odLsGet('od-case-active') === id) odLsDel('od-case-active');
            odCaseRender();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-del-done', 'The setup was deleted'), 'ok');
        }
        window.odCaseDeleteNow = odCaseDeleteNow;
        /* ===== v9.151: delete-one without a confirm() dialog (Brave can block dialogs, so confirm always answers no) - double-click like Delete all ===== */
        function odCaseDeleteArm(id, btn) {
            if (!btn) { odCaseDeleteNow(id); return; }
            if (btn.getAttribute('data-arm') === '1') {
                btn.removeAttribute('data-arm');
                var g = btn.getAttribute('data-prev-html'); if (g) btn.innerHTML = g;
                odCaseDeleteNow(id);
                return;
            }
            var cDelete = odCaseFind(id);
            btn.setAttribute('data-arm', '1');
            btn.setAttribute('data-prev-html', btn.innerHTML);
            btn.innerHTML = odCaseI18N('case-del-again', ' Click again') + ' ' + esc((cDelete && cDelete.name) || id);
            setTimeout(function () { try { btn.removeAttribute('data-arm'); var g2 = btn.getAttribute('data-prev-html'); if (g2) btn.innerHTML = g2; } catch (e) {} }, 4000);
        }
        window.odCaseDeleteArm = odCaseDeleteArm;
        async function odCaseDelete(id) {
            /* v9.147: the confirmation mentions the name - used only if someone calls odCaseDelete directly */
            var cDelete = odCaseFind(id);
            var odDelMsg = odCaseI18N('case-confirm-del', 'Delete the setup {r} and its log?').replace('{r}', (cDelete && cDelete.name) ? cDelete.name : id);
            var odDelOk = window.odAsk ? await window.odAsk(odDelMsg, { danger: true, title: 'Delete case' }) : window.confirm(odDelMsg);
            if (!odDelOk) return;
            odCaseDeleteNow(id);
        }
        window.odCaseDelete = odCaseDelete;
        function odCaseNotesSave(v) { var c = odCaseFind(odLsGet('od-case-active')); if (!c) return; c.notes = String(v || '').slice(0, 8000); c.updated = Date.now(); odCaseSaveOne(c); }
        window.odCaseNotesSave = odCaseNotesSave;
        var odCaseLogFilter = '';
        window.odCaseLogFilterSet = function (v) { odCaseLogFilter = String(v || ''); odCaseRender(); };
        function odCaseClearLog() { var c = odCaseFind(odLsGet('od-case-active')); if (!c) return; c.log = []; c.updated = Date.now(); odCaseSaveOne(c); odCaseRender(); }
        window.odCaseClearLog = odCaseClearLog;
        function odCaseExport() {
            var c = odCaseFind(odLsGet('od-case-active')); if (!c) return;
            var blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-case-' + String(c.name).replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 40) + '-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        }
        window.odCaseExport = odCaseExport;
        /* v9.276: Threat reputation - opens free external services with the active target and logs it in the case */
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
            if (clipTool) { try { navigator.clipboard.writeText(t); } catch (e2) {} if (window.odToast) odToast((dict["rep-copied"] || "Copied: {t}").replace("{t}", clipTool), "info"); }
            var btnKey = { vt: "rep-btn-vt", xf: "rep-btn-xf", sh: "rep-btn-sh", us: "rep-btn-us", ti: "rep-btn-ti", deps: "rep-btn-deps" }[tool] || tool;
            var label = dict[btnKey] || tool;
            if (typeof odCaseLog === "function") { try { odCaseLog(dict["rep-log"] || "Threat reputation", label + " → " + t, url); } catch (e3) {} }
        };

        function odCaseLog(origin, content, detail) {
            /* v9.302: every search is also saved as a finding in the active case */
            var k = String(origin || '').slice(0, 40), t = String(content || '').slice(0, 300), d = String(detail || '').slice(0, 900);
            try { window.huginCaseLast = { source: k, text: t, detail: d, ts: Date.now() }; } catch (eL) { }
            try { odLsSet('od-case-last', JSON.stringify(window.huginCaseLast)); } catch (eL2) { }
            try { if (k !== 'API→case' && typeof window.huginCaseCapture === 'function') window.huginCaseCapture(k, t, d, ''); } catch (eC) { }
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) return false;
            c.log.unshift({ ts: Date.now(), source: k.slice(0, 24), text: t, detail: d.slice(0, 600) });
            if (c.log.length > 500) c.log.length = 500;
            c.updated = Date.now();
            odCaseSaveOne(c);
            odCaseRender();
            return true;
        }
        window.odCaseLog = odCaseLog;
        function odCaseFromSession(itemLabel) {
            /* v9.137: the case follows the session - activated (and created if needed) automatically when a session is activated */
            itemLabel = String(itemLabel || '').trim();
            if (!itemLabel) return;
            var l = odCases();
            var c = l.find(function (x) { return x.name === itemLabel; });
            if (!c) {
                c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: itemLabel, target: '', notes: '', created: Date.now(), updated: Date.now(), log: [] };
                l.unshift(c); odCasesSave(l);
            }
            odLsSet('od-case-active', c.id);
            if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id, c.name);
            odCaseRender();
        }
        window.odCaseFromSession = odCaseFromSession;
        function odCaseSelected() {
            var sel = document.getElementById('od-case-sel');
            var id = sel ? sel.value : '';
            return (id && odCaseFind(id)) ? id : '';
        }
        function odCaseLoad() {
            var id = odCaseSelected();
            if (id) { odCaseActivate(id); return; } /* v9.138: load/save style like sessions and the dork archive */
            /* v9.145: no case selected -> explain visibly instead of no answer */
            var stat = document.getElementById('od-case-status');
            if (stat) stat.textContent = odCaseI18N('case-none-yet', 'No setups yet – press Create setup or Dialog to create the first one.');
            if (typeof odToast === 'function') odToast(odCaseI18N('case-none-yet', 'No setups yet – press Create setup or Dialog to create the first one.'), 'warn');
        }
        window.odCaseLoad = odCaseLoad;
        function odCaseDeleteSelected(btn) {
            var id = odCaseSelected();
            if (!id) { if (typeof odToast === 'function') odToast(odCaseI18N('case-del-need-pick', 'Select a setup in the dropdown first'), 'warn'); return; }
            odCaseDeleteArm(id, btn);
        }
        window.odCaseDeleteSelected = odCaseDeleteSelected;
        /* ===== v9.150: Delete all - double-click confirmation in the style of Clear tab ===== */
        function odCaseDeleteAll(btn) {
            if (!btn) return;
            if (btn.getAttribute('data-arm') === '1') {
                var total = odCases().length;
                odCasesSave([]);
                odLsDel('od-case-active');
                odCaseRender();
                if (typeof odToast === 'function') odToast(odCaseI18N('case-del-all-done', 'All setups deleted') + ' (' + total + ')', 'ok');
                return;
            }
            var total = odCases().length;
            if (!total) { if (typeof odToast === 'function') odToast(odCaseI18N('case-del-all-none', 'There are no saved setups to delete'), 'warn'); return; }
            btn.setAttribute('data-arm', '1');
            btn.innerHTML = odCaseI18N('case-del-all-confirm', ' Click again: delete ALL');
            setTimeout(function () { try { btn.removeAttribute('data-arm'); btn.innerHTML = odCaseI18N('case-del-all', 'Delete all'); } catch (e) {} }, 4000);
        }
        window.odCaseDeleteAll = odCaseDeleteAll;
