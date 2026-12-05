        function odSnapT(k) {
            var L = odLsGet('dork_engine_lang') || 'da';
            var d = OD_SNAP_T[k] || {};
            return d[L] || d.da || d.en || k;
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
            if (ls.dork_engine_lang && langSel && langSel.value !== ls.dork_engine_lang) {
                langSel.value = ls.dork_engine_lang;
                skiftSprog(ls.dork_engine_lang, true);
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
        function skiftFane(faneId, element) {
            try {
                var maalFane = document.getElementById(faneId);
                if (!maalFane) { if (typeof odToast === 'function') odToast(odCaseI18N('case-err-tab', 'Fanen findes ikke: ') + faneId, 'warn'); return; }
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
                if (faneId === 'dashboard-tab') { setTimeout(function () { if (window.odCaseDiag) window.odCaseDiag(); }, 200); } /* v9.159: Personlig opsætning bor nu her - diagnostik koeres ved aabning */ /* v9.139: diagnostik naar sagen aabnes */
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
        function odCaseSlet(id) {
            /* v9.147: bekraeftelsen naevner navnet - bruges kun hvis nogen kalder odCaseSlet direkte */
            var cSlet = odCaseFind(id);
            if (!window.confirm(odCaseI18N('case-confirm-del', 'Slet opsætningen {r} og dens log?').replace('{r}', (cSlet && cSlet.navn) ? cSlet.navn : id))) return;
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
            var L = (document.getElementById(String.fromCharCode(108,97,110,103,117,97,103,101,83,101,108,101,99,116)) || {}).value || String.fromCharCode(100,97);
            var dict = (typeof translations === "object" && translations[L]) || (typeof translations === "object" && translations["da"]) || {};
            if (!t) { if (window.odToast) odToast(dict["rep-empty"] || "Indtast et mål først", "warn"); return; }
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
        function odCaseRender() {
            var l = odCases(); var akt = odLsGet('od-case-active');
            var listEl = document.getElementById('od-case-list');
            var detEl = document.getElementById('od-case-detail');
            var selEl = document.getElementById('od-case-sel');
            var statEl = document.getElementById('od-case-status');
            if (!listEl || !detEl) return;
            /* v9.138: dropdown + statuslabel i load/save-stil */
            if (selEl) {
                selEl.innerHTML = l.map(function (c) {
                    return '<option value="' + esc(c.id) + '"' + (c.id === akt ? ' selected' : '') + '>' + esc(c.navn) + (c.maal? ' (' + esc(c.maal) + ')': '') + ' [' + c.log.length + ']</option>';
                }).join('');
            }
            if (statEl) {
                var a = odCaseFind(akt);
                statEl.textContent = a ? ' ' + a.navn + (a.maal ? ' ·  ' + a.maal : '') + ' (' + a.log.length + ')' : odCaseI18N('case-none', 'Ingen sag valgt.');
            }
            if (!l.length) { listEl.innerHTML = ''; detEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">' + esc(odCaseI18N('case-none', 'Ingen sag valgt.')) + '</p>'; return; }
            listEl.innerHTML = l.map(function (c) {
                var erAktiv = c.id === akt;
                return '<div style="border:1px solid var(--border,#334155);border-radius:8px;padding:8px 10px;margin-bottom:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;' + (erAktiv ? 'background:var(--bg-card,#111a2e);' : '') + '">'
                    + '<strong style="font-size:13px;">' + esc(c.navn) + '</strong>'
                    + (erAktiv ? ' <span style="font-size:11px;color:var(--ok,#22c55e);">' + esc(odCaseI18N('case-active', ' Aktiv')) + '</span>' : '')
                    + (c.maal ? ' <span style="font-size:12px;color:var(--text-muted);">' + esc(c.maal) + '</span>' : '')
                    + ' <span style="font-size:12px;color:var(--text-muted);">' + c.log.length + '</span>'
                    + '<span style="flex:1;"></span>'
                    + (erAktiv ? '' : '<button type="button" class="dash-btn" style="font-size:11px;" data-odc-akt="' + c.id + '">' + esc(odCaseI18N('case-activate', 'Gør aktiv')) + '</button>')
                    + '<button type="button" class="dash-btn" style="font-size:11px;" data-odc-slet="' + c.id + '">' + esc(odCaseI18N('case-del-btn', ' Slet opsætning')) + '</button>'
                    + '</div>';
            }).join('');
            Array.prototype.forEach.call(listEl.querySelectorAll('[data-odc-akt]'), function (b) { b.onclick = function () { odCaseAktiver(b.getAttribute('data-odc-akt')); }; });
            Array.prototype.forEach.call(listEl.querySelectorAll('[data-odc-slet]'), function (b) { b.onclick = function () { odCaseSletArm(b.getAttribute('data-odc-slet'), b); }; });
            var c = odCaseFind(akt);
            if (!c) { detEl.innerHTML = '<p style="color:var(--text-muted);font-size:13px;">' + esc(odCaseI18N('case-none', 'Ingen sag valgt.')) + '</p>'; return; }
            var logVis = odCaseLogFilter ? c.log.filter(function (e) { return e.kilde === odCaseLogFilter; }) : c.log;
            var logHtml = logVis.length ? logVis.map(function (e) {
                var d = new Date(e.ts); var tid = d.toISOString().slice(0, 16).replace('T', ' ');
                return '<div style="border-left:2px solid var(--accent,#0e7490);padding:4px 8px;margin-bottom:4px;font-size:12px;">'
                    + '<span style="color:var(--text-muted);">' + esc(tid) + '</span> <strong>[' + esc(e.kilde) + ']</strong> ' + esc(e.tekst)
                    + (e.detalje ? '<details style="margin-top:2px;"><summary style="display:flex;align-items:center;gap:8px;justify-content:flex-start; cursor:pointer;color:var(--text-muted);">…</summary><pre style="white-space:pre-wrap;word-break:break-all;margin:4px 0;">' + esc(e.detalje) + '</pre></details>' : '')
                    + '</div>';
            }).join('') : '<p style="color:var(--text-muted);font-size:12px;">' + esc(odCaseI18N('case-log-empty', 'Ingen hændelser logget endnu.')) + '</p>';
            var logFilterHtml = (function(){ var ks = []; c.log.forEach(function (e) { var k = e.kilde || ''; if (k && ks.indexOf(k) < 0) ks.push(k); }); if (!ks.length) return ''; var opts = '<option value="">' + esc(odCaseI18N('case-log-all', 'Alle kilder')) + '</option>' + ks.map(function (k) { return '<option value="' + esc(k) + '"' + (k === odCaseLogFilter ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join(''); return '<div style="margin:6px 0 4px;"><label style="font-size:12px;color:var(--text-muted);margin-right:6px;">' + esc(odCaseI18N('case-log-filter', 'Filtrér pr. kilde:')) + '</label><select onchange="odCaseLogFilterSet(this.value)" style="font-size:12px;padding:2px 6px;background:var(--bg,#0f1115);color:var(--text,#e2e8f0);border:1px solid var(--border,#334155);border-radius:6px;">' + opts + '</select></div>'; })();
            detEl.innerHTML = '<div style="border-top:1px solid var(--border,#334155);padding-top:10px;">'
                + '<div style="font-size:13px;font-weight:600;margin-bottom:6px;">' + esc(odCaseI18N('case-target', 'Mål')) + ': ' + esc(c.maal || '-') + '</div>'
                + '<textarea onchange="odCaseNoterGem(this.value)" placeholder="' + esc(odCaseI18N('case-notes', 'Noter')) + '" style="width:100%;min-height:54px;font-size:12px;padding:6px 8px;background:var(--bg,#0f1115);color:var(--text,#e2e8f0);border:1px solid var(--border,#334155);border-radius:6px;box-sizing:border-box;">' + esc(c.noter || '') + '</textarea>'
                + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;">'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseEksport()" data-key="case-export"> ' + esc(odCaseI18N('case-export', 'Eksportér sag (JSON)')) + '</button>'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseRapport()" data-key="case-report">' + esc(odCaseI18N('case-report', 'Rapport (Markdown)')) + '</button>'
                + '<button type="button" class="dash-btn" style="font-size:11px;" onclick="odCaseRydLog()" data-key="case-clear-log">' + esc(odCaseI18N('case-clear-log', 'Ryd log')) + '</button>'
                + '</div>'
                + logFilterHtml + '<div style="font-size:13px;font-weight:600;margin:6px 0;">' + esc(odCaseI18N('case-log', 'Hændelseslog')) + ' (' + logVis.length + '/' + c.log.length + ')</div>'
                + logHtml + '</div>';
        }
