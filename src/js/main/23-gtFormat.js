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
            if (!input) { gtStatus(gtD('gt-need-input', 'Enter an IP address or domain first.')); return; }
            gtStatus(gtD('gt-looking', 'Looking up…')); out.textContent = '';
            try {
                const data = await gtResolve(input);
                out.textContent = gtFormat(data);
                gtStore(input, data);
                window._gtLastLookup = { input: input, data: data };
                await gtEnsureMap();
                gtAddMarker(data, data.ip || input);
                gtStatus(gtD('gt-done', 'Done – IP geolocation is an approximate location, not an exact address.') + ' · Kilde: ' + (data.source || '—') + (data.cached ? ' (cache)' : ''));
            } catch (e) { gtStatus(gtD('gt-err', 'Error: ') + e.message); }
        }

        async function gtCorroborate() {
            odGeoOpenLookup();
            const input = (document.getElementById('gt-input').value || '').trim();
            const out = document.getElementById('gt-details');
            if (!input) { gtStatus(gtD('gt-need-input', 'Enter an IP address or domain first.')); return; }
            gtStatus('Corroborating with a second source…');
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
                    '=== Corroboration ===',
                    'Target: ' + input + (primary.ip && primary.ip !== input ? ' → ' + primary.ip : ''),
                    '',
                    '— Primary (' + (primary.source || '—') + (primary.cached ? ', cache' : '') + ') —',
                    gtFormat(primary),
                    '',
                    '— Secondary (' + (second.source || '—') + ') —',
                    gtFormat(second),
                    '',
                    '— Comparison —',
                    cmp.summary,
                    (cmp.country && cmp.city) ? 'Result: strong agreement' : (cmp.country ? 'Result: partial agreement (country OK)' : 'Result: disagreement – verify manually')
                ].join('\n');
                out.textContent = block;
                gtStatus('Corroboration complete · ' + cmp.summary);
            } catch (e) {
                gtStatus(gtD('gt-err', 'Error: ') + e.message);
            }
        }

        async function gtMyIp() {
            odGeoOpenLookup();
            const out = document.getElementById('gt-details');
            gtStatus(gtD('gt-finding-ip', 'Finding your public IP…')); out.textContent = '';
            try {
                const data = await geoLookupSelf();
                document.getElementById('gt-input').value = data.ip || '';
                out.textContent = gtFormat(data);
                gtStore(data.ip, data);
                await gtEnsureMap();
                gtAddMarker(data, data.ip + ' (dig)');
                gtStatus(gtD('gt-done-you', 'Done – this is the approximate location of your public IP.'));
            } catch (e) { gtStatus(gtD('gt-err', 'Error: ') + e.message); }
        }

        async function gtBatch() {
            const lines = document.getElementById('gt-batch').value.split('\n').map(l => l.trim()).filter(Boolean);
            const out = document.getElementById('gt-batch-out');
            if (!lines.length) { gtStatus(gtD('gt-batch-need', 'Enter at least one IP or domain.')); return; }
            gtStatus(gtD('gt-batch-look', 'Looking up {n} targets…').replace('{n}', lines.length)); out.textContent = '';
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
                    btn.setAttribute('title', window.odCaseI18N ? window.odCaseI18N('case-send', 'To case') : 'To case');
                    row.appendChild(btn); out.appendChild(row);
                });
            };
            for (let i = 0; i < lines.length; i++) {
                gtStatus(gtD('gt-batch-look', 'Looking up {n} targets…').replace('{n}', lines.length) + ' (' + (i+1) + '/' + lines.length + ')');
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
            gtStatus(gtD('gt-batch-done', '{n}/{m} looked up. Results can be exported as CSV/JSON.').replace('{n}', okCount).replace('{m}', lines.length));
        }

        function gtDownload(filename, content, mime) {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([content], { type: mime }));
            a.download = filename;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 500);
        }

        function gtExport(fmt) {
            if (!gtResults.length) { gtStatus(gtD('gt-no-results', 'No results to export.')); return; }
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

        function gtXmlEsc(v) {
            return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]; });
        }
        function gtFitAll() {
            if (!gtMap || !gtMarkers.length) { gtStatus(gtD('gt-no-results', 'No results to export.')); return; }
            try { gtMap.fitBounds(gtMarkers.map(function (m) { return m.getLatLng(); }), { padding: [25, 25] }); } catch (e) {}
        }
        function gtExportMap(fmt) {
            if (!gtMarkers.length) { gtStatus(gtD('gt-no-results', 'No results to export.')); return; }
            var pts = gtMarkers.map(function (m, i) {
                var ll = m.getLatLng();
                var pop = m.getPopup && m.getPopup();
                var name = pop ? String(pop.getContent()) : ('Point ' + (i + 1));
                name = name.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
                return { lat: ll.lat, lon: ll.lng, name: name };
            });
            if (fmt === 'kml') {
                var body = pts.map(function (pt) {
                    return '  <Placemark><name>' + gtXmlEsc(pt.name) + '</name><Point><coordinates>' + pt.lon + ',' + pt.lat + ',0</coordinates></Point></Placemark>';
                }).join('\n');
                gtDownload('hugin-map.kml', '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>\n' + body + '\n</Document></kml>', 'application/vnd.google-earth.kml+xml');
            } else {
                var fc = {
                    type: 'FeatureCollection',
                    features: pts.map(function (pt) {
                        return { type: 'Feature', geometry: { type: 'Point', coordinates: [pt.lon, pt.lat] }, properties: { name: pt.name } };
                    })
                };
                gtDownload('hugin-map.geojson', JSON.stringify(fc, null, 2), 'application/geo+json');
            }
            gtStatus('Map exported (' + pts.length + ' points).');
        }

        function gtClearMap() {
            gtMarkers.forEach(m => m.remove()); gtMarkers.length = 0; gtResults.length = 0;
            if (gtCircle) { gtCircle.remove(); gtCircle = null; }
            if (gtRouteLine) { gtRouteLine.remove(); gtRouteLine = null; }
            if (gtMap) gtMap.setView([20, 0], 2);
            if (gtOfflineMap) gtOfflineMap.querySelectorAll('.gt-offline-pin').forEach(n => n.remove());
            ['gt-details', 'gt-batch-out', 'gt-radius-out', 'gt-route-out'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = ''; });
            const ck = document.getElementById('gt-click-out');
            if (ck) { try { const lg = document.getElementById('languageSelect'); const dict = (typeof translations !== 'undefined' && translations[(lg && lg.value) || 'en']) || (typeof translations !== 'undefined' && translations['en']) || {}; ck.textContent = dict['gt-click-hint'] || 'Click the map to fetch coordinates and the nearest address…'; } catch (e) { ck.textContent = ''; } }
            gtStatus(gtD('gt-cleared', 'Map and results cleared.'));
        }

        async function gtRevDns() {
            const input = document.getElementById('gt-revdns').value.trim();
            const out = document.getElementById('gt-revdns-out');
            if (!input) { out.textContent = gtD('gt-revdns-need', 'Enter an IP address.'); return; }
            out.textContent = gtD('gt-revdns-looking', 'Looking up PTR record…');
            try {
                const arpa = input.split('.').reverse().join('.') + '.in-addr.arpa';
                const r = await odFetch('https://dns.google/resolve?name=' + encodeURIComponent(arpa) + '&type=PTR');
                const d = await r.json();
                const hosts = (d.Answer || []).filter(a => a.type === 12).map(a => a.data);
                out.textContent = hosts.length ? hosts.join('\n') : gtD('gt-revdns-none', 'No PTR record found for {r}.').replace('{r}', input);
            } catch (e) { out.textContent = 'Error: ' + e.message; }
        }

        function gtCidr() {
            const input = document.getElementById('gt-cidr').value.trim();
            const out = document.getElementById('gt-cidr-out');
            const m = input.match(/^(?:\d{1,3}\.){3}\d{1,3}\/(\d{1,2})$/);
            if (!m || +m[1] > 32) { out.textContent = 'Ugyldigt CIDR-format – brug f.eks. 192.168.1.0/24.'; return; }
            const n = +m[1];
            const parts = input.split('/')[0].split('.').map(Number);
            if (parts.some(p => p > 255)) { out.textContent = 'Ugyldig IP-adresse.'; return; }
            const ipInt = ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
            const mask = n === 0 ? 0 : (0xffffffff << (32 - n)) >>> 0;
            const network = (ipInt & mask) >>> 0;
            const broadcast = (network | (~mask >>> 0)) >>> 0;
            const intToIp = v => [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
            const hostBits = 32 - n;
            const hosts = n >= 31 ? (n === 32 ? 1 : 2) : Math.pow(2, hostBits) - 2;
            const first = n >= 31 ? intToIp(network) : intToIp(network + 1);
            const last = n >= 31 ? intToIp(broadcast) : intToIp(broadcast - 1);
            out.textContent = [
                gtD('gt-net-network', 'Network:   ') + intToIp(network) + '/' + n,
                gtD('gt-net-mask', 'Subnetmaske: ') + intToIp(mask),
                gtD('gt-net-first', 'First host: ') + first,
                gtD('gt-net-last', 'Sidste host:  ') + last,
                gtD('gt-net-broadcast', 'Broadcast:  ') + intToIp(broadcast),
                gtD('gt-net-hosts', 'Brugbare hosts: ') + hosts.toLocaleString('en-US'),
                gtD('gt-net-wildcard', 'Wildcard-maske: ') + intToIp((~mask) >>> 0)
            ].join('\n');
        }

        function gtDistance() {
            const parse = s => { const p = s.split(',').map(x => parseFloat(x.trim())); return (p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1])) ? p : null; };
            const a = parse(document.getElementById('gt-dist-1').value);
            const b = parse(document.getElementById('gt-dist-2').value);
            const out = document.getElementById('gt-dist-out');
            if (!a || !b) { out.textContent = 'Ugyldigt format – brug "lat,lon", f.eks. 55.6761,12.5683.'; return; }
            const R = 6371;
            const toRad = d => d * Math.PI / 180;
            const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
            const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
            const km = 2 * R * Math.asin(Math.sqrt(h));
            const mi = km * 0.621371, nm = km * 0.539957;
            out.textContent = gtD('gt-dist', 'Afstand (great-circle):') + '\n' + km.toFixed(2) + ' km\n' + mi.toFixed(2) + ' miles\n' + nm.toFixed(2) + gtD('gt-dist-nm', ' nautical miles');
        }

        window.gtRefreshMap = () => { if (gtMap) gtMap.invalidateSize(); };

        /* ===== v9.81: click lookup, dark map layer, radius and route ===== */
        function gtHavKm(a, b) {
            const R = 6371, toRad = d => d * Math.PI / 180;
            const dLat = toRad(b[0] - a[0]), dLon = toRad(b[1] - a[1]);
            const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLon / 2) ** 2;
            return 2 * R * Math.asin(Math.sqrt(h));
        }

        function gtDms(v, isLat) {
            const dir = isLat ? (v >= 0 ? 'N' : 'S') : (v >= 0 ? gtD('gt-compass-e', 'Ø') : gtD('gt-compass-w', 'V'));
            const av = Math.abs(v); let d = Math.floor(av);
            let mFull = (av - d) * 60; let m = Math.floor(mFull);
            let sec = (mFull - m) * 60;
            if (sec >= 59.995) { sec = 0; m += 1; }
            if (m >= 60) { m -= 60; d += 1; }
            return d + '° ' + m + "' " + sec.toFixed(2) + '" ' + dir;
        }

        async function gtMapClick(e) {
            const lat = e.latlng.lat, lon = e.latlng.lng;
            const out = document.getElementById('gt-click-out');
            if (!out) return;
            out.textContent = 'Lat/Lon: ' + lat.toFixed(5) + ', ' + lon.toFixed(5) + '\nDMS: ' + gtDms(lat, true) + '  ' + gtDms(lon, false);
            try {
                const mk = L.marker([lat, lon]).addTo(gtMap).bindPopup('Klik: ' + lat.toFixed(5) + ', ' + lon.toFixed(5));
                gtMarkers.push(mk);
            } catch (mkErr) { /* the map may be offline */ }
            out.textContent += '\nAddress: looking up…';
            try {
                const r = await odFetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lon));
                const d = await r.json();
                out.textContent = out.textContent.replace('\nAddress: looking up…', d && d.display_name ? '\nAdresse: ' + d.display_name : '\nAddress: none found in Nominatim.');
            } catch (geoErr) {
                out.textContent = out.textContent.replace('\nAddress: looking up…', '\nAddress: could not be fetched (offline?).');
            }
        }

        function gtSyncBaseButtons() {
            const esriBtn = document.getElementById('gt-esri-btn');
            const osmBtn = document.getElementById('gt-osm-btn');
            if (esriBtn) esriBtn.classList.toggle('selected', !gtDarkMode && gtBaseLayer === 'esri');
            if (osmBtn) osmBtn.classList.toggle('selected', !gtDarkMode && gtBaseLayer === 'osm');
        }
        function gtSetBaseLayer(mode) {
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { gtStatus(gtD('gt-map-offline', 'The map cannot be shown without internet.')); return; }
                if (gtDarkMode) {
                    gtDarkMode = false;
                    if (gtDarkLayer) gtMap.removeLayer(gtDarkLayer);
                    const dBtn = document.getElementById('gt-dark-btn');
                    if (dBtn) dBtn.classList.remove('selected');
                }
                if (gtMap.hasLayer(gtTileLayer)) gtMap.removeLayer(gtTileLayer);
                gtBaseLayer = mode === 'osm' ? 'osm' : 'esri';
                gtTileLayer = gtMakeBaseLayer(gtBaseLayer).addTo(gtMap);
                gtSyncBaseButtons();
                gtStatus(gtBaseLayer === 'osm'
                    ? gtD('gt-osm', 'OpenStreetMap map layer enabled (tiles from OSM France).')
                    : gtD('gt-esri', 'Esri World Street Map enabled again.'));
            }).catch(function () { gtStatus(gtD('gt-map-offline', 'The map cannot be shown without internet.')); });
        }
        function gtUseOSM() { gtSetBaseLayer('osm'); }
        function gtUseEsri() { gtSetBaseLayer('esri'); }

        function gtToggleDark() {
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { gtStatus(gtD('gt-map-offline', 'The map cannot be shown without internet.')); return; }
                gtDarkMode = !gtDarkMode;
                const btn = document.getElementById('gt-dark-btn');
                if (gtDarkMode) {
                    if (!gtDarkLayer) gtDarkLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri', maxZoom: 16 });
                    if (gtMap.hasLayer(gtTileLayer)) gtMap.removeLayer(gtTileLayer);
                    gtDarkLayer.addTo(gtMap);
                    if (btn) btn.classList.add('selected');
                    gtSyncBaseButtons();
                    gtStatus(gtD('gt-dark', 'Dark map layer enabled (Esri Dark Gray).'));
                } else {
                    if (gtDarkLayer) gtMap.removeLayer(gtDarkLayer);
                    gtTileLayer.addTo(gtMap);
                    if (btn) btn.classList.remove('selected');
                    gtSyncBaseButtons();
                    gtStatus(gtBaseLayer === 'osm'
                        ? gtD('gt-osm-back', 'Light OpenStreetMap map layer enabled again.')
                        : gtD('gt-light', 'Light map layer enabled again (Esri World Street Map).'));
                }
            }).catch(function () { gtStatus(gtD('gt-map-offline', 'The map cannot be shown without internet.')); });
        }

        async function gtRadius() {
            const input = document.getElementById('gt-radius-target').value.trim();
            const km = parseFloat(document.getElementById('gt-radius-km').value);
            const out = document.getElementById('gt-radius-out');
            if (!input) { out.textContent = gtD('gt-radius-need', 'Fill in the centre (IP, domain or lat,lon).'); return; }
            if (!Number.isFinite(km) || km <= 0) { out.textContent = gtD('gt-radius-bad', 'Angiv en gyldig radius i km.'); return; }
            let lat, lon, label = input;
            const ll = input.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
            if (ll) { lat = +ll[1]; lon = +ll[2]; }
            else {
                out.textContent = gtD('gt-radius-looking', 'Looking up centre…');
                try { const d = await gtResolve(input); lat = Number(d.latitude); lon = Number(d.longitude); label = d.ip || input; }
                catch (e) { out.textContent = 'Error: ' + e.message; return; }
            }
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) { out.textContent = gtD('gt-center-fail', 'Could not determine centre coordinates.'); return; }
            await gtEnsureMap();
            if (!gtMap) { out.textContent = gtD('gt-map-offline', 'The map cannot be shown without internet.'); return; }
            if (gtCircle) { gtCircle.remove(); gtCircle = null; }
            gtCircle = L.circle([lat, lon], { radius: km * 1000, color: '#22d3ee', weight: 2, fillColor: '#22d3ee', fillOpacity: 0.12 }).addTo(gtMap);
            gtMap.setView([lat, lon], Math.max(2, Math.min(13, 11 - Math.round(Math.log2(km)))));
            const inside = gtResults
                .filter(r => Number.isFinite(+r.latitude) && Number.isFinite(+r.longitude))
                .map(r => ({ r, d: gtHavKm([lat, lon], [+r.latitude, +r.longitude]) }))
                .filter(x => x.d <= km).sort((a, b) => a.d - b.d);
            const lines = [gtD('gt-rad-center', 'Centrum: ') + label + ' (' + lat.toFixed(4) + ', ' + lon.toFixed(4) + ')', gtD('gt-rad-radius', 'Radius: ') + km + ' km', ''];
            if (!gtResults.length) lines.push(gtD('gt-rad-none', 'No saved results yet – look up targets (single or batch), then draw the radius again.'));
            else if (!inside.length) lines.push(gtD('gt-rad-outside', 'None of the {n} saved results are within the radius.').replace('{n}', gtResults.length));
            else {
                lines.push(gtD('gt-rad-inside', 'Inden for radiusen ({n} af {m}):').replace('{n}', inside.length).replace('{m}', gtResults.length));
                inside.forEach(x => lines.push('  • ' + (x.r.target || x.r.ip || '—') + ' – ' + x.d.toFixed(1) + ' km'));
            }
            out.textContent = lines.join('\n');
            gtStatus(gtD('gt-radius-drawn', 'Radius tegnet.'));
        }

        function gtRoute() {
            const out = document.getElementById('gt-route-out');
            const pts = gtResults
                .filter(r => Number.isFinite(+r.latitude) && Number.isFinite(+r.longitude))
                .map(r => ({ name: r.target || r.ip || '—', pt: [+r.latitude, +r.longitude] }));
            if (pts.length < 2) { out.textContent = gtD('gt-route-need', 'Look up at least two targets (batch or single) before the route can be drawn.'); return; }
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { out.textContent = gtD('gt-map-offline', 'The map cannot be shown without internet.'); return; }
                if (gtRouteLine) { gtRouteLine.remove(); gtRouteLine = null; }
                gtRouteLine = L.polyline(pts.map(x => x.pt), { color: '#facc15', weight: 2, opacity: 0.85, dashArray: '6 6' }).addTo(gtMap);
                let total = 0; const lines = ['Punkter: ' + pts.length, ''];
                for (let i = 1; i < pts.length; i++) {
                    const d = gtHavKm(pts[i - 1].pt, pts[i].pt);
                    total += d;
                    lines.push('  ' + i + '. ' + pts[i - 1].name + ' → ' + pts[i].name + ': ' + d.toFixed(1) + ' km');
                }
                lines.push('', gtD('gt-route-total', 'Samlet storcirkel-afstand: ') + total.toFixed(1) + ' km (' + (total * 0.621371).toFixed(1) + gtD('gt-dist-miles', ' miles / ') + (total * 0.539957).toFixed(1) + gtD('gt-dist-nm', ' nautical miles)'));
                out.textContent = lines.join('\n');
                gtStatus(gtD('gt-route-drawn', 'Rute tegnet – {n} km i alt.').replace('{n}', total.toFixed(0)));
            }).catch(function () { out.textContent = gtD('gt-map-offline', 'The map cannot be shown without internet.'); });
        }
        /* Overpass / OSM query helper */
        var gtOverpassLastElements = [];
        function gtOverpassStatus(msg) { var el = document.getElementById('gt-overpass-status'); if (el) el.textContent = msg || ''; }
        function gtOverpassEscapeRegex(s) { return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
        function gtOverpassTplToTag(tpl) {
            var m = String(tpl || '').trim().match(/^"?([A-Za-z0-9_:]+)"?\s*=\s*"?([^"]+)"?$/);
            return m ? { k: m[1], v: m[2] } : { k: 'amenity', v: 'pub' };
        }
        function gtOverpassBuild() {
            var q = (document.getElementById('gt-overpass-q') || {}).value.trim();
            var tpl = (document.getElementById('gt-overpass-tpl') || {}).value || 'amenity=pub';
            var tag = gtOverpassTplToTag(tpl);
            var query;
            if (/^-?\d{1,3}(?:\.\d+)?\s*,\s*-?\d{1,3}(?:\.\d+)?$/.test(q)) {
                var parts = q.split(/\s*,\s*/); var lat = parts[0], lon = parts[1];
                query = '[out:json][timeout:25];\n(\n  nwr["' + tag.k + '"="' + tag.v + '"](around:2000,' + lat + ',' + lon + ');\n);\nout center 60;';
            } else {
                var place = q || 'Copenhagen';
                query = '[out:json][timeout:25];\narea["name"~"' + gtOverpassEscapeRegex(place) + '",i]["boundary"="administrative"]->.searchArea;\n(\n  nwr["' + tag.k + '"="' + tag.v + '"](area.searchArea);\n);\nout center 60;';
            }
            var box = document.getElementById('gt-overpass-query');
            if (box) box.value = query;
            return query;
        }
        async function gtOverpassRun() {
            var out = document.getElementById('gt-overpass-out');
            var qbox = document.getElementById('gt-overpass-query');
            var query = (qbox && qbox.value.trim()) ? qbox.value.trim() : gtOverpassBuild();
            if (qbox && !qbox.value.trim()) qbox.value = query;
            gtOverpassLastElements = [];
            gtOverpassStatus(gtD('gt-overpass-running', 'Running Overpass query…'));
            if (out) out.textContent = '';
            try {
                var res = await odFetch('https://overpass-api.de/api/interpreter', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
                    body: 'data=' + encodeURIComponent(query)
                });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                var json = await res.json();
                var els = Array.isArray(json.elements) ? json.elements : [];
                gtOverpassLastElements = els;
                var lines = [gtD('gt-overpass-found', 'Results: ') + els.length];
                var shown = els.slice(0, 40).map(function (el, i) {
                    var tags = el.tags || {};
                    var name = tags.name || tags['name:en'] || tags.brand || tags.operator || ('OSM ' + el.type + '/' + el.id);
                    var lat = el.lat != null ? el.lat : (el.center && el.center.lat);
                    var lon = el.lon != null ? el.lon : (el.center && el.center.lon);
                    var coords = (lat != null && lon != null) ? (' @ ' + Number(lat).toFixed(5) + ',' + Number(lon).toFixed(5)) : '';
                    var addr = [tags['addr:street'], tags['addr:housenumber'], tags['addr:city']].filter(Boolean).join(' ');
                    return (i + 1) + '. ' + name + coords + (addr ? ' — ' + addr : '');
                });
                if (out) out.textContent = lines.concat([''], shown, els.length > 40 ? ['… ' + gtD('gt-overpass-more', 'more results not shown')] : []).join('\n');
                gtOverpassStatus(gtD('gt-overpass-ok', 'Done. Open in Overpass Turbo for map view/editing.'));
                // add first few points to shared map if coordinates exist
                try {
                    await gtEnsureMap();
                    els.slice(0, 20).forEach(function (el) {
                        var tags = el.tags || {};
                        var lat = el.lat != null ? el.lat : (el.center && el.center.lat);
                        var lon = el.lon != null ? el.lon : (el.center && el.center.lon);
                        if (lat == null || lon == null) return;
                        gtAddMarker({ latitude: lat, longitude: lon, city: tags['addr:city'] || '', country: '' }, tags.name || tags.brand || ('OSM ' + el.type));
                    });
                } catch (e) {}
            } catch (e) {
                gtOverpassStatus(gtD('gt-overpass-err', 'Overpass error: ') + (e && e.message ? e.message : e));
                if (out) out.textContent = gtD('gt-overpass-err-help', 'Check internet/CORS/proxy. You can also open the query directly in Overpass Turbo.');
            }
        }
