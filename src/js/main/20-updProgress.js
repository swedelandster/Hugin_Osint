        function updProgress(pct) {
            const bar = document.getElementById('upd-progress');
            const wrap = document.getElementById('upd-progress-wrap');
            const txt = document.getElementById('upd-progress-txt');
            if (bar) bar.style.width = pct + '%';
            if (wrap) wrap.style.display = pct >= 100 ? 'none' : 'block';
            if (txt) {
                if (pct >= 100) { txt.style.display = 'none'; txt.textContent = ''; }
                else { txt.style.display = 'block'; txt.textContent = updT('prog-step') + ' ' + pct + '%'; }
            }
            /* v9.472: HUD-kernen, footer og ur opdateres uafhaengigt af fase */
            const clamped = Math.max(0, Math.min(100, pct));
            const hud = document.getElementById('od-bootscreen');
            if (hud) {
                const fg = hud.querySelector('.od-bs-ring-fg');
                if (fg) { const C = parseFloat(fg.getAttribute('stroke-dasharray')) || 552.92; fg.style.strokeDashoffset = String(C - C * clamped / 100); }
                const rp = hud.querySelector('.od-bs-ring-pct');
                if (rp) rp.innerHTML = clamped + '<small>%</small>';
                try { if (window.odRingApply) window.odRingApply(clamped); } catch (e) {}
                const fill = hud.querySelector('.obc-fill');
                if (fill) fill.style.width = clamped + '%';
                const pctEl = hud.querySelector('.obc-pct');
                if (pctEl) pctEl.textContent = clamped + '%';
                const clock = hud.querySelector('.obc-clock');
                if (clock) { const d = new Date(); clock.textContent = 'SYS ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0'); }
            }
            /* v9.50: boot-overlay opdateres - den gamle topbar-bootlog er fjernet fra soegesiden */
            if (pct < 100) odBootCardUpdate(pct);
            /* v9.07: logo-pillen viser logo+maskiner-status og fase live */
            const pill = document.getElementById('od-upd-pill');
            const ptxt = document.getElementById('od-upd-pill-txt');
            if (pill) {
                if (pct >= 100) {
                    pill.style.opacity = '0';
                    setTimeout(function () { pill.style.display = 'none'; }, 500);
                } else {
                    pill.style.display = 'flex';
                    pill.style.opacity = '1';
                    if (ptxt) {
                        const ph = pct >= 80 ? 'phase-api' : pct >= 60 ? 'phase-geo' : pct >= 40 ? 'phase-map' : 'phase-libs';
                        ptxt.textContent = updT('logo-upd') + ' ' + updT(ph) + ' · ' + pct + '%';
                    }
                }
            }
        }
        /* v9.50: boot faerdig - dom vises kun i overlay-boksen; topbar-bootlog er fjernet */
        /* v9.69: liste over tjenester med reelle fejl - vises i boot-overlayet under dommen,
           sá dommen aldrig star alene med en reference til tekst der ikke findes der */
        function updProblemList() {
            const out = [];
            if (!updLast) return out;
            if (!updLast.esri) out.push('Esri-fliser');
            if (updLast.ipwho !== 200 && updLast.ipwho !== 0) out.push('ipwho.is');
            if (updLast.dns !== 200 && updLast.dns !== 0) out.push('dns.google');
            if (updLast.wb && updLast.wb.via === 'proxy' && updLast.wb.status !== 200 && updLast.wb.status !== 0) out.push('Wayback Machine');
            if (updLast.censys && updLast.censys.via !== 'nocors' && [401, 403, 200, 0].indexOf(updLast.censys.status) === -1) out.push('Censys');
            if (updLast.shodan && updLast.shodan.via !== 'nocors' && [401, 403, 200, 0].indexOf(updLast.shodan.status) === -1) out.push('Shodan');
            (updLast.v968 || []).forEach(function (a, ix) {
                const meta = OD_V968_APIS[ix];
                if (!meta || !a) return;
                const st = a.status;
                if (!(st >= 200 && st < 500) && st !== 0) out.push(meta.n);
            });
            return out;
        }
        window.updProblemList = updProblemList;
        function odBootFinish(okState) {
            let cls = 'obc-ok', msg = '' + updT('all-upd') + ' · ' + odClock();
            if (updSummary) { cls = 'obc-warn'; msg = '' + updSummary; }
            else if (!okState) { cls = 'obc-bad'; msg = '' + updT('issues'); }
            let extra = '';
            if (cls !== 'obc-ok') {
                const probs = updProblemList();
                if (probs.length) extra = probs.map(function (n) { return '<div>• ' + esc(n) + '</div>'; }).join('');
            }
            try {
                var _scr = document.getElementById('od-bootscreen');
                if (_scr) _scr.classList.remove('od-loading');
                if (window.odRingApply) window.odRingApply(cls === 'obc-bad' ? 0 : 100, true);
                if (window.odRingLock) window.odRingLock(true);
            } catch (e) {}
            odBootCardFinish(okState, cls, msg, extra);
            /* v9.77: opdater statuslinjen under logoet */
            odVerCls = (cls === 'obc-warn') ? 'warn' : ((cls === 'obc-bad') ? 'bad' : 'ok');
            odLogoVerRender();
        }
        /* v9.77: versions- og opdateringsstatus under logoet - altid synlig, genbruger opdateringstjekkets domme */
        var odVerCls = null; /* null = boot/optjek i gang, ellers 'ok' | 'warn' | 'bad' */
        function odVerMsg() {
            if (odVerCls === 'warn') return (typeof updSummary !== 'undefined' && updSummary) ? updSummary : updT('issues');
            if (odVerCls === 'bad') return updT('issues');
            return updT('all-upd') + ' · ' + (typeof odClock === 'function' ? odClock() : '');
        }
        var odLogoTagline = false, odLogoTagTimer = null;
        function odLogoVerRender() {
            var wrap = document.getElementById('od-logo-ver');
            var txt = document.getElementById('od-logo-ver-txt');
            if (!wrap || !txt) return;
            var ver = (typeof OPENDORK_VERSION !== 'undefined') ? ('v' + OPENDORK_VERSION) : '';
            if (odVerCls) {
                /* v9.355: versions- og opdateringstidspunkt vises i 10 sek. efter tjekket, derefter "OSINT Engine" */
                if (!odLogoTagline && !odLogoTagTimer) {
                    odLogoTagTimer = setTimeout(function () { odLogoTagline = true; odLogoVerRender(); }, 10000);
                }
                wrap.title = odVerMsg();
                if (odLogoTagline) {
                    txt.textContent = 'OSINT Engine - Made in Denmark';
                    wrap.className = 'od-logo-ver od-ver-' + odVerCls + ' od-ver-tag';
                } else {
                    txt.textContent = ver + ' · ' + odVerMsg();
                    wrap.className = 'od-logo-ver od-ver-' + odVerCls;
                }
            } else if (typeof updIsRunning !== 'undefined' && updIsRunning) {
                txt.textContent = ver + ' · ' + updT('ver-updating');
                wrap.className = 'od-logo-ver od-ver-busy';
                wrap.title = updT('ver-updating');
            } else {
                /* v9.354: intet automatisk tjek ved boot -> vis kun version, ikke en evig "Opdaterer..." */
                txt.textContent = ver;
                wrap.className = 'od-logo-ver od-ver-idle';
                wrap.title = updT('upd-title');
            }
        }
        window.odLogoVerRender = odLogoVerRender;

        async function kørOpdateringstjek(fromButton) {
            const box = document.getElementById('upd-results');
            const verEl = document.getElementById('upd-version');
            if (verEl) verEl.textContent = 'Hugin v' + OPENDORK_VERSION;
            if (updIsRunning) {
                /* Giv synlig feedback i stedet for at ignorere klikket stille */
                const msgEl = document.getElementById('upd-running-msg');
                if (fromButton && box) {
                    box.insertAdjacentHTML('afterbegin',
                        '<p id="upd-running-msg" style="color:var(--text-muted);">' + esc(updT('already-running')) + '</p>');
                    setTimeout(() => { const m = document.getElementById('upd-running-msg'); if (m && m.remove) m.remove(); }, 2500);
                }
                return;
            }
            updIsRunning = true;
            odBootOverlayOn = !fromButton;
            try { if (window.odRingLock) window.odRingLock(false); } catch (e) {}
            if (typeof updBadgeSet === 'function') updBadgeSet('run');
            const currentLang = document.getElementById('languageSelect').value;
            const dict = translations[currentLang] || translations['en'];
            const startMsg = (dict['upd-checking'] || 'Tjekker…') + ' ' + odClock();
            box.innerHTML = '<p style="color:var(--text-muted);">' + esc(startMsg) + '</p>';
            updProgress(0);
            try {
                updSummary = '';
                updBad = false;
                const rows = await kørAlleTjek(!fromButton); /* v9.79: boot = kortere timeout i API-fasen */
                box.innerHTML = updVerdictHtml() + rows.join('');
                if (typeof updBadgeSet === 'function') updBadgeSet(!updSummary && !updBad ? 'ok' : (updSummary ? 'warn' : 'bad'));
            } catch (e) {
                box.innerHTML = '<p style="color:#ef4444;">' + esc(updT('err-check') + e.message + updT('retry')) + '</p>';
                if (typeof updBadgeSet === 'function') updBadgeSet('bad');
            }
            updProgress(100);
            odBootFinish(!updSummary && !updBad);
            updIsRunning = false;
        }

        /* Cache af seneste tjek-resultater, så sprogskift kan gengive uden nye kald */
        let updLast = null;

        async function checkWayback(ms) { /* v9.79: ms = timeout i ms */
            /* CDX sender ingen CORS-headers (testet nov. 2026): browseren kan ikke aflæse status direkte.
               Med proxyfelt udfyldt testes gennem proxyn (som Wayback-søgningen selv bruger);
               ellers no-cors-ping: fetch lykkes hvis serveren er opnåelig, fejler hvis nede/blokeret. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            var target = 'https://web.archive.org/cdx/search/cdx?url=example.com&output=json&limit=1';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(target), undefined, ms) };
            }
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var tid = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: timeout paa no-cors-pingen */
            try {
                await fetch(target, { mode: 'no-cors', signal: ctrl.signal });
                return { via: 'direct', status: 200 };
            } catch (e) {
                return { via: 'direct', status: 0 };
            } finally {
                clearTimeout(tid);
            }
        }

