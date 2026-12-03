        function gtSyncBaseButtons() {
            const esriBtn = document.getElementById('gt-esri-btn');
            const osmBtn = document.getElementById('gt-osm-btn');
            if (esriBtn) esriBtn.classList.toggle('selected', !gtDarkMode && gtBaseLayer === 'esri');
            if (osmBtn) osmBtn.classList.toggle('selected', !gtDarkMode && gtBaseLayer === 'osm');
        }
        function gtSetBaseLayer(mode) {
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { gtStatus(gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.')); return; }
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
                    ? gtD('gt-osm', 'OpenStreetMap-kortlag slået til (fliser fra OSM France).')
                    : gtD('gt-esri', 'Esri World Street Map slået til igen.'));
            }).catch(function () { gtStatus(gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.')); });
        }
        function gtUseOSM() { gtSetBaseLayer('osm'); }
        function gtUseEsri() { gtSetBaseLayer('esri'); }

        function gtToggleDark() {
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { gtStatus(gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.')); return; }
                gtDarkMode = !gtDarkMode;
                const btn = document.getElementById('gt-dark-btn');
                if (gtDarkMode) {
                    if (!gtDarkLayer) gtDarkLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { attribution: 'Tiles &copy; Esri', maxZoom: 16 });
                    if (gtMap.hasLayer(gtTileLayer)) gtMap.removeLayer(gtTileLayer);
                    gtDarkLayer.addTo(gtMap);
                    if (btn) btn.classList.add('selected');
                    gtSyncBaseButtons();
                    gtStatus(gtD('gt-dark', 'Mørkt kortlag slået til (Esri Dark Gray).'));
                } else {
                    if (gtDarkLayer) gtMap.removeLayer(gtDarkLayer);
                    gtTileLayer.addTo(gtMap);
                    if (btn) btn.classList.remove('selected');
                    gtSyncBaseButtons();
                    gtStatus(gtBaseLayer === 'osm'
                        ? gtD('gt-osm-back', 'Lyst OpenStreetMap-kortlag slået til igen.')
                        : gtD('gt-light', 'Lyst kortlag slået til igen (Esri World Street Map).'));
                }
            }).catch(function () { gtStatus(gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.')); });
        }

        async function gtRadius() {
            const input = document.getElementById('gt-radius-target').value.trim();
            const km = parseFloat(document.getElementById('gt-radius-km').value);
            const out = document.getElementById('gt-radius-out');
            if (!input) { out.textContent = gtD('gt-radius-need', 'Udfyld centrum (IP, domæne eller lat,lon).'); return; }
            if (!Number.isFinite(km) || km <= 0) { out.textContent = gtD('gt-radius-bad', 'Angiv en gyldig radius i km.'); return; }
            let lat, lon, label = input;
            const ll = input.match(/^(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)$/);
            if (ll) { lat = +ll[1]; lon = +ll[2]; }
            else {
                out.textContent = gtD('gt-radius-looking', 'Slår centrum op…');
                try { const d = await gtResolve(input); lat = Number(d.latitude); lon = Number(d.longitude); label = d.ip || input; }
                catch (e) { out.textContent = 'Fejl: ' + e.message; return; }
            }
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) { out.textContent = gtD('gt-center-fail', 'Kunne ikke fastslå centrum-koordinater.'); return; }
            await gtEnsureMap();
            if (!gtMap) { out.textContent = gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.'); return; }
            if (gtCircle) { gtCircle.remove(); gtCircle = null; }
            gtCircle = L.circle([lat, lon], { radius: km * 1000, color: '#22d3ee', weight: 2, fillColor: '#22d3ee', fillOpacity: 0.12 }).addTo(gtMap);
            gtMap.setView([lat, lon], Math.max(2, Math.min(13, 11 - Math.round(Math.log2(km)))));
            const inside = gtResults
                .filter(r => Number.isFinite(+r.latitude) && Number.isFinite(+r.longitude))
                .map(r => ({ r, d: gtHavKm([lat, lon], [+r.latitude, +r.longitude]) }))
                .filter(x => x.d <= km).sort((a, b) => a.d - b.d);
            const lines = [gtD('gt-rad-center', 'Centrum: ') + label + ' (' + lat.toFixed(4) + ', ' + lon.toFixed(4) + ')', gtD('gt-rad-radius', 'Radius: ') + km + ' km', ''];
            if (!gtResults.length) lines.push(gtD('gt-rad-none', 'Ingen lagrede resultater endnu – slå mål op (enkelt eller batch), og tegn radius igen.'));
            else if (!inside.length) lines.push(gtD('gt-rad-outside', 'Ingen af de {n} lagrede resultater ligger inden for radiusen.').replace('{n}', gtResults.length));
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
            if (pts.length < 2) { out.textContent = gtD('gt-route-need', 'Slå mindst to mål op (batch eller enkelt), før ruten kan tegnes.'); return; }
            const p = gtEnsureMap();
            Promise.resolve(p).then(function () {
                if (!gtMap) { out.textContent = gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.'); return; }
                if (gtRouteLine) { gtRouteLine.remove(); gtRouteLine = null; }
                gtRouteLine = L.polyline(pts.map(x => x.pt), { color: '#facc15', weight: 2, opacity: 0.85, dashArray: '6 6' }).addTo(gtMap);
                let total = 0; const lines = ['Punkter: ' + pts.length, ''];
                for (let i = 1; i < pts.length; i++) {
                    const d = gtHavKm(pts[i - 1].pt, pts[i].pt);
                    total += d;
                    lines.push('  ' + i + '. ' + pts[i - 1].name + ' → ' + pts[i].name + ': ' + d.toFixed(1) + ' km');
                }
                lines.push('', gtD('gt-route-total', 'Samlet storcirkel-afstand: ') + total.toFixed(1) + ' km (' + (total * 0.621371).toFixed(1) + gtD('gt-dist-miles', ' miles / ') + (total * 0.539957).toFixed(1) + gtD('gt-dist-nm', ' sømil)'));
                out.textContent = lines.join('\n');
                gtStatus(gtD('gt-route-drawn', 'Rute tegnet – {n} km i alt.').replace('{n}', total.toFixed(0)));
            }).catch(function () { out.textContent = gtD('gt-map-offline', 'Kortet kan ikke vises uden internet.'); });
        }
        /* Overpass / OSM query helper */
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
            gtOverpassStatus(gtD('gt-overpass-running', 'Kører Overpass-forespørgsel…'));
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
                var lines = [gtD('gt-overpass-found', 'Resultater: ') + els.length];
                var shown = els.slice(0, 40).map(function (el, i) {
                    var tags = el.tags || {};
                    var name = tags.name || tags['name:en'] || tags.brand || tags.operator || ('OSM ' + el.type + '/' + el.id);
                    var lat = el.lat != null ? el.lat : (el.center && el.center.lat);
                    var lon = el.lon != null ? el.lon : (el.center && el.center.lon);
                    var coords = (lat != null && lon != null) ? (' @ ' + Number(lat).toFixed(5) + ',' + Number(lon).toFixed(5)) : '';
                    var addr = [tags['addr:street'], tags['addr:housenumber'], tags['addr:city']].filter(Boolean).join(' ');
                    return (i + 1) + '. ' + name + coords + (addr ? ' — ' + addr : '');
                });
                if (out) out.textContent = lines.concat([''], shown, els.length > 40 ? ['… ' + gtD('gt-overpass-more', 'flere resultater ikke vist')] : []).join('\n');
                gtOverpassStatus(gtD('gt-overpass-ok', 'Færdig. Åbn i Overpass Turbo for kortvisning/redigering.'));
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
                gtOverpassStatus(gtD('gt-overpass-err', 'Overpass-fejl: ') + (e && e.message ? e.message : e));
                if (out) out.textContent = gtD('gt-overpass-err-help', 'Tjek internet/CORS/proxy. Du kan også åbne forespørgslen direkte i Overpass Turbo.');
            }
        }
        function gtOverpassOpen() {
            var qbox = document.getElementById('gt-overpass-query');
            var query = (qbox && qbox.value.trim()) ? qbox.value.trim() : gtOverpassBuild();
            var url = 'https://overpass-turbo.eu/?Q=' + encodeURIComponent(query);
            window.open(url, '_blank', 'noopener');
        }
        window.gtOverpassBuild = gtOverpassBuild; window.gtOverpassRun = gtOverpassRun; window.gtOverpassOpen = gtOverpassOpen;
        window.gtMapClick = gtMapClick; window.gtToggleDark = gtToggleDark; window.gtUseOSM = gtUseOSM; window.gtUseEsri = gtUseEsri; window.gtRadius = gtRadius; window.gtRoute = gtRoute;

        let geoMapInstance = null;
        let geoLeafletLoading = null;
        function loadLeaflet() {
            if (window.L) return Promise.resolve();
            if (geoLeafletLoading) return geoLeafletLoading;
            geoLeafletLoading = new Promise((resolve, reject) => {
                if (!document.getElementById('leaflet-css')) {
                    const css = document.createElement('link'); css.id='leaflet-css'; css.rel='stylesheet';
                    css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
                }
                const script = document.createElement('script'); script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
                script.onload=resolve; script.onerror=()=>reject(new Error('Could not load map library')); document.head.appendChild(script);
            });
            return geoLeafletLoading;
        }
        /* Geolokation med fallback-kæde: ip-api.com → ipwho.is → freeipapi.com → ipapi.co */
        function normalizeGeo(d, map, sourceName) {
            var src = sourceName || map || '';
            var out;
            if (map === 'ipmap') out = {
                ip: d.query || d.ip, type: '', city: d.city || '', region: d.regionName || '', country: d.country || '',
                latitude: d.lat, longitude: d.lon,
                connection: { isp: d.isp || '', org: d.org || '', asn: (d.as || '').split(' ')[0].replace(/^AS/, '') || null, domain: '' },
                timezone: { id: d.timezone || '' }
            };
            else if (map === 'ipwho') {
                out = Object.assign({}, d);
            }
            else if (map === 'ipapi') out = {
                ip: d.ip, type: '', city: d.city || '', region: d.region || '', country: d.country_name || d.country || '',
                latitude: d.latitude, longitude: d.longitude,
                connection: { isp: d.org || '', org: d.org || '', asn: (d.asn || '').replace(/^AS/, '') || null, domain: '' },
                timezone: { id: d.timezone || '' }
            };
            else out = {
                ip: d.ipAddress || d.ip, type: '', city: d.cityName || '', region: d.stateOrRegion || '', country: d.countryName || '',
                latitude: d.latitude, longitude: d.longitude,
                connection: { isp: d.isp || d.org || '', org: d.organisation || d.org || '', asn: d.asnNumber || d.asn || null, domain: '' },
                timezone: { id: d.timezone || d.timeZone || '' }
            };
            out.source = src;
            out.fetchedAt = new Date().toISOString();
            return out;
        }

        async function geoFetchJson(url) { const r = await odFetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

        async function geoViaChain(builders) {
            const errors = [];
            for (const b of builders) {
                try {
                    const raw = await geoFetchJson(b.url);
                    if (b.map === 'ipwho' && raw.success === false) throw new Error(raw.message || 'blocked');
                    if (b.map === 'ipmap' && raw.status !== 'success') throw new Error(raw.message || 'failed');
                    if (b.map === 'ipapi' && raw.error) throw new Error(raw.reason || String(raw.error) || 'failed');
                    const data = normalizeGeo(raw, b.map, b.name);
                    const lat = Number(data.latitude), lon = Number(data.longitude);
                    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('Ingen koordinater');
                    return data;
                } catch (e) { errors.push(b.name + ' → ' + (e.message || 'fejl')); }
            }
            throw new Error('Alle geolokationstjenester fejlede: ' + errors.join(' | '));
        }

        /* ===== Geo cache + throttle (v9.268 A) ===== */
        var GEO_CACHE_KEY = 'hugin_geo_cache_v1';
        var GEO_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
        var geoLastFetchAt = 0;
        var GEO_MIN_GAP_MS = 1100;

        function geoCacheLoad() {
            try { return JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || '{}'); } catch (e) { return {}; }
        }
        function geoCacheSave(map) {
            try { localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(map)); } catch (e) {}
        }
        function geoCacheGet(ip) {
            var map = geoCacheLoad();
            var e = map[String(ip).trim()];
            if (!e || !e.data || !e.ts) return null;
            if (Date.now() - e.ts > GEO_CACHE_TTL_MS) return null;
            return e.data;
        }
        function geoCacheSet(ip, data) {
            var map = geoCacheLoad();
            map[String(ip).trim()] = { ts: Date.now(), data: data };
            var keys = Object.keys(map);
            if (keys.length > 400) {
                keys.sort(function(a,b){ return (map[a].ts||0)-(map[b].ts||0); });
                keys.slice(0, keys.length - 300).forEach(function(k){ delete map[k]; });
            }
            geoCacheSave(map);
        }
        function geoProvidersForIp(ip, skipNames) {
            var enc = encodeURIComponent(ip);
            var skip = {};
            (skipNames || []).forEach(function(n){ skip[n] = 1; });
            return [
                { name: 'ipwho.is', url: 'https://ipwho.is/' + enc, map: 'ipwho' },
                { name: 'freeipapi.com', url: 'https://freeipapi.com/api/json/' + enc, map: 'free' },
                { name: 'ip-api.com', url: 'http://ip-api.com/json/' + enc + '?fields=status,message,query,country,regionName,city,lat,lon,timezone,isp,org,as', map: 'ipmap' },
                { name: 'ipapi.co', url: 'https://ipapi.co/' + enc + '/json/', map: 'ipapi' }
            ].filter(function(b){ return !skip[b.name]; });
        }
        async function geoThrottle() {
            var now = Date.now();
            var wait = GEO_MIN_GAP_MS - (now - geoLastFetchAt);
            if (wait > 0) await new Promise(function(r){ setTimeout(r, wait); });
            geoLastFetchAt = Date.now();
        }
        function geoLocString(d) {
            return [d && d.city, d && d.region, d && d.country].filter(Boolean).join(', ');
        }
        function geoCompare(a, b) {
            if (!a || !b) return { country: false, city: false, summary: 'Mangler data' };
            var ctry = !!(a.country || b.country) && String(a.country || '').toLowerCase() === String(b.country || '').toLowerCase();
            var city = !!(a.city || b.city) && String(a.city || '').toLowerCase() === String(b.city || '').toLowerCase();
            var parts = [];
            parts.push(ctry ? 'Land: enighed' : 'Land: uenighed (' + (a.country || '—') + ' vs ' + (b.country || '—') + ')');
            parts.push(city ? 'By: enighed' : 'By: uenighed (' + (a.city || '—') + ' vs ' + (b.city || '—') + ')');
            return { country: ctry, city: city, summary: parts.join(' · ') };
        }

        async function geoLookupIp(ip, opts) {
            opts = opts || {};
            var key = String(ip || '').trim();
            if (!opts.noCache) {
                var cached = geoCacheGet(key);
                if (cached) {
                    var c = Object.assign({}, cached);
                    c.cached = true;
                    return c;
                }
            }
            if (!opts.noThrottle) await geoThrottle();
            var data = await geoViaChain(geoProvidersForIp(key, opts.skipSources || []));
            if (!opts.noCache) geoCacheSet(key, data);
            data.cached = false;
            return data;
        }

        async function geoLookupSelf() {
            await geoThrottle();
            return geoViaChain([
                { name: 'ipwho.is', url: 'https://ipwho.is/', map: 'ipwho' },
                { name: 'freeipapi.com', url: 'https://freeipapi.com/api/json/', map: 'free' },
                { name: 'ip-api.com', url: 'http://ip-api.com/json/?fields=status,message,query,country,regionName,city,lat,lon,timezone,isp,org,as', map: 'ipmap' },
                { name: 'ipapi.co', url: 'https://ipapi.co/json/', map: 'ipapi' }
            ]);
        }

        async function lookupDNS() {
            const domain=document.getElementById('dns-input').value.trim().replace(/^https?:\/\//,'').split('/')[0];
            const out=document.getElementById('dns-output');
            if(!domain){out.textContent='Enter a domain or IP address.';return;}
            out.textContent='Querying DNS…';
            try {
                const types=['A','AAAA','MX','NS','TXT','CNAME','SOA'];
                const results=await Promise.all(types.map(async type=>{
                    try { const r=await odFetch('https://dns.google/resolve?name='+encodeURIComponent(domain)+'&type='+type); const j=await r.json(); return type+':\n'+((j.Answer||[]).map(a=>a.data).join('\n')||'No records'); }
                    catch(e){return type+': lookup failed';}
                }));
                out.textContent=results.join('\n\n');
            } catch(e){out.textContent='DNS error: '+e.message;}
        }
        async function lookupRDAP() {
            const value=document.getElementById('dns-input').value.trim().replace(/^https?:\/\//,'').split('/')[0];
            const out=document.getElementById('dns-output');
            if(!value){out.textContent='Enter a domain or IP address.';return;}
            out.textContent='Querying RDAP…';
            try {
                const isIp=/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) || value.includes(':');
                const r=await odFetch('https://rdap.org/'+(isIp?'ip/':'domain/')+encodeURIComponent(value));
                if(!r.ok) throw new Error('RDAP lookup failed (HTTP '+r.status+')');
                const d=await r.json();
                const events=(d.events||[]).map(e=>e.eventAction+': '+e.eventDate);
                out.textContent=JSON.stringify({domain:d.ldhName||d.name,handle:d.handle,status:d.status,nameservers:(d.nameservers||[]).map(n=>n.ldhName),events,entities:(d.entities||[]).map(e=>({roles:e.roles,vcardArray:e.vcardArray}))},null,2);
            } catch(e){out.textContent='RDAP error: '+e.message+' (Some registries may not publish registration data.)';}
        }
        async function generateHash(algorithm) {
            const out=document.getElementById('hash-output'), value=document.getElementById('hash-input').value;
            try {
                if (algorithm === 'MD5') { out.textContent = 'MD5: ' + odMD5(value); return; }
                if(!crypto.subtle) throw new Error('Web Crypto requires HTTPS or localhost');
                const digest=await crypto.subtle.digest(algorithm,new TextEncoder().encode(value));
                out.textContent=algorithm+': '+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
            } catch(e){out.textContent='Hash error: '+e.message;}
        }

        /* ===== v9.83: MD5 (Web Crypto understøtter ikke MD5 – ren RFC 1321-implementering) ===== */
        /* RFC 1321 MD5, 32-bit via Int32/|0. Returnerer hex (lowercase). */
function odMD5(str) {
  const K = new Int32Array(64);
  for (let i = 0; i < 64; i++) K[i] = (Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296)) | 0;
  const S = [7,12,17,22, 5,9,14,20, 4,11,16,23, 6,10,15,21];
  const msg = new TextEncoder().encode(str);
  const bitLenLo = (msg.length * 8) >>> 0;
  const bitLenHi = Math.floor(msg.length * 8 / 4294967296);
  const padded = new Uint8Array((((msg.length + 8) >> 6) + 1) * 64);
  padded.set(msg);
  padded[msg.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 8, bitLenLo, true);
  dv.setUint32(padded.length - 4, bitLenHi, true);
  let a0 = 0x67452301 | 0, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476 | 0;
  for (let off = 0; off < padded.length; off += 64) {
    const M = new Int32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getInt32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const tmp = D; D = C; C = B;
      const x = (A + F + K[i] + M[g]) | 0;
      const s = S[(i >> 4) * 4 + (i % 4)];
      const r = (x << s) | (x >>> (32 - s));
      B = (B + r) | 0;
      A = tmp;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  out.setInt32(0, a0, true); out.setInt32(4, b0, true); out.setInt32(8, c0, true); out.setInt32(12, d0, true);
  return Array.from(new Uint8Array(out.buffer), b => b.toString(16).padStart(2, '0')).join('');
}

        /* ===== v9.83: Unix timestamp-konverter ===== */
