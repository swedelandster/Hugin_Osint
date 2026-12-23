        window.odLogoVerRender = odLogoVerRender;

        async function runUpdateCheck(fromButton, btn) {
            const box = document.getElementById('upd-results');
            const verEl = document.getElementById('upd-version');
            if (verEl) verEl.textContent = 'Hugin v' + HUGIN_VERSION + (typeof HUGIN_OS_VERSION !== 'undefined' ? ' / OS ' + HUGIN_OS_VERSION : '');
            if (updIsRunning) {
                /* Give visible feedback instead of silently ignoring the click */
                const msgEl = document.getElementById('upd-running-msg');
                if (fromButton && box) {
                    box.insertAdjacentHTML('afterbegin',
                        '<p id="upd-running-msg" style="color:var(--text-muted);">' + esc(updT('already-running')) + '</p>');
                    setTimeout(() => { const m = document.getElementById('upd-running-msg'); if (m && m.remove) m.remove(); }, 2500);
                }
                return;
            }
            updIsRunning = true;
            const busyBtn = btn || (fromButton ? document.getElementById('od-upd-run') : null);
            if (busyBtn && typeof window.odBusy === 'function') window.odBusy(busyBtn, true, 'Checking…');
            try {
                odBootOverlayOn = !fromButton; window.odBootOverlayOn = odBootOverlayOn;
                try { if (window.odRingLock) window.odRingLock(false); } catch (e) {}
                if (typeof updBadgeSet === 'function') updBadgeSet('run');
                const currentLang = document.getElementById('languageSelect').value;
                const dict = translations[currentLang] || translations['en'];
                const startMsg = (dict['upd-checking'] || 'Checking…') + ' ' + odClock();
                box.innerHTML = '<p style="color:var(--text-muted);">' + esc(startMsg) + '</p>';
                updProgress(0);
                try {
                    updSummary = '';
                    updBad = false;
                    const rows = await runAllChecks(!fromButton); /* v9.79: boot = shorter timeout in the API phase */
                    box.innerHTML = updVerdictHtml() + rows.join('');
                    if (typeof updBadgeSet === 'function') updBadgeSet(!updSummary && !updBad ? 'ok' : (updSummary ? 'warn' : 'bad'));
                } catch (e) {
                    box.innerHTML = '<p style="color:#ef4444;">' + esc(updT('err-check') + e.message + updT('retry')) + '</p>';
                    if (typeof updBadgeSet === 'function') updBadgeSet('bad');
                }
                updProgress(100);
                odBootFinish(!updSummary && !updBad);
            } finally {
                updIsRunning = false;
                if (busyBtn && typeof window.odBusy === 'function') window.odBusy(busyBtn, false);
            }
        }
        /* Cache of the latest check results so a language switch can re-render without new calls */
        let updLast = null;

        async function checkWayback(ms) { /* v9.79: ms = timeout i ms */
            /* CDX sends no CORS headers (tested Nov 2026): the browser cannot read the status directly.
               With the proxy field filled in, test through the proxy (which the Wayback search itself uses);
               otherwise a no-cors ping: fetch succeeds if the server is reachable, fails if down/blocked. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            var target = 'https://web.archive.org/cdx/search/cdx?url=example.com&output=json&limit=1';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(target), undefined, ms) };
            }
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var moment = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: timeout on the no-cors ping */
            try {
                await fetch(target, { mode: 'no-cors', signal: ctrl.signal });
                return { via: 'direct', status: 200 };
            } catch (e) {
                return { via: 'direct', status: 0 };
            } finally {
                clearTimeout(moment);
            }
        }

