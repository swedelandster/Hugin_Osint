        function renderDashboard() {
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
            return { searxproxy: 'SearX', google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yandex: 'Yandex', shodan: 'Shodan', censys: 'Censys', github: 'GitHub', wayback: 'Wayback', crtsh: 'CRT.sh', binaryedge: 'BGP.he.net', fofa: 'FOFA', zoomeye: 'ZoomEye', leakix: 'LeakIX', mailru: 'Mail.ru', rambler: 'Rambler', baidu: 'Baidu', sogou: 'Sogou', so360: '360 Search', shenma: 'Shenma', netlas: 'Netlas', onyphe: 'ONYPHE', criminalip: 'Criminal IP', greynoise: 'GreyNoise', urlscan: 'URLScan.io', intelx: 'Intelligence X', fullhunt: 'FullHunt', publicwww: 'PublicWWW', grepapp: 'grep.app', dnsdumpster: 'DNSDumpster', wigle: 'WiGLE', hunter: 'Hunter.io', startpage: 'Startpage', archivetoday: 'archive.today', hibp: 'Have I Been Pwned', leakcheck: 'LeakCheck', xsearch: 'X (Twitter)', quake: '360 Quake', sourcegraph: 'Sourcegraph', viewdns: 'ViewDNS.info', socialsearcher: 'Social Searcher', truecaller: 'Truecaller', marginalia: 'Marginalia', mojeek: 'Mojeek', brave: 'Brave', ecosia: 'Ecosia', qwant: 'Qwant', metager: 'MetaGer', searxng: 'SearXNG', ask: 'Google Scholar', yahoo: 'Yahoo', yahoojp: 'Yahoo Japan', seznam: 'Seznam', naver: 'Naver', gitlab: 'GitLab', searchcode: 'Searchcode', ripestat: 'RIPEstat', ipinfo: 'IPinfo', securitytrails: 'SecurityTrails', tineye: 'TinEye', googlelens: 'Google Lens', yandeximg: 'Yandex Images', bingvisual: 'Bing Visual', baiduimg: 'Baidu Images', imgops: 'ImgOps', karmadecay: 'Reddit Images', pimeyes: 'PimEyes', tgstat: 'TGStat', reddit: 'Reddit', pulsedive: 'PulseDive', facecheck: 'FaceCheck.id', search4faces: 'Search4faces', telegramdirectory: 'Lyzem', telemetr: 'Telemetr.io', vk: 'VK', wikipedia: 'Wikipedia', wikidata: 'Wikidata', urlhaus: 'URLhaus', threatfox: 'ThreatFox', malwarebazaar: 'MalwareBazaar', nominatim: 'Nominatim', pinterest: 'Pinterest', whatsmyname: 'WhatsMyName', exploitdb: 'Exploit-DB', ghwbuckets: 'GrayHatWarfare', perplexity: 'Perplexity', deepseek: 'DeepSeek', epieos: 'Epieos', usersearch: 'UserSearch', ahmia: 'Ahmia', ahmiaonion: 'Ahmia (.onion)', onionsearchengine: 'Onion Search Engine', hiddenwiki: 'The Hidden Wiki', torproject: 'Tor Browser', xuser: 'X (Twitter)', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', reddituser: 'Reddit', githubuser: 'GitHub', tiktok: 'TikTok', twitch: 'Twitch', telegram: 'Telegram', steam: 'Steam', youtubeuser: 'YouTube', soundcloud: 'SoundCloud', xtweets: 'X · tweets', xmedia: 'X · media', igtagged: 'Instagram · tagged', fbposts: 'Facebook · posts', liposts: 'LinkedIn · posts', redditposts: 'Reddit · posts', redditcomments: 'Reddit · comments', ghrepos: 'GitHub · repos', ghgists: 'GitHub · gists', ytvideos: 'YouTube · videos', twitchvideos: 'Twitch · videos', tgchannel: 'Telegram · channel', sctracks: 'SoundCloud · tracks', idcrawl: 'IDCrawl', dehashed: 'DeHashed', namechk: 'Namechk', emailrep: 'EmailRep.io', gravatar: 'Gravatar',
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
            if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.classList.toggle('open', open); }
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

        /* v8.47: MD5 til Gravatar-opslag (e-mail-hash) - Web Crypto har ikke MD5, derfor en kompakt RFC 1321-implementering
           med K-tabellen beregnet via Math.sin (undgaar 64 haandskrevne konstanter); testet mod kendte MD5-vektorer */
        function odMd5(str) {
            const K = new Uint32Array(64);
            for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
            const S = [7,12,17,22, 7,12,17,22, 7,12,17,22, 7,12,17,22,
                       5,9,14,20, 5,9,14,20, 5,9,14,20, 5,9,14,20,
                       4,11,16,23, 4,11,16,23, 4,11,16,23, 4,11,16,23,
                       6,10,15,21, 6,10,15,21, 6,10,15,21, 6,10,15,21];
            const utf = unescape(encodeURIComponent(str));
            const n = utf.length;
            const mlen = Math.floor((n + 8) / 64 + 1) * 64;
            const w = new Uint8Array(mlen);
            for (let i = 0; i < n; i++) w[i] = utf.charCodeAt(i) & 0xFF;
            w[n] = 0x80;
            const bits = n * 8;
            for (let i = 0; i < 8; i++) w[mlen - 8 + i] = (bits / Math.pow(2, i * 8)) & 0xFF;
            const X = new Uint32Array(16);
            let A = 0x67452301, B = 0xefcdab89, C = 0x98badcfe, D = 0x10325476;
            for (let off = 0; off < mlen; off += 64) {
                for (let i = 0; i < 16; i++) {
                    X[i] = (w[off + i * 4]) | (w[off + i * 4 + 1] << 8) | (w[off + i * 4 + 2] << 16) | (w[off + i * 4 + 3] << 24);
                }
                let a = A, b = B, c = C, d = D, f, g;
                for (let i = 0; i < 64; i++) {
                    if (i < 16) { f = (b & c) | (~b & d); g = i; }
                    else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
                    else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
                    else { f = c ^ (b | ~d); g = (7 * i) % 16; }
                    f = (f + a + K[i] + X[g]);
                    a = d; d = c; c = b;
                    const rr = ((f << S[i]) | (f >>> (32 - S[i]))) >>> 0;
                    b = (b + rr) >>> 0;
                }
                A = (A + a) >>> 0; B = (B + b) >>> 0; C = (C + c) >>> 0; D = (D + d) >>> 0;
            }
            const hexv = v => ('00000000' + (v >>> 0).toString(16)).slice(-8);
            const leb = v => hexv(((v & 0xFF) << 24) | ((v & 0xFF00) << 8) | ((v >>> 8) & 0xFF00) | (v >>> 24));
            return leb(A) + leb(B) + leb(C) + leb(D);
        }
        window.odMd5 = odMd5;

        function buildEngineUrl(engine, originalQuery) {
            let query = originalQuery;
            if (engine === 'shodan') query = query.replace(/site:/g, 'hostname:');
            else if (engine === 'censys') query = query.replace(/site:/g, 'services.dns.domain:');
            const encoded = encodeURIComponent(query);
            const fofaBase64 = b64EncodeUnicode(query);
            const urls = {
                google: (() => { let u = `https://www.google.com/search?q=${encoded}`; const gp = []; ['od-gp-num','od-gp-safe','od-gp-sort'].forEach(function(id){ const c = document.getElementById(id); if (c && c.checked) gp.push(id === 'od-gp-num' ? 'num=100' : (id === 'od-gp-safe' ? 'safe=off' : 'tbs=qdr:d')); }); return gp.length ? u + '&' + gp.join('&') : u; })(),
                bing: `https://www.bing.com/search?q=${encoded}`,
                duckduckgo: `https://duckduckgo.com/?q=${encoded}`,
                yandex: `https://yandex.com/search/?text=${encoded}`,
                shodan: `https://www.shodan.io/search?query=${encoded}`,
                censys: `https://search.censys.io/search?resource=hosts&q=${encoded}`,
                github: `https://github.com/search?q=${encoded}&type=code`,
                wayback: `https://web.archive.org/web/*/${encodeURIComponent(query)}`,
                crtsh: `https://crt.sh/?q=${encoded}`,
                binaryedge: `https://bgp.he.net/${/\d+\.\d+\.\d+\.\d+/.test(query) ? 'ip/' + encoded : 'dns/' + encodeURIComponent(domainFromDork(query))}`,
                fofa: `https://en.fofa.info/result?qbase64=${encodeURIComponent(fofaBase64)}`,
                zoomeye: `https://www.zoomeye.ai/?q=${encoded}`,
                leakix: `https://leakix.net/search?scope=service&q=${encoded}`,
                mailru: `https://go.mail.ru/search?q=${encoded}`,
                rambler: `https://nova.rambler.ru/search?query=${encoded}`,
                baidu: `https://www.baidu.com/s?wd=${encoded}`,
                sogou: `https://www.sogou.com/web?query=${encoded}`,
                so360: `https://www.so.com/s?q=${encoded}`,
                shenma: `https://m.sm.cn/s?q=${encoded}`,
                netlas: `https://app.netlas.io/responses/?q=${encoded}`,
                onyphe: `https://search.onyphe.io/?q=${encoded}`,
                criminalip: `https://www.criminalip.io/asset/search?query=${encoded}`,
                greynoise: `https://viz.greynoise.io/ip/${encoded}`,
                urlscan: `https://urlscan.io/search/#${encoded}`,
                intelx: `https://intelx.io/?s=${encoded}`,
                fullhunt: `https://fullhunt.io/?q=${encoded}`,
                publicwww: `https://publicwww.com/websites/${encodeURIComponent('"' + originalQuery + '"')}/`,
                grepapp: `https://grep.app/search?q=${encoded}`,
                dnsdumpster: `https://dnsdumpster.com/`,
                wigle: `https://wigle.net/search?ssid=${encodeURIComponent(domainFromDork(query))}`,
                hunter: `https://hunter.io/domain-search?domain=${encodeURIComponent(domainFromDork(query))}`,
                startpage: `https://www.startpage.com/sp/search?query=${encoded}`,
                searxproxy: (odSearxInstance() ? odSearxInstance() + '/search?q=' + encoded : ''),
                archivetoday: `https://archive.ph/${encodeURIComponent(originalQuery)}`,
                hibp: `https://haveibeenpwned.com/account/${encodeURIComponent(domainFromDork(query) || originalQuery)}`,
                leakcheck: `https://leakcheck.io/`,
                xsearch: `https://x.com/search?q=${encoded}&f=live`,
                quake: `https://quake.360.net/quake/#/search?query=${encoded}`,
                sourcegraph: `https://sourcegraph.com/search?q=${encoded}&patternType=standard`,
                viewdns: `https://viewdns.info/`,
                socialsearcher: `https://www.social-searcher.com/social-listening/?q=${encoded}`,
                truecaller: `https://www.truecaller.com/search/dk/${encodeURIComponent((domainFromDork(query) || originalQuery).replace(/^\+/, '').replace(/\s+/g, ''))}`,
                marginalia: `https://marginalia-search.com/search?query=${encoded}`,
                mojeek: `https://www.mojeek.com/search?q=${encoded}`,
                brave: `https://search.brave.com/search?q=${encoded}`,
                ecosia: `https://www.ecosia.org/search?q=${encoded}`,
                qwant: `https://www.qwant.com/?q=${encoded}`,
                metager: `https://metager.de/meta/meta.ger3?eingabe=${encoded}`,
                searxng: `https://searx.be/search?q=${encoded}`,
                ask: `https://scholar.google.com/scholar?q=${encoded}`,
                yahoo: `https://search.yahoo.com/search?p=${encoded}`,
                yahoojp: `https://search.yahoo.co.jp/search?p=${encoded}`,
                seznam: `https://search.seznam.cz/?q=${encoded}`,
                naver: `https://search.naver.com/search.naver?query=${encoded}`,
                gitlab: `https://gitlab.com/search?search=${encoded}`,
                searchcode: `https://searchcode.com/?q=${encoded}`,
                ripestat: `https://stat.ripe.net/${encodeURIComponent(originalQuery)}`,
                ipinfo: `https://ipinfo.io/${encoded}`,
                securitytrails: `https://securitytrails.com/domain/${encodeURIComponent(domainFromDork(query))}/dns`,                tineye: `https://tineye.com/?url=${encoded}`,                googlelens: `https://lens.google.com/uploadbyurl?url=${encoded}`,                yandeximg: `https://yandex.com/images/search?rpt=imageview&url=${encoded}`,                bingvisual: `https://www.bing.com/images/search?q=${encoded}`,                baiduimg: `https://image.baidu.com/search/index?tn=baiduimage&word=${encoded}`,                imgops: `https://imgops.com/${originalQuery}`,                karmadecay: `https://www.google.com/search?q=site:reddit.com+${encoded}&udm=2`,
                pimeyes: `https://pimeyes.com/`,
                tgstat: `https://tgstat.com/search?q=${encoded}`,
                reddit: `https://www.reddit.com/search/?q=${encoded}`,
                pulsedive: `https://pulsedive.com/search?q=${encoded}`,
                facecheck: `https://facecheck.id/`,
                search4faces: `https://search4faces.com/`,
                telegramdirectory: `https://lyzem.com/?q=${encoded}`,
                telemetr: `https://telemetr.io/en/channels`,
                idcrawl: `https://www.idcrawl.com/u/${encoded}`,
                dehashed: `https://dehashed.com/search?query=${encoded}`,
                aleph: `https://aleph.occrp.org/search?q=${encoded}`,
                libraryofleaks: `https://search.libraryofleaks.org/`,
                namechk: `https://namechk.com/`,
                emailrep: `https://emailrep.io/${encodeURIComponent(query)}`,
                gravatar: `https://gravatar.com/${odMd5(query.trim().toLowerCase())}`,
                vk: `https://vk.com/people?q=${encoded}`,
                wikipedia: `https://www.wikipedia.org/w/index.php?search=${encoded}`,
                wikidata: `https://www.wikidata.org/w/index.php?search=${encoded}`,
                urlhaus: `https://urlhaus.abuse.ch/browse/?search=${encoded}`,
                threatfox: `https://threatfox.abuse.ch/browse/?search=${encoded}`,
                malwarebazaar: `https://bazaar.abuse.ch/browse/?search=${encoded}`,
                nominatim: `https://nominatim.openstreetmap.org/ui/search.html?q=${encoded}`,
                pinterest: `https://www.pinterest.com/search/pins/?q=${encoded}`,
                whatsmyname: `https://whatsmyname.app/?q=${encoded}`,
                exploitdb: `https://www.exploit-db.com/search?q=${encoded}`,
                ghwbuckets: `https://buckets.grayhatwarfare.com/buckets?query=${encoded}`,
                perplexity: `https://www.perplexity.ai/search?q=${encoded}`,
                deepseek: `https://chat.deepseek.com/`,
                unpaywall: `https://unpaywall.org/${encoded}`,
                epieos: `https://epieos.com/`,
                usersearch: `https://usersearch.org/`,
                ahmia: `https://ahmia.fi/search/?q=${encoded}`,
                ahmiaonion: `http://juhanurmihxlp77nkq76byazcldy2hlmovfu2epvl5ankdibsot4csyd.onion/search/?q=${encoded}`,
                onionsearchengine: `https://onionsearchengine.com/`,
                tor66: `https://tor66.net/`,
                hiddenwiki: `https://thehiddenwiki.org/`,
                torproject: `https://www.torproject.org/download/`,
                xuser: `https://x.com/${encoded}`,
                instagram: `https://www.instagram.com/${encoded}/`,
                facebook: `https://www.facebook.com/search/top?q=${encoded}`,
                linkedin: `https://www.linkedin.com/search/results/all/?keywords=${encoded}`,
                reddituser: `https://www.reddit.com/user/${encoded}`,
                githubuser: `https://github.com/${encoded}`,
                tiktok: `https://www.tiktok.com/@${encoded}`,
                twitch: `https://www.twitch.tv/${encoded}`,
                telegram: `https://t.me/${encoded}`,
                steam: `https://steamcommunity.com/id/${encoded}`,
                youtubeuser: `https://www.youtube.com/@${encoded}`,
                soundcloud: `https://soundcloud.com/${encoded}`,
                xtweets: `https://x.com/search?q=from%3A${encoded}`,
                xmedia: `https://x.com/search?q=from%3A${encoded}%20filter%3Amedia`,
                igtagged: `https://www.instagram.com/${encoded}/tagged/`,
                fbposts: `https://www.facebook.com/search/posts/?q=${encoded}`,
                liposts: `https://www.linkedin.com/search/results/content/?keywords=${encoded}`,
                redditposts: `https://www.reddit.com/user/${encoded}/submitted/`,
                redditcomments: `https://www.reddit.com/user/${encoded}/comments/`,
                ghrepos: `https://github.com/${encoded}?tab=repositories`,
                ghgists: `https://gist.github.com/${encoded}`,
                ytvideos: `https://www.youtube.com/@${encoded}/videos`,
                twitchvideos: `https://www.twitch.tv/${encoded}/videos`,
                tgchannel: `https://t.me/s/${encoded}`,
                sctracks: `https://soundcloud.com/${encoded}/tracks`
                ,
                flightradar24: `https://www.flightradar24.com/data/aircraft/${encoded}`,
                adsbexchange: `https://globe.adsbexchange.com/?reg=${encoded}`,
                flightaware: `https://www.flightaware.com/live/flight/${encoded}`,
                planespotters: `https://www.planespotters.net/aircraft/search?identifier=${encoded}`,
                jetphotos: `https://www.jetphotos.com/registration/${encoded}`,
                marinetraffic: `https://www.marinetraffic.com/`,
                vesselfinder: `https://www.vesselfinder.com/?q=${encoded}`,
                fleetmon: `https://www.fleetmon.com/vessels/`
                ,
                otx: `https://otx.alienvault.com/browse/global/pulses?q=${encoded}`,
                abuseipdb: `https://www.abuseipdb.com/check/${encoded}`,
                maltiverse: `https://www.maltiverse.com/search?q=${encoded}`,
                tornodes: `https://www.dan.me.uk/tornodes`,
                builtwith: `https://builtwith.com/${encodeURIComponent(((domainFromDork(query) || query || '').trim().replace(/^https?:\/\//, '').split('/')[0]) || query)}`,
                wappalyzer: `https://www.wappalyzer.com/lookup/${encodeURIComponent(((domainFromDork(query) || query || '').trim().replace(/^https?:\/\//, '').split('/')[0]) || query)}`,
                netcraft: `https://sitereport.netcraft.com/?url=${encodeURIComponent(query)}`,
                ghunt: `https://github.com/mxrch/GHunt`,
                insecam: `http://www.insecam.org/en/bynew/`
            };
            return urls[engine] || '';
        }

        // Return every generated Dork, not just the first line.
        // This keeps single-search mode unchanged while making batch mode
        // execute each target against every selected engine.
