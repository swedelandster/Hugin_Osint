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
        function updVerdictHtml() {
            const verdictOk = !updSummary && !updBad;
            const verdictColor = verdictOk
                ? 'rgba(34,197,94,.12);border:1px solid rgba(34,197,94,.4);color:#22c55e;'
                : (updSummary ? 'rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.5);color:#f59e0b;' : 'rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.5);color:#ef4444;');
            const verdictText = updSummary || (updBad ? updT('issues') : updT('all-upd'));
            return '<div style="margin-bottom:10px;padding:10px 12px;border-radius:8px;background:' + verdictColor +
                '"><span style="font-size:16px;">' + (verdictOk? '': '') + '</span> ' + esc(verdictText) + '</div>';
        }

        /* Gengiv cachede resultater på det aktuelle sprog (bruges ved sprogskift – ingen nye kald) */
        function rerenderUpdResults() {
            if (!updLast) return;
            const box = document.getElementById('upd-results');
            if (!box || (box.innerHTML || '').indexOf('api-item') === -1) return;
            if (typeof odLogoVerRender === 'function') odLogoVerRender(); /* v9.77: statuslinje paaa nyt sprog */
            box.innerHTML = updVerdictHtml() + buildUpdRows(updLast).join('');
        }
        window.rerenderUpdResults = rerenderUpdResults;

        /* v9.00: groent opdateret-symbol i headeren – koerer med baggrundstjekket */
        /* v9.27: klokkeslaet altid i kolon-format - dansk locale viser prikker (21.27.16), der ligner et versionsnummer */
        function odClock() {
            const d = new Date();
            const p = function (n) { return ('0' + n).slice(-2); };
            return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
        }
        let updBadgeState = null;
        let updBadgeTime = '';
        /* v9.50d: logo-farvning, versionschip og flueben er fjernet fra soegesiden -
           opdateringsstatus vises kun i boot-overlayet og Opdateringer-fanen. Funktionen beholdes som no-op. */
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

                window.kørOpdateringstjek = kørOpdateringstjek;

        function gtStatus(msg){ const s = document.getElementById('gt-status'); if (s) s.textContent = msg; }
        function gtD(k, fb){ try { const lg = document.getElementById('languageSelect'); const dict = (typeof translations !== 'undefined' && translations[(lg && lg.value) || 'da']) || (typeof translations !== 'undefined' && translations['en']) || {}; return dict[k] || fb; } catch (e) { return fb; } }

        function gtEnsureOfflineMap(el) {
            if (gtOfflineMap && gtOfflineMap.isConnected && el.contains(gtOfflineMap)) return gtOfflineMap;
            el.textContent = ''; el.style.display = 'block';
            const wrap = document.createElement('div');
            wrap.className = 'gt-offline-map';
            const note = document.createElement('div');
            note.className = 'gt-offline-note';
            note.textContent = gtD('gt-offline-map-note', 'Offline-visning: IP’er vises som punkter på et forenklet bredde/længde-gitter, fordi kortfliser ikke kunne hentes.');
            wrap.appendChild(note);
            el.appendChild(wrap);
            gtOfflineMap = wrap;
            gtStatus(gtD('gt-offline-status', 'Offline: kort kan ikke vises uden internet.'));
            return wrap;
        }

        function gtMakeBaseLayer(mode) {
            /* v9.390: tile.openstreetmap.org blokerer ofte lokale file://-sider ("Access blocked").
               OSM France-serveren er OSM-baseret, kræver ingen nøgle og tillader browserfliser. */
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
                /* v9.346: hvis containeren tidligere er initialiseret af Leaflet, ryddes den gamle markoer foer genbrug */
                if (el._leaflet_id) { try { delete el._leaflet_id; } catch (e) {} }
                el.textContent = ''; el.style.display = 'block';
                gtMap = L.map(el).setView([20, 0], 2);
                gtMap.on('click', function (ev) { if (typeof gtMapClick === 'function') gtMapClick(ev); });
                /* v9.389: Esri er stadig standard, men OSM kan vælges direkte knappen herunder */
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
                            ? gtD('gt-tiles-fallback', 'Esri-fliser fejlede – skiftede automatisk til OpenStreetMap-kort.')
                            : gtD('gt-osm-fallback', 'OpenStreetMap-fliser fejlede – skiftede automatisk tilbage til Esri-kort.'));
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

        function gtFormat(d) {
            return [
                'IP: ' + (d.ip || '—'), 'Type: ' + (d.type || '—'),
                'Lokation: ' + ([d.city, d.region, d.country].filter(Boolean).join(', ') || '—'),
                'Koordinater: ' + d.latitude + ', ' + d.longitude,
                'ISP: ' + (d.connection?.isp || '—'),
                'Organisation: ' + (d.connection?.org || '—'),
                'ASN: ' + (d.connection?.asn ? 'AS' + d.connection.asn : '—'),
                'Tidszone: ' + (d.timezone?.id || '—'),
                'Kilde: ' + (d.source || '—') + (d.cached ? ' (cache)' : '')
            ].join('\n');
        }

        function gtStore(input, data) {
            gtResults.push({ target: input, ip: data.ip || '', city: data.city || '', country: data.country || '', region: data.region || '', latitude: data.latitude, longitude: data.longitude, isp: data.connection?.isp || '', org: data.connection?.org || '', asn: data.connection?.asn || '', timezone: data.timezone?.id || '', source: data.source || '', cached: !!data.cached });
        }
        function odGeoOpenLookup() {
            var d = document.getElementById('geo-card-lookup');
            if (d && d.tagName === 'DETAILS' && !d.open) d.open = true;
        }

        async function gtLookup() {
            odGeoOpenLookup();
            const input = document.getElementById('gt-input').value.trim();
            const out = document.getElementById('gt-details');
            if (!input) { gtStatus(gtD('gt-need-input', 'Indtast først en IP-adresse eller et domæne.')); return; }
            gtStatus(gtD('gt-looking', 'Slår op…')); out.textContent = '';
            try {
                const data = await gtResolve(input);
                out.textContent = gtFormat(data);
                gtStore(input, data);
                window._gtLastLookup = { input: input, data: data };
                await gtEnsureMap();
                gtAddMarker(data, data.ip || input);
                gtStatus(gtD('gt-done', 'Færdig – IP-geolokation er en cirka-placering, ikke en eksakt adresse.') + ' · Kilde: ' + (data.source || '—') + (data.cached ? ' (cache)' : ''));
            } catch (e) { gtStatus(gtD('gt-err', 'Fejl: ') + e.message); }
        }

        async function gtCorroborate() {
            odGeoOpenLookup();
            const input = (document.getElementById('gt-input').value || '').trim();
            const out = document.getElementById('gt-details');
            if (!input) { gtStatus(gtD('gt-need-input', 'Indtast først en IP-adresse eller et domæne.')); return; }
            gtStatus('Korroborerer med anden kilde…');
            try {
                let primary = window._gtLastLookup && window._gtLastLookup.input === input ? window._gtLastLookup.data : null;
                if (!primary) {
                    primary = await gtResolve(input);
                    window._gtLastLookup = { input: input, data: primary };
                }
                const ip = primary.ip || input;
                const skip = primary.source ? [primary.source] : [];
                const second = await geoLookupIp(ip, { noCache: true, skipSources: skip });
                const cmp = geoCompare(primary, second);
                const block = [
                    '=== Korroborering ===',
                    'Mål: ' + input + (primary.ip && primary.ip !== input ? ' → ' + primary.ip : ''),
                    '',
                    '— Primær (' + (primary.source || '—') + (primary.cached ? ', cache' : '') + ') —',
                    gtFormat(primary),
                    '',
                    '— Sekundær (' + (second.source || '—') + ') —',
                    gtFormat(second),
                    '',
                    '— Sammenligning —',
                    cmp.summary,
                    (cmp.country && cmp.city) ? 'Resultat: stærk enighed' : (cmp.country ? 'Resultat: delvis enighed (land OK)' : 'Resultat: uenighed – efterprøv manuelt')
                ].join('\n');
                out.textContent = block;
                gtStatus('Korroborering færdig · ' + cmp.summary);
            } catch (e) {
                gtStatus(gtD('gt-err', 'Fejl: ') + e.message);
            }
        }

        async function gtMyIp() {
            odGeoOpenLookup();
            const out = document.getElementById('gt-details');
            gtStatus(gtD('gt-finding-ip', 'Finder din offentlige IP…')); out.textContent = '';
            try {
                const data = await geoLookupSelf();
                document.getElementById('gt-input').value = data.ip || '';
                out.textContent = gtFormat(data);
                gtStore(data.ip, data);
                await gtEnsureMap();
                gtAddMarker(data, data.ip + ' (dig)');
                gtStatus(gtD('gt-done-you', 'Færdig – dette er din offentlige IPs cirka-placering.'));
            } catch (e) { gtStatus(gtD('gt-err', 'Fejl: ') + e.message); }
        }

        async function gtBatch() {
            const lines = document.getElementById('gt-batch').value.split('\n').map(l => l.trim()).filter(Boolean);
            const out = document.getElementById('gt-batch-out');
            if (!lines.length) { gtStatus(gtD('gt-batch-need', 'Indtast mindst én IP eller ét domæne.')); return; }
            gtStatus(gtD('gt-batch-look', 'Slår {n} mål op…').replace('{n}', lines.length)); out.textContent = '';
            let okCount = 0; const lines2 = []; const results = [];
            const paint = () => {
                out.textContent = '';
                lines2.forEach(line => {
                    const row = document.createElement('div'); row.className = 'od-geo-res';
                    row.appendChild(document.createTextNode(line));
                    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'od-case-cap';
                    btn.setAttribute('data-case-capture', '1'); btn.setAttribute('data-case-src', 'Geo');
                    btn.setAttribute('data-case-q', String(line).split('→')[0].trim());
                    btn.setAttribute('data-case-title', line);
                    btn.setAttribute('title', window.odCaseI18N ? window.odCaseI18N('case-send', 'Til sag') : 'Til sag');
                    row.appendChild(btn); out.appendChild(row);
                });
            };
            for (let i = 0; i < lines.length; i++) {
                gtStatus(gtD('gt-batch-look', 'Slår {n} mål op…').replace('{n}', lines.length) + ' (' + (i+1) + '/' + lines.length + ')');
                try {
                    const d = await gtResolve(lines[i]);
                    okCount++; results[i] = { status: 'fulfilled', value: d };
                    gtStore(lines[i], d);
                    lines2.push('' + lines[i] + ' → ' + d.ip + ' | ' + [d.city, d.country].filter(Boolean).join(', ') + ' | ' + d.latitude + ', ' + d.longitude + ' | ' + (d.connection?.isp || '—') + (d.connection?.asn ? ' (AS' + d.connection.asn + ')' : '') + ' | ' + (d.source || '') + (d.cached ? ' cache' : ''));
                } catch (err) {
                    lines2.push('' + lines[i] + ' → ' + (err && err.message || 'Lookup mislykkedes'));
                }
                paint();
            }
            paint();
            odCaseLog('Geo', okCount + '/' + lines.length + ' opslag', lines2.join('\n').slice(0, 600));
            if (okCount) { await gtEnsureMap(); results.forEach((r, i) => { if (r.status === 'fulfilled') gtAddMarker(r.value, r.value.ip || lines[i]); }); }
            gtStatus(gtD('gt-batch-done', '{n}/{m} slået op. Resultaterne kan eksporteres som CSV/JSON.').replace('{n}', okCount).replace('{m}', lines.length));
        }

        function gtDownload(filename, content, mime) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([content], { type: mime }));
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 500);
        }

        function gtExport(fmt) {
            if (!gtResults.length) { gtStatus(gtD('gt-no-results', 'Ingen resultater at eksportere.')); return; }
            if (fmt === 'json') {
                gtDownload('geo-results.json', JSON.stringify(gtResults, null, 2), 'application/json');
            } else {
                const cols = ['target', 'ip', 'city', 'region', 'country', 'latitude', 'longitude', 'isp', 'org', 'asn', 'timezone'];
                const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
                const csv = [cols.join(','), ...gtResults.map(r => cols.map(c => q(r[c])).join(','))].join('\n');
                gtDownload('geo-results.csv', '\ufeff' + csv, 'text/csv');
            }
            gtStatus(gtD('gt-exported', 'Eksporteret {n} rækker.').replace('{n}', gtResults.length));
        }