async function checkApiSmart(url, opts, ms) { /* v9.79: ms = timeout in ms (default via fetchStatus) */
            /* Generic API test: 1) via the proxy field if filled in, 2) direct (readable if the API sends CORS headers),
               3) no-cors ping if CORS blocks: fetch succeeds if the server is reachable (status cannot be read).
               Censys sends no CORS headers and POST+application/json triggers a preflight that fails;
               in no-cors application/json is not allowed, so the body is sent as text/plain. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(url), opts, ms) };
            }
            var direct = await fetchStatus(url, opts, ms);
            if (direct !== 0) return { via: 'direct', status: direct };
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var moment = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: the no-cors ping had NO timeout - crt.sh could hang for 40 sec. */
            try {
                var o = Object.assign({}, opts || {});
                o.mode = 'no-cors';
                o.signal = ctrl.signal;
                if (o.headers && o.headers['Content-Type'] === 'application/json') {
                    o.headers = Object.assign({}, o.headers, { 'Content-Type': 'text/plain' });
                }
                await fetch(url, o);
                return { via: 'nocors', status: 200 };
            } catch (e2) {
                return { via: 'nocors', status: 0 };
            } finally {
                clearTimeout(moment);
            }
        }

                /* v9.68: the 9 new API providers - health-check URL + row name (proper names, no i18n needed).
                   free = true: the endpoint is free and answers without a key. */
                const OD_V968_APIS = [
                    { k: 'gcse',    n: 'Google Custom Search API', u: 'https://www.googleapis.com/customsearch/v1?key=test&cx=test&q=test', fri: false },
                    { k: 'brave',   n: 'Brave Search API', u: 'https://api.search.brave.com/res/v1/web/search?q=test', fri: false },
                    { k: 'hunter',  n: 'Hunter.io API', u: 'https://api.hunter.io/v2/domain-search?domain=example.com&api_key=test', fri: false },
                    { k: 'hibp',    n: 'Have I Been Pwned API', u: 'https://haveibeenpwned.com/api/v3/breaches', fri: false },
                    { k: 'dh',      n: 'DeHashed API', u: 'https://api.dehashed.com/search?query=test', fri: false },
                    { k: 'urlscan', n: 'URLScan.io API', u: 'https://urlscan.io/api/v1/search/?q=domain:example.com', fri: true },
                    { k: 'gn',      n: 'GreyNoise Community API', u: 'https://api.greynoise.io/v3/community/8.8.8.8', fri: false },
                    { k: 'ipinfo',  n: 'ipinfo.io API', u: 'https://ipinfo.io/8.8.8.8/json', fri: true },
                    { k: 'ripe',    n: 'RIPEstat / RDAP Whois', u: 'https://stat.ripe.net/data/whois/data.json?resource=8.8.8.8', fri: true }
                ];
                /* v9.87: RIPEstat's whois endpoint is currently intermittently unstable (random
                   timeouts and 500 errors at RIPE itself). One failed call does not count as down:
                   status 0 (timeout/CORS) or 5xx gets one extra attempt before the row is marked red. */
                async function checkApiRetry(url, ms) {
                    var r1 = await checkApiSmart(url, null, ms);
                    if (r1.status !== 0 && r1.status < 500) return r1;
                    var r2 = await checkApiSmart(url, null, ms);
                    return (r2.status !== 0 && r2.status < 500) ? r2 : r1;
                }
                window.checkApiRetry = checkApiRetry;
                async function runAllChecks(isBoot) { /* v9.79: isBoot true at startup -> shorter API timeout */
            /* v9.58 fix: updProgress is now called BEFORE each step, so the overlay spinner
               shows the phase that is actually running. Before, "geolocation" was active during the whole
               API check (up to 20 sec. due to the crt.sh timeout), because the signal came afterwards. */
            /* Libraries via jsDelivr */
            const [chartVer, leafletVer] = await Promise.all([jsdelivrVersion('chart.js'), jsdelivrVersion('leaflet')]);
            updProgress(40); /* 1/4 done: libraries -> map tiles are now shown as active */

            /* Kortfliser */
            const [esri, osm] = await Promise.all([
                checkImage('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/3/4/3'),
                checkImage('https://tile.openstreetmap.org/3/4/3.png')
            ]);
            updProgress(60); /* 2/4 done: map tiles -> geolocation is now shown as active */

            /* Geolocation services */
            const [ipwho, dns] = await Promise.all([
                fetchStatus('https://ipwho.is/'),
                fetchStatus('https://dns.google/resolve?name=example.com&type=A')
            ]);
            updProgress(80); /* 3/4 done: geolocation -> API endpoints are now shown as active */

            /* API endpoints: 401/403 = active but requires a key; 0 = CORS blocking in the browser */
            /* v9.67: progress creep - the bar moves visibly through the whole API phase
               (crt.sh can hang for up to 40 sec. with the CORS ping), so it does not look like a stall */
            const apiStart = Date.now();
            const apiCreep = setInterval(function () {
                const secs = (Date.now() - apiStart) / 1000;
                updProgress(80 + Math.min(14, Math.floor(secs * 0.8)));
            }, 400);
            const apiMs = isBoot ? 5000 : 12000; /* v9.79: the startup check must not lag due to slow endpoints */
            let apiRes;
            try {
                apiRes = await Promise.all([
                    checkApiSmart('https://crt.sh/?q=example.com&output=json', null, apiMs),
                    checkWayback(apiMs),
                    checkApiSmart('https://api.platform.censys.io/v3/global/search/query', { method: 'POST', headers: { 'Authorization': 'Bearer hugin-test', 'Content-Type': 'application/json' }, body: '{"query":"host.names: example.com","page_size":1}' }),
                    checkApiSmart('https://api.shodan.io/shodan/host/search?key=test&query=hostname:example.com'),
                    OD_V968_APIS.map(function (a) { return a.k === 'ripe' ? checkApiRetry(a.u, apiMs) : checkApiSmart(a.u, null, apiMs); })
                ].reduce(function (flat, x) { return flat.concat(x); }, []));
            } finally {
                clearInterval(apiCreep);
            }
            const [crt, wb, censys, shodan] = [apiRes[0], apiRes[1], apiRes[2], apiRes[3]];
            const v968 = apiRes.slice(4);
            updProgress(95); /* 4/4 done: API endpoints - the bar is almost full while the result is built */

            /* v9.202: external AI services are pinged (no-cors, like Wayback) - status is set on the buttons in the AI tab */
            const aiSvcRes = await Promise.all(aiSvcAll().map(function (sv) { return aiSvcPing(sv.u, isBoot ? 5000 : 10000); }));
            updLast = { chartVer, leafletVer, esri, osm, ipwho, dns, crt, wb, censys, shodan, v968: v968, ai: aiSvcRes };
            return buildUpdRows(updLast);
        }

        /* Builds the rows from cached statuses – called again on language switch (updT follows the language) */
        function buildUpdRows(r) {
            const rows = [];
            updSummary = '';
            updBad = false;

            rows.push(updRow('', 'Chart.js (CDN)',
                r.chartVer ? updT('ok-latest') : updT('unknown'),
                r.chartVer ? updT('latest') + r.chartVer : updT('no-ver')));
            const leafletPinned = '1.9.4';
            if (r.leafletVer && r.leafletVer !== leafletPinned) {
                updSummary = updT('upd-avail') + 'Leaflet v' + leafletPinned + ' → v' + r.leafletVer;
                rows.push(updRow('', 'Leaflet', updT('leaflet-upd'), updT('file-uses') + leafletPinned + ' · ' + updT('latest') + r.leafletVer + ' ' + updT('cosmetic')));
            } else {
                rows.push(updRow('', 'Leaflet', r.leafletVer ? updT('ok-updated') : updT('unknown'), 'v' + leafletPinned + (r.leafletVer ? ' · ' + updT('latest') + r.leafletVer : '')));
            }

            rows.push(updRow('', updT('esri-name'), r.esri ? updT('ok-tiles') : updT('no-reply'), updT('used-by-both')));
            rows.push(updRow('', updT('osm-name'), r.osm ? updT('ok-tiles') : updT('blocked-down'), updT('fallback-only')));

            rows.push(updRow('', updT('ipwho-name'), r.ipwho === 200 ? 'OK' : (r.ipwho === 0 ? updT('cors') : 'HTTP' + r.ipwho), updT('domain-ip'), r.ipwho === 0 ? 'https://ipwho.is/' : null));
            rows.push(updRow('', updT('dns-name'), r.dns === 200 ? 'OK' : (r.dns === 0 ? updT('cors') : 'HTTP' + r.dns), updT('dns-detail'), r.dns === 0 ? 'https://dns.google/resolve?name=example.com&type=A' : null));

            var crOk = r.crt.status === 200;
            var crTxt, crSub;
            if (r.crt.via === 'proxy') {
                crTxt = crOk ? 'OK' : 'HTTP' + r.crt.status;
                crSub = crOk ? updT('free-nokey') : updT('crt-unstable');
            } else if (r.crt.via === 'nocors') {
                crTxt = r.crt.status === 200 ? updT('api-reach') : updT('cors');
                crSub = updT('crt-unstable');
            } else {
                crTxt = crOk ? 'OK' : (r.crt.status === 0 ? updT('cors') : ' HTTP' + r.crt.status);
                crSub = crOk ? updT('free-nokey') : (r.crt.status === 0 ? updT('timeout') : updT('crt-unstable'));
            }
            rows.push(updRow('', updT('crt-name'), crTxt, crSub, null));
            var wbTxt, wbSub;
            if (r.wb.via === 'proxy') {
                wbTxt = r.wb.status === 200 ? updT('wb-ok-proxy') : (r.wb.status === 503 ? updT('wb-down') : (r.wb.status === 0 ? updT('cors') : 'HTTP' + r.wb.status));
            } else {
                wbTxt = r.wb.status === 200 ? updT('wb-reach') : (r.wb.status === 503 ? updT('wb-down') : updT('cors'));
            }
            wbSub = r.wb.status === 200 ? updT('wb-proxy') : (r.wb.status === 503 ? '' : updT('wb-proxy'));
            rows.push(updRow('', updT('wb-name'), wbTxt, wbSub, null));
            var cnOk = r.censys.status === 401 || r.censys.status === 403 || r.censys.status === 200;
            var cnTxt, cnSub = r.censys.status === 401 ? updT('pat') : '';
            if (r.censys.via === 'proxy') { cnTxt = cnOk ? updT('ok-active') : (r.censys.status === 0 ? updT('cors') : 'HTTP' + r.censys.status); }
            else if (r.censys.via === 'nocors') { cnTxt = r.censys.status === 200 ? updT('api-reach') : updT('cors'); cnSub = r.censys.status === 200 ? updT('pat') : ''; }
            else { cnTxt = cnOk ? updT('ok-active') : 'HTTP' + r.censys.status; }
            rows.push(updRow('', updT('censys-name'), cnTxt, cnSub, null));
            var shOk = r.shodan.status === 401 || r.shodan.status === 403 || r.shodan.status === 200;
            var shTxt, shSub = r.shodan.status === 401 ? updT('apikey') : '';
            if (r.shodan.via === 'proxy') { shTxt = shOk ? updT('ok-active') : (r.shodan.status === 0 ? updT('cors') : 'HTTP' + r.shodan.status); }
            else if (r.shodan.via === 'nocors') { shTxt = r.shodan.status === 200 ? updT('api-reach') : updT('cors'); shSub = r.shodan.status === 200 ? updT('apikey') : ''; }
            else { shTxt = shOk ? updT('ok-active') : 'HTTP' + r.shodan.status; }
            rows.push(updRow('', updT('shodan-name'), shTxt, shSub, null));
            /* v9.68: the 9 new API providers - same generic status logic:
               200 = OK, 401/403/400/422 = reached but requires a key, 0 = CORS blocking */
            /* v9.69: optional API providers: 2xx-4xx = endpoint answers (404 is a NORMAL response
               from e.g. GreyNoise for unseen IPs); only 5xx/network errors are a problem - and only
               a YELLOW warning, not a red banner (they are optional offerings, not required infrastructure) */
            if (r.v968) {
                const v968warn = [];
                r.v968.forEach(function (a, ix) {
                    const meta = OD_V968_APIS[ix];
                    if (!meta || !a) return;
                    const st = a.status;
                    const naaet = st >= 200 && st < 500;
                    const txt = st === 200 ? 'OK' : (naaet ? updT('ok-active') : (st === 0 ? updT('cors') : 'HTTP' + st));
                    const sub = st === 200 ? (meta.fri ? updT('free-nokey') : '') : ((st === 401 || st === 403) ? updT('apikey') : '');
                    rows.push(updRow('', meta.n, txt, sub, null));
                    if (!naaet && st !== 0) v968warn.push(meta.n);
                });
                if (v968warn.length && !updSummary) updSummary = updT('v968-warn') + ' ' + v968warn.join(', ');
            }
            /* v9.202: external AI services - row per group + dots on the buttons */
            if (r.ai && r.ai.length) {
                window.odAiDots(r.ai);
                var aiSvcs = aiSvcAll();
                ['ai', 'df'].forEach(function (g) {
                    var idxs = [];
                    aiSvcs.forEach(function (sv, ix) { if (sv.g === g) idxs.push(ix); });
                    var live = 0, down = [];
                    idxs.forEach(function (ix) {
                        if (r.ai[ix] && r.ai[ix].ok) live++;
                        else if (r.ai[ix]) down.push(aiSvcs[ix].n);
                    });
                    var txt = updT('upd-ai-live').replace('%d', String(live)).replace('%n', String(idxs.length));
                    if (down.length) txt += ' – ' + updT('upd-ai-down') + down.join(', ');
                    rows.push(updRow(g === 'ai' ? '' : '', updT(g === 'ai' ? 'upd-ai-det-name' : 'upd-ai-df-name'), txt, updT('upd-ai-sub')));
                });
            }

            /* verdict: real errors = tiles down or services with HTTP errors (CORS blocking does not count) */
            if (!r.esri) updBad = true;
            if (r.ipwho !== 200 && r.ipwho !== 0) updBad = true;
            if (r.dns !== 200 && r.dns !== 0) updBad = true;
            /* v8.99: crt.sh is free and known to be unstable (502/timeout under load) - it gives a warning in the row but does not make the banner red */
            if (r.wb.via === 'proxy' && r.wb.status !== 200 && r.wb.status !== 0) updBad = true;
            if (r.censys.via !== 'nocors' && r.censys.status !== 401 && r.censys.status !== 403 && r.censys.status !== 200 && r.censys.status !== 0) updBad = true;
            if (r.shodan.via !== 'nocors' && r.shodan.status !== 401 && r.shodan.status !== 403 && r.shodan.status !== 200 && r.shodan.status !== 0) updBad = true;

            /* v9.300: i18n self-check - shown as an ordinary health row */
            var i18nRes = odI18nCheck();
            rows.push(updRow('', updT('i18n-name'), i18nRes.ok ? updT('i18n-ok') : updT('i18n-bad'),
                updT('i18n-detail').replace('{n}', i18nRes.dicts).replace('{k}', i18nRes.keys)));

            return rows;
        }

        /* Banner reused by both the check and the language switch */
        function updVerdictHtml() {
            const verdictOk = !updSummary && !updBad;
            const verdictColor = verdictOk
                ? 'rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.4);color:#22c55e;'
                : (updSummary ? 'rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.5);color:#f59e0b;' : 'rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.5);color:#ef4444;');
            const verdictText = updSummary || (updBad ? updT('issues') : updT('all-upd'));
            return '<div style="margin-bottom:10px;padding:10px 12px;border-radius:8px;background:' + verdictColor +
                '"><span style="font-size:16px;">' + (verdictOk? '': '') + '</span> ' + esc(verdictText) + '</div>';
        }

        /* Render cached results in the current language (used on language switch – no new calls) */
        function rerenderUpdResults() {
            if (!updLast) return;
            const box = document.getElementById('upd-results');
            if (!box || (box.innerHTML || '').indexOf('api-item') === -1) return;
            if (typeof odLogoVerRender === 'function') odLogoVerRender(); /* v9.77: status line in the new language */
            box.innerHTML = updVerdictHtml() + buildUpdRows(updLast).join('');
        }
        window.rerenderUpdResults = rerenderUpdResults;

        /* v9.00: green updated icon in the header – runs with the background check */
        /* v9.27: time always in colon format - a Danish locale shows dots (21.27.16) that look like a version number */
        function odClock() {
            const d = new Date();
            const p = function (n) { return ('0' + n).slice(-2); };
            return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
        }
        let updBadgeState = null;
        let updBadgeTime = '';
        /* v9.50d: logo colouring, version chip and tick have been removed from the search page -
           update status is shown only in the boot overlay and the Updates tab. The function is kept as a no-op. */
        function updBadgeRender() {
            const pill = document.getElementById('od-upd-pill');
            if (pill) pill.style.display = 'none';
        }
        function updBadgeSet(state) {
            updBadgeState = state;
            if (state === 'ok') updBadgeTime = odClock();
            updBadgeRender();
        }
        window.updBadgeRender = updBadgeRender;

                window.runUpdateCheck = runUpdateCheck;

        function gtStatus(msg){ const s = document.getElementById('gt-status'); if (s) s.textContent = msg; }
        function gtD(k, fb){ try { const lg = document.getElementById('languageSelect'); const dict = (typeof translations !== 'undefined' && translations[(lg && lg.value) || 'en']) || (typeof translations !== 'undefined' && translations['en']) || {}; return dict[k] || fb; } catch (e) { return fb; } }

        function gtEnsureOfflineMap(el) {
            if (gtOfflineMap && gtOfflineMap.isConnected && el.contains(gtOfflineMap)) return gtOfflineMap;
            el.textContent = ''; el.style.display = 'block';
            const wrap = document.createElement('div');
            wrap.className = 'gt-offline-map';
            const note = document.createElement('div');
            note.className = 'gt-offline-note';
            note.textContent = gtD('gt-offline-map-note', 'Offline view: IPs are shown as points on a simplified lat/lon grid because map tiles could not be fetched.');
            wrap.appendChild(note);
            el.appendChild(wrap);
            gtOfflineMap = wrap;
            gtStatus(gtD('gt-offline-status', 'Offline: the map cannot be shown without internet.'));
            return wrap;
        }

        function gtMakeBaseLayer(mode) {
            /* v9.390: tile.openstreetmap.org often blocks local file:// pages ("Access blocked").
               The OSM France server is OSM-based, requires no key and allows browser tiles. */
            if (mode === 'osm') return L.tileLayer('https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors, tiles &copy; OSM France',
                subdomains: 'abc', maxZoom: 19
            });
            return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles &copy; Esri', maxZoom: 18
            });
        }

        async function gtEnsureMap() {
            const el = document.getElementById('gt-map');
            try { await loadLeaflet(); }
            catch (lfErr) {
                return gtEnsureOfflineMap(el);
            }
            if (gtOfflineMap) { gtOfflineMap.remove(); gtOfflineMap = null; }
            if (!gtMap) {
                /* v9.346: if the container was previously initialised by Leaflet, the old marker is cleared before reuse */
                if (el._leaflet_id) { try { delete el._leaflet_id; } catch (e) {} }
                el.textContent = ''; el.style.display = 'block';
                gtMap = L.map(el).setView([20, 0], 2);
                gtMap.on('click', function (ev) { if (typeof gtMapClick === 'function') gtMapClick(ev); });
                /* v9.389: Esri is still the default, but OSM can be selected directly with the button below */
                gtTileLayer = gtMakeBaseLayer(gtBaseLayer).addTo(gtMap);
                gtSyncBaseButtons();
                let tileErrors = 0, switched = false;
                gtMap.on('tileerror', () => {
                    tileErrors++;
                    if (tileErrors >= 3 && !switched) {
                        switched = true;
                        const next = gtBaseLayer === 'esri' ? 'osm' : 'esri';
                        gtBaseLayer = next;
                        gtMap.removeLayer(gtTileLayer);
                        gtTileLayer = gtMakeBaseLayer(next).addTo(gtMap);
                        gtSyncBaseButtons();
                        gtStatus(next === 'osm'
                            ? gtD('gt-tiles-fallback', 'Esri tiles failed – automatically switched to the OpenStreetMap layer.')
                            : gtD('gt-osm-fallback', 'OpenStreetMap tiles failed – automatically switched back to the Esri map.'));
                    }
                });
            }
            setTimeout(() => gtMap && gtMap.invalidateSize(), 150);
            return gtMap;
        }

        function gtAddMarker(data, label) {
            const lat = Number(data.latitude), lon = Number(data.longitude);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
            if (gtMap) {
                const m = L.marker([lat, lon]).addTo(gtMap)
                    .bindPopup('<b>' + esc(label) + '</b><br>' + esc([data.city, data.country].filter(Boolean).join(', ')));
                gtMarkers.push(m);
                if (gtMarkers.length > 1) gtMap.fitBounds(gtMarkers.map(x => x.getLatLng()), { padding: [25, 25] });
                else gtMap.setView([lat, lon], 5);
                return;
            }
            if (!gtOfflineMap) return;
            const pin = document.createElement('div');
            pin.className = 'gt-offline-pin';
            pin.style.left = ((lon + 180) / 360 * 100).toFixed(3) + '%';
            pin.style.top = ((90 - lat) / 180 * 100).toFixed(3) + '%';
            const dot = document.createElement('span'); dot.className = 'gt-offline-dot';
            const lab = document.createElement('span'); lab.className = 'gt-offline-label';
            lab.textContent = String(label || data.ip || '—') + ' · ' + lat.toFixed(2) + ', ' + lon.toFixed(2);
            pin.appendChild(dot); pin.appendChild(lab);
            pin.title = [label, data.city, data.country, lat.toFixed(4) + ', ' + lon.toFixed(4)].filter(Boolean).join(' · ');
            gtOfflineMap.appendChild(pin);
        }

        window.gtOpenPoint = async function (lat, lon, label, zoom) {
            lat = Number(lat); lon = Number(lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
            await gtEnsureMap();
            gtAddMarker({ latitude: lat, longitude: lon }, label || 'geo: link');
            if (gtMap && zoom) { try { gtMap.setView([lat, lon], Number(zoom)); } catch (e) {} }
            return true;
        };

        async function gtResolve(input) {
            let ip = input;
            if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(input) && !input.includes(':')) {
                const dns = await odFetch('https://dns.google/resolve?name=' + encodeURIComponent(input) + '&type=A');
                if (!dns.ok) throw new Error('Domain resolution failed');
                const d = await dns.json();
                ip = (d.Answer || []).find(a => a.type === 1)?.data;
                if (!ip) throw new Error('No public IPv4 address found for this domain');
            }
            const response = { ok: true };
            const data = await geoLookupIp(ip);
            return data;
        }

