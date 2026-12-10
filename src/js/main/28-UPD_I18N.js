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
                ['OD_OPDATERET_I18N', typeof OD_OPDATERET_I18N !== 'undefined' ? OD_OPDATERET_I18N : null]
            ];
            var dicts = 0, keys = 0, bad = [];
            sets.forEach(function(pair){
                var d = pair[1];
                if (!d || typeof d !== 'object') return;
                /* flad ordbog med sprogkoder som noegler (OD_OPDATERET_I18N) */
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

        function updRow(ikon, navn, status, detail, linkUrl) {
            const link = linkUrl
                ? ` <a href="${linkUrl}" target="_blank" rel="noopener" data-updt="open-tab" style="color:var(--accent,#3b82f6);font-size:12px;">${esc(updT('open-tab'))}</a>`
                : '';
            return `<div class="api-item"><strong>${ikon} ${esc(navn)}</strong><p>${esc(status)}${detail? ' · ' + esc(detail): ''}${link}</p></div>`;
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
            /* v8.99: 20 sek. timeout - crt.sh kan haelnge i minutter under load;
               uden timeout stod hele sundhedstjekket og sparede paa ventetid.
               v9.67: 12 sek. er rigeligt til et sundhedstjek - crt.sh har staaset op til
               40 sek. i praksis (fetch + no-cors-ping), hvilket sa bjaelken fast.
               v9.79: valgfri ms-parameter - ved opstart bruges 5 sek., saa API-fasen
               ikke lagger crt.sh's doed tid ud; manuelt tjek beholder 12 sek. */
            const tms = ms || 12000;
            const ctrl = new AbortController();
            const tid = setTimeout(function () { ctrl.abort(); }, tms);
            try {
                const o = Object.assign({}, opts || {}, { signal: ctrl.signal });
                const r = await fetch(url, o);
                return r.status;
            } catch (e) { return 0; } finally { clearTimeout(tid); }
        }

        async function jsdelivrVersion(pkg) {
            try {
                const r = await fetch('https://data.jsdelivr.com/v1/packages/npm/' + pkg + '/resolved');
                if (!r.ok) return null;
                return (await r.json()).version || null;
            } catch (e) { return null; }
        }
        /* v9.546: luk boot lokalt uden netværkskald. Det fulde tjek kører først,
           når brugeren åbner opdateringspanelet eller trykker "Kør tjek nu". */
        setTimeout(function () {
            try {
                if (typeof odBootFinish === 'function') odBootFinish(true);
                else if (typeof odBootForceClose === 'function') odBootForceClose();
            } catch (e) {}
            if (typeof odBootForceClose === 'function') setTimeout(odBootForceClose, 900);
        }, 3500);
        /* v9.504: preset finder - soegning, risiko/motor-filtre, favoritter og senest brugte */
        (function () {
            'use strict';
            var PF_FAV = 'hugin_preset_favs_v1';
            var PF_REC = 'hugin_preset_recent_v1';
            var PF_MAX = 100;
            var shown = [], picked = [];
            var PF_I18N = { en: { search: 'Search presets…', risk: 'Risk', engine: 'Engine', low: 'Low', medium: 'Medium', high: 'High', fav: 'Favorites only', recent: 'Recently used', empty: 'No presets match.', hint: 'Search above or pick from the category list below.', favOne: 'Add to favorites', unfav: 'Remove from favorites', tags: 'Filter by type' } };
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
            function render() {
                var box = el('od-pf-results'), empty = el('od-pf-empty');
                if (!box) return;
                var q = (el('od-pf-search').value || '').trim().toLowerCase();
                var risk = el('od-pf-risk').value || '';
                var engine = el('od-pf-engine').value || '';
                var favOnly = el('od-pf-fav').getAttribute('aria-pressed') === 'true';
                var newOnly = el('od-pf-new') && el('od-pf-new').getAttribute('aria-pressed') === 'true';
                updateHealth();
                var fav = arr(PF_FAV), favSet = {};
                fav.forEach(function (v) { favSet[v] = 1; });
                var tagKeys = Object.keys(pfTags).filter(function (k) { return pfTags[k]; });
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
        /* v9.505: motor-badges - link-only og kraever konto/API-noegle */
        (function () {
            'use strict';
            var LINK_ONLY = ['dnsdumpster','leakcheck','pimeyes','facecheck','search4faces','libraryofleaks','namechk','telemetr','marinetraffic','fleetmon','torproject','ghunt','deepseek','epieos','usersearch','onionsearchengine','tor66','hiddenwiki','insecam','tornodes','copernicus','firms','overpass'];
            var AUTH = ['shodan','censys','securitytrails','fullhunt','netlas','onyphe','criminalip','intelx','dehashed','hunter','pimeyes','facecheck','search4faces','truecaller'];
            var T = { en:{link:'Does not use your dork – opens the service',auth:'Requires an account/API key for full use'} };
            function lang(){ try{ var s=odLsGet('dork_engine_lang'); if(s) return s; }catch(e){} var e=document.getElementById('languageSelect'); return (e&&e.value)||'da'; }
            function dict(){ return T[lang()]||T.en; }
            function paint(){
                var d=dict();
                document.querySelectorAll('#search-engine-list .engine-btn[data-engine]').forEach(function(b){
                    var id=b.getAttribute('data-engine');
                    var old=b.querySelectorAll('.od-eng-badge'); old.forEach(function(x){x.remove();});
                    if(LINK_ONLY.indexOf(id)>=0){
                        var s=document.createElement('span'); s.className='od-eng-badge link'; s.textContent='↗'; s.title=d.link; b.appendChild(s);
                    } else if(AUTH.indexOf(id)>=0){
                        var a=document.createElement('span'); a.className='od-eng-badge auth'; a.textContent='🔑'; a.title=d.auth; b.appendChild(a);
                    }
                });
            }
            window.odEngBadgePaint=paint;
            if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ setTimeout(paint,0); });
            else setTimeout(paint,0);
        })();
        /* v9.505: app-laas - krypterer sagsdata i localStorage med adgangskode */
        (function () {
            'use strict';
            var KEY = 'hugin_app_lock_v1';
            var KEYS = ['od-cases', 'od-case-active', 'od-case-last', 'hugin_case_management_v1', 'hugin_entity_graph_v1', 'hugin-dash-v1', 'od_sessions_v2', 'od_snapshot_last', 'dork_engine_history', 'od-net-history', 'od-soc-last', 'hugin_er_engine', 'hugin_er_layout'];
            var T = { en: { title: 'The app is locked', sub: 'Enter the password to unlock case data.', pw: 'Password', unlock: 'Unlock', wrong: 'Wrong password – try again.', warn: 'WARNING: The password cannot be recovered. Case data, sessions and history are encrypted and removed from the browser until you unlock. Continue?', pw1: 'Choose an app-lock password (min. 8 chars):', pw2: 'Repeat the password:', short: 'The password must be at least 8 characters.', mismatch: 'The passwords do not match.', locked: 'App locked – {n} data keys encrypted.', fail: 'Could not lock the app.', nowarn: 'If you forget the password, the data cannot be recovered.', noData: 'No case data to lock yet.' } };
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = document.getElementById('languageSelect'); return (e && e.value) || 'en'; }
            function d() { return T[lang()] || T.en; }
            var TA = { en: { tools:'Tools', ask:'Ask', auto:'Auto', approve:'Approve', reject:'Reject', approveAll:'Approve all', approveHint:'The agent wants to run', idleLocked:'Locked after inactivity' } };
            function ta() { return TA[lang()] || TA.en; }
            var pendingApproval = null;
            var PASS_KEY = 'hugin_app_lock_pass_session';
            var CFG_KEY = 'hugin_app_lock_cfg_v1';
            var idleTimer = null, activityBound = false, relocking = false;
            var TC = { en: { autoLock:'Auto-lock', off:'Off', min:'min', lockHidden:'Lock when the tab is hidden', rotate:'Change password', oldPw:'Current password', newPw:'New password (min. 8)', rotateBtn:'Change', rotated:'Password changed.', rotateFail:'Could not change the password.', clipClear:'Clear clipboard after 60 sec.' } };
            function tc() { return TC[lang()] || TC.en; }
            function lockCfg() { try { var c = JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); return { idle: c.idle == null ? 10 : Number(c.idle) || 0, hidden: c.hidden == null ? true : !!c.hidden }; } catch (e) { return { idle: 10, hidden: true }; } }
            function saveLockCfg(c) { try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) { } }
            function sessionPass() { try { return sessionStorage.getItem(PASS_KEY) || ''; } catch (e) { return ''; } }
            function setSessionPass(p) { try { if (p) sessionStorage.setItem(PASS_KEY, p); else sessionStorage.removeItem(PASS_KEY); } catch (e) { } }
            function stopIdleTimer() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }
            function armIdle() {
                stopIdleTimer();
                var c = lockCfg();
                if (!c.idle || !sessionPass()) return;
                idleTimer = setTimeout(function () { relockNow(true); }, c.idle * 60000);
            }
            function bindActivity() {
                if (activityBound) return; activityBound = true;
                ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, armIdle, { passive: true, capture: true }); });
                document.addEventListener('visibilitychange', function () { if (document.hidden && lockCfg().hidden) relockNow(true); });
                window.addEventListener('pagehide', function () { if (sessionPass() && !relocking) { try { relockNow(false); } catch (e) { } } });
            }
            async function relockNow(showScreen) {
                if (relocking) return false;
                var pw = sessionPass(); if (!pw) return false;
                if (window.odAgentIsRunning && window.odAgentIsRunning()) { armIdle(); return false; }
                relocking = true;
                try {
                    await window.odAppLockLockWithPassword(pw);
                    setSessionPass(''); stopIdleTimer();
                    if (showScreen !== false) showLock('idle');
                    return true;
                } catch (e) { armIdle(); return false; }
                finally { relocking = false; }
            }
            window.odAppLockRelockNow = relockNow;
            function renderLockCfg() {
                var box = document.getElementById('od-applock-cfg'); if (!box) return;
                var c = lockCfg(), d = tc();
                var opts = [[0, d.off], [5, '5 ' + d.min], [10, '10 ' + d.min], [15, '15 ' + d.min], [30, '30 ' + d.min]].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('');
                var rot = vault() ? '<div class="od-applock-rotate"><label>' + d.oldPw + ' <input type="password" id="od-rotate-old" autocomplete="current-password"/></label><label>' + d.newPw + ' <input type="password" id="od-rotate-new" autocomplete="new-password"/></label><button type="button" class="btn btn-secondary btn-sm" id="od-rotate-go">' + d.rotateBtn + '</button></div>' : '';
                box.innerHTML = '<label class="od-applock-lbl">' + d.autoLock + ' <select id="od-applock-idle">' + opts + '</select></label> <label class="od-applock-chk"><input type="checkbox" id="od-applock-hidden"> ' + d.lockHidden + '</label>' + rot + '<label class="od-applock-chk"><input type="checkbox" id="od-clip-clear"> ' + d.clipClear + '</label>';
                var sel = document.getElementById('od-applock-idle'); if (sel) sel.value = String(c.idle);
                var chk = document.getElementById('od-applock-hidden'); if (chk) chk.checked = !!c.hidden;
                if (sel) sel.addEventListener('change', function () { var cc = lockCfg(); cc.idle = Number(sel.value) || 0; saveLockCfg(cc); armIdle(); });
                if (chk) chk.addEventListener('change', function () { var cc = lockCfg(); cc.hidden = !!chk.checked; saveLockCfg(cc); });
                var clip = document.getElementById('od-clip-clear');
                if (clip) { try { clip.checked = localStorage.getItem('od_clip_clear') === '1'; } catch (e) { } clip.addEventListener('change', function () { try { localStorage.setItem('od_clip_clear', clip.checked ? '1' : '0'); } catch (e) { } }); }
                var rg = document.getElementById('od-rotate-go');
                if (rg) rg.addEventListener('click', async function () {
                    var op = document.getElementById('od-rotate-old').value, np = document.getElementById('od-rotate-new').value;
                    try { await window.odAppLockRotate(op, np); toast(d.rotated, 'success'); renderLockCfg(); }
                    catch (e) { toast(d.rotateFail, 'error'); }
                });
            }
            window.odAppLockRenderCfg = renderLockCfg;

            function toast(msg, type) { if (window.odToast) odToast(msg, type || 'info'); else window.alert(msg); }
            function vault() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
            window.odAppLockIsLocked = function () { return !!vault(); };
            window.odAppLockLockWithPassword = async function (pw) {
                var map = {}, n = 0;
                KEYS.forEach(function (k) { try { var v = localStorage.getItem(k); if (v != null) { map[k] = v; n++; } } catch (e) { } });
                if (!n) throw new Error('empty');
                var env = await odCryptEncryptState(map, pw);
                var chk = await odCryptDecryptState(env, pw);
                if (!chk || Object.keys(chk).length !== n) throw new Error('verify');
                var out = { v: 2, krypteret: true, at: Date.now(), alg: 'AES-GCM', kdf: env.kdf || 'PBKDF2-SHA-256', iter: env.iter || 150000, keys: Object.keys(map), salt: env.salt, iv: env.iv, payload: env.payload };
                localStorage.setItem(KEY, JSON.stringify(out));
                var rb = null; try { rb = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
                if (!rb || rb.payload !== out.payload) throw new Error('store');
                Object.keys(map).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } });
                return n;
            };
            window.odAppLockUnlockWithPassword = async function (pw) {
                var v = vault(); if (!v) throw new Error('no-vault');
                var map = await odCryptDecryptState(v, pw);
                var keys = Object.keys(map || {});
                if (!keys.length) throw new Error('empty');
                keys.forEach(function (k) { localStorage.setItem(k, map[k]); });
                localStorage.removeItem(KEY);
                setSessionPass(pw);
                return keys.length;
            };
            function logoHtml() {
                var lg = document.getElementById('od-logo-img');
                if (!lg || !lg.cloneNode) return '';
                var c = lg.cloneNode(true);
                c.removeAttribute('id'); c.removeAttribute('tabindex'); c.setAttribute('aria-hidden', 'true');
                var map = {};
                c.querySelectorAll('[id]').forEach(function (n) { var o = n.id; map[o] = o + '-lock'; n.id = map[o]; });
                c.querySelectorAll('[clip-path],[fill],[stroke],[mask],[filter]').forEach(function (n) {
                    ['clip-path', 'fill', 'stroke', 'mask', 'filter'].forEach(function (a) {
                        var v = n.getAttribute(a);
                        if (v && v.indexOf('#') >= 0) n.setAttribute(a, v.replace(/#([\w-]+)/g, function (m, id) { return map[id] ? '#' + map[id] : m; }));
                    });
                });
                return '<span class="od-lock-logo">' + c.outerHTML + '</span>';
            }
            function showLock(reason) {
                if (document.getElementById('od-lock-screen')) return;
                var t = d();
                var w = document.createElement('div');
                w.id = 'od-lock-screen';
                w.className = 'od-lock';
                w.innerHTML = '<div class="od-lock-box">' + logoHtml() +
                    '<h2>' + t.title + '</h2><p>' + t.sub + '</p>' +
                    '<input type="password" id="od-lock-pw" autocomplete="current-password" placeholder="' + t.pw + '"/>' +
                    '<div class="od-lock-err" id="od-lock-err"></div>' +
                    '<button type="button" class="btn btn-primary" id="od-lock-go">' + t.unlock + '</button>' +
                    '<p class="od-lock-warn">' + t.nowarn + '</p></div>';
                document.body.appendChild(w);
                if (reason === 'idle') {
                    var note = document.createElement('p'); note.className = 'od-lock-note'; note.textContent = ta().idleLocked;
                    var boxEl = w.querySelector('.od-lock-box'); var inpEl = w.querySelector('input');
                    if (boxEl) boxEl.insertBefore(note, inpEl);
                }
                var pw = document.getElementById('od-lock-pw'), err = document.getElementById('od-lock-err'), go = document.getElementById('od-lock-go');
                function submit() {
                    err.textContent = ''; go.disabled = true;
                    window.odAppLockUnlockWithPassword(pw.value).then(function () { location.reload(); }).catch(function () {
                        err.textContent = t.wrong; go.disabled = false; pw.value = ''; pw.focus();
                    });
                }
                go.addEventListener('click', submit);
                pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
                setTimeout(function () { pw.focus(); }, 60);
            }
            window.odAppLockRotate = async function (oldPw, newPw) {
                var v = vault(); if (!v) throw new Error('no-vault');
                if (!newPw || String(newPw).length < 8) throw new Error('short');
                var map = await odCryptDecryptState(v, oldPw);
                if (!map || !Object.keys(map).length) throw new Error('empty');
                var env = await odCryptEncryptState(map, newPw);
                var chk = await odCryptDecryptState(env, newPw);
                if (!chk || Object.keys(chk).length !== Object.keys(map).length) throw new Error('verify');
                var out = { v: 2, krypteret: true, at: Date.now(), alg: 'AES-GCM', kdf: env.kdf || 'PBKDF2-SHA-256', iter: env.iter || 150000, keys: Object.keys(map), salt: env.salt, iv: env.iv, payload: env.payload };
                localStorage.setItem(KEY, JSON.stringify(out));
                if (sessionPass()) setSessionPass(newPw);
                return true;
            };
            window.odAppLockShow = showLock;
            window.odAppLockRun = async function () {
                var t = d();
                if (vault()) { showLock(); return; }
                if (!window.confirm(t.warn)) return;
                var p1 = window.prompt(t.pw1); if (!p1) return;
                if (p1.length < 8) { toast(t.short, 'err'); return; }
                var p2 = window.prompt(t.pw2); if (p1 !== p2) { toast(t.mismatch, 'err'); return; }
                try {
                    var n = await window.odAppLockLockWithPassword(p1);
                    setSessionPass('');
                    toast(t.locked.replace('{n}', n), 'ok');
                    setTimeout(function () { location.reload(); }, 700);
                } catch (e) { toast(t.noData === 'x' ? t.fail : (e && e.message === 'empty' ? t.noData : t.fail), 'err'); }
            };
            function boot() {
                renderLockCfg(); bindActivity();
                if (vault()) showLock();
                else if (sessionPass()) armIdle();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
            else setTimeout(boot, 0);
        })();
