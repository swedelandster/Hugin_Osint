        function odCaseRapport(){
            var c = odCaseFind(odLsGet('od-case-active'));
            if (!c) { if (typeof odToast === 'function') odToast(odCaseI18N('case-none', 'Ingen opsætning valgt – opret eller aktivér en opsætning ovenfor.'), 'warn'); return; }
            var L = [];
            L.push('# Hugin-rapport: ' + (c.navn || '-'));
            L.push('');
            L.push('- **' + odCaseI18N('case-target', 'Mål') + ':** ' + (c.maal || '-'));
            L.push('- **Dato:** ' + new Date().toLocaleString());
            L.push('');
            L.push('## ' + odCaseI18N('case-notes', 'Noter'));
            L.push(c.noter ? String(c.noter) : '-');
            L.push('');
            L.push('## ' + odCaseI18N('case-log', 'Hændelseslog') + ' (' + (c.log || []).length + ')');
            (c.log || []).forEach(function(e){ L.push('- [' + new Date(e.ts || Date.now()).toLocaleString() + '] **' + (e.kilde || '') + '** ' + (e.tekst || '') + ((e.detalje) ? ' – ' + e.detalje : '')); });
            if (!(c.log || []).length) L.push('- ' + odCaseI18N('case-log-empty', 'Ingen hændelser logget endnu.'));
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([L.join('\n')], { type: 'text/markdown' }));
            dl.download = 'hugin-rapport-' + String(c.navn || 'opsaetning').replace(/[^\wæøåÆØÅ-]+/g, '-') + '-' + new Date().toISOString().slice(0, 10) + '.md';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odCaseI18N('case-report-done', 'Rapport downloadet (Markdown)'), 'ok');
        }
        window.odCaseRapport = odCaseRapport;
        /* ===== v9.175: fuld backup & gendan af ALLE localStorage-data ===== */
        function odFullBackup(){
            var data = {};
            try { for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); data[k] = localStorage.getItem(k); } } catch(e){}
            var dl = document.createElement('a');
            dl.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'hugin', ver: '9.175', ts: new Date().toISOString(), data: data }, null, 2)], { type: 'application/json' }));
            dl.download = 'hugin-fuld-backup-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(dl); dl.click(); dl.remove();
            if (typeof odToast === 'function') odToast(odUserDict('bak-full-ok') || 'Fuld backup downloadet (alle data i én JSON-fil)', 'ok');
        }
        function odFullRestore(inp){
            var f = inp && inp.files && inp.files[0];
            if (!f) return;
            var fr = new FileReader();
            fr.onload = function(){
                try {
                    var j = JSON.parse(String(fr.result || ''));
                    if (!j || j.app !== 'hugin' || !j.data) throw new Error('bad');
                    Object.keys(j.data).forEach(function(k){ try { localStorage.setItem(k, j.data[k]); } catch(eE){} });
                    if (typeof odToast === 'function') odToast(odUserDict('bak-restore-ok') || 'Alt er gendat – appen genindlæses…', 'ok');
                    setTimeout(function(){ location.reload(); }, 1400);
                } catch(e){ if (typeof odToast === 'function') odToast(odUserDict('bak-restore-err') || 'Ikke en gyldig Hugin-backup-fil', 'err'); }
                try { inp.value = ''; } catch(eC){}
            };
            fr.readAsText(f);
        }
        window.odFullBackup = odFullBackup; window.odFullRestore = odFullRestore;
        /* ===== v9.175: Global soegning i Dashboard ===== */
        /* v9.354: klik-handleren blev foer bygget som en inline JS-streng med JSON.stringify,
           hvilket sprængte det dobbelt-quotede onclick-attribut og gjorde ALLE soegeresultater
           doede. Nu bruges data-attribut + delegeret listener. */
        var OD_GS_ACTIONS = {};
        var OD_GS_SEQ = 0;
        function odGsRow(cat, txt, sub, fn){
            var id = 'g' + (++OD_GS_SEQ);
            OD_GS_ACTIONS[id] = fn;
            return '<div class="od-soc-res"><a href="#" data-gs-act="' + id + '">' + esc(txt) + '</a><span>' + esc(cat) + ((sub)? ' · ' + esc(sub): '') + '</span></div>';
        }
        function odGlobalSearch(){
            var out = document.getElementById('od-gs-out'); if (!out) return;
            var qEl = document.getElementById('od-gs-q');
            var q = ((qEl && qEl.value) || '').trim().toLowerCase();
            var T = function(k, d){ return odUserDict(k) || d; };
            OD_GS_ACTIONS = {};
            if (!out.__gsBound) {
                out.__gsBound = true;
                out.addEventListener('click', function(e){
                    var a = e.target && e.target.closest ? e.target.closest('[data-gs-act]') : null;
                    if (!a) return;
                    e.preventDefault();
                    var fn = OD_GS_ACTIONS[a.getAttribute('data-gs-act')];
                    if (typeof fn === 'function') { try { fn(); } catch(err) { if (window.odToast) odToast(String(err.message || err), 'err'); } }
                });
            }
            if (!q) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-hint', 'Søger i alle opsætninger, sessioner, dork-historik og netværks-historik.')) + '</p>'; return; }
            var hits = [];
            try { odCases().forEach(function(c){
                var hay = [c.navn, c.maal, c.noter, (c.log || []).map(function(e){ return (e.kilde || '') + ' ' + (e.tekst || '') + ' ' + (e.detalje || ''); }).join(' ')].join(' ').toLowerCase();
                if (hay.indexOf(q) !== -1) hits.push(odGsRow(T('gs-cases', 'Opsætning'), (c.navn || '?') + ((c.maal) ? ' – ' + c.maal : ''), (c.maal || ''), function(){ odCaseAktiver(c.id || ''); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('dork_engine_history') || '[]') || []).forEach(function(h){
                if (String(h).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-hist', 'Dork-historik'), String(h), '', function(){ odGsUseDork(String(h)); }));
            }); } catch(e){}
            try { (JSON.parse(odLsGet('od-net-history') || '[]') || []).forEach(function(nn){
                if (String(nn).toLowerCase().indexOf(q) !== -1) hits.push(odGsRow(T('gs-net', 'Netværk'), String(nn), '', function(){ odGsUseNet(String(nn)); }));
            }); } catch(e){}
            if (!hits.length) { out.innerHTML = '<p style="font-size:12.5px;color:var(--text-muted);">' + esc(T('gs-nores', 'Ingen treffere – prøv et andet ord.')) + '</p>'; return; }
            out.innerHTML = hits.join('');
        }
        function odGsUseDork(d){ var o = document.getElementById('dork-output'); if (o) { o.textContent = d; o.setAttribute('data-active', 'true'); o.hidden = false; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } if (typeof skiftFane === 'function') { try { skiftFane('generator-tab', document.querySelector('#tab-list li')); } catch(e){} } if (typeof odToast === 'function') odToast(odCaseI18N('fav-applied', 'Dork lagt i søgefeltet'), 'ok'); }
        function odGsUseNet(nn){ var o = document.getElementById('od-net-input'); if (o) { o.value = nn; try { o.dispatchEvent(new Event('input', { bubbles: true })); } catch(e){} } }
        window.odGlobalSearch = odGlobalSearch;
        window.odGsUseDork = odGsUseDork; window.odGsUseNet = odGsUseNet;

          var L = ['en']; /* English only */

        /* ===== CHANGELOG (v8.18) ===== */
        const OD_CHANGELOG = { "en": [
    {"v":"9.572","date":"2026-12-07","t":"Language flag removed: with English-only UI the flag button and its dropdown engine are gone; remaining language reads are pinned to en. Top-bar controls stay on the right, clear of the logo."},
    {"v":"9.571","date":"2026-12-07","t":"English only: all other languages removed (UI, tooltips, docs and changelog). Saves ~1.3 MB in the single file; the language picker now offers English only and stored language preferences are pinned to en."},
    {"v":"9.570","date":"2026-12-07","t":"Preset ticker smoothed and colour-coded: now scrolls seamlessly with no jump at the loop point, each new preset shows in its category colour (same colours as the preset list), and the width follows the view – full width in Basic, narrower field in Advanced."},
    {"v":"9.569","date":"2026-12-07","t":"Preset ticker made calmer and wider: now scrolls over 60 seconds instead of 26 and widened to 340px, so more new presets are visible at once."},
    {"v":"9.568","date":"2026-12-07","t":"Preset ticker: a small scrolling list just left of the category/count badge in ‘Presets by Category’ shows recently added presets (data.gouv.fr, Common Crawl, Curia, Europe PMC, NVD, etc.). ‘Reset all presets’ turns red while a preset/filter is active."},
    {"v":"9.567","date":"2026-12-07","t":"Presets: 23 serious international presets added (849 → 872) – data.gouv.fr, Common Crawl/Wayback CDX, Wikidata/DBpedia, Curia, Europe PMC, NVD/CISA KEV/GitHub Advisory, OFAC/EU sanctions and Crossref/OpenAlex."},
    {"v":"9.566","date":"2026-12-07","t":"Logo even larger (96px): the Basic/Advanced button moved to an overlay chip in the logo's bottom-right corner, so the logo uses the full height."},
    {"v":"9.565","date":"2026-12-07","t":"Logo enlarged: the raven logo now renders at 72px tall (was 44px), making it clearly visible in the top bar. The Basic/Advanced button stays below the logo."},
    {"v":"9.564","date":"2026-12-07","t":"Logo: new raven logo (cyber HUD, blue/silver) replaces the old built-in globe logo in the top bar; the image is embedded as a data URI and shown at the same height as before."},
    {"v":"9.563","date":"2026-12-07","t":"‘Reset all presets’ now also clears the dork fields presets filled (filetype/inurl/intitle etc.) in additive combinations – manually typed keywords and domain are kept, so ‘Reset all’ is no longer needed to start over with presets."},
    {"v":"9.562","date":"2026-12-07","t":"Quick Tools: ‘Local tools’ merged into ‘OSINT lookups’ as a single entry – theHarvester/exiftool/Wayback/Batch now sit alongside the IP, CVE, CT, ASN and LEI lookups. Nothing removed; documentation updated."},
    {"v":"9.561","date":"2026-12-07","t":"All-in-one batch: Leaflet is now bundled (no CDN), Content-Security-Policy in app + service worker, Chart.js loads only when Dashboard opens, new dataset search with dork operators over imported files (local IndexedDB), mobile baselines and a desktop-update test."},
    {"v":"9.560","date":"2026-12-07","t":"API search engines: Tavily and Exa added as real API sources (key fields under API & Proxy + provider in live search), plus a new AI-agent web_search tool that uses Brave/Tavily/Exa with your own keys and skips keyless sources."},
    {"v":"9.559","date":"2026-12-07","t":"Presets: 56 new presets added to the smallest categories (793 → 849) – including more .gov sources (Census, USAspending, HealthData), more countries in plates/tenders and more login/IoT surfaces."},
    {"v":"9.558","date":"2026-12-07","t":"About modal: the modal content panel now stacks above the page footer, so the transparent footer no longer shows through at the bottom of Documentation."},
    {"v":"9.557","date":"2026-12-07","t":"About modal: removed duplicate inner titles in Updates, System diagnostics, Documentation and Changelog – content now opens directly under the heading without an extra click."},
    {"v":"9.556","date":"2026-12-07","t":"About modal: System diagnostics now opens automatically with About and runs immediately – one click instead of two."},
    {"v":"9.555","date":"2026-12-07","t":"Desktop update: the Electron app (bundled Hugin.html) now checks GitHub itself at startup (and via Help → Check for updates). If a newer version exists, the existing ‘New version available’ badge and a confirmation dialog appear; only after ‘Update now’ is the file downloaded and atomically replaced, then the app reloads. The web/PWA edition is unaffected."},
    {"v":"9.554","date":"2026-12-07","t":"New Basic/Advanced view under the logo: Basic shows only the core flow (Dork Generator + Case Management) and closes open sections when switching, while Advanced shows all tools. The control clearly marks the active state, remembers the choice and follows the language. Presets now has ‘Reset all presets’, which turns red when a preset/filter is active."},
    {"v":"9.553","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator (the full anonymity section at the bottom of the tab is kept). The previous attempt was overwritten by a sync – the change is now verified in the built file."},
    {"v":"9.552","date":"2026-12-06","t":"Removed the small 'Anonymity before searching' bar in the dork generator; the full anonymity section at the bottom of the page is kept."}
  ]
};
