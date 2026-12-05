        window.exportDashReport = exportDashReport;

        function updateDashboardChart(name, count, type) {
            if (name !== undefined && name !== null && name !== '') {
                count = Math.max(0, Number(count) || 0);
                const last = dashboardHistory[dashboardHistory.length - 1];
                if (last && last.label === String(name)) {
                    last.count = count;
                    last.ts = Date.now();
                } else {
                    dashboardHistory.push({ label: String(name), count: count, ts: Date.now(), type: type || 'dork' });
                }
                if (dashboardHistory.length > 50) dashboardHistory.shift();
                dashQueryUsage[String(name)] = (dashQueryUsage[String(name)] || 0) + 1;
                saveDashStats();
            }
            renderDashboard();
        }
        window.updateDashboardChart = updateDashboardChart;

        let dashPeriod = 'all';
        try { dashPeriod = odLsGet('dash_period') || 'all'; } catch (e) {}
        function setDashPeriod(p) {
            dashPeriod = p;
            try { odLsSet('dash_period', p); } catch (e) {}
            renderDashboard();
        }
        function dashHistSlice() {
            if (dashPeriod === 'all' || !dashboardHistory.length) return dashboardHistory;
            let cutMs;
            if (dashPeriod === 'today') { const d0 = new Date(); d0.setHours(0, 0, 0, 0); cutMs = d0.getTime(); }
            else { cutMs = Date.now() - (dashPeriod === '7' ? 7 : 30) * 864e5; }
            return dashboardHistory.filter(h => (h.ts || 0) >= cutMs);
        }
        function renderDashKpis(dict) {
            const H = dashHistSlice();
            const el = document.getElementById('dash-kpis');
            if (!el) return;
            if (!H.length) {
                el.innerHTML = '<button class="btn" style="width:100%;" onclick="skiftFane(\'generator-tab\', document.querySelector(\'#tab-list li\'))">' +
 esc(dict['dash-empty-cta'] || 'K\u00f8r din f\u00f8rste s\u00f8gning') + '</button>';
                return;
            }
            const total = H.reduce((s, h) => s + h.count, 0);
            const best = H.reduce((b, h) => (h.count > b ? h.count : b), 0);
            const avg = Math.round((total / H.length) * 10) / 10;
            const latest = H[H.length - 1];
            /* v9.57: hvert KPI-kort faar sin egen farve - vaerdi, kant og svag baggrundstint */
            const card = (label, value, sub, col) =>
                '<div class="kpi-card"' + (col ? ' style="border-color:' + col + '66;background:' + col + '14;"' : '') + '><div class="kpi-value"' + (col ? ' style="color:' + col + ';"' : '') + '>' + esc(String(value)) + '</div><div class="kpi-label">' +
                esc(label) + (sub ? '<div class="kpi-sub">' + esc(sub) + '</div>' : '') + '</div></div>';
            el.innerHTML =
                card(dict['dash-kpi-runs'] || 'K\u00f8rsler', H.length, null, '#4ade80') +
                card(dict['dash-kpi-total'] || 'Resultater i alt', total, null, '#facc15') +
                card(dict['dash-kpi-avg'] || 'Gennemsnit/k\u00f8rsel', avg, null, '#22d3ee') +
                card(dict['dash-kpi-best'] || 'Bedste k\u00f8rsel', best, null, '#fb923c') +
                card(dict['dash-kpi-latest'] || 'Seneste k\u00f8rsel', latest.count, dashTimeAgo(latest.ts), '#a78bfa');
        }

        function renderDashTopAndEngines(dict) {
            const H = dashHistSlice();
            const topEl = document.getElementById('dash-top-list');
            if (topEl) {
                const entries = Object.keys(dashQueryUsage).map(q => {
                    const runs = dashQueryUsage[q];
                    const results = H.filter(h => h.label === q).reduce((s, h) => s + h.count, 0);
                    return { q: q, runs: runs, results: results };
                }).sort((a, b) => b.results - a.results || b.runs - a.runs).slice(0, 5);
                topEl.innerHTML = entries.length
                    ? entries.map((e, i) =>
                        '<li style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid rgba(128,128,128,.2);"><span>' + (i + 1) + '. ' +
 esc(e.q.length > 60? e.q.slice(0, 57) + '\u2026': e.q) +
 '</span><span style="color:var(--text-muted);white-space:nowrap;">' +
 esc(String(e.results)) + ' ' + esc(dict['dash-results'] || 'Resultater') + ' \u00b7 ' + esc(String(e.runs)) + '\u00d7</span></li>').join('')
                    : '<li style="color:var(--text-muted);">' + esc(dict['dash-top-empty'] || 'Ingen s\u00f8gninger endnu') + '</li>';
            }
            const OD_CAT_COLORS = { gen: '#22d3ee', cyber: '#a78bfa', code: '#4ade80', osint: '#f87171', dns: '#fbbf24', reg: '#94a3b8', img: '#fb7185', tor: '#d946ef', social: '#2dd4bf' };
            /* v8.44: Advarsels-skala (serioshed/risiko): gron = hverdagssogning, roed/nesten-sort = Tor/darknet */
            const OD_WARN_COLORS = { gen: '#22d3ee', reg: '#94a3b8', img: '#fb7185', social: '#2dd4bf', code: '#4ade80', dns: '#fbbf24', osint: '#f87171', cyber: '#a78bfa', tor: '#d946ef', track: '#fb923c', threat: '#60a5fa', tech: '#38bdf8' };
            const OD_WARN_STARTA = { gen: 0.6, reg: 0.85, img: 0.85, social: 0.95, code: 0.95, dns: 1, osint: 1, cyber: 1, tor: 1, track: 0.9, threat: 1, tech: 0.9 };
            /* v8.46: logisk raekkefoelge i dashboard = advarsels-niveau (groen hverdag foerst, Tor sidst) */
            const OD_WARN_LEVEL = { gen: 1, reg: 2, img: 2, social: 3, code: 3, dns: 4, osint: 5, cyber: 5, tor: 6, track: 4, threat: 5, tech: 5 };
            function odEngineCatOf(key) {
                const b = document.querySelector('#search-engine-list .engine-btn[data-engine="' + key + '"]');
                if (!b) return '';
                const m = (b.className || '').match(/cat-(gen|cyber|code|osint|dns|reg|img|tor|social|track|threat|tech)/);
                return m ? m[1] : '';
            }
            function odDashEngineLegend(usageEntries) {
                const legEl = document.getElementById('dash-engine-legend');
                if (!legEl) return;
                legEl.innerHTML = usageEntries.map(e => {
                    const btn = document.querySelector('#search-engine-list .engine-btn[data-engine="' + e[0] + '"]');
                    let ic = '';
                    if (btn) { const sv = btn.querySelector('.eng-ic'); if (sv) ic = sv.outerHTML; }
                    const c = odEngineCatOf(e[0]);
                    const col = OD_WARN_COLORS[c] || '#94a3b8';
                    const pulse = c === 'tor' ? 'animation:warnpulse 2.2s ease-in-out infinite;' : '';
                    if (!ic) ic = '<span class="lg-dot" style="--c:' + col + '"></span>';
                    return '<span class="de-lg-item">' + ic + '<span>' + esc(getEngineLabels()[e[0]] || e[0]) + '</span><b style="color:' + col + ';' + pulse + '">' + e[1] + '</b></span>';
                }).join('');
            }
            const engCanvas = document.getElementById('dash-engine-chart');
            if (!engCanvas) return;
            const usageEntries = Object.entries(engineUsage).sort((a, b) => (OD_WARN_LEVEL[odEngineCatOf(a[0])] || 9) - (OD_WARN_LEVEL[odEngineCatOf(b[0])] || 9) || b[1] - a[1]);
            /* v9.84: kategorifordeling (risiko-andel) over samlet motorforbrug */
            const catEl = document.getElementById('dash-cat-dist');
            if (catEl) {
                const cats = {}; let catTot = 0;
                usageEntries.forEach(e => { const c = odEngineCatOf(e[0]) || 'reg'; cats[c] = (cats[c] || 0) + e[1]; catTot += e[1]; });
                const catOrder = Object.keys(OD_WARN_LEVEL).sort((x, y) => OD_WARN_LEVEL[x] - OD_WARN_LEVEL[y]);
                catEl.innerHTML = catTot
                    ? catOrder.filter(c => cats[c]).map(c => {
                        const pct = Math.round(cats[c] / catTot * 100);
                        const col = OD_WARN_COLORS[c] || '#94a3b8';
                        return '<div style="display:flex;align-items:center;gap:8px;margin:5px 0;font-size:12.5px;">' +
                            '<span style="width:120px;flex:none;">' + esc(dict['dash-cat-' + c] || c) + '</span>' +
                            '<span style="flex:1;height:10px;background:rgba(128,128,128,.18);border-radius:5px;overflow:hidden;"><span style="display:block;height:100%;width:' + pct + '%;background:' + col + ';"></span></span>' +
                            '<span style="width:80px;text-align:right;flex:none;color:var(--text-muted);">' + cats[c] + ' \u00b7 ' + pct + '%</span></div>';
                    }).join('')
                    : '<p style="color:var(--text-muted);font-size:12.5px;">' + esc(dict['dash-await'] || 'Afventer s\u00f8gning...') + '</p>';
            }
            if (dashEngineChartInstance) { dashEngineChartInstance.destroy(); dashEngineChartInstance = null; }
            const fb = document.getElementById('dash-engine-empty');
            if (!usageEntries.length) {
                odDashEngineLegend([]);
                engCanvas.style.display = 'none';
                if (fb) fb.style.display = '';
                return;
            }
            if (typeof Chart === 'undefined') {
                engCanvas.style.display = '';
                if (fb) fb.style.display = 'none';
                if (odCanvasChart(engCanvas, usageEntries.map(function(e){ return e[0]; }), usageEntries.map(function(e){ return e[1]; }), 'bar')) return;
                engCanvas.style.display = 'none';
                if (fb) fb.style.display = '';
                return;
            }
            engCanvas.style.display = '';
            if (fb) fb.style.display = 'none';
            const textColour = getComputedStyle(document.body).getPropertyValue('--text').trim() || '#ffffff';
            const odCatSeq = {};
            const odWarnColor = function (key) {
                const c = odEngineCatOf(key);
                const base = OD_WARN_COLORS[c] || '#94a3b8';
                const startA = (c && OD_WARN_STARTA[c] !== undefined) ? OD_WARN_STARTA[c] : 1;
                const n = (odCatSeq[c] = (odCatSeq[c] || 0) + 1);
                const a = Math.max(0.45, startA - (n - 1) * 0.14);
                return base + Math.round(a * 255).toString(16).padStart(2, '0');
            };
            const bgColors = usageEntries.map(e => odWarnColor(e[0]));
            odDashEngineLegend(usageEntries);
            dashEngineChartInstance = new Chart(engCanvas.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: usageEntries.map(e => getEngineLabels()[e[0]] || e[0]),
                    datasets: [{ data: usageEntries.map(e => e[1]), backgroundColor: bgColors, borderWidth: 0 }]
                },
                options: { responsive: true, maintainAspectRatio: false, cutout: '55%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: function(ctx) { return ' ' + ctx.label + ': ' + ctx.parsed + '×'; } } } } }
            });
        }

        function renderDashboard() {
            if (!document.getElementById('dashboard-tab') || !document.getElementById('dashboard-tab').classList.contains('active')) return;
            const H = dashHistSlice();
            const dict = getDashDict();
            const canvas = document.getElementById('osintChart');
            if (!canvas) return;
            const wrapper = canvas.parentElement;
            const latest = H[H.length - 1];
            renderDashKpis(dict);
            renderDashTopAndEngines(dict);
            renderDashRecent(dict);
            ['bar', 'line', 'pie'].forEach(t => {
                const b = document.getElementById('dash-btn-' + t);
                if (b && b.classList) b.classList.toggle('active', t === dashChartType);
            });
            ['all', '30', '7', 'today'].forEach(p => {
                const pb = document.getElementById('dash-per-' + p);
                if (pb && pb.classList) pb.classList.toggle('active', p === dashPeriod);
            });
            if (typeof Chart === 'undefined') {
                if (osintChartInstance) { osintChartInstance = null; }
                canvas.style.display = 'none';
                let fallback = wrapper.querySelector('.chart-fallback');
                if (!fallback) {
                    fallback = document.createElement('div');
                    fallback.className = 'chart-fallback';
                    fallback.style.cssText = 'display:flex;align-items:center;justify-content:center;height:100%;flex-direction:column;gap:8px;font-weight:600;';
                    wrapper.appendChild(fallback);
                }
                fallback.innerHTML = H.length
                    ? '<span style="font-size:34px;">' + latest.count + '</span><span>' + esc(latest.label) + '</span>'
                    : '<span style="font-size:22px;">' + esc(dict['dash-await'] || 'Afventer s\u00f8gning...') + '</span>';
                return;
            }

            canvas.style.display = '';
            const textColour = getComputedStyle(document.body).getPropertyValue('--text').trim() || '#ffffff';
            const ctx = canvas.getContext('2d');
            if (osintChartInstance) osintChartInstance.destroy();
            if (!H.length) {
                osintChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: { labels: [dict['dash-await'] || 'Afventer søgning...'], datasets: [{ data: [0], backgroundColor: 'rgba(128,128,128,0.25)' }] },
                    options: { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { color: textColour } }, y: { beginAtZero: true, ticks: { color: textColour, precision: 0 } } }, plugins: { legend: { display: false } } }
                });
                return;
            }
            const labels = H.map(h => h.label);
            const counts = H.map(h => h.count);
            const palette = ['#22d3ee', '#4caf50', '#ff9800', '#e91e63', '#9c27b0', '#00bcd4', '#ffc107', '#8bc34a'];
            if (dashChartType === 'pie') {
                osintChartInstance = new Chart(ctx, {
                    type: 'pie',
                    data: { labels: labels, datasets: [{ data: counts, backgroundColor: palette }] },
                    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: textColour, boxWidth: 12 } } } }
                });
            } else if (dashChartType === 'line') {
                const timeLabels = H.map(h => h.ts ? new Date(h.ts).toLocaleTimeString() : '');
                osintChartInstance = new Chart(ctx, {
                    type: 'line',
                    data: { labels: timeLabels, datasets: [{ label: dict['dash-results'] || 'Resultater', data: counts, borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,.15)', fill: true, tension: 0.3 }] },
                    options: { responsive: true, maintainAspectRatio: false, scales: { x: { ticks: { color: textColour, maxRotation: 45, minRotation: 0 } }, y: { beginAtZero: true, ticks: { color: textColour, precision: 0 } } }, plugins: { legend: { labels: { color: textColour } } } }
                });
            } else {
                osintChartInstance = new Chart(ctx, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [{ label: dict['dash-results'] || 'Resultater', data: counts, backgroundColor: '#22d3ee', borderRadius: 4 }]
                    },
                    options: {
                        responsive: true, maintainAspectRatio: false,
                        scales: { x: { ticks: { color: textColour, maxRotation: 45, minRotation: 0 } }, y: { beginAtZero: true, ticks: { color: textColour, precision: 0 } } },
                        plugins: { legend: { labels: { color: textColour } } }
                    }
                });
            }
        }
        window.renderDashboard = renderDashboard;

        const selectedSearchEngines = new Set();

        function getEngineLabels() {
            return { searxproxy: 'SearX', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yandex: 'Yandex', shodan: 'Shodan', censys: 'Censys', github: 'GitHub', wayback: 'Wayback', crtsh: 'CRT.sh', dnsviz: 'DNSViz', binaryedge: 'BGP.he.net', fofa: 'FOFA', zoomeye: 'ZoomEye', leakix: 'LeakIX', mailru: 'Mail.ru', rambler: 'Rambler', baidu: 'Baidu', sogou: 'Sogou', so360: '360 Search', shenma: 'Shenma', netlas: 'Netlas', onyphe: 'ONYPHE', criminalip: 'Criminal IP', greynoise: 'GreyNoise', urlscan: 'URLScan.io', intelx: 'Intelligence X', fullhunt: 'FullHunt', publicwww: 'PublicWWW', grepapp: 'grep.app', dnsdumpster: 'DNSDumpster', wigle: 'WiGLE', hunter: 'Hunter.io', startpage: 'Startpage', archivetoday: 'archive.today', hibp: 'Have I Been Pwned', leakcheck: 'LeakCheck', xsearch: 'X (Twitter)', quake: '360 Quake', sourcegraph: 'Sourcegraph', viewdns: 'ViewDNS.info', socialsearcher: 'Social Searcher', truecaller: 'Truecaller', marginalia: 'Marginalia', gdelt: 'GDELT', arxiv: 'arXiv', semanticscholar: 'Semantic Scholar', openalex: 'OpenAlex', pubmed: 'PubMed', tumblr: 'Tumblr', flickr: 'Flickr', vimeo: 'Vimeo', substack: 'Substack', medium: 'Medium', quora: 'Quora', hackernews: 'Hacker News', companieshouse: 'Companies House', gleif: 'GLEIF', opensecrets: 'OpenSecrets', snusbase: 'Snusbase', hybridanalysis: 'Hybrid Analysis', anyrun: 'ANY.RUN', mxtoolbox: 'MXToolbox', commoncrawl: 'Common Crawl', etherscan: 'Etherscan', equasis: 'Equasis', kagi: 'Kagi', youcom: 'You.com', swisscows: 'Swisscows', torch: 'Torch', mojeek: 'Mojeek', brave: 'Brave', ecosia: 'Ecosia', qwant: 'Qwant', metager: 'MetaGer', searxng: 'SearXNG', ask: 'Google Scholar', yahoo: 'Yahoo', yahoojp: 'Yahoo Japan', seznam: 'Seznam', naver: 'Naver', gitlab: 'GitLab', searchcode: 'Searchcode', ripestat: 'RIPEstat', ipinfo: 'IPinfo', securitytrails: 'SecurityTrails', tineye: 'TinEye', googlelens: 'Google Lens', yandeximg: 'Yandex Images', bingvisual: 'Bing Visual', baiduimg: 'Baidu Images', imgops: 'ImgOps', karmadecay: 'Reddit Images', pimeyes: 'PimEyes', tgstat: 'TGStat', reddit: 'Reddit', pulsedive: 'PulseDive', facecheck: 'FaceCheck.id', search4faces: 'Search4faces', telegramdirectory: 'Lyzem', telemetr: 'Telemetr.io', vk: 'VK', wikipedia: 'Wikipedia', wikidata: 'Wikidata', urlhaus: 'URLhaus', threatfox: 'ThreatFox', malwarebazaar: 'MalwareBazaar', nominatim: 'Nominatim', pinterest: 'Pinterest', whatsmyname: 'WhatsMyName', exploitdb: 'Exploit-DB', ghwbuckets: 'GrayHatWarfare', perplexity: 'Perplexity', deepseek: 'DeepSeek', epieos: 'Epieos', usersearch: 'UserSearch', ahmia: 'Ahmia', ahmiaonion: 'Ahmia (.onion)', onionsearchengine: 'Onion Search Engine', hiddenwiki: 'The Hidden Wiki', torproject: 'Tor Browser', xuser: 'X (Twitter)', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', reddituser: 'Reddit', githubuser: 'GitHub', tiktok: 'TikTok', twitch: 'Twitch', telegram: 'Telegram', steam: 'Steam', youtubeuser: 'YouTube', soundcloud: 'SoundCloud', xtweets: 'X · tweets', xmedia: 'X · media', igtagged: 'Instagram · tagged', fbposts: 'Facebook · posts', liposts: 'LinkedIn · posts', redditposts: 'Reddit · posts', redditcomments: 'Reddit · comments', ghrepos: 'GitHub · repos', ghgists: 'GitHub · gists', ytvideos: 'YouTube · videos', twitchvideos: 'Twitch · videos', tgchannel: 'Telegram · channel', sctracks: 'SoundCloud · tracks', idcrawl: 'IDCrawl', dehashed: 'DeHashed', namechk: 'Namechk', emailrep: 'EmailRep.io', gravatar: 'Gravatar',
                flightradar24: 'Flightradar24', adsbexchange: 'ADS-B Exchange', flightaware: 'FlightAware', planespotters: 'Planespotters',
                jetphotos: 'JetPhotos', marinetraffic: 'MarineTraffic', vesselfinder: 'VesselFinder', fleetmon: 'FleetMon',
                otx: 'AlienVault OTX', abuseipdb: 'AbuseIPDB', maltiverse: 'Maltiverse', tornodes: 'TOR Exit Nodes', builtwith: 'BuiltWith', wappalyzer: 'Wappalyzer', netcraft: 'Netcraft', ghunt: 'GHunt', insecam: 'Insecam' };
        }

        function toggleEngine(engine, button) {
            if (selectedSearchEngines.has(engine)) selectedSearchEngines.delete(engine);
            else selectedSearchEngines.add(engine);
            const selected = selectedSearchEngines.has(engine);
            button.classList.toggle('selected', selected);
            button.setAttribute('aria-pressed', String(selected));
            updateEngineSelectionStatus();
        }

        function selectAllEngines() {
            document.querySelectorAll('#search-engine-list [data-engine]').forEach(button => {
                if (button.disabled) return;
                selectedSearchEngines.add(button.dataset.engine);
                button.classList.add('selected');
                button.setAttribute('aria-pressed', 'true');
            });
            updateEngineSelectionStatus();
        }

        function clearEngineSelection() {
            selectedSearchEngines.clear();
            document.querySelectorAll('#search-engine-list [data-engine]').forEach(button => {
                button.classList.remove('selected');
                button.setAttribute('aria-pressed', 'false');
            });
            document.getElementById('engine-launch-links').innerHTML = '';
            updateEngineSelectionStatus();
        }

        /* Vælg/fravælg alle motorer i den kategori der står i kategori-vælgeren.
           Knappen er grøn når alle er valgt, rød når ingen er valgt. */
        function odUpdateEngineCatBtn() {
            const sel = document.getElementById('eng-cat-select');
            const btn = document.getElementById('eng-cat-all-btn');
            if (!btn) return;
            btn.classList.remove('all', 'none', 'some');
            const cat = sel ? sel.value : '';
            if (!cat) { btn.setAttribute('aria-pressed', 'false'); btn.title = ''; return; }
            const btns = Array.from(document.querySelectorAll('#search-engine-list .engine-btn.cat-' + cat));
            if (!btns.length) { btn.setAttribute('aria-pressed', 'false'); btn.title = ''; return; }
            const on = btns.filter(b => b.classList.contains('selected') || b.getAttribute('aria-pressed') === 'true').length;
            const state = on === 0 ? 'none' : (on === btns.length ? 'all' : 'some');
            btn.classList.add(state);
            btn.setAttribute('aria-pressed', String(state === 'all'));
            btn.title = on + '/' + btns.length;
        }
        window.odUpdateEngineCatBtn = odUpdateEngineCatBtn;

        function odSelectEngineCategory() {
            const sel = document.getElementById('eng-cat-select');
            const cat = sel ? sel.value : '';
            if (!cat) { if (sel) sel.focus(); return; }
            const btns = Array.from(document.querySelectorAll('#search-engine-list .engine-btn.cat-' + cat));
            if (!btns.length) return;
            const allOn = btns.every(b => b.classList.contains('selected') || b.getAttribute('aria-pressed') === 'true');
            btns.forEach(b => {
                if (b.disabled) return;
                const on = !allOn;
                b.classList.toggle('selected', on);
                b.setAttribute('aria-pressed', String(on));
                if (on) selectedSearchEngines.add(b.dataset.engine); else selectedSearchEngines.delete(b.dataset.engine);
            });
            updateEngineSelectionStatus();
        }
        window.odSelectEngineCategory = odSelectEngineCategory;

        /* Kategori-filter: vis kun motorer i den valgte kategori (klik igen = vis alle) */
        function filterEnginesByCat(cat, el) {
            const items = document.querySelectorAll('#engine-legend .lg-item');
            const wasActive = el.classList.contains('active');
            items.forEach(i => i.classList.remove('active'));
            document.querySelectorAll('#search-engine-list .engine-btn').forEach(b => {
                if (wasActive) b.classList.remove('cat-hide');
                else b.classList.toggle('cat-hide', !b.classList.contains('cat-' + cat));
            });
            if (!wasActive) el.classList.add('active');
            if (window.odEngSyncGroups) window.odEngSyncGroups({openMatches:true});
        }
        function resetEngineFilter() {
            document.querySelectorAll('#engine-legend .lg-item').forEach(i => i.classList.remove('active'));
            document.querySelectorAll('#search-engine-list .engine-btn').forEach(b => b.classList.remove('cat-hide'));
            if (window.odEngSyncGroups) window.odEngSyncGroups({reset:true});
        }

        /* v8.54: fritekst-soegning i motorvaeggen */
        function odFilterEngineSearch(q) {
            q = (q || '').trim().toLowerCase();
            const dict = (typeof odSessDict === 'function') ? odSessDict() : {};
            const clear = document.getElementById('eng-search-clear');
            const cnt = document.getElementById('eng-search-count');
            const empty = document.getElementById('eng-search-empty');
            const btns = document.querySelectorAll('#search-engine-list .engine-btn');
            let vis = 0;
            btns.forEach(b => {
                const navn = ((b.getAttribute('data-engine') || '') + ' ' + (b.textContent || '')).toLowerCase();
                const hit = !q || navn.indexOf(q) !== -1;
                b.classList.toggle('search-hide', !hit);
                if (hit) vis++;
            });
            if (clear) { clear.hidden = !q; clear.title = dict['eng-search-clear'] || 'Ryd søgefilter'; }
            if (cnt) cnt.textContent = q ? (vis + ' / ' + btns.length) : '';
            if (empty) {
                const ingen = vis === 0 && !!q;
                empty.style.display = ingen ? 'block' : 'none';
                empty.textContent = ingen ? (dict['eng-search-none'] || 'Ingen søgemaskiner matcher “{q}”').replace('{q}', q) : '';
            }
            /* v9.291: grupperne foelger med, saa tomme kategorier skjules og træffe vises */
            if (window.odEngSyncGroups) window.odEngSyncGroups({q:q, openMatches:!!q});
        }
        window.odFilterEngineSearch = odFilterEngineSearch;
        function odClearEngineSearch() {
            const inp = document.getElementById('engine-search');
            if (inp) inp.value = '';
            odFilterEngineSearch('');
            if (inp) inp.focus();
        }
        window.odClearEngineSearch = odClearEngineSearch;

        /* v8.55: Live Dork-preview removed – kept no-op for compatibility */
        function odLpSync() {}
        window.odLpSync = odLpSync;

        function updateEngineSelectionStatus() {
            const ec = document.getElementById('eng-count');
            const root = document.getElementById('search-engine-list') || document.querySelector('.search-engines');
            const allBtns = root ? root.querySelectorAll('.engine-btn') : document.querySelectorAll('.engine-btn');
            const total = allBtns.length;
            let selected = 0;
            allBtns.forEach(function (b) {
                const id = b.getAttribute('data-engine');
                const isSel = b.classList.contains('selected') || b.getAttribute('aria-pressed') === 'true';
                if (id) { if (isSel) selectedSearchEngines.add(id); else selectedSearchEngines.delete(id); }
                if (isSel) selected++;
            });
            if (selectedSearchEngines.size) selected = selectedSearchEngines.size;
            let visible = 0;
            allBtns.forEach(function (b) {
                if (!b.classList.contains('search-hide') && !b.classList.contains('cat-hide') && !b.hidden) visible++;
            });
            if (ec) {
                if (total > 0) {
                    if (selected > 0) { ec.textContent = selected + '/' + total; ec.title = selected + ' valgt af ' + total + ' søgemaskiner'; }
                    else if (visible < total) { ec.textContent = visible + '/' + total; ec.title = visible + ' synlige af ' + total + ' søgemaskiner'; }
                    else { ec.textContent = String(total); ec.title = total + ' søgemaskiner'; }
                } else { ec.textContent = ''; ec.title = ''; }
            }
            if (window.odEngSyncGroups) window.odEngSyncGroups();
            odUpdateEngineCatBtn();
        }
        window.updateEngineSelectionStatus = updateEngineSelectionStatus;
        (function odEngCountLive() {
            var scheduled = false;
            function tick() { scheduled = false; try { updateEngineSelectionStatus(); } catch (e) {} }
            function schedule() {
                if (scheduled) return; scheduled = true;
                if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick); else setTimeout(tick, 0);
            }
            function bind() {
                var list = document.getElementById('search-engine-list');
                if (list && !list._odEngCountBound) {
                    list._odEngCountBound = true;
                    list.addEventListener('click', schedule, true);
                    try { new MutationObserver(schedule).observe(list, { attributes: true, attributeFilter: ['class', 'aria-pressed', 'hidden'], subtree: true, childList: true }); } catch (e) {}
                }
                var leg = document.getElementById('engine-legend');
                if (leg && !leg._odEngCountBound) { leg._odEngCountBound = true; leg.addEventListener('click', schedule, true); }
                var inp = document.getElementById('engine-search');
                if (inp && !inp._odEngCountBound) { inp._odEngCountBound = true; inp.addEventListener('input', schedule); }
                schedule();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
            setTimeout(bind, 400); setTimeout(schedule, 900);
        })();

        function toggleEngineWall() {
            const c = document.getElementById('eng-collapse');
            const btn = document.getElementById('eng-collapse-btn');
            if (!c) return;
            const open = c.hasAttribute('hidden');
            if (open) c.removeAttribute('hidden'); else c.setAttribute('hidden', '');
            if (btn) {
                btn.classList.toggle('open', open);
                const tg = btn.querySelector('.eng-collapse-toggle');
                if (tg) tg.setAttribute('aria-expanded', String(open));
            }
            if (open) { const se = document.getElementById('engine-search'); if (se) setTimeout(function(){ se.focus(); }, 60); }
        }
        window.toggleEngineWall = toggleEngineWall;

        /* ===== v9.291: kompakt motorvaeg - alle motorer samles i 12 lukbare kategorier ===== */
        (function () {
            var CATS = [
                ['gen','#22d3ee'], ['cyber','#a78bfa'], ['code','#4ade80'], ['osint','#f87171'],
                ['dns','#fbbf24'], ['reg','#94a3b8'], ['img','#fb7185'], ['tor','#d946ef'],
                ['social','#2dd4bf'], ['track','#fb923c'], ['threat','#60a5fa'], ['tech','#38bdf8']
            ];
            function groups() { return [].slice.call(document.querySelectorAll('#search-engine-list .od-eng-cat')); }
            function activeCat() {
                var a = document.querySelector('#engine-legend .lg-item.active');
                var m = a && (a.getAttribute('onclick') || '').match(/filterEnginesByCat\('([^']+)'/);
                return m ? m[1] : '';
            }
            function sync(o) {
                o = o || {};
                var inp = document.getElementById('engine-search');
                var q = (typeof o.q === 'string') ? o.q : (inp ? (inp.value || '') : '');
                var ac = activeCat();
                var filtering = !!(q || ac);
                groups().forEach(function (d) {
                    var all = [].slice.call(d.querySelectorAll('.engine-btn'));
                    var vis = all.filter(function (b) {
                        return !b.classList.contains('search-hide') && !b.classList.contains('cat-hide');
                    });
                    var sel = all.filter(function (b) { return b.classList.contains('selected'); }).length;
                    var n = d.querySelector('.od-eng-n');
                    if (n) n.textContent = sel ? sel + '/' + all.length : String(all.length);
                    d.hidden = filtering && !vis.length;
                    if (o.reset) d.open = d.getAttribute('data-od-cat') === 'gen';
                    if (o.openMatches && q && vis.length) d.open = true;
                    if (o.openMatches && ac) d.open = d.getAttribute('data-od-cat') === ac;
                });
            }
            window.odEngSyncGroups = sync;
            function init() {
                var list = document.getElementById('search-engine-list');
                if (!list || list.getAttribute('data-od-grouped') === '1') return;
                var btns = [].slice.call(list.querySelectorAll('.engine-btn'));
                if (!btns.length) return;
                var byCat = {};
                CATS.forEach(function (c) {
                    var d = document.createElement('details');
                    d.className = 'od-eng-cat';
                    d.setAttribute('data-od-cat', c[0]);
                    d.style.setProperty('--cat', c[1]);
                    var sm = document.createElement('summary');
                    sm.innerHTML = '<i class="od-eng-dot"></i><span class="od-eng-lbl" data-key="cat-' + c[0] + '"></span><span class="od-eng-n">0</span>';
                    var grid = document.createElement('div');
                    grid.className = 'od-eng-grid';
                    d.appendChild(sm); d.appendChild(grid); list.appendChild(d);
                    byCat[c[0]] = d;
                    d.addEventListener('toggle', function () {
                        try { odLsSet('od_eng_open_' + c[0], d.open ? '1' : '0'); } catch (e) {}
                    });
                });
                btns.forEach(function (b) {
                    var cat = '';
                    CATS.some(function (c) {
                        if (b.classList.contains('cat-' + c[0])) { cat = c[0]; return true; }
                        return false;
                    });
                    var d = byCat[cat] || byCat.gen;
                    d.querySelector('.od-eng-grid').appendChild(b);
                });
                CATS.forEach(function (c) {
                    var d = byCat[c[0]];
                    d.open = false; /* v9.357: søgemaskine-grupperne er lukkede ved opstart */
                });
                list.setAttribute('data-od-grouped', '1');
                /* nye overskrifter straks oversaette - skiftSprog opdaterer dem senere via [data-key] */
                try {
                    var lg = document.documentElement.getAttribute('lang') || 'da';
                    var dict = Object.assign({}, translations['en'] || {}, translations['da'] || {}, translations[lg] || {});
                    list.querySelectorAll('.od-eng-lbl[data-key]').forEach(function (el) {
                        var k = el.getAttribute('data-key');
                        if (dict[k]) el.textContent = dict[k];
                    });
                } catch (e) {}
                sync();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
            else init();
        })();

