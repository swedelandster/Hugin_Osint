        function switchLanguage(lang, odManual) { lang = 'en'; /* v9.571: English only */
            odLsSet('dork_engine_lang', lang);
            try { if (typeof odCsSyncAll === 'function') odCsSyncAll(); } catch (e) { }
            /* v9.18: manual language selection in the dropdown always wins over country-code detection */
            if (odManual) { try { odLsSet('dork_engine_lang_manual', '1'); } catch (e) { } }
            /* v8.26: each sub-step is error-isolated - a single error can never stop the language switch */
            function tryStep(name, fn){ try { fn(); } catch(e){ console.warn('switchLanguage(' + lang + '): ' + name + ' failed:', e); } }
            tryStep('updateProxyPreview', function(){ if (typeof updateProxyPreview === 'function') updateProxyPreview(); });
            tryStep('odCustomApiRender', function(){ if (typeof odCustomApiRender === 'function') odCustomApiRender(); });
            tryStep('odKeysApplyTexts', function(){ if (typeof odKeysApplyTexts === 'function') odKeysApplyTexts(); });
            tryStep('odTooltips', function(){ if (typeof window.odApplyTooltips === 'function') window.odApplyTooltips(lang); });
            tryStep('odFoldAllSync', function(){ if (typeof window.odFoldAllSync === 'function') window.odFoldAllSync(); });
            tryStep('rerenderUpdResults', function(){ if (typeof rerenderUpdResults === 'function') rerenderUpdResults(); });
            tryStep('odUiModeApply', function(){ if (typeof odUiModeApply === 'function' && typeof odUiModeGet === 'function') odUiModeApply(odUiModeGet(), { noStore: true }); });
            tryStep('updBadgeRender', function(){ if (typeof updBadgeRender === 'function') updBadgeRender(); });
            tryStep('renderDashboard', function(){ if (typeof renderDashboard === 'function') renderDashboard(); });
            tryStep('odDocNav', function(){ if (typeof odDocNav === 'function') odDocNav(); });
            tryStep('odLiveApplyLang', function(){ if (typeof window.odLiveApplyLang === 'function') window.odLiveApplyLang(); });
            tryStep('odCaseToolsRender', function(){ if (typeof window.odCaseToolsRender === 'function') window.odCaseToolsRender(); });
            tryStep('odChronoApplyLang', function(){ if (typeof window.odChronoApplyLang === 'function') window.odChronoApplyLang(); });
            tryStep('odCaseExtraApplyLang', function(){ if (typeof window.odCaseExtraApplyLang === 'function') window.odCaseExtraApplyLang(); });
            tryStep('odWatchApplyLang', function(){ if (typeof window.odWatchApplyLang === 'function') window.odWatchApplyLang(); });
            tryStep('odDocPanel', function(){ if (typeof odDocPanel === 'function') odDocPanel(); });
            tryStep('odGuideTip', function(){ if (typeof odGuideTip === 'function') odGuideTip(); }); /* v9.335: translated tooltip on the quickguide button */
            tryStep('odTitleUpdated', function(){ if (typeof odTitleUpdated === 'function') odTitleUpdated(); });
            tryStep('odCaseRender', function(){ if (typeof odCaseRender === 'function') odCaseRender(); });
            tryStep('odRenderSessionList', function(){ if (typeof odRenderSessionList === 'function') odRenderSessionList(); });
            tryStep('odMemoRender', function(){ if (typeof odMemoRender === 'function') odMemoRender(); });
            tryStep('odSandboxSync', function(){ if (typeof odSandboxSync === 'function') odSandboxSync(); });
            tryStep('odLpSync', function(){ if (typeof odLpSync === 'function') odLpSync(); });
            tryStep('renderHistory', function(){ if (typeof renderHistory === 'function') renderHistory(); });
            tryStep('odAnonRerender', function(){ if (typeof odAnonRender === 'function') odAnonRender(); if (typeof odAnonTrackRender === 'function') odAnonTrackRender(); });
            /* v9.354: elements with their own language listeners (tool groups, connection graph,
               case management) were never translated when the language was set programmatically at boot/e.g.
               country check - only on manual selection in the dropdown. Now they are always called. */
            tryStep('odSocApply', function(){ if (typeof odSocApply === 'function') odSocApply(); });
            tryStep('huginERTranslate', function(){ if (typeof window.huginERTranslate === 'function') window.huginERTranslate(); });
            tryStep('huginCaseTranslate', function(){ if (typeof window.huginCaseTranslate === 'function') window.huginCaseTranslate(); });
            // Updates the html tag's lang attribute so the browser knows the active language for date fields etc.
            document.documentElement.setAttribute('lang', lang);

            const dict = (typeof translations === 'object' && translations && translations['en']) || {}; /* English only */
            document.querySelectorAll('[data-key]').forEach(el => {
                // Skip map containers: Leaflet has replaced the content with its own DOM,
                // and innerText overwriting would otherwise destroy the map on language switch
                if (el.classList && el.classList.contains('leaflet-container')) return;
                const key = el.getAttribute('data-key');
                if (!dict[key]) return;
                /* v9.579: keep tab SVG icons – overwrite only the text label */
                const icon = el.querySelector(':scope > svg');
                if (icon) {
                    [...el.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent = ' ' + dict[key]; });
                } else el.innerText = dict[key];
            });
            document.querySelectorAll('[data-placeholder-key]').forEach(el => {
                const key = el.getAttribute('data-placeholder-key');
                if (dict[key]) el.setAttribute('placeholder', dict[key]);
            });
            document.querySelectorAll('[data-group-key]').forEach(el => {
                const key = el.getAttribute('data-group-key');
                if (dict[key]) el.setAttribute('label', dict[key]);
            });
            /* v9.354: data-key-title was used in markup but never executed */
            document.querySelectorAll('[data-key-title]').forEach(el => {
                const key = el.getAttribute('data-key-title');
                if (dict[key]) el.setAttribute('title', dict[key]);
            });
            /* v9.576: custom dropdown labels must refresh after the option texts have been translated */
            tryStep('odCsSyncAll', function(){ if (typeof odCsSyncAll === 'function') odCsSyncAll(); });
            /* v9.204: categories are always shown alphabetically in the active language */
            tryStep('odSortPresets', function(){ odSortPresets(); });
            tryStep('odPresetMetaUpdate', function(){ if(typeof window.odPresetMetaUpdate==='function') window.odPresetMetaUpdate(lang); });
            tryStep('odPresetFinderRender', function(){ if(typeof window.odPresetFinderRender==='function') window.odPresetFinderRender(); });
            tryStep('odEngBadgePaint', function(){ if(typeof window.odEngBadgePaint==='function') window.odEngBadgePaint(); });
            tryStep('odAgentTranslate', function(){ if(typeof window.odAgentTranslate==='function') window.odAgentTranslate(); });
            tryStep('odBootHudTranslate', function(){ if(typeof window.odBootHudTranslate==='function') window.odBootHudTranslate(); });
            tryStep('odAppLockRenderCfg', function(){ if(typeof window.odAppLockRenderCfg==='function') window.odAppLockRenderCfg(); });
            tryStep('odBackupRender', function(){ if(typeof window.odBackupRender==='function') window.odBackupRender(); });
            /* v9.207: version registry status follows the language (cache reused without new calls) */
            tryStep('odVerReapply', function(){ var c = null; try { c = verRegValid(JSON.parse(odLsGet('od-ver-reg-cache') || 'null')); } catch (e2) {} if (c) verRegApply(c); });
            const output = document.getElementById('dork-output');
            if (!output.hasAttribute('data-active')) {
                output.innerText = dict["default-result"] || "Enter search criteria...";
            }
            updateEngineSelectionStatus();
            if (typeof rawApiItems !== 'undefined' && document.getElementById('api-filter-count')) renderFilteredResults();
            // Recalculate map size after language switch (texts can change the layout)
            if (typeof gtMap !== 'undefined' && gtMap) setTimeout(() => gtMap.invalidateSize(), 100);
            if (typeof geoMapInstance !== 'undefined' && geoMapInstance) setTimeout(() => geoMapInstance.invalidateSize(), 100);
        }
         /* v9.500-fix: restores health-check definitions that disappeared during refactoring. */
