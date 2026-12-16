        function filterApiResults() { renderFilteredResults(); }

        function renderFilteredResults() {
            const container = document.getElementById('api-results-container');
            const filterInput = document.getElementById('api-filter-input');
            const filterVal = filterInput ? filterInput.value.trim() : '';
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            const countEl = document.getElementById('api-filter-count');
            container.innerHTML = '';

            if (rawApiItems.length === 0) {
                if (countEl) countEl.textContent = (dict['filter-count'] || 'Showing {shown} of {total} results').replace('{shown}', '0').replace('{total}', '0');
                /* Bevar en evt. notice (f.eks. 'Mangler API-nøgle') i stedet for at overskrive den */
                container.innerHTML = apiNoticeMsg
                    ? `<p style="color: #f59e0b;">${esc(apiNoticeMsg)}</p>`
                    : `<p style="color: #f59e0b;">${dict["no-results"] || 'Ingen resultater fundet.'}</p>`;
                return;
            }

            let filtered = rawApiItems;
            if (filterVal) {
                try {
                    const regex = new RegExp(filterVal, 'i');
                    filtered = rawApiItems.filter(item => regex.test(item.searchableText));
                } catch (err) {
                    const lower = filterVal.toLowerCase();
                    filtered = rawApiItems.filter(item => String(item.searchableText || '').toLowerCase().includes(lower));
                }
            }

            /* v9.606: de-duplicate identical results from several providers */
            var seenKeys = {};
            filtered = filtered.filter(function (item) {
                var k = String(item.searchableText || item.html || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 300);
                if (!k) return true;
                if (seenKeys[k]) return false;
                seenKeys[k] = 1; return true;
            });
            if (countEl) {
                const countText = (dict['filter-count'] || 'Showing {shown} of {total} results')
                    .replace('{shown}', String(filtered.length)).replace('{total}', String(filtered.length));
                const matchText = (dict['filter-matches'] || '{matches} match the filter').replace('{matches}', String(filtered.length));
                countEl.textContent = filterVal ? `${countText} · ${matchText}` : countText;
            }
            container.innerHTML = filtered.length
                ? filtered.map(function(item){
                    var base = item.html || '';
                    var txt = String(item.searchableText || '').slice(0, 400);
                    var urlM = base.match(/href="([^"]+)"/);
                    var url = urlM ? urlM[1] : '';
                    /* v9.354: jsAttr() escaper baade for JS-streng og HTML-attribut - foer
                       sprængte et dobbelt-quote i en API-titel knapperne (og kunne injicere attributter) */
                    var safeTxt = jsAttr(txt);
                    var safeUrl = jsAttr(url);
                    var btns = '<div class="od-api-actions">'
                      + '<button type="button" onclick="huginSendToCase(\''+safeTxt+'\',\''+safeUrl+'\')">' + odCaseI18N('case-send',' Til sag') + '</button>'
                      + '<button type="button" onclick="huginSendToGraph(\''+safeTxt+'\')">' + odCaseI18N('case-graph',' Til graf') + '</button>'
                      + '</div>';
                    if (base.indexOf('</div>') !== -1) return base.replace(/<\/div>\s*$/, btns + '</div>');
                    return base + btns;
                  }).join('')
                : `<p style="color: #f59e0b;">${dict['filter-empty'] || 'Ingen resultater matcher filteret.'}</p>`;
        }

        let dashboardHistory = [];
        let engineUsage = {};
        let dashQueryUsage = {};
        let dashChartType = 'bar';
        let dashEngineChartInstance = null;
        const DASH_STORE_KEY = 'hugin-dash-v1';

        function getDashDict() {
            const sel = document.getElementById('languageSelect');
            const lang = sel ? sel.value : 'da';
            return translations[lang] || translations['en'];
        }

        function dashTimeAgo(ts) {
            const dict = getDashDict();
            const diff = Math.max(0, Date.now() - (ts || Date.now()));
            const min = Math.floor(diff / 60000);
            if (min < 1) return dict['dash-ago-now'] || 'lige nu';
            if (min < 60) return (dict['dash-ago-min'] || 'for {n} min siden').replace('{n}', String(min));
            const h = Math.floor(min / 60);
            if (h < 24) return (dict['dash-ago-hour'] || 'for {n} t siden').replace('{n}', String(h));
            const d = Math.floor(h / 24);
            return (dict['dash-ago-day'] || 'for {n} d siden').replace('{n}', String(d));
        }

        function saveDashStats() {
            try {
                odLsSet(DASH_STORE_KEY, JSON.stringify({
                    history: dashboardHistory.slice(-50),
                    engines: engineUsage,
                    queries: dashQueryUsage,
                    type: dashChartType
                }));
            } catch (e) { /* localStorage kan vaere utilgaengelig (f.eks. privat tilstand) */ }
        }

        function loadDashStats() {
            try {
                const raw = odLsGet(DASH_STORE_KEY);
                if (!raw) return;
                const d = JSON.parse(raw);
                dashboardHistory = Array.isArray(d.history) ? d.history : [];
                engineUsage = (d.engines && typeof d.engines === 'object') ? d.engines : {};
                dashQueryUsage = (d.queries && typeof d.queries === 'object') ? d.queries : {};
                if (['bar', 'line', 'pie'].indexOf(d.type) !== -1) dashChartType = d.type;
            } catch (e) { /* ignorerer korrupt gemt data */ }
        }
        loadDashStats();

        function setDashChartType(t) {
            if (['bar', 'line', 'pie'].indexOf(t) === -1) return;
            dashChartType = t;
            saveDashStats();
            renderDashboard();
        }
        window.setDashChartType = setDashChartType;

        let dashResetArmed = false, dashResetTimer = null;
        function resetDashStats() {
            const btn = document.getElementById('dash-reset-btn');
            if (!dashResetArmed) {
                /* v9.85: to-trins bekræftelse – første klik væbner knappen, andet klik inden 4 sek. nulstiller */
                dashResetArmed = true;
                if (btn) { btn.classList.add('armed'); btn.textContent = getDashDict()['dash-reset-confirm'] || 'Nulstil al dashboard-statistik?'; }
                clearTimeout(dashResetTimer);
                dashResetTimer = setTimeout(function () {
                    dashResetArmed = false;
                    if (btn) { btn.classList.remove('armed'); btn.textContent = getDashDict()['dash-reset'] || ' Nulstil'; }
                }, 4000);
                return;
            }
            clearTimeout(dashResetTimer);
            dashResetArmed = false;
            if (btn) { btn.classList.remove('armed'); btn.textContent = getDashDict()['dash-reset'] || ' Nulstil'; }
            dashboardHistory = [];
            engineUsage = {};
            dashQueryUsage = {};
            try { odLsDel(DASH_STORE_KEY); } catch (e) {}
            renderDashboard();
        }
        function renderDashRecent(dict) {
            const el = document.getElementById('dash-recent-list');
            if (!el) return;
            const rows = dashHistSlice().slice(-15).reverse();
            el.innerHTML = rows.length ? rows.map(h => {
                const d = h.ts ? new Date(h.ts) : null;
                const sameDay = d && new Date().toDateString() === d.toDateString();
                const tstr = d ? (sameDay ? '' : d.toLocaleDateString() + ' ') + d.toLocaleTimeString() : '';
                const q = String(h.label).replace(/"/g, '&quot;');
                return '<div onclick="odDashReuse(this.getAttribute(\'data-q\'))" data-q="' + q + '" title="' + esc(dict['dash-recent-hint'] || '') + '" style="display:flex;gap:10px;align-items:center;padding:6px 8px;border:1px solid rgba(128,128,128,.22);border-radius:8px;cursor:pointer;">' +
                    '<span style="color:var(--text-muted);white-space:nowrap;font-size:12px;">' + esc(tstr) + '</span>' +
                    '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(h.label) + '</span>' +
                    '<span style="color:var(--text-muted);white-space:nowrap;font-size:12.5px;">' + esc(String(h.count)) + ' ' + esc(dict['dash-results'] || 'Resultater') + '</span></div>';
            }).join('') : '<p style="color:var(--text-muted);">' + esc(dict['dash-top-empty'] || 'Ingen s\u00f8gninger endnu') + '</p>';
        }
        function odDashReuse(q) {
            if (!q) return;
            const inp = document.getElementById('dork-quick');
            if (inp) { inp.value = q; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} }
            skiftFane('generator-tab', document.querySelector('#tab-list li'));
        }
        function exportDashReportMD() {
            const now = new Date();
            const hist = dashboardHistory.slice(-50);
            const eng = Object.entries(engineUsage).sort((a, b) => b[1] - a[1]);
            const top = Object.entries(dashQueryUsage).sort((a, b) => b[1] - a[1]).slice(0, 5);
            const total = hist.reduce((sm, h) => sm + (h.count || 0), 0);
            const best = hist.reduce((b, h) => Math.max(b, h.count || 0), 0);
            const avg = hist.length ? Math.round(total / hist.length * 10) / 10 : 0;
            const cell = v => String(v == null ? '' : v).replace(/|/g, '\|');
            let md = '# HUGIN \u2013 Dashboard-rapport\n\n**Genereret:** ' + now.toLocaleString() + '\n\n';
            md += '## KPI\n\n| N\u00f8gle | V\u00e6rdi |\n|---|---|\n';
            md += '| K\u00f8rsler | ' + hist.length + ' |\n| Resultater i alt | ' + total + ' |\n| Gennemsnit/k\u00f8rsel | ' + avg + ' |\n| Bedste k\u00f8rsel | ' + best + ' |\n\n';
            if (top.length) {
                md += '## Top 5 s\u00f8gninger\n\n| # | S\u00f8gning | K\u00f8rsler |\n|---|---|---|\n';
                top.forEach((e, i) => { md += '| ' + (i + 1) + ' | ' + cell(e[0]) + ' | ' + e[1] + ' |\n'; });
                md += '\n';
            }
            if (eng.length) {
                md += '## S\u00f8gemaskine-forbrug\n\n| Motor | Antal |\n|---|---|\n';
                eng.forEach(e => { md += '| ' + cell(e[0]) + ' | ' + e[1] + ' |\n'; });
                md += '\n';
            }
            if (hist.length) {
                md += '## Seneste s\u00f8gninger\n\n| Tid | S\u00f8gning | Resultater |\n|---|---|---|\n';
                hist.slice().reverse().forEach(h => { md += '| ' + (h.ts ? new Date(h.ts).toLocaleString() : '') + ' | ' + cell(h.label) + ' | ' + (h.count || 0) + ' |\n'; });
            }
            const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'hugin-dashboard-rapport.md';
            document.body.appendChild(a); a.click();
            setTimeout(() => { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 500);
        }
        
        window.resetDashStats = resetDashStats;

        function exportDashStats(fmt) {
            let content, mime, ext;
            if (fmt === 'json') {
                content = JSON.stringify({
                    generated: new Date().toISOString(),
                    history: dashboardHistory,
                    engineUsage: engineUsage,
                    queries: dashQueryUsage
                }, null, 2);
                mime = 'application/json'; ext = 'json';
            } else {
                const rows = [['timestamp', 'type', 'query', 'results'].join(',')];
                dashboardHistory.forEach(h => rows.push([
                    h.ts ? new Date(h.ts).toISOString() : '',
                    h.type || 'dork',
                    '"' + String(h.label).replace(/"/g, '""') + '"',
                    String(h.count)
                ].join(',')));
                content = rows.join('\n');
                mime = 'text/csv'; ext = 'csv';
            }
            const blob = new Blob([content], { type: mime + ';charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'hugin-dashboard.' + ext;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 500);
        }
        window.exportDashStats = exportDashStats;
        window.setDashPeriod = setDashPeriod; window.odDashReuse = odDashReuse; window.exportDashReportMD = exportDashReportMD;

        /* ===== v8.11: DORK-DELING VIA LINK ===== */
        function odStrTilB64(str) {
            try { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
            catch (e) { return ''; }
        }
        function odB64TilStr(b64) {
            b64 = b64.replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4) b64 += '=';
            return decodeURIComponent(escape(atob(b64)));
        }
        function delDorkLink() {
            const out = document.getElementById('dork-output');
            const dork = (out && out.getAttribute('data-active') === 'true') ? out.textContent.trim() : '';
            const d = odDict();
            if (!dork) { odToast(d['msg-share-first'] || 'Gener\u00e9r f\u00f8rst en dork \u2013 s\u00e5 kan du dele den som link.', 'warn'); return; }
            const link = location.href.split('#')[0] + '#d=' + odStrTilB64(dork);
            copyText(link)
                .then(() => odToast(d['msg-link-copied'] || ' Link kopieret!', 'ok'))
                .catch(() => odToast(link, 'info'));
        }
        window.delDorkLink = delDorkLink;

        function anvendDorkHash() {
            const m = location.hash.match(/^#d=([A-Za-z0-9\-_]+)/);
            if (!m) return;
            let dork = '';
            try { dork = odB64TilStr(m[1]); }
            catch (e) { try { dork = decodeURIComponent(m[1]); } catch (e2) { return; } }
            if (!dork) return;
            const out = document.getElementById('dork-output');
            out.textContent = dork;
            out.setAttribute('data-active', 'true');
            out.hidden = false;
            try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
            addToHistory(dork);
        }
        window.anvendDorkHash = anvendDorkHash;

        /* ===== v8.11: OPSAETNINGS-EKSPORT/IMPORT ===== */
        function exporterOpsaetning() {
            let dash = null;
            try { dash = JSON.parse(odLsGet(DASH_STORE_KEY) || 'null'); } catch (e) { }
            const cfg = {
                app: 'Hugin',
                version: (document.querySelector('meta[name="version"]') || { content: '' }).content,
                exporteret: new Date().toISOString(),
                tema: odLsGet('dork_engine_theme') || 'dark',
                sprog: odLsGet('dork_engine_lang') || 'da',
                motorer: Array.from(selectedSearchEngines),
                dorkHistorik: historyList.slice(),
                dashboard: dash
            };
            const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-opsaetning-' + new Date().toISOString().slice(0, 10) + '.json';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
        }
        window.exporterOpsaetning = exporterOpsaetning;

        function importerOpsaetning(input) {
            const f = input.files && input.files[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = function () {
                try {
                    const cfg = JSON.parse(reader.result);
                    if (!cfg || cfg.app !== 'Hugin') throw new Error('Ikke en Hugin-ops\u00e6tningsfil');
                    var __theme = (cfg.tema === 'light') ? 'light' : 'dark';
                    if (window.odThemeApply) window.odThemeApply(__theme); else { document.body.classList.toggle('light-theme', __theme === 'light'); odLsSet('dork_engine_theme', __theme); }
                    if (cfg.sprog) {
                        const sel = document.getElementById('languageSelect');
                        if (sel) sel.value = cfg.sprog;
                        odLsSet('dork_engine_lang', cfg.sprog);
                        skiftSprog(cfg.sprog);
                    }
                    if (Array.isArray(cfg.motorer)) {
                        selectedSearchEngines.clear();
                        document.querySelectorAll('#search-engine-list [data-engine]').forEach(function (btn) {
                            const on = cfg.motorer.indexOf(btn.dataset.engine) !== -1;
                            if (on) selectedSearchEngines.add(btn.dataset.engine);
                            btn.classList.toggle('selected', on);
                            btn.setAttribute('aria-pressed', String(on));
                        });
                        updateEngineSelectionStatus();
                    }
                    if (Array.isArray(cfg.dorkHistorik)) {
                        historyList = cfg.dorkHistorik.filter(function (d) { return typeof d === 'string' && d.length > 0; }).slice(0, 15);
                        try { odLsSet('dork_engine_history', JSON.stringify(historyList)); } catch (e) { }
                        renderHistory();
                    }
                    if (cfg.dashboard) {
                        try { odLsSet(DASH_STORE_KEY, JSON.stringify(cfg.dashboard)); } catch (e) { }
                        loadDashStats(); renderDashboard();
                    }
                    odToast((odDict()['msg-cfg-imported'] || 'Ops\u00e6tning importeret') + ' \u00b7 Motorer: ' + selectedSearchEngines.size + ' \u00b7 Dork-historik: ' + historyList.length + ' \u00b7 Sprog: ' + (cfg.sprog || '') + ' \u00b7 Sessioner: ' + Object.keys(odGetSessions()).length, 'ok');
                } catch (e) { odToast((odDict()['msg-cfg-import-fail'] || 'Import fejlede') + ': ' + e.message, 'err'); }
                input.value = '';
            };
            reader.readAsText(f);
        }
        window.importerOpsaetning = importerOpsaetning;

        /* ===== v8.10: CDN-FALLBACK ===== */
        function odCanvasChart(canvas, labels, values, type) {
            try {
                const wrapW = canvas.parentElement ? canvas.parentElement.clientWidth : 600;
                const W = Math.max(280, Math.min(wrapW, 800)), H = 240;
                const dpr = window.devicePixelRatio || 1;
                canvas.width = W * dpr; canvas.height = H * dpr;
                canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
                const ctx = canvas.getContext('2d');
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.clearRect(0, 0, W, H);
                const max = Math.max.apply(null, values.concat([1]));
                const txt = '#eef2ff';
                const grid = 'rgba(148,163,215,.25)';
                const colors = ['#22d3ee','#a78bfa','#fb7185','#4ade80','#facc15','#38bdf8','#f472b6','#34d399'];
                ctx.font = '11px Segoe UI, sans-serif';
                if (type === 'line') {
                    const pad = 34, iw = W - pad - 10, ih = H - 48;
                    ctx.strokeStyle = grid; ctx.lineWidth = 1;
                    for (let g = 0; g <= 4; g++) { const y = 10 + ih * g / 4; ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - 6, y); ctx.stroke(); }
                    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.beginPath();
                    values.forEach(function(v, i) {
                        const x = pad + (values.length > 1 ? iw * i / (values.length - 1) : 0);
                        const y = 10 + ih * (1 - v / max);
                        if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                    });
                    ctx.stroke();
                    ctx.fillStyle = txt; ctx.textAlign = 'center';
                    labels.slice(0, 8).forEach(function(lb, i) {
                        const x = pad + (labels.length > 1 ? iw * i / (labels.length - 1) : 0);
                        ctx.fillText(String(lb).slice(0, 9), Math.min(x, W - 30), H - 14);
                    });
                } else {
                    const pad = 14, n = values.length;
                    const step = (W - pad - 12) / Math.max(n, 1), bw = Math.max(8, step * .68);
                    values.forEach(function(v, i) {
                        const h = (H - 62) * v / max;
                        ctx.fillStyle = colors[i % colors.length];
                        ctx.fillRect(pad + step * i + (step - bw) / 2, H - 38 - h, bw, h);
                    });
                    ctx.fillStyle = txt; ctx.textAlign = 'center';
                    labels.forEach(function(lb, i) {
                        const t = String(lb).length > 9 ? String(lb).slice(0, 8) + '\u2026' : String(lb);
                        ctx.fillText(t, pad + step * i + step / 2, H - 22);
                    });
                }
                ctx.fillStyle = txt; ctx.textAlign = 'left';
                ctx.fillText('\u{1F4E6} Offline-graf \u2013 Chart.js utilg\u00e6ngelig', 10, 16);
                return true;
            } catch (e) { return false; }
        }
        window.odCanvasChart = odCanvasChart;

        /* ===== v8.10: HTML-RAPPORT-EKSPORT ===== */
        function exportDashReport() {
            const now = new Date();
            const hist = dashboardHistory.slice(-50);
            const eng = Object.entries(engineUsage).sort(function(a, b){ return b[1] - a[1]; });
            const top = Object.entries(dashQueryUsage).sort(function(a, b){ return b[1] - a[1]; }).slice(0, 5);
            let dorkHist = [];
            try { dorkHist = JSON.parse(odLsGet('dork_engine_history') || '[]'); } catch (e) {}
            const total = hist.reduce(function(sm, h){ return sm + (h.count || 0); }, 0);
            const best = hist.reduce(function(b, h){ return Math.max(b, h.count || 0); }, 0);
            const avg = hist.length ? Math.round(total / hist.length * 10) / 10 : 0;
            const maxEng = Math.max.apply(null, eng.map(function(e){ return e[1]; }).concat([1]));
            const bars = eng.map(function(e){
                return '<div class="row"><span class="lb">' + esc(e[0]) + '</span><div class="tr"><div class="bar" style="width:' + Math.max(2, Math.round(e[1] / maxEng * 100)) + '%"></div></div><b>' + e[1] + '</b></div>';
            }).join('');
            const topRows = top.map(function(t){
                return '<li><code>' + esc(t[0]) + '</code> \u00d7 ' + t[1] + '</li>';
            }).join('');
            const histRows = hist.slice().reverse().map(function(h){
                return '<tr><td>' + new Date(h.ts || Date.now()).toLocaleString() + '</td><td>' + esc(h.label || '') + '</td><td style="text-align:right">' + (h.count || 0) + '</td><td>' + (h.type || 'dork') + '</td></tr>';
            }).join('');
            const dorkLis = dorkHist.map(function(d){ return '<li><code>' + esc(d) + '</code></li>'; }).join('');
            const ver = (document.querySelector('meta[name="version"]') || {}).content || 'Hugin';
            const html = '<!DOCTYPE html><html lang="da"><head><meta charset="UTF-8"><title>Hugin-rapport ' + now.toISOString().slice(0, 10) + '</title>'
                + '<style>body{font-family:Segoe UI,sans-serif;background:#0b1026;color:#eef2ff;padding:32px;max-width:900px;margin:0 auto}'
                + 'h1{color:#22d3ee}'
                + 'h2{border-bottom:1px solid rgba(148,163,215,.3);padding-bottom:6px;margin-top:28px;color:#a78bfa}'
                + '.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}'
                + '.kpi{background:rgba(20,27,58,.8);border:1px solid rgba(148,163,215,.25);border-radius:10px;padding:12px;text-align:center}'
                + '.kpi b{font-size:26px;display:block}.kpi span{font-size:11px;color:#a5b4d4}'
                + '.row{display:flex;align-items:center;gap:10px;margin:6px 0}.lb{width:180px;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
                + '.tr{flex:1;background:rgba(148,163,215,.15);border-radius:99px;height:14px}.bar{height:14px;border-radius:99px;background:#22d3ee}'
                + 'table{width:100%;border-collapse:collapse;font-size:13px}td,th{padding:7px 9px;border-bottom:1px solid rgba(148,163,215,.2);text-align:left}'
                + 'code{background:rgba(148,163,215,.15);padding:2px 6px;border-radius:6px;font-size:12px}'
                + '.muted{color:#a5b4d4;font-size:12px}</style></head><body>'
                + '<h1>\u{1F577}\u{FE0F} Hugin-rapport</h1>'
                + '<p class="muted">Genereret ' + now.toLocaleString() + ' \u00b7 ' + esc(ver) + ' \u00b7 100 % client-side</p>'
                + '<div class="kpis"><div class="kpi"><b>' + hist.length + '</b><span>k\u00f8rsler</span></div>'
                + '<div class="kpi"><b>' + total + '</b><span>resultater i alt</span></div>'
                + '<div class="kpi"><b>' + avg + '</b><span>gennemsnit/k\u00f8rsel</span></div>'
                + '<div class="kpi"><b>' + best + '</b><span>bedste k\u00f8rsel</span></div></div>'
                + '<h2>\u{1F50D} S\u00f8gemaskine-forbrug</h2>' + (bars || '<p class="muted">Ingen data endnu.</p>')
                + (topRows ? '<h2>\u{1F3C6} Top 5 s\u00f8gninger</h2><ul>' + topRows + '</ul>' : '')
                + (histRows ? '<h2>\u{1F4CB} K\u00f8rselshistorik (seneste 50)</h2><table><tr><th>Tidspunkt</th><th>S\u00f8gning</th><th>Resultater</th><th>Type</th></tr>' + histRows + '</table>' : '')
                + (dorkLis ? '<h2>\u{1F5DD}\u{FE0F} Dork-historik (seneste 15)</h2><ul>' + dorkLis + '</ul>' : '')
                + '<p class="muted" style="margin-top:30px">Tip: \u00c5bn denne fil i en browser og tryk Ctrl+P for PDF.</p>'
                + '</body></html>';
            const blob = new Blob([html], { type: 'text/html' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'hugin-rapport-' + now.toISOString().slice(0, 10) + '.html';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function(){ URL.revokeObjectURL(a.href); }, 5000);
        }
