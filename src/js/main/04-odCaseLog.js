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
        window.odCaseRender = odCaseRender;
        setTimeout(odCaseRender, 0); /* v9.136: sag-fanen er klar fra start; udskudt som odLogoVerRender, fordi translations deklareres senere i blokken */
        /* ===== v9.139: SAG-DIAGNOSTIK - hvis felterne er 'doede' i browseren, ses aarsagen her som toast ===== */
        function odCaseDiag() {
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                if (typeof n.scrollIntoView === 'function') { try { n.scrollIntoView({ block: 'nearest' }); } catch (e2) {} }
                if (typeof document.elementFromPoint === 'function') {
                    var r = n.getBoundingClientRect();
                    var x = r.left + r.width / 2, y = r.top + r.height / 2;
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(x, y) : null;
                    if (top && top !== n && !(n.contains && n.contains(top)) && !(top.contains && top.contains(n))) {
                        var besk = '<' + top.tagName + (top.id ? '#' + top.id : ((top.className && typeof top.className === 'string' && top.className) ? '.' + top.className.split(/\s+/)[0] : ''));
                        if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-cover', 'Sag: feltet er daekket af ') + besk + '>', 'warn');
                    }
                }
                var problemer = [];
                if (n.disabled || n.readOnly) problemer.push(odCaseI18N('case-diag-lock', 'navn-felt lasst'));
                var t = document.getElementById('od-case-target');
                if (t && (t.disabled || t.readOnly)) problemer.push(odCaseI18N('case-diag-lock2', 'maal-felt lasst'));
                if (problemer.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Opsætning: ') + problemer.join(', '), 'warn');
            } catch (e) {}
        }
        window.odCaseDiag = odCaseDiag;
        /* ===== v9.142: levende tegn-taeller + dialog-fallback-indtastning ===== */
        function odCaseCntOpdater() {
            var n = document.getElementById('od-case-name'), t = document.getElementById('od-case-target');
            var c = document.getElementById('od-case-cnt');
            if (!c) return;
            var antal = ((n && n.value) ? n.value.length : 0) + ((t && t.value) ? t.value.length : 0);
            c.textContent = '' + antal;
        }
        window.odCaseCntOpdater = odCaseCntOpdater;
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var felt = document.getElementById(idf);
            if (!felt) return;
            ['input', 'keyup', 'change'].forEach(function (hnd) {
                felt.addEventListener(hnd, function () { odCaseCntOpdater(); });
            });
        });
        function odCaseOpretDialog() {
            var nEl = document.getElementById('od-case-name');
            var tEl = document.getElementById('od-case-target');
            var navn = window.prompt(odCaseI18N('case-prompt-name', 'Sag-navn (indtastes i browserens dialogboks):'), (nEl && nEl.value) || '');
            if (navn === null) return;
            var maal = window.prompt(odCaseI18N('case-prompt-target', 'Mål - domæne/person/brugernavn (kan være tom):'), (tEl && tEl.value) || '');
            if (maal === null) return;
            if (nEl) { nEl.value = String(navn); }
            if (tEl) { tEl.value = String(maal); }
            odCaseCntOpdater();
            odCaseOpret();
        }
        window.odCaseOpretDialog = odCaseOpretDialog;
        /* ===== v9.145: selvtest - diagnose skrevet FAST ind i Sag-kortet, ikke som forsvindende toast ===== */
        function odCaseSelvtest() {
            var ud = document.getElementById('od-case-selftest');
            if (!ud) return;
            var lin = [];
            var T = function (k, fald, r, r2) { var t = odCaseI18N(k, fald); if (r !== undefined) t = t.replace('{r}', String(r)); if (r2 !== undefined) t = t.replace('{r2}', String(r2)); return t; };
            var n = document.getElementById('od-case-name');
            var t2 = document.getElementById('od-case-target');
            lin.push(T('case-st-fields', 'Felter fundet: {r}', (n && t2) ? odCaseI18N('case-st-yes', 'JA') : 'NEJ - sigen mangler!'));
            if (n) lin.push(T('case-st-lock', 'Navn-felt laast (disabled/readOnly): {r}', (n.disabled || n.readOnly) ? odCaseI18N('case-st-lockyes', 'JA - PROBLEM') : odCaseI18N('case-st-no', 'nej')));
            if (n) {
                try { n.focus(); var ae = document.activeElement; lin.push(T('case-st-focus', 'Fokus kan saettes i feltet: {r}', (ae === n) ? odCaseI18N('case-st-yes', 'JA') : T('case-st-stolen', 'NEJ - stjaelet af <{r}>', ((ae && ae.tagName) || '?') + ((ae && ae.id) ? '#' + ae.id : '')))); } catch (e) { lin.push(T('case-st-focus', 'Fokus kan saettes i feltet: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            if (n && typeof document.elementFromPoint === 'function' && typeof n.getBoundingClientRect === 'function') {
                try {
                    var r = n.getBoundingClientRect();
                    var top = (r.width > 0 && r.height > 0) ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
                    lin.push(T('case-st-cover', 'Feltet ligger oeverst ved klik-punkt: {r}', (!top || top === n || (n.contains && n.contains(top))) ? odCaseI18N('case-st-yes', 'JA') : T('case-st-covered', 'NEJ - daekket af <{r}>', top.tagName + (top.id ? '#' + top.id : ''))));
                } catch (e) { lin.push(T('case-st-cover', 'Feltet ligger oeverst ved klik-punkt: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            if (n && typeof getComputedStyle === 'function') {
                try { var cs = getComputedStyle(n); lin.push(T('case-st-color', 'Tekstfarve: {r} | Baggrund: {r2}', cs.color, cs.backgroundColor)); } catch (e) { lin.push(T('case-st-color', 'Tekstfarve: {r} | Baggrund: {r2}', T('case-st-err', 'fejl: {r}', e.message), '')); }
            }
            if (n) {
                try {
                    var ga = 0;
                    n.addEventListener('input', function () { ga++; });
                    var forrig = n.value;
                    n.value = 'x';
                    if (typeof n.dispatchEvent === 'function' && typeof Event === 'function') n.dispatchEvent(new Event('input'));
                    lin.push(T('case-st-event', 'Input-event rammer siden: {r}', (ga > 0) ? odCaseI18N('case-st-yes', 'JA') : odCaseI18N('case-st-eventno', 'NEJ - PROBLEM')));
                    n.value = forrig;
                    if (typeof odCaseCntOpdater === 'function') odCaseCntOpdater();
                } catch (e) { lin.push(T('case-st-event', 'Input-event rammer siden: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            }
            try {
                var sager = odCases();
                lin.push(T('case-st-cases', 'Gemte sager: {r}', String(sager.length) + (sager.length ? ' (' + sager.map(function (c) { return c.navn; }).join(', ') + ')' : odCaseI18N('case-st-none', ' - ingen endnu'))));
            } catch (e) { lin.push(T('case-st-cases', 'Gemte sager: {r}', T('case-st-err', 'fejl: {r}', e.message))); }
            ud.innerHTML = '<div style="border:1px solid var(--border,#334155);border-radius:8px;padding:10px;margin-top:10px;font-size:12px;line-height:1.8;white-space:pre-wrap;background:var(--bg,#0f1115);">' + lin.map(function (l) { return '\u2022 ' + l; }).join('\n') + '</div>';
            if (typeof odToast === 'function') odToast(odCaseI18N('case-selftest-done', 'Selvtest faerdig - resultatet staaer nu fast i Sag-kortet'), 'ok');
        }
        window.odCaseSelvtest = odCaseSelvtest;
        /* v9.140: skarpe additional tests i odCaseDiag - fokus-stjaeling, usynlig tekst, og engangs-kvittering pa input */
        var odCaseDiagBase = odCaseDiag;
        odCaseDiag = function () {
            odCaseDiagBase();
            try {
                var n = document.getElementById('od-case-name');
                if (!n) return;
                try { n.focus(); } catch (e3) {}
                var akt = document.activeElement;
                if (akt !== n) {
                    if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-focus', 'Sag: fokus blev stjaelet af <' + ((akt && akt.tagName) || '?') + ((akt && akt.id) ? '#' + akt.id : '') + '>. Klik direkte i feltet og skriv straks.'), 'warn');
                    return;
                }
                if (typeof getComputedStyle === 'function') {
                    var cs = getComputedStyle(n);
                    var ft = (cs.color || '').match(/\d+/g), bg = (cs.backgroundColor || '').match(/\d+/g);
                    if (ft && ft.length >= 3 && bg && bg.length >= 3) {
                        var af = Math.abs((+ft[0]) - (+bg[0])) + Math.abs((+ft[1]) - (+bg[1])) + Math.abs((+ft[2]) - (+bg[2]));
                        if (af < 60 && typeof odToast === 'function') odToast(odCaseI18N('case-diag-invis', 'Sag: teksten er naesten samme farve som baggrunden - muligvis usynlig (tekst ') + cs.color + ', baggrund ' + cs.backgroundColor + ')', 'warn');
                    }
                }
            } catch (e) {}
        };
        window.odCaseDiag = odCaseDiag;
        /* v9.140: engangs-kvittering - forste tastetryk i et sag-felt giver en groen toast, ellers naar tasten aldrig feltet */
        Array.prototype.forEach.call(['od-case-name', 'od-case-target'], function (idf) {
            var felt = document.getElementById(idf);
            if (!felt) return;
            felt.addEventListener('input', function () {
                if (window.__odCaseInputSet) return;
                window.__odCaseInputSet = true;
                try { if (typeof odToast === 'function') odToast(odCaseI18N('case-diag-typed', 'Sag: input virker - tekst registreret'), 'ok'); } catch (e) {}
            });
        });
        /* v9.139: selvtest 800 ms efter boot - opdager manglende/beroevede felter og fejl-placeret sektion */
        setTimeout(function () {
            try {
                var sec = document.getElementById('od-case-card'); /* v9.159: kortet er flyttet til dashboard */
                var navn = document.getElementById('od-case-name');
                var maal = document.getElementById('od-case-target');
                var sel = document.getElementById('od-case-sel');
                var problemer = [];
                if (!sec) problemer.push(odCaseI18N('case-diag-nosec', 'sektion mangler'));
                if (!navn || !maal || !sel) problemer.push(odCaseI18N('case-diag-nofield', 'felter mangler'));
                if (sec && document.querySelector('main.workspace') && !document.querySelector('main.workspace').contains(sec)) problemer.push(odCaseI18N('case-diag-outside', 'sektion ligger udenfor main'));
                if (problemer.length && typeof odToast === 'function') odToast(odCaseI18N('case-diag-prefix', 'Opsætning: ') + problemer.join(', '), 'warn');
            } catch (e) {}
        }, 800);

        function switchMode(mode) {
            currentMode = mode;
            document.getElementById('section-single').style.display = (mode === 'single') ? 'block' : 'none';
            document.getElementById('section-batch').style.display = (mode === 'batch') ? 'block' : 'none';
            updateDork();
        }

        function odSetMode(mode) {
            switchMode(mode);
            var btn = document.getElementById('od-mode-btn');
            if (!btn) return;
            var lang = (document.getElementById('languageSelect') && document.getElementById('languageSelect').value) || 'da';
            var tr = (typeof translations !== 'undefined' && translations[lang]) || {};
            var key = (mode === 'batch') ? 'mode-single' : 'mode-batch';
            btn.setAttribute('data-key', key);
            btn.textContent = tr[key] || ((mode === 'batch') ? 'Enkelt Søgning (Single)' : 'Batch-søgning (Multi-target)');
        }

        function toggleSearchMode(btn) {
            odSetMode(currentMode === 'batch' ? 'single' : 'batch');
            if (currentMode === 'batch') {
                var host = document.getElementById('section-batch');
                var det = host ? host.closest('details') : null;
                if (det) det.setAttribute('open', '');
                if (host) { host.scrollIntoView({behavior: 'smooth', block: 'center'}); var ta = document.getElementById('dork-batch-sites'); if (ta) setTimeout(function(){ ta.focus(); }, 350); }
            }
        }

        function insertLogicalOp(op) {
            const kw = document.getElementById('dork-keywords');
            const current = kw.value.replace(/\s+$/, '');
            const lastToken = current.split(/\s+/).pop();
            if (lastToken === op) { kw.focus(); updateDork(); return; }
            kw.value = current ? `${current} ${op} ` : `${op} `;
            kw.focus();
            updateDork();
        }

        function insertInurlPattern(pattern) {
            const inurl = document.getElementById('dork-inurl');
            inurl.value = inurl.value.trim() ? `${inurl.value.trim()} ${pattern}` : pattern;
            inurl.focus();
            updateDork();
        }

        function updateDork() {
            const excludeSite = document.getElementById('dork-exclude-site').value.trim();
            const excludeInurl = document.getElementById('dork-exclude-inurl').value.trim();
            const excludeIntitle = document.getElementById('dork-exclude-intitle').value.trim();
            const excludeIntext = document.getElementById('dork-exclude-intext').value.trim();
            const excludeFiletype = document.getElementById('dork-exclude-filetype').value.trim();
            const excludeWords = document.getElementById('dork-exclude-words') ? document.getElementById('dork-exclude-words').value.trim() : '';
            const orRaw = document.getElementById('dork-or').value.trim();
            const subdomains = document.getElementById('dork-subdomains').checked;
            const filetype = document.getElementById('dork-filetype').value.trim();
            const inurl = document.getElementById('dork-inurl').value.trim();
            const intitle = document.getElementById('dork-intitle').value.trim();
            const intext = document.getElementById('dork-intext').value.trim();
            const keywords = document.getElementById('dork-keywords').value.trim();
            const inanchor = document.getElementById('dork-inanchor').value.trim();
            const numrange = document.getElementById('dork-numrange').value.trim();
            const after = document.getElementById('dork-after').value.trim();
            const before = document.getElementById('dork-before').value.trim();
            const allintitle = document.getElementById('dork-allintitle').value.trim();
            const allinurl = document.getElementById('dork-allinurl').value.trim();
            const allintext = document.getElementById('dork-allintext').value.trim();
            const imgsize = document.getElementById('dork-imgsize') ? document.getElementById('dork-imgsize').value.trim() : '';
            const licenseSel = document.getElementById('dork-license');
            const license = licenseSel ? licenseSel.value : '';

            const allinPrefix = allintitle ? `allintitle:${allintitle}`
                : allinurl ? `allinurl:${allinurl}`
                : allintext ? `allintext:${allintext}`
                : '';

            const resultBox = document.getElementById('dork-output');
            const healthBox = document.getElementById('dork-health');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];

            if (currentMode === 'single') {
                const site = document.getElementById('dork-site').value.trim();
                let parts = [];
                if (site) parts.push(`site:${subdomains ? '*.' + site : site}`);
                splitExclusions(excludeSite).forEach(d => parts.push(`-site:${d}`));
                splitExclusions(excludeInurl).forEach(d => parts.push(`-inurl:${d}`));
                splitExclusions(excludeIntitle).forEach(d => parts.push(`-intitle:${d}`));
                splitExclusions(excludeIntext).forEach(d => parts.push(`-intext:${d}`));
                splitExclusions(excludeFiletype).forEach(d => parts.push(`-filetype:${d}`));
                splitExclusions(excludeWords).forEach(d => parts.push(`-${d}`));
                if (imgsize) parts.push(`imgsize:${imgsize}`);
                if (license) parts.push(`license:${license}`);
                if (filetype) parts.push(`filetype:${filetype}`);
                if (inurl) parts.push(`inurl:${inurl}`);
                if (intitle) parts.push(`intitle:"${intitle}"`);
                if (intext) parts.push(`intext:"${intext}"`);
                if (keywords) parts.push(cleanQuery(keywords));
                const orList = splitExclusions(orRaw).map(t => t.includes(':') ? t : `"${t}"`);
                if (orList.length) parts.push(orList.join(' OR '));
                if (inanchor) parts.push(`inanchor:"${inanchor}"`);
                if (numrange) parts.push(`numrange:${numrange}`);
                if (after) parts.push(`after:${after}`);
                if (before) parts.push(`before:${before}`);

                if (parts.length > 0) {
                    const fullDork = allinPrefix ? `${allinPrefix} ${parts.join(' ')}` : parts.join(' ');
                    resultBox.textContent = fullDork;
                    resultBox.setAttribute('data-active', 'true');
                    resultBox.hidden = false;
                    const allinCount = [allintitle, allinurl, allintext].filter(Boolean).length;
                    const dateInvalid = after && before && after > before;
                    const warnings = [];
                    if (allinCount > 1) warnings.push(dict["warn-allin"] || "Advarsel: Brug kun én allin-operator ad gangen – kun den første anvendes");
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Advarsel: 'Efter dato' ligger efter 'Før dato'");
                    const dorkWords = fullDork.split(/\s+/).length;
                    if (dorkWords > 32 || fullDork.length > 256) {
                        warnings.push((dict["warn-length"] || "Advarsel: Dorken er meget lang og kan blive afkortet af Google") + ` (${fullDork.length} / 256 tegn, ${dorkWords} / 32 ord)`);
                    }
                    [site, ...splitExclusions(excludeSite)].forEach(d => {
                        if (d && !isValidDomain(d)) warnings.push((dict["warn-domain"] || "Advarsel: Ugyldigt domæneformat") + `: "${d}"`);
                    });
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings[0];
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = dict["status-precise"] || "Status: Målrettet og præcis";
                        healthBox.style.color = "#4ade80";
                        healthBox.classList.remove("od-waiting");
                    }
                } else {
                    resetOutputState(healthBox, resultBox);
                }
            } else {
                const batchText = document.getElementById('dork-batch-sites').value.trim();
                const sites = batchText.split('\n').map(s => s.trim()).filter(s => s.length > 0);
                if (sites.length > 0) {
                    const commonParts = [];
                    splitExclusions(excludeSite).forEach(d => commonParts.push(`-site:${d}`));
                    splitExclusions(excludeInurl).forEach(d => commonParts.push(`-inurl:${d}`));
                    splitExclusions(excludeIntitle).forEach(d => commonParts.push(`-intitle:${d}`));
                    splitExclusions(excludeIntext).forEach(d => commonParts.push(`-intext:${d}`));
                    splitExclusions(excludeFiletype).forEach(d => commonParts.push(`-filetype:${d}`));
                    splitExclusions(excludeWords).forEach(d => commonParts.push(`-${d}`));
                    if (imgsize) commonParts.push(`imgsize:${imgsize}`);
                    if (license) commonParts.push(`license:${license}`);
                    if (filetype) commonParts.push(`filetype:${filetype}`);
                    if (inurl) commonParts.push(`inurl:${inurl}`);
                    if (intitle) commonParts.push(`intitle:"${intitle}"`);
                    if (intext) commonParts.push(`intext:"${intext}"`);
                    if (keywords) commonParts.push(cleanQuery(keywords));
                    const orList = splitExclusions(orRaw).map(t => t.includes(':') ? t : `"${t}"`);
                    if (orList.length) commonParts.push(orList.join(' OR '));
                    if (inanchor) commonParts.push(`inanchor:"${inanchor}"`);
                    if (numrange) commonParts.push(`numrange:${numrange}`);
                    if (after) commonParts.push(`after:${after}`);
                    if (before) commonParts.push(`before:${before}`);
                    const suffix = commonParts.length ? ' ' + commonParts.join(' ') : '';
                    const batchDorks = sites.map(s => `${allinPrefix ? allinPrefix + ' ' : ''}site:${subdomains ? '*.' + s : s}${suffix}`);
                    resultBox.textContent = batchDorks.join('\n');
                    resultBox.setAttribute('data-active', 'true');
                    /* v8.64: batchliste synlig + udvidelig */
                    resultBox.hidden = false;
                    resultBox.style.maxHeight = '300px';
                    resultBox.style.overflowY = 'auto';
                    resultBox.style.resize = 'vertical';
                    const warnings = [];
                    const dateInvalid = after && before && after > before;
                    if (dateInvalid) warnings.push(dict["warn-dates"] || "Advarsel: 'Efter dato' ligger efter 'Før dato'");
                    const invalidDomains = sites.filter(s => !isValidDomain(s));
                    if (invalidDomains.length) warnings.push((dict["warn-domain"] || "Advarsel: Ugyldigt domæneformat") + `: ${invalidDomains.join(', ')}`);
                    const longestDork = Math.max(...batchDorks.map(d => d.length));
                    if (longestDork > 256) warnings.push((dict["warn-length"] || "Advarsel: Dorken er meget lang og kan blive afkortet af Google") + ` (${longestDork} / 256 tegn)`);
                    setHealthTooltip(healthBox, warnings);
                    if (warnings.length) {
                        healthBox.innerText = warnings.join(' · ');
                        healthBox.style.color = "#f59e0b";
                        healthBox.classList.remove("od-waiting");
                    } else {
                        healthBox.innerText = (dict["status-batch"] || "Status: Batch mode aktiv") + ` (${sites.length})`;
                        healthBox.style.color = "#4ade80";
                        healthBox.classList.remove("od-waiting");
                    }
                } else {
                    resetOutputState(healthBox, resultBox);
                }
            }
        }

        /* Vis alle advarsler som tooltip på statuslinjen – teksten viser kun den første */