const UPD_I18N = { en: {
                'ok-latest': 'OK – always loads the latest version', 'latest': 'latest: v', 'unknown': 'unknown', 'no-ver': 'could not fetch version info',
                'leaflet-upd': ' a newer version exists', 'file-uses': 'the file uses v', 'cosmetic': '(cosmetic – works fine)', 'ok-updated': 'OK – up to date',
                'all-upd': 'Everything is up to date', 'upd-avail': ' Update available: ',
                'open-tab': 'Check in new tab',
                'already-running': ' A check is already running – please wait',
                'issues': 'Issues found – see the rows below',
                'v968-warn': 'One or more optional API providers did not respond:',
                'upd-ai-det-name': "AI detectors (external)", 'upd-ai-df-name': "Deepfake scanners", 'upd-ai-live': "%d/%n live", 'upd-ai-down': "down: ", 'upd-ai-sub': "The AI tab buttons get green/red dots. No reply means blocked or offline (a no-cors ping cannot read the HTTP status).",
                'upd-badge-ok': 'Up to date', 'ver-updating': 'Updating…',
                'logo-upd': 'Updating logo and engines…',
                'phase-libs': 'libraries',
                'phase-map': 'map tiles',
                'phase-geo': 'geolocation',
                'phase-api': 'API endpoints',
                'prog-step': 'Checking – progress',
                'esri-name': 'Esri World Street Map (primary map layer)', 'ok-tiles': 'OK – tiles respond', 'no-reply': 'no response', 'used-by-both': 'used by both maps',
                'osm-name': 'OpenStreetMap (fallback tiles)', 'blocked-down': ' blocked/down', 'fallback-only': 'fallback only',
                'ipwho-name': 'ipwho.is (primary geolocation)', 'dns-name': 'dns.google (DNS lookups)', 'domain-ip': 'domain and IP lookups', 'dns-detail': 'A/AAAA/PTR lookups',
                'crt-name': 'CRT.sh (certificate transparency)', 'free-nokey': 'free, no key required', 'crt-unstable': 'crt.sh is often unstable – try again later', 'timeout': 'timeout/network',
                'wb-name': 'Wayback Machine CDX', 'wb-down': ' Internet Archive is down right now (HTTP 503)', 'wb-proxy': 'free – requires the proxy field in the API tab',
                'censys-name': 'Censys Platform API', 'shodan-name': 'Shodan API', 'ok-active': 'OK – active', 'pat': 'requires a Personal Access Token', 'apikey': 'requires an API key',
                'cors': 'cannot be tested from the browser (CORS block)', 'err-check': 'Check error: ', 'retry': ' – try again or check your internet connection.'
            } };
        window.UPD_I18N = UPD_I18N;
        let updIsRunning = false;
        let updSummary = '';
        let updBad = false;

        function odI18nCheck(){
            var langs = ['en'];
            var sets = [
                ['translations', typeof translations !== 'undefined' ? translations : null],
                ['UPD_I18N', typeof UPD_I18N !== 'undefined' ? UPD_I18N : null],
                ['EXTRA', typeof EXTRA !== 'undefined' ? EXTRA : null],
                ['OD_SOC_I18N', typeof OD_SOC_I18N !== 'undefined' ? OD_SOC_I18N : null],
                ['OD_TOOL_I18N', typeof OD_TOOL_I18N !== 'undefined' ? OD_TOOL_I18N : null],
                ['OD_LABEL_FIX', typeof OD_LABEL_FIX !== 'undefined' ? OD_LABEL_FIX : null],
                ['OD_TIP_I18N', typeof OD_TIP_I18N !== 'undefined' ? OD_TIP_I18N : null],
                ['OD_TIPS_I18N', typeof OD_TIPS_I18N !== 'undefined' ? OD_TIPS_I18N : null],
                ['OD_UPDATED_I18N', typeof OD_UPDATED_I18N !== 'undefined' ? OD_UPDATED_I18N : null]
            ];
            var dicts = 0, keys = 0, bad = [];
            sets.forEach(function(pair){
                var d = pair[1];
                if (!d || typeof d !== 'object') return;
                /* flat dictionary with language codes as keys (OD_UPDATED_I18N) */
                if (langs.every(function(l){ return typeof d[l] === 'string'; })) {
                    dicts++;
                    langs.forEach(function(l){ keys++; if (!d[l].trim()) bad.push(pair[0] + ':' + l); });
                    return;
                }
                var langFirst = d[langs[0]] && typeof d[langs[0]] === 'object';
                var ks = langFirst ? Object.keys(d[langs[0]]) : Object.keys(d);
                dicts++; keys += ks.length;
                ks.forEach(function(k){
                    langs.forEach(function(l){
                        var v = langFirst ? (d[l] && d[l][k]) : (d[k] && d[k][l]);
                        if (typeof v !== 'string' || !v.trim()) bad.push(pair[0] + ':' + l + ':' + k);
                    });
                });
            });
            return { ok: !bad.length, dicts: dicts, keys: keys, bad: bad.slice(0, 5) };
        }

        function updRow(iconGlyph, label, status, detail, linkUrl) {
            const link = linkUrl
                ? ` <a href="${linkUrl}" target="_blank" rel="noopener" data-updt="open-tab" style="color:var(--accent,#3b82f6);font-size:12px;">${esc(updT('open-tab'))}</a>`
                : '';
            return `<div class="api-item"><strong>${iconGlyph} ${esc(label)}</strong><p>${esc(status)}${detail? ' · ' + esc(detail): ''}${link}</p></div>`;
        }

        function checkImage(url) {
            return new Promise(res => {
                const im = new Image();
                im.onload = () => res(true);
                im.onerror = () => res(false);
                im.src = url;
                setTimeout(() => res(false), 12000);
            });
        }

        async function fetchStatus(url, opts, ms) {
            /* v8.99: 20 sec. timeout - crt.sh can hang for minutes under load;
               without a timeout the whole health check stood waiting.
               v9.67: 12 sec. is plenty for a health check - crt.sh has taken up to
               40 sec. in practice (fetch + no-cors ping), which pinned the bar.
               v9.79: optional ms parameter - 5 sec. at startup so the API phase
               does not drag out crt.sh's dead time; a manual check keeps 12 sec. */
            const tms = ms || 12000;
            const ctrl = new AbortController();
            const moment = setTimeout(function () { ctrl.abort(); }, tms);
            try {
                const o = Object.assign({}, opts || {}, { signal: ctrl.signal });
                const r = await fetch(url, o);
                return r.status;
            } catch (e) { return 0; } finally { clearTimeout(moment); }
        }

        async function jsdelivrVersion(pkg) {
            try {
                const r = await fetch('https://data.jsdelivr.com/v1/packages/npm/' + pkg + '/resolved');
                if (!r.ok) return null;
                return (await r.json()).version || null;
            } catch (e) { return null; }
        }
        /* v9.546: close boot locally without network calls. The full check runs only
           when the user opens the updates panel or presses "Run check now". */
        setTimeout(function () {
            try {
                if (typeof odBootFinish === 'function') odBootFinish(true);
                else if (typeof odBootForceClose === 'function') odBootForceClose();
            } catch (e) {}
            if (typeof odBootForceClose === 'function') setTimeout(odBootForceClose, 900);
        }, 3500);
        /* v9.504: preset finder - search, risk/engine filters, favourites and recently used */
        (function () {
            'use strict';
            var PF_FAV = 'hugin_preset_favs_v1';
            var PF_REC = 'hugin_preset_recent_v1';
            var PF_MAX = 200;
            var shown = [], picked = [];
            var PF_I18N = { en: { search: 'Search presets…', risk: 'Risk', engine: 'Engine', low: 'Low', medium: 'Medium', high: 'High', fav: 'Favorites only', recent: 'Recently used', empty: 'No presets match.', hint: 'Search above or pick from the category list below.', favOne: 'Add to favorites', unfav: 'Remove from favorites', tags: 'Filter by type', activeFilters: 'Active filters', clearFilters: 'Clear all', removeFilter: 'Remove filter', searchLabel: 'Search', newOnly: 'Recently added' } };
            /* v9.595: coarse type tags derived from each preset's category */
            var PF_TAG_GROUPS = { court: ['grp-legal'], satellite: ['grp-infra', 'grp-geo'], leak: ['grp-whistle', 'grp-dark', 'grp-secrets'], social: ['grp-social', 'grp-chat'], research: ['grp-academic', 'grp-edu'], archive: ['grp-archives'], company: ['grp-legal', 'grp-finance'], vulnerability: ['grp-vuln', 'grp-recon'], transport: ['grp-transport', 'grp-plate'], health: ['grp-health'] };
            var PF_TAG_LABELS = { court: 'Courts', satellite: 'Satellite & maps', leak: 'Leaks', social: 'Social', research: 'Research', archive: 'Archives', company: 'Companies', vulnerability: 'Vulnerabilities', transport: 'Transport', health: 'Health' };
            var pfTags = {};
            /* v9.618: source-type dot so you can see what kind of source a preset points at */
            var PF_SRC_TYPE = { 'grp-legal':'Registry/Court','grp-academic':'Academic','grp-edu':'Academic','grp-whistle':'Media/Archive','grp-dark':'Leak/Dark web','grp-secrets':'Leak/Secrets','grp-health':'Health authority','grp-datasets':'Open data','grp-infra':'Open data','grp-recon':'Security intel','grp-vuln':'Security intel','grp-social':'Social media','grp-chat':'Social media','grp-archives':'Archive','grp-tender':'Procurement','grp-sanc':'Sanctions','grp-meta':'Metadata','grp-finance':'Finance','grp-media':'Media','grp-mil':'Military','grp-transport':'Transport','grp-plate':'Transport','grp-crypto':'Crypto','grp-webcams':'Cameras','grp-persons':'People','grp-phone':'Phone','grp-property':'Property','grp-religion':'Religion','grp-code':'Code hosting','grp-paste':'Paste','grp-dns':'DNS','grp-cloud':'Cloud','grp-api':'API','grp-db':'Database','grp-ecom':'E-commerce','grp-cicd':'CI/CD','grp-login':'Login','grp-files':'Files','grp-office':'Documents','grp-iot':'IoT','grp-mail':'Email','grp-geo':'Geo' };
            var PF_SRC_COLOR = { 'Registry/Court':'#a78bfa','Academic':'#60a5fa','Media/Archive':'#f472b6','Leak/Dark web':'#f87171','Leak/Secrets':'#f87171','Health authority':'#fb923c','Open data':'#4ade80','Security intel':'#2dd4bf','Social media':'#facc15','Archive':'#34d399','Procurement':'#60a5fa','Sanctions':'#f87171','Metadata':'#f472b6','Finance':'#34d399','Media':'#f472b6','Military':'#60a5fa','Transport':'#f472b6','Crypto':'#4ade80','Cameras':'#facc15','People':'#22d3ee','Phone':'#a78bfa','Property':'#34d399','Religion':'#f472b6','Code hosting':'#c084fc','Paste':'#facc15','DNS':'#22d3ee','Cloud':'#22d3ee','API':'#a78bfa','Database':'#fbbf24','E-commerce':'#f87171','CI/CD':'#60a5fa','Login':'#f472b6','Files':'#fb923c','Documents':'#4ade80','IoT':'#c084fc','Email':'#22d3ee','Geo':'#a78bfa' };
            function el(id) { return document.getElementById(id); }
            function lang() {
                try { var stored = odLsGet('dork_engine_lang'); if (stored) return stored; } catch (e) { }
                return (el('languageSelect') || {}).value || 'en';
            }
            function T() { return PF_I18N[lang()] || PF_I18N.en; }
            var PF_HEALTH = { en:{dead:'dead',verified:'verified',unverified:'not verified'} };
            function HT() { return PF_HEALTH[lang()] || PF_HEALTH.en; }
            function updateHealth() {
                var box = el('od-preset-health'); if (!box) return;
                var list = all(), dead = 0;
                list.forEach(function (it) { var h = (typeof window.odPresetHealth === 'function') ? window.odPresetHealth(it.value, it.engine) : null; if (h && h.state === 'dead') dead++; });
                var sm = (typeof window.odPresetHealthSummary === 'function') ? window.odPresetHealthSummary() : { checkedAt:'' };
                box.textContent = list.length + ' presets · ' + dead + ' ' + HT().dead + ' · ' + (sm.checkedAt ? HT().verified + ' ' + String(sm.checkedAt).slice(0, 10) : HT().unverified);
            }
            function lsGet(k, d) { try { var v = (typeof odLsGet === 'function') ? odLsGet(k) : localStorage.getItem(k); return v || d; } catch (e) { return d; } }
            function lsSet(k, v) { try { if (typeof odLsSet === 'function') odLsSet(k, v); else localStorage.setItem(k, v); } catch (e) { } }
            function arr(k) { try { var a = JSON.parse(lsGet(k, '[]')); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
            function save(k, a) { lsSet(k, JSON.stringify(a)); }
            function esc(v) { return (typeof window.odPmEsc === 'function') ? window.odPmEsc(v) : String(v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
            function all() {
                var sel = el('dork-preset-category'); if (!sel) return [];
                var out = [], groups = sel.querySelectorAll('optgroup');
                for (var i = 0; i < groups.length; i++) {
                    var g = groups[i], gk = g.getAttribute('data-group-key') || '', gl = (g.getAttribute('label') || '').trim();
                    var opts = g.querySelectorAll('option[value]:not([value=""])');
                    for (var j = 0; j < opts.length; j++) {
                        var o = opts[j];
                        var m = (typeof window.odPresetMetaFromOption === 'function') ? window.odPresetMetaFromOption(o) : { risk: 'medium', engine: 'Google' };
                        out.push({ value: o.value, label: (o.textContent || '').trim(), group: gl, gk: gk, risk: m.risk, engine: m.engine });
                    }
                }
                return out;
            }
            function renderEngineOptions() {
                var sel = el('od-pf-engine'); if (!sel) return;
                var cur = sel.value, set = {};
                all().forEach(function (it) { set[it.engine] = 1; });
                var engines = Object.keys(set).sort(function (a, b) { return a.localeCompare(b); });
                var html = '<option value="">' + esc(T().engine) + '</option>';
                engines.forEach(function (e) { html += '<option value="' + esc(e) + '">' + esc(e) + '</option>'; });
                sel.innerHTML = html;
                sel.value = cur || '';
            }
            function renderRiskOptions() {
                var sel = el('od-pf-risk'); if (!sel) return;
                var cur = sel.value;
                sel.innerHTML = '<option value="">' + esc(T().risk) + '</option>' +
                    '<option value="low">' + esc(T().low) + '</option>' +
                    '<option value="medium">' + esc(T().medium) + '</option>' +
                    '<option value="high">' + esc(T().high) + '</option>';
                sel.value = cur || '';
            }
            function renderTags() {
                var box = el('od-pf-tags'); if (!box) return;
                var html = '<span class="od-pf-chip-lbl">' + esc(T().tags) + '</span>';
                Object.keys(PF_TAG_GROUPS).forEach(function (k) {
                    html += '<button type="button" class="od-pf-chip od-pf-tag' + (pfTags[k] ? ' on' : '') + '" data-pf-tag="' + esc(k) + '" aria-pressed="' + !!pfTags[k] + '">' + esc(PF_TAG_LABELS[k] || k) + '</button>';
                });
                box.innerHTML = html;
                box.querySelectorAll('[data-pf-tag]').forEach(function (b) {
                    b.addEventListener('click', function () {
                        var k = b.getAttribute('data-pf-tag');
                        if (pfTags[k]) delete pfTags[k]; else pfTags[k] = true;
                        renderTags(); render();
                    });
                });
            }
            function renderRecents() {
                var box = el('od-pf-recent'); if (!box) return;
                var map = {}, rec = arr(PF_REC);
                all().forEach(function (it) { map[it.value] = it; });
                var html = '';
                rec.forEach(function (v) {
                    var it = map[v]; if (!it) return;
                    var col = (typeof window.odPresetCatColor === 'function') ? window.odPresetCatColor(it.gk) : '';
                    var style = col ? ' style="color:' + col + ';border-color:' + col + '"' : '';
                    html += '<button type="button" class="od-pf-chip" data-pf-val="' + esc(v) + '"' + style + '>' + esc(it.label) + '</button>';
                });
                box.innerHTML = html
                    ? '<span class="od-pf-chip-lbl">' + esc(T().recent) + '</span>' + html +
                      '<button type="button" class="btn btn-sm btn-danger od-pf-clear-recent" data-pf-clear-recents="1">Delete Recently Used</button>'
                    : '';
            }
            function renderActiveFilters(q, risk, engine, favOnly, newOnly, tagKeys) {
                var box = el('od-pf-active'); if (!box) return;
                var chips = [];
                if (q) chips.push({ key: 'q', label: T().searchLabel + ': ' + q });
                if (risk) chips.push({ key: 'risk', label: T().risk + ': ' + (T()[risk] || risk) });
                if (engine) chips.push({ key: 'engine', label: T().engine + ': ' + engine });
                tagKeys.forEach(function (k) { chips.push({ key: 'tag:' + k, label: (T().tags || 'Tag') + ': ' + (PF_TAG_LABELS[k] || k) }); });
                if (favOnly) chips.push({ key: 'fav', label: T().fav });
                if (newOnly) chips.push({ key: 'new', label: T().newOnly });
                if (!chips.length) { box.hidden = true; box.innerHTML = ''; return; }
                box.hidden = false;
                var html = '<span class="od-pf-chip-lbl">' + esc(T().activeFilters) + '</span>';
                chips.forEach(function (c) {
                    html += '<button type="button" class="od-pf-chip od-pf-active-chip" data-pf-remove="' + esc(c.key) + '" title="' + esc(T().removeFilter) + '" aria-label="' + esc(T().removeFilter + ': ' + c.label) + '">' + esc(c.label) + ' ×</button>';
                });
                html += '<button type="button" class="od-pf-chip od-pf-active-clear" data-pf-clear-filters="1">' + esc(T().clearFilters) + '</button>';
                box.innerHTML = html;
            }
            function clearFilters() {
                var s = el('od-pf-search'); if (s) s.value = '';
                var r = el('od-pf-risk'); if (r) r.value = '';
                var en = el('od-pf-engine'); if (en) en.value = '';
                var fb = el('od-pf-fav'); if (fb) { fb.setAttribute('aria-pressed', 'false'); fb.classList.remove('on'); }
                var nb = el('od-pf-new'); if (nb) { nb.setAttribute('aria-pressed', 'false'); nb.classList.remove('on'); }
                pfTags = {}; renderTags(); render();
                if (typeof window.odPresetResetStateSync === 'function') window.odPresetResetStateSync();
            }
            function render() {
                var box = el('od-pf-results'), empty = el('od-pf-empty');
                if (!box) return;
                var qRaw = (el('od-pf-search').value || '').trim();
                var q = qRaw.toLowerCase();
                var risk = el('od-pf-risk').value || '';
                var engine = el('od-pf-engine').value || '';
                var favOnly = el('od-pf-fav').getAttribute('aria-pressed') === 'true';
                var newOnly = el('od-pf-new') && el('od-pf-new').getAttribute('aria-pressed') === 'true';
                updateHealth();
                var fav = arr(PF_FAV), favSet = {};
                fav.forEach(function (v) { favSet[v] = 1; });
                var tagKeys = Object.keys(pfTags).filter(function (k) { return pfTags[k]; });
                renderActiveFilters(qRaw, risk, engine, favOnly, newOnly, tagKeys);
                var list = all().filter(function (it) {
                    if (risk && it.risk !== risk) return false;
                    if (engine && it.engine !== engine) return false;
                    if (tagKeys.length) {
                        var okTag = tagKeys.some(function (tag) { return (PF_TAG_GROUPS[tag] || []).indexOf(it.gk) >= 0; });
                        if (!okTag) return false;
                    }
                    if (favOnly && !favSet[it.value]) return false;
                    if (newOnly && !(window.odPresetIsRecent && window.odPresetIsRecent(it.value))) return false;
                    if (q && (it.label + ' ' + it.group + ' ' + it.value).toLowerCase().indexOf(q) < 0) return false;
                    return true;
                });
                if (!q && !risk && !engine && !favOnly && !newOnly && !tagKeys.length) {
                    list = list.filter(function (it) { return favSet[it.value]; });
                    if (!list.length) { box.innerHTML = ''; shown = []; if (empty) { empty.hidden = false; empty.textContent = T().hint; } return; }
                }
                if (list.length > PF_MAX) list = list.slice(0, PF_MAX);
                shown = list;
                if (empty) { empty.hidden = list.length > 0; empty.textContent = T().empty; }
                if (!list.length) { box.innerHTML = ''; return; }
                var html = '';
                for (var k = 0; k < list.length; k++) {
                    var it = list[k], f = !!favSet[it.value];
                    var hh = (typeof window.odPresetHealth === 'function') ? window.odPresetHealth(it.value, it.engine) : null;
                    var isDead = !!(hh && hh.state === 'dead');
                    var pk = picked.indexOf(it.value) >= 0;
                    html += '<button type="button" class="od-pf-item' + (isDead ? ' dead' : '') + (pk ? ' picked' : '') + '" role="option" aria-selected="' + pk + '" data-pf-val="' + esc(it.value) + '">' +
                        (isDead ? '<span class="od-pf-health" title="' + esc(HT().dead + ' · ' + it.engine) + '">✕</span>' : '') +
                        '<span class="od-pf-star' + (f ? ' on' : '') + '" data-pf-fav="' + esc(it.value) + '" title="' + esc(f ? T().unfav : T().favOne) + '">' + (f ? '★' : '☆') + '</span>' +
                        '<span class="od-pf-label">' + (function(){ var ty=PF_SRC_TYPE[it.gk]||''; return ty ? '<i class="od-pf-type" title="'+esc(ty)+'" style="background:'+esc(PF_SRC_COLOR[ty]||'#22d3ee')+'"></i>' : ''; })() + esc(it.label) + '</span>' +
                        '<span class="od-pf-cat">' + esc(it.group) + '</span>' +
                        '<span class="od-pf-risk ' + it.risk + '">' + esc(T()[it.risk] || it.risk) + '</span>' +
                        '<span class="od-pf-engine">' + esc(it.engine) + '</span></button>';
                }
                box.innerHTML = html;
            }
            function remember(v) {
                var a = arr(PF_REC), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1);
                a.unshift(v); save(PF_REC, a.slice(0, 12));
            }
            function apply(v) {
                var sel = el('dork-preset-category'); if (!sel || !v) return;
                sel.value = v;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
                remember(v); renderRecents(); render();
            }
            function toggleFav(v) {
                var a = arr(PF_FAV), i = a.indexOf(v);
                if (i >= 0) a.splice(i, 1); else a.unshift(v);
                save(PF_FAV, a); render();
            }
            function renderPicked() {
                var box = el('od-pf-picked'); if (!box) return;
                if (!picked.length) { box.innerHTML = ''; return; }
                var map = {}; all().forEach(function (it) { map[it.value] = it; });
                var html = '<span class="od-pf-chip-lbl">' + picked.length + ' selected</span>';
                picked.forEach(function (v) { var it = map[v]; if (it) html += '<button type="button" class="od-pf-chip" data-pf-unpick="' + esc(v) + '" title="Remove">' + esc(it.label) + ' ×</button>'; });
                html += '<button type="button" class="od-pf-chip od-pf-apply" data-pf-apply="1">Apply selected</button>';
                box.innerHTML = html;
            }
            function applyPicked() {
                if (!picked.length) return;
                var add = el('preset-additive'), was = add ? add.checked : false;
                if (add) add.checked = true;
                picked.slice().forEach(function (v) {
                    var sel = el('dork-preset-category'); if (!sel) return;
                    sel.value = v;
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    remember(v);
                });
                if (add) add.checked = was;
                picked = []; renderPicked(); renderRecents(); render();
            }
            function onClick(e) {
                var clearRec = e.target && e.target.closest ? e.target.closest('[data-pf-clear-recents]') : null;
                if (clearRec) { e.preventDefault(); save(PF_REC, []); renderRecents(); return; }
                var applyBtn = e.target && e.target.closest ? e.target.closest('[data-pf-apply]') : null;
                if (applyBtn) { e.preventDefault(); applyPicked(); return; }
                var unpick = e.target && e.target.closest ? e.target.closest('[data-pf-unpick]') : null;
                if (unpick) { e.preventDefault(); var uv = unpick.getAttribute('data-pf-unpick'); picked = picked.filter(function (v) { return v !== uv; }); renderPicked(); render(); return; }
                var star = e.target && e.target.closest ? e.target.closest('[data-pf-fav]') : null;
                if (star) { e.preventDefault(); e.stopPropagation(); toggleFav(star.getAttribute('data-pf-fav')); return; }
                var item = e.target && e.target.closest ? e.target.closest('[data-pf-val]') : null;
                if (item) {
                    var val = item.getAttribute('data-pf-val');
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        var i = picked.indexOf(val);
                        if (i >= 0) picked.splice(i, 1); else picked.push(val);
                        renderPicked(); render();
                    } else apply(val);
                }
            }
            function syncLabels() {
                var s = el('od-pf-search'); if (s) s.placeholder = T().search;
                var b = el('od-pf-fav');
                if (b) { b.title = T().fav; b.setAttribute('aria-label', T().fav); }
            }
            function init() {
                if (!el('od-pf-search')) return;
                syncLabels(); renderRiskOptions(); renderEngineOptions(); renderTags(); renderRecents(); renderPicked(); render();
                if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync();
                el('od-pf-search').addEventListener('input', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-search').addEventListener('keydown', function (e) {
                    if (e.key === 'Enter' && shown.length) { e.preventDefault(); apply(shown[0].value); }
                    else if (e.key === 'Escape') { el('od-pf-search').value = ''; render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); }
                });
                el('od-pf-risk').addEventListener('change', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-engine').addEventListener('change', function(){ render(); if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                el('od-pf-fav').addEventListener('click', function () {
                    var b = el('od-pf-fav'), on = b.getAttribute('aria-pressed') === 'true';
                    b.setAttribute('aria-pressed', on ? 'false' : 'true');
                    b.classList.toggle('on', !on);
                    render();
                    if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync();
                });
                var nb = el('od-pf-new');
                if (nb) nb.addEventListener('click', function () {
                    var on = nb.getAttribute('aria-pressed') === 'true';
                    nb.setAttribute('aria-pressed', on ? 'false' : 'true');
                    nb.classList.toggle('on', !on);
                    render();
                });
                el('od-pf-results').addEventListener('click', onClick);
                el('od-pf-recent').addEventListener('click', onClick);
                el('od-pf-picked').addEventListener('click', onClick);
                var active = el('od-pf-active');
                if (active) active.addEventListener('click', function (e) {
                    var b = e.target && e.target.closest ? e.target.closest('[data-pf-remove],[data-pf-clear-filters]') : null;
                    if (!b) return;
                    e.preventDefault();
                    if (b.hasAttribute('data-pf-clear-filters')) { clearFilters(); return; }
                    var key = b.getAttribute('data-pf-remove') || '';
                    if (key === 'q') { var s = el('od-pf-search'); if (s) s.value = ''; }
                    else if (key === 'risk') { var r = el('od-pf-risk'); if (r) r.value = ''; }
                    else if (key === 'engine') { var en = el('od-pf-engine'); if (en) en.value = ''; }
                    else if (key === 'fav') { var fb = el('od-pf-fav'); if (fb) { fb.setAttribute('aria-pressed', 'false'); fb.classList.remove('on'); } }
                    else if (key === 'new') { var nb = el('od-pf-new'); if (nb) { nb.setAttribute('aria-pressed', 'false'); nb.classList.remove('on'); } }
                    else if (key.indexOf('tag:') === 0) { delete pfTags[key.slice(4)]; renderTags(); }
                    render();
                    if (typeof window.odPresetResetStateSync === 'function') window.odPresetResetStateSync();
                });
                var sel = el('dork-preset-category');
                if (sel) sel.addEventListener('change', function () { if (sel.value) { remember(sel.value); renderRecents(); } if(typeof window.odPresetResetStateSync==='function') window.odPresetResetStateSync(); });
                window.odPresetFinderRender = function () { syncLabels(); renderRiskOptions(); renderEngineOptions(); renderTags(); renderRecents(); renderPicked(); render(); };
                window.odPresetFinderRefresh = function () { try { renderEngineOptions(); renderTags(); renderRecents(); render(); } catch (e) { } };
                window.odPresetFinderReset = function () {
                    try {
                        var s = el('od-pf-search'); if (s) s.value = '';
                        var r = el('od-pf-risk'); if (r) r.value = '';
                        var en = el('od-pf-engine'); if (en) en.value = '';
                        var b = el('od-pf-fav'); if (b) { b.setAttribute('aria-pressed','false'); b.classList.remove('on'); }
                        var nb = el('od-pf-new'); if (nb) { nb.setAttribute('aria-pressed','false'); nb.classList.remove('on'); }
                        picked = []; renderPicked();
                        syncLabels(); renderRiskOptions(); renderEngineOptions(); renderTags(); renderRecents(); render();
                    } catch (e) { }
                };
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
            else setTimeout(init, 0);
        })();
