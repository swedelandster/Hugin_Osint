        function getActiveDorkQueries(output) {
            if (!output || !output.hasAttribute('data-active')) return [];
            return output.textContent
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean);
        }

        /* ===== v8.60: Sandbox-preview ===== */
        function odSandboxOn() {
            var t = document.getElementById('od-sandbox-toggle');
            return !!(t && t.classList.contains('on'));
        }
        function odSandboxSync() {
            var t = document.getElementById('od-sandbox-toggle');
            if (!t) return;
            var on = odLsGet('od_sandbox') === '1';
            t.classList.toggle('on', on);
            t.setAttribute('aria-pressed', on ? 'true' : 'false');
            var st = document.getElementById('od-sandbox-state');
            if (st) {
                var L = (document.getElementById('languageSelect') || {}).value || 'da';
                var d = (typeof translations !== 'undefined' && (translations[L] || translations.en)) || {};
                st.textContent = on ? (d['sbx-on'] || 'Aktiv') : (d['sbx-off'] || 'Fra');
            }
        }
        function odSandboxToggle() {
            var t = document.getElementById('od-sandbox-toggle');
            var on = !(t && t.classList.contains('on'));
            odLsSet('od_sandbox', on ? '1' : '0');
            odSandboxSync();
        }
        /* Kør efter parsing, så translations-objektet er klar */
        setTimeout(odSandboxSync, 0);
        function odSbxClose() {
            var o = document.getElementById('od-sbx-overlay');
            if (o) o.remove();
        }
        function odSbxOpenUrl(url, engine, label) {
            if (engine) { engineUsage[engine] = (engineUsage[engine] || 0) + 1; }
            window.open(url, '_blank', 'noopener,noreferrer');
        }
        function odSbxShow(items, dict) {
            odSbxClose();
            var d = dict || translations[document.getElementById('languageSelect').value] || translations.en;
            var o = document.createElement('div');
            o.className = 'od-sbx-overlay';
            o.id = 'od-sbx-overlay';
            var rows = items.map(function (it, i) {
                return '<div class="od-sbx-item"><div class="od-sbx-eng">' + esc(it.label) + '</div>'
                    + '<div class="od-sbx-url" id="od-sbx-url-' + i + '">' + esc(it.url) + '</div>'
                    + '<div class="od-sbx-rowopen"><button type="button" data-sbx-i="' + i + '">' + esc(d['sbx-open'] || 'Åbn nu') + '</button></div></div>';
            }).join('');
            o.innerHTML = '<div class="od-sbx-box" role="dialog" aria-modal="true">'
                + '<h3>' + esc(d['sbx-title'] || 'Sandbox-preview') + '</h3>'
                + '<p class="od-sbx-hint">' + esc(d['sbx-hint'] || '') + '</p>'
                + rows
                + '<div class="od-sbx-actions">'
                + '<button type="button" class="od-sbx-go" data-sbx-all="1">' + esc(d['sbx-open-all'] || 'Åbn alle') + '</button>'
                + '<button type="button" data-sbx-copy="1">' + esc(d['sbx-copy'] || 'Kopiér alle links') + '</button>'
                + '<button type="button" data-sbx-close="1">' + esc(d['sbx-close'] || 'Luk') + '</button>'
                + '</div></div>';
            document.body.appendChild(o);
            o.addEventListener('click', function (e) {
                var b = e.target.closest ? e.target.closest('button') : null;
                if (!b) { if (e.target === o) odSbxClose(); return; }
                if (b.hasAttribute('data-sbx-close')) { odSbxClose(); return; }
                if (b.hasAttribute('data-sbx-copy')) {
                    var txt = items.map(function (it) { return it.url; }).join('\n');
                    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
                    else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (er) {} ta.remove(); }
                    b.textContent = (d['sbx-copied'] || 'Kopieret!');
                    return;
                }
                if (b.hasAttribute('data-sbx-all')) { items.forEach(function (it) { odSbxOpenUrl(it.url, it.engine, it.label); }); return; }
                var i = parseInt(b.getAttribute('data-sbx-i'), 10);
                if (!isNaN(i) && items[i]) odSbxOpenUrl(items[i].url, items[i].engine, items[i].label);
            });
        }
        /* ===== v9.281: Anonym tilstand - sporingsfrie motorer + valgfri SearX-instans ===== */
        var OD_ANON_MODE_KEY = 'od-anon-mode-v1';
        function odAnonModeOn() { var t = document.getElementById('od-anon-mode'); return !!(t && t.checked); }
        function odSearxInstance() { var s = document.getElementById('od-searx-instance'); return (s && s.value && s.value.indexOf('https://') === 0) ? s.value : ''; }
        function odAnonModePersist() { try { odLsSet(OD_ANON_MODE_KEY, JSON.stringify({ on: odAnonModeOn(), inst: odSearxInstance() })); } catch (e) {} }
        function odAnonModeApply() {
            var btns = document.querySelectorAll('#search-engine-list .engine-btn');
            var anySel = false;
            Array.prototype.forEach.call(btns, function (b) {
                var eng = b.getAttribute('data-engine') || '';
                var low = (typeof OD_TRACK_LOW !== 'undefined') && (OD_TRACK_LOW.indexOf(eng) !== -1);
                if (odAnonModeOn() && !low) {
                    b.disabled = true;
                    try { selectedSearchEngines.delete(eng); } catch (e) {}
                    b.classList.remove('selected');
                    b.setAttribute('aria-pressed', 'false');
                } else { b.disabled = false; }
                if (selectedSearchEngines.has(eng)) anySel = true;
            });
            if (odAnonModeOn() && !anySel) {
                var ddg = document.querySelector('#search-engine-list .engine-btn[data-engine="duckduckgo"]');
                if (ddg) { selectedSearchEngines.add('duckduckgo'); ddg.classList.add('selected'); ddg.setAttribute('aria-pressed', 'true'); }
            }
            if (typeof updateEngineSelectionStatus === 'function') updateEngineSelectionStatus();
        }
        function odAnonModeSet(on) {
            var d = odAnonDict();
            odAnonModeApply();
            odAnonModePersist();
            if (typeof odToast === 'function') odToast(d[on ? 'anon-mode-on' : 'anon-mode-off'] || (on ? 'Anonym tilstand slået til' : 'Anonym tilstand slået fra'), on ? 'ok' : 'warn');
            if (on) {
                odAnonEnsure().then(function () {
                    if (odAnonLast && odAnonLast.proxy === false && typeof odToast === 'function') odToast(d['anon-mode-warn'] || 'Ingen VPN/proxy fundet', 'warn');
                }).catch(function () {});
            }
        }
        function odAnonModeRestore() {
            var p = null;
            try { p = JSON.parse(odLsGet(OD_ANON_MODE_KEY) || 'null'); } catch (e) { p = null; }
            if (!p) return;
            var t = document.getElementById('od-anon-mode');
            if (t && p.on) { t.checked = true; odAnonModeApply(); }
            var s = document.getElementById('od-searx-instance');
            if (s && p.inst) { var has = false; Array.prototype.forEach.call(s.options, function (o) { if (o.value === p.inst) has = true; }); if (has) s.value = p.inst; }
        }
        setTimeout(odAnonModeRestore, 0);

        function launchDorksForEngines(enginesIn, queries, dict) {
            var engines = enginesIn;
            const labels = getEngineLabels();
            /* v9.281: anonym tilstand - filtrer til sporingsfrie motorer eller rundt gennem SearX-instans */
            if (odAnonModeOn()) {
                if (odSearxInstance()) { engines = ['searxproxy']; }
                else {
                    engines = engines.filter(function (e) { return (typeof OD_TRACK_LOW !== 'undefined') && (OD_TRACK_LOW.indexOf(e) !== -1); });
                    if (!engines.length) { odToast(odAnonDict()['anon-mode-none'] || 'Vaelg en sporingsfri motor eller en SearX-instans.', 'warn'); return { labels: labels, linkCount: 0 }; }
                }
            }

            const launchLinks = document.getElementById('engine-launch-links');
            launchLinks.innerHTML = '';

            /* v8.60: Sandbox-mode – aabn intet, vis preview i stedet */
            if (odSandboxOn()) {
                const sbxItems = [];
                engines.forEach(engine => {
                    const engineLabel = labels[engine] || engine;
                    queries.forEach(query => {
                        const u = buildEngineUrl(engine, query);
                        if (u) sbxItems.push({ engine: engine, label: engineLabel, url: u });
                    });
                });
                odSbxShow(sbxItems, dict);
                return { labels: labels, linkCount: sbxItems.length };
            }

            let launched = 0;
            let linkCount = 0;

            // Keep window.open in the direct click call path so browsers are
            // more likely to allow the requested tabs. A visible link is also
            // created for every engine/query pair if popups are blocked.
            engines.forEach(engine => {
                const engineLabel = labels[engine] || engine;
                queries.forEach((query, queryIndex) => {
                    const url = buildEngineUrl(engine, query);
                    if (!url) return;

                    engineUsage[engine] = (engineUsage[engine] || 0) + 1;
                    window.open(url, '_blank', 'noopener,noreferrer');
                    launched++; // Count launch attempts; noopener makes window.open return null in some browsers.

                    const link = document.createElement('a');
                    link.href = url;
                    link.target = '_blank';
                    link.rel = 'noopener noreferrer';
                    link.textContent = queries.length > 1
                        ? `${engineLabel} · Dork ${queryIndex + 1}`
                        : engineLabel;
                    launchLinks.appendChild(link);
                    linkCount++;
                });
            });

            return { launched, linkCount, labels };
        }

        /* ===== v8.74: Anonymitet før søgning ===== */
        var odAnonLast = null; /* {ip,city,country,isp,asn,proxy,hosting,ts} */
        function odAnonDict() {
            const el = document.getElementById('languageSelect');
            const lang = el ? el.value : 'da';
            return (typeof translations !== 'undefined' && (translations[lang] || translations.en)) || {};
        }
        function odToggleAnon() {
            const panel = document.getElementById('anon-panel');
            if (panel && panel.tagName === 'DETAILS') {
                panel.open = !panel.open;
                return;
            }
            const body = document.getElementById('anon-body');
            const btn = document.getElementById('anon-toggle-btn');
            const caret = document.getElementById('anon-caret');
            if (!body) return;
            const open = body.hasAttribute('hidden');
            if (open) { body.removeAttribute('hidden'); if (caret) caret.classList.add('open'); }
            else { body.setAttribute('hidden', ''); if (caret) caret.classList.remove('open'); }
            if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            const miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
            if (miniBtn) miniBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
        }
        document.addEventListener('DOMContentLoaded', function(){
            var ap = document.getElementById('anon-panel');
            if (ap && ap.tagName === 'DETAILS') {
                ap.addEventListener('toggle', function(){
                    var miniBtn = document.querySelector('#anon-mini [aria-controls="anon-body"]');
                    if (miniBtn) miniBtn.setAttribute('aria-expanded', ap.open ? 'true' : 'false');
                    if (ap.open) { odAnonTrackRender(); if (!odAnonLast) odAnonCheck(); }
                });
            }
        });
        async function odAnonCheck() {
            const st = document.getElementById('anon-status');
            const d = odAnonDict();
            if (st) st.textContent = d['anon-checking'] || 'Tjekker din forbindelse…';
            try {
                const raw = await geoFetchJson('https://ipwho.is/');
                const c = (raw && raw.connection) || {};
                const rec = {
                    ip: (raw && raw.ip) || '',
                    city: (raw && raw.city) || '',
                    country: ((raw && raw.country) || '') + ((raw && raw.country_code) ? ' (' + raw.country_code + ')' : ''),
                    isp: c.isp || c.org || '',
                    asn: c.asn ? 'AS' + c.asn : '',
                    proxy: null, hosting: null, ts: Date.now()
                };
                /* VPN/proxy-detektion: ip-api.com (gratis, kun http) – fejler stille på https-hosting */
                try {
                    const pr = await geoFetchJson('http://ip-api.com/json/?fields=status,proxy,hosting');
                    if (pr && pr.status === 'success') { rec.proxy = !!pr.proxy; rec.hosting = !!pr.hosting; }
                } catch (e2) { /* detektion utilgængelig – proxy forbliver ukendt */ }
                odAnonLast = rec;
                odAnonRender();
            } catch (e) {
                if (st) st.textContent = d['anon-err'] || 'Kunne ikke hente din status – tjek din internetforbindelse.';
            }
        }
        function odAnonRender() {
            const st = document.getElementById('anon-status');
            const badge = document.getElementById('anon-badge');
            const d = odAnonDict();
            if (!odAnonLast) return;
            const r = odAnonLast;
            let vpnTxt;
            if (r.proxy === null) vpnTxt = d['anon-proxy-unknown'] || 'VPN/proxy: ukendt (detektion utilgængelig)';
            else if (r.proxy) vpnTxt = d['anon-proxy-yes'] || 'VPN/proxy registreret: JA';
            else vpnTxt = d['anon-proxy-no'] || 'VPN/proxy registreret: nej – tjenesterne ser din rigtige IP';
            if (st) {
                st.innerHTML = '';
                const rows = [
                    [d['anon-ip'] || 'Din IP', r.ip],
                    [d['anon-loc'] || 'Lokation', (r.city ? r.city + ', ' : '') + r.country],
                    [d['anon-isp'] || 'Udbyder', r.isp + (r.asn ? ' · ' + r.asn : '')],
                    [d['anon-proxy'] || 'Anonymitet', vpnTxt]
                ];
                rows.forEach(function (row) {
                    const div = document.createElement('div');
                    const b = document.createElement('b'); b.textContent = row[0] + ': ';
                    const s = document.createElement('span'); s.textContent = row[1] || '–';
                    div.appendChild(b); div.appendChild(s); st.appendChild(div);
                });
                const hint = document.createElement('p');
                hint.className = 'anon-hint';
                hint.textContent = (r.proxy ? (d['anon-hint-vpn'] || '') : (d['anon-hint-direct'] || ''));
                st.appendChild(hint);
            }
            if (badge) {
                if (r.proxy === true) { badge.textContent = d['anon-badge-vpn'] || 'VPN '; badge.style.color = '#4ade80'; }
                else if (r.proxy === false) { badge.textContent = d['anon-badge-direct'] || 'Direkte IP'; badge.style.color = '#f87171'; }
                else { badge.textContent = d['anon-badge-unknown'] || '?'; badge.style.color = ''; }
            }
            const mini = document.getElementById('anon-mini-status');
            if (mini) {
                if (r.proxy === true) { mini.textContent = d['anon-badge-vpn'] || 'VPN '; mini.className = 'anon-mini-status vpn'; }
                else if (r.proxy === false) { mini.textContent = d['anon-badge-direct'] || 'Direkte IP'; mini.className = 'anon-mini-status direct'; }
                else { mini.textContent = d['anon-badge-unknown'] || '?'; mini.className = 'anon-mini-status unknown'; }
            }
        }
        async function odAnonEnsure() {
            if (odSandboxOn()) return;
            const fresh = odAnonLast && (Date.now() - odAnonLast.ts < 600000);
            if (!fresh) { try { await odAnonCheck(); } catch (e) { /* besked-visning falder tilbage til no-status-tekst */ } }
        }
        function odAnonSearchNote(engines, labels) {
            odAnonTrackRender(); /* v8.77: sporings-oversigt f\u00f8lger altid s\u00f8gningen */
            const note = document.getElementById('anon-search-note');
            if (!note) return;
            const d = odAnonDict();
            const names = engines.map(function (e) { return (labels && labels[e]) || e; }).join(', ');
            if (odSandboxOn()) {
                note.textContent = (d['anon-note-sbx'] || 'Sandbox: intet er sendt endnu – URL\'erne åbnes først, når du bekræfter dem.');
                return;
            }
            if (odAnonLast && odAnonLast.ip) {
                const r = odAnonLast;
                note.textContent = (d['anon-note'] || 'Logget forbindelse: din søgning er sendt til {eng} fra din IP {ip} ({loc} · {isp}) – hver af tjenesterne kan logge din IP og din forespørgsel.')
                    .replace('{eng}', names).replace('{ip}', r.ip)
                    .replace('{loc}', (r.city ? r.city + ', ' : '') + r.country)
                    .replace('{isp}', r.isp || '–');
            } else {
                note.textContent = (d['anon-note-nostatus'] || 'Din søgning er sendt til {eng} – hver af tjenesterne kan logge din IP og din forespørgsel.')
                    .replace('{eng}', names);
            }
        }

        /* ===== v8.77: Hvem logger og sporer dig? ===== */
        const OD_TRACK_LOW = ['startpage','searxng','mojeek','duckduckgo','ecosia','qwant','metager','marginalia','brave'];
        const OD_TRACK_HIGH = ['google','bing','yahoo','yahoojp','yandex','baidu','mailru','rambler','sogou','naver','seznam','ask','shenma','360'];
        function odTrackLevel(engine) {
            if (OD_TRACK_LOW.indexOf(engine) !== -1) return 'low';
            if (OD_TRACK_HIGH.indexOf(engine) !== -1) return 'high';
            return 'mid'; /* OSINT/cyber/DNS-tjenester: kr\u00e6ver typisk konto/API og logger foresp\u00f8rgsler */
        }
        function odAnonTrackRender() {
            const box = document.getElementById('anon-track');
            if (!box) return;
            const d = odAnonDict();
            const html = [];
            html.push('<p class="anon-track-title">' + esc(d['anon-track-title'] || 'Hvem logger og sporer dig ved søgning?') + '</p>');
            html.push('<p class="anon-track-fixtitle"> ' + esc(d['anon-fix-title'] || 'Hvad kan du gøre for at forhindre det?') + '</p>');
            const isp = (odAnonLast && odAnonLast.isp) ? odAnonLast.isp : (d['anon-track-unknown'] || 'ukendt');
            html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-isp'] || 'Din internetudbyder') + '</b> (' + esc(isp) + '): ' + esc(d['anon-track-isp-desc'] || '') + '</span></div>');
            html.push('<div class="anon-track-fix">' + esc(d['anon-fix-isp'] || '') + '</div>');
            html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-browser'] || 'Din browser') + '</b>: ' + esc(d['anon-track-browser-desc'] || '') + '</span></div>');
            html.push('<div class="anon-track-fix">' + esc(d['anon-fix-browser'] || '') + '</div>');
            if (odAnonLast && odAnonLast.proxy) {
                html.push('<div class="anon-track-row"><span class="od-ic"></span><span><b>' + esc(d['anon-track-vpn'] || 'VPN-/proxy-udbyder') + '</b>: ' + esc(d['anon-track-vpn-desc'] || '') + '</span></div>');
                html.push('<div class="anon-track-fix">' + esc(d['anon-fix-vpn'] || '') + '</div>');
            }
            const sel = (typeof selectedSearchEngines !== 'undefined' && selectedSearchEngines.size) ? [...selectedSearchEngines] : [];
            const engTitle = (d['anon-track-engines'] || 'Valgte tjenester ({n})').replace('{n}', String(sel.length));
            html.push('<div class="anon-track-row" style="margin-top:4px;"><span class="od-ic"></span><span><b>' + esc(engTitle) + '</b></span></div>');
            if (!sel.length) {
                html.push('<div class="anon-track-row"><span></span><span>' + esc(d['anon-track-nosel'] || '') + '</span></div>');
            } else {
                html.push('<div class="anon-track-eng">');
                sel.forEach(function (e) {
                    const lvl = odTrackLevel(e);
                    const lbl = (typeof getEngineLabels !== 'undefined' && getEngineLabels()[e]) || e;
                    const chipTxt = d['anon-track-' + lvl] || lvl;
                    html.push('<div class="anon-track-eng-row"><span class="anon-track-chip ' + lvl + '">' + esc(chipTxt) + '</span><span>' + esc(lbl) + '</span></div>');
                });
                html.push('</div>');
                const lv = {};
                sel.forEach(function (e) { lv[odTrackLevel(e)] = true; });
                if (lv.high) html.push('<div class="anon-track-fix lvl high"> ' + esc(d['anon-fix-high'] || '') + '</div>');
                if (lv.mid) html.push('<div class="anon-track-fix lvl mid"> ' + esc(d['anon-fix-mid'] || '') + '</div>');
                if (lv.low) html.push('<div class="anon-track-fix lvl low"> ' + esc(d['anon-fix-low'] || '') + '</div>');
            }
            html.push('<div class="anon-track-fixbox"><p class="anon-track-fixbox-title">' + esc(d['anon-fix-box-title'] || 'Gør det nu') + '</p><p class="anon-track-fixbox-body">' + esc(d['anon-fix-box'] || '') + '</p></div>');
            box.innerHTML = html.join('');
        }

        async function searchSelectedEngines() {
            const output = document.getElementById('dork-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const queries = getActiveDorkQueries(output);

            if (!queries.length) {
                odToast(dict['msg-gen-first'] || 'Generér en søgning først.', 'warn');
                return;
            }
            if (!selectedSearchEngines.size) {
                odToast(dict['engine-pick-first'] || 'Vælg mindst én søgemaskine.', 'warn');
                return;
            }

            const engines = [...selectedSearchEngines];
            /* Historik gemmes kun ved 'commit'-øjeblikke' (kopiér/søg/eksportér) – ikke ved hvert tastetryk */
            queries.forEach(addToHistory);
            odCaseLog('Dork', queries.length + ' → ' + engines.length + ' maskine(r)', queries.slice(0, 3).join(' | '));
            const result = launchDorksForEngines(engines, queries, dict);
            /* v8.74: anonymitets-notits – hvem har fået din IP og forespørgsel */
            await odAnonEnsure();
            odAnonSearchNote(engines, result.labels);
            const status = document.getElementById('engine-selection-status');
            updateDashboardChart(engines.map(e => result.labels[e] || e).join(', '), engines.length);

            const total = result.linkCount;
            if (status) {
            if (odSandboxOn()) {
                status.textContent = (dict['sbx-status'] || 'Sandbox: {n} URL\'er klar').replace('{n}', String(total));
                return;
            }
            const batchText = queries.length > 1 ? ` · ${queries.length} Dorks × ${engines.length} ${dict['dash-engines'] || 'søgemaskiner'}` : '';
            status.textContent = `${total} ${dict['engine-launched'] || 'søgemaskiner åbnet – brug linkene nedenfor, hvis popups blokeres'}${batchText}`;
            }
            /* v8.72: efter søgning lukkes motorvæggen og visningen ryger op til Dork-feltet
               (undtagen Sandbox, hvor URL-linkene skal kunne ses og bekræftes) */
            if (!odSandboxOn()) {
                const wall = document.getElementById('eng-collapse');
                if (wall && !wall.hasAttribute('hidden')) toggleEngineWall();
                setTimeout(function () {
                    const f = document.getElementById('dork-quick');
                    if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 150);
            }
        }

        async function searchEngine(engine) {
            const output = document.getElementById('dork-output');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations.en;
            const queries = getActiveDorkQueries(output);

            if (!queries.length) {
                odToast(dict['msg-gen-first'] || 'Generér en søgning først.', 'warn');
                return;
            }
            queries.forEach(addToHistory);
            odCaseLog('Dork', engine, queries.slice(0, 3).join(' | '));

            const result = launchDorksForEngines([engine], queries, dict);
            /* v8.74: anonymitets-notits – hvem har fået din IP og forespørgsel */
            await odAnonEnsure();
            odAnonSearchNote([engine], result.labels);
            const status = document.getElementById('engine-selection-status');
            if (status) {
                if (odSandboxOn()) {
                    status.textContent = (dict['sbx-status'] || 'Sandbox: {n} URL\'er klar').replace('{n}', String(result.linkCount));
                    return;
                }
                const label = result.labels[engine] || engine;
                status.textContent = `${result.linkCount} ${dict['engine-launched'] || 'søgemaskiner åbnet – brug linkene nedenfor, hvis popups blokeres'} · ${label}`;
            }
        }

        /* ===== UDVIDEDE EXTRACTORS: [regex, oversættelsesnøgle for tom resultat, evt. filter-funktion] ===== */