async function checkApiSmart(url, opts, ms) { /* v9.79: ms = timeout i ms (standard via fetchStatus) */
            /* Generisk API-test: 1) via proxyfelt hvis udfyldt, 2) direkte (laesbar hvis API-et sender CORS-headers),
               3) no-cors-ping hvis CORS blokerer: fetch lykkes hvis serveren er opnaaelig (status kan ikke aflaes).
               Censys sender ingen CORS-headers og POST+application/json udløser preflight, som fejler;
               i no-cors er application/json ikke tilladt, saa body sendes som text/plain. */
            var pu = document.getElementById('api-proxy-url');
            var proxyUrl = pu ? pu.value.trim() : '';
            if (proxyUrl) {
                return { via: 'proxy', status: await fetchStatus(proxyUrl + encodeURIComponent(url), opts, ms) };
            }
            var direct = await fetchStatus(url, opts, ms);
            if (direct !== 0) return { via: 'direct', status: direct };
            var tms = ms || 12000;
            var ctrl = new AbortController();
            var tid = setTimeout(function () { ctrl.abort(); }, tms); /* v9.79: no-cors-pingen havde INGEN timeout - crt.sh kunne haelnge i 40 sek. */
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
                clearTimeout(tid);
            }
        }

                /* v9.68: de 9 nye API-udbydere - sundhedstjek-URL + raekkenavn (egennavne, ingen i18n noedvendig).
                   fri = sand: endpoint er gratis og svarer uden noegle. */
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
                /* v9.87: RIPEstats whois-endpoint er pt. intermitterende ustabil (tilfaeldige
                   timeouts og 500-fejl hos RIPE selv). Eet fejlslaet kald taelles ikke som nede:
                   status 0 (timeout/CORS) eller 5xx giver eet ekstra forsog, foer raekken markeres rød. */
                async function checkApiRetry(url, ms) {
                    var r1 = await checkApiSmart(url, null, ms);
                    if (r1.status !== 0 && r1.status < 500) return r1;
                    var r2 = await checkApiSmart(url, null, ms);
                    return (r2.status !== 0 && r2.status < 500) ? r2 : r1;
                }
                window.checkApiRetry = checkApiRetry;
                async function kørAlleTjek(isBoot) { /* v9.79: isBoot sand ved opstart -> kortere API-timeout */
            /* v9.58-fix: updProgress kaldes nu FOER hvert trin, saa overlayets spinner
               staar paa den fase der reelt koerer. Foer stod "geolokation" aktiv i hele
               API-tjekket (op til 20 sek. pga. crt.sh-timeout), fordi signalet kom bagefter. */
            /* Biblioteker via jsDelivr */
            const [chartVer, leafletVer] = await Promise.all([jsdelivrVersion('chart.js'), jsdelivrVersion('leaflet')]);
            updProgress(40); /* 1/4 færdig: biblioteker -> kortfliser vises nu som aktiv */

            /* Kortfliser */
            const [esri, osm] = await Promise.all([
                checkImage('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/3/4/3'),
                checkImage('https://tile.openstreetmap.org/3/4/3.png')
            ]);
            updProgress(60); /* 2/4 færdig: kortfliser -> geolokation vises nu som aktiv */

            /* Geolokationstjenester */
            const [ipwho, dns] = await Promise.all([
                fetchStatus('https://ipwho.is/'),
                fetchStatus('https://dns.google/resolve?name=example.com&type=A')
            ]);
            updProgress(80); /* 3/4 færdig: geolokation -> API-endpoints vises nu som aktiv */

            /* API-endpoints: 401/403 = aktiv men kræver nøgle; 0 = CORS-blokering i browseren */
            /* v9.67: fremdrifts-kryb - bjaelken bevaeger sig synligt gennem hele API-fasen
               (crt.sh kan haelnge i op til 40 sek. med CORS-ping), saa den ikke ligner et stall */
            const apiStart = Date.now();
            const apiCreep = setInterval(function () {
                const sek = (Date.now() - apiStart) / 1000;
                updProgress(80 + Math.min(14, Math.floor(sek * 0.8)));
            }, 400);
            const apiMs = isBoot ? 5000 : 12000; /* v9.79: opstartstjek maa ikke lagge pga. langsomme endpoints */
            let apiRes;
            try {
                apiRes = await Promise.all([
                    checkApiSmart('https://crt.sh/?q=example.com&output=json', null, apiMs),
                    checkWayback(apiMs),
                    checkApiSmart('https://api.platform.censys.io/v3/global/search/query', { method: 'POST', headers: { 'Authorization': 'Bearer opendork-test', 'Content-Type': 'application/json' }, body: '{"query":"host.names: example.com","page_size":1}' }),
                    checkApiSmart('https://api.shodan.io/shodan/host/search?key=test&query=hostname:example.com'),
                    OD_V968_APIS.map(function (a) { return a.k === 'ripe' ? checkApiRetry(a.u, apiMs) : checkApiSmart(a.u, null, apiMs); })
                ].reduce(function (flat, x) { return flat.concat(x); }, []));
            } finally {
                clearInterval(apiCreep);
            }
            const [crt, wb, censys, shodan] = [apiRes[0], apiRes[1], apiRes[2], apiRes[3]];
            const v968 = apiRes.slice(4);
            updProgress(95); /* 4/4 færdig: API-endpoints - bjaelken naesten fuld mens resultatet bygges */

            /* v9.202: eksterne AI-tjenester pinges (no-cors, som Wayback) - status saettes paa knapperne i AI-fanen */
            const aiSvcRes = await Promise.all(aiSvcAll().map(function (sv) { return aiSvcPing(sv.u, isBoot ? 5000 : 10000); }));
            updLast = { chartVer, leafletVer, esri, osm, ipwho, dns, crt, wb, censys, shodan, v968: v968, ai: aiSvcRes };
            return buildUpdRows(updLast);
        }

        /* Bygger rækkerne ud fra cachede statusser – kaldes igen ved sprogskift (updT følger sproget) */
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
            /* v9.68: de 9 nye API-udbydere - ens generisk statuslogik:
               200 = OK, 401/403/400/422 = naaet men kraever noegle, 0 = CORS-blokering */
            /* v9.69: valgfri API-udbydere: 2xx-4xx = endpoint svarer (404 er NORMAL respons
               fra fx GreyNoise for usete IP'er); kun 5xx/netvaerksfejl er et problem - og kun
               en GUL advarsel, ikke roedt banner (de er valgfrie tilbud, ikke kraevet infrastruktur) */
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
            /* v9.202: eksterne AI-tjenester - raekke pr. gruppe + prikker paa knapperne */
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

            /* /-vurdering: reelle fejl = fliser nede eller tjenester med HTTP-fejl (CORS-blokering tæller ikke) */
            if (!r.esri) updBad = true;
            if (r.ipwho !== 200 && r.ipwho !== 0) updBad = true;
            if (r.dns !== 200 && r.dns !== 0) updBad = true;
            /* v8.99: crt.sh er gratis og kendt ustabil (502/timeout under load) - giver advarsel i raekken, men goer ikke banneret roedt */
            if (r.wb.via === 'proxy' && r.wb.status !== 200 && r.wb.status !== 0) updBad = true;
            if (r.censys.via !== 'nocors' && r.censys.status !== 401 && r.censys.status !== 403 && r.censys.status !== 200 && r.censys.status !== 0) updBad = true;
            if (r.shodan.via !== 'nocors' && r.shodan.status !== 401 && r.shodan.status !== 403 && r.shodan.status !== 200 && r.shodan.status !== 0) updBad = true;

            /* v9.300: i18n-selvtjek - vises som almindelig sundhedsraekke */
            var i18nRes = odI18nCheck();
            rows.push(updRow('', updT('i18n-name'), i18nRes.ok ? updT('i18n-ok') : updT('i18n-bad'),
                updT('i18n-detail').replace('{n}', i18nRes.dicts).replace('{k}', i18nRes.keys)));

            return rows;
        }

        /* Banner (/) som genbruges ved både tjek og sprogskift */
