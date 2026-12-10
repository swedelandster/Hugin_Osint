        function gtOverpassOpen() {
            var qbox = document.getElementById('gt-overpass-query');
            var query = (qbox && qbox.value.trim()) ? qbox.value.trim() : gtOverpassBuild();
            var url = 'https://overpass-turbo.eu/?Q=' + encodeURIComponent(query);
            window.open(url, '_blank', 'noopener');
        }
        function gtOverpassRows() {
            return (gtOverpassLastElements || []).map(function (el) {
                var tags = el.tags || {};
                var lat = el.lat != null ? el.lat : (el.center && el.center.lat);
                var lon = el.lon != null ? el.lon : (el.center && el.center.lon);
                return {
                    name: tags.name || tags['name:en'] || tags.brand || tags.operator || '',
                    type: el.type || '',
                    id: el.id != null ? el.id : '',
                    lat: (lat != null && isFinite(lat)) ? Number(lat) : '',
                    lon: (lon != null && isFinite(lon)) ? Number(lon) : '',
                    address: [tags['addr:street'], tags['addr:housenumber'], tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(' '),
                    tags: tags
                };
            });
        }
        function gtOverpassExportCSV() {
            var rows = gtOverpassRows();
            if (!rows.length) { gtOverpassStatus(gtD('gt-overpass-export-empty', 'Ingen resultater at eksportere – kør en forespørgsel først.')); return; }
            var cols = ['name', 'type', 'id', 'lat', 'lon', 'address'];
            var quote = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
            var csv = [cols.join(',')].concat(rows.map(function (r) {
                return cols.map(function (c) { return quote(r[c]); }).join(',');
            })).join('\n');
            gtDownload('overpass-results-' + new Date().toISOString().slice(0, 10) + '.csv', '\ufeff' + csv, 'text/csv;charset=utf-8');
            gtOverpassStatus(gtD('gt-overpass-export-done', 'Eksporterede {n} resultater.').replace('{n}', rows.length));
        }
        function gtOverpassExportGeoJSON() {
            var rows = gtOverpassRows();
            if (!rows.length) { gtOverpassStatus(gtD('gt-overpass-export-empty', 'Ingen resultater at eksportere – kør en forespørgsel først.')); return; }
            var features = rows.filter(function (r) { return r.lat !== '' && r.lon !== ''; }).map(function (r) {
                var props = { osm_type: r.type, osm_id: r.id, name: r.name, address: r.address };
                Object.keys(r.tags || {}).forEach(function (k) { if (!(k in props)) props[k] = r.tags[k]; });
                return { type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: props };
            });
            var fc = { type: 'FeatureCollection', features: features };
            gtDownload('overpass-results-' + new Date().toISOString().slice(0, 10) + '.geojson', JSON.stringify(fc, null, 2), 'application/geo+json');
            gtOverpassStatus(gtD('gt-overpass-export-done', 'Eksporterede {n} resultater.').replace('{n}', features.length));
        }
        window.gtOverpassBuild = gtOverpassBuild; window.gtOverpassRun = gtOverpassRun; window.gtOverpassOpen = gtOverpassOpen;
        window.gtOverpassExportCSV = gtOverpassExportCSV; window.gtOverpassExportGeoJSON = gtOverpassExportGeoJSON;
        window.gtMapClick = gtMapClick; window.gtToggleDark = gtToggleDark; window.gtUseOSM = gtUseOSM; window.gtUseEsri = gtUseEsri; window.gtRadius = gtRadius; window.gtRoute = gtRoute;

        let geoMapInstance = null;
        let geoLeafletLoading = null;
        function loadLeaflet() {
            if (window.L) return Promise.resolve();
            if (geoLeafletLoading) return geoLeafletLoading;
            geoLeafletLoading = new Promise((resolve, reject) => {
                /* Bundled Leaflet (text/plain vendor blocks) – no CDN, executed on first map use. */
                const cssEl = document.getElementById('od-vendor-leaflet-css');
                if (cssEl && !document.getElementById('leaflet-css')) {
                    const st = document.createElement('style'); st.id='leaflet-css'; st.textContent = cssEl.textContent;
                    document.head.appendChild(st);
                }
                const jsEl = document.getElementById('od-vendor-leaflet');
                if (jsEl) {
                    try { const sc = document.createElement('script'); sc.textContent = jsEl.textContent; document.head.appendChild(sc); sc.remove(); }
                    catch (e) { reject(new Error('Could not load map library')); return; }
                    if (window.L) resolve(); else reject(new Error('Could not load map library'));
                } else {
                    reject(new Error('Could not load map library'));
                }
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
                /* v9.526: DNSSEC-status – AD-flag fra resolveren plus DS/DNSKEY-poster */
                let dnssec='DNSSEC:\nAD (validated by resolver): ?\nDS: check failed\nDNSKEY: check failed';
                try {
                    const rq=async type=>{ const r=await odFetch('https://dns.google/resolve?name='+encodeURIComponent(domain)+'&type='+type+'&do=1'); return r.json(); };
                    const ds=await rq('DS'), dk=await rq('DNSKEY');
                    const dsLines=(ds.Answer||[]).map(a=>a.data).filter(function(t){ return /^\d+\s+\d+\s+\d+\s/.test(String(t).trim()); });
                    const dkLines=(dk.Answer||[]).map(a=>a.data).filter(function(t){ return /^\d+\s+\d+\s+\d+\s/.test(String(t).trim()); });
                    const algs=[];
                    dkLines.forEach(function(t){
                        const f=String(t).trim().split(/\s+/);
                        if(algs.indexOf(f[2])<0) algs.push(f[2]);
                    });
                    dnssec='DNSSEC:\nAD (validated by resolver): '+((ds.AD||dk.AD)?'yes':'no')
                        +'\nDS: '+(dsLines.length?dsLines.join('\n    '):'none')
                        +'\nDNSKEY: '+(dkLines.length?dkLines.length+' key(s) · algorithm(s): '+algs.join(', '):'none');
                } catch(e){}
                out.textContent=results.join('\n\n')+'\n\n'+dnssec;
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
        function tsOut(t) { document.getElementById('ts-output').textContent = t; }
        function tsNow() { tsOut('Unix: ' + Math.floor(Date.now() / 1000) + '\nISO (UTC): ' + new Date().toISOString()); }
        function tsDecode() {
            const v = document.getElementById('ts-input').value.trim();
            if (!v) { tsOut('—'); return; }
            if (/^\d{10}$/.test(v)) {
                const d = new Date(Number(v) * 1000);
                tsOut('Unix: ' + v + '\nUTC: ' + d.toISOString().replace('T', ' ').replace(/\.\d+Z$/, '') + ' UTC\nLokal: ' + d.toLocaleString());
            } else {
                const d = new Date(v);
                if (isNaN(d)) { tsOut('Ugyldigt input'); return; }
                tsOut('Unix: ' + Math.floor(d.getTime() / 1000) + '\nISO (UTC): ' + d.toISOString());
            }
        }
        function tsEncode() {
            const v = document.getElementById('ts-input').value.trim();
            const d = new Date(v);
            if (isNaN(d)) { tsOut('Ugyldigt input'); return; }
            tsOut('Unix: ' + Math.floor(d.getTime() / 1000) + '\nISO (UTC): ' + d.toISOString());
        }

        /* ===== v9.440: OSINT Timestamp-dekoder (lokal, ingen netværk) ===== */
        var OD_TSDEC_LAST = [];
        function odTsDecEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
        function odTsDecStatus(msg, err){ var el=document.getElementById('od-tsdec-status'); if(!el) return; el.style.color=err?'#f87171':'var(--text-muted)'; el.textContent=msg||''; }
        function odTsDecPad(n,w){ return String(n).padStart(w||2,'0'); }
        function odTsDecIso(d){ if(!(d instanceof Date)||isNaN(d)) return ''; return d.toISOString().replace('T',' ').replace(/\.\d+Z$/,' UTC'); }
        function odTsDecLocal(d){ if(!(d instanceof Date)||isNaN(d)) return ''; try { return d.toLocaleString(undefined,{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',timeZoneName:'short'}); } catch(e){ return d.toLocaleString(); } }
        function odTsDecValid(d){ return d instanceof Date && !isNaN(d.getTime()) && d.getUTCFullYear()>=1970 && d.getUTCFullYear()<=2100; }
        function odTsDecConf(base, src){ var c=base; if(src==='explicit') c+=18; if(src==='text') c-=10; return Math.max(10, Math.min(99,c)); }
        function odTsDecAdd(out, seen, item){
            if(!item || !odTsDecValid(item.date)) return;
            var ms=item.date.getTime();
            var key=item.type+'|'+ms+'|'+(item.value||'');
            if(seen[key]) return; seen[key]=1;
            out.push({type:item.type, confidence:odTsDecConf(item.confidence||60,item.source), value:String(item.value||''), iso:odTsDecIso(item.date), local:odTsDecLocal(item.date), ms:ms, note:item.note||''});
        }
        function odTsDecB64UrlToBytes(s){
            try {
                s=String(s||'').replace(/-/g,'+').replace(/_/g,'/');
                while(s.length%4) s+='=';
                var bin=atob(s);
                var arr=[]; for(var i=0;i<bin.length;i++) arr.push(bin.charCodeAt(i));
                return arr;
            } catch(e){ return null; }
        }
        function odTsDecGoogleEi(raw){
            var m=String(raw||'').match(/[?&]ei=([A-Za-z0-9_-]+)/) || String(raw||'').match(/\bei=([A-Za-z0-9_-]{8,})\b/);
            if(!m) return null;
            var bytes=odTsDecB64UrlToBytes(m[1]); if(!bytes || bytes.length<4) return null;
            var secs=((bytes[0]<<24)|(bytes[1]<<16)|(bytes[2]<<8)|bytes[3])>>>0;
            var d=new Date(secs*1000);
            if(!odTsDecValid(d)) return null;
            return {type:'Google ei', date:d, value:m[1], confidence:88, note:'Første 4 bytes af base64url-dekodet ei-parameter'};
        }
        function odTsDecFromNum(n, source, raw){
            var out=[]; if(!isFinite(n)) return out;
            var abs=Math.abs(n);
            var push=function(type,ms,conf,note){ var d=new Date(ms); if(odTsDecValid(d)) out.push({type:type,date:d,value:raw!=null?raw:String(n),confidence:conf,source:source,note:note||''}); };
            if(Number.isInteger(n) && abs>=1e16 && abs<1e20){ push('Unix nanosekunder', n/1e6, 62, 'Heltal tolket som ns siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e14 && abs<1e17){ push('Unix mikrosekunder', n/1e3, 72, 'Heltal tolket som µs siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e11 && abs<1e14){ push('Unix millisekunder', n, 82, 'Heltal tolket som ms siden Unix-epoch'); }
            if(Number.isInteger(n) && abs>=1e9 && abs<1e11){ push('Unix sekunder', n*1000, 92, 'Heltal tolket som sekunder siden Unix-epoch'); }
            // Twitter/Discord Snowflake
            if(Number.isInteger(n) && abs>=4194304){
                var sfMs;
                try { sfMs = Number((BigInt(String(raw!=null?raw:n)) >> 22n) + 1420070400000n); } catch(e){ sfMs = Math.floor(n/4194304)+1420070400000; }
                var sf=new Date(sfMs);
                if(odTsDecValid(sf)) out.push({type:'Twitter/Discord Snowflake', date:sf, value:raw!=null?raw:String(n), confidence:78, source:source, note:'(id >> 22) + 1420070400000 ms'});
            }
            // Chrome/WebKit microseconds since 1601-01-01
            if(Number.isInteger(n) && abs>=1e16 && abs<2e17){
                var chromeMs=(n/1000)-11644473600000;
                var cd=new Date(chromeMs);
                if(odTsDecValid(cd)) out.push({type:'Chrome/WebKit', date:cd, value:raw!=null?raw:String(n), confidence:68, source:source, note:'Mikrosekunder siden 1601-01-01'});
            }
            // Windows FILETIME: 100ns since 1601-01-01
            if(Number.isInteger(n) && abs>=1e17){
                try {
                    var ftMs=Number((BigInt(String(raw!=null?raw:n))/10000n)-11644473600000n);
                    var fd=new Date(ftMs);
                    if(odTsDecValid(fd)) out.push({type:'Windows FILETIME', date:fd, value:raw!=null?raw:String(n), confidence:58, source:source, note:'100-nanosekund-intervaller siden 1601-01-01'});
                } catch(e){}
            }
            return out;
        }
        function odTsDecParseDateString(s){
            var v=String(s||'').trim(); if(!v) return null;
            // ISO-ish / RFC-like
            var d=new Date(v);
            if(odTsDecValid(d)) return d;
            // YYYYMMDDHHmmss (Wayback)
            var m=v.match(/\b(20\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\b/);
            if(m){ d=new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6])); if(odTsDecValid(d)) return {date:d, note:'Wayback/kompakt YYYYMMDDHHmmss (UTC)'}; }
            return null;
        }
        function odTsDecCollect(input){
            var text=String(input||'').trim();
            var out=[], seen={};
            if(!text) return out;
            // explicit numeric input
            if(/^[+-]?\d{10,20}(?:\.\d+)?$/.test(text)){
                var n=Number(text);
                odTsDecFromNum(n,'explicit',text).forEach(function(it){ odTsDecAdd(out,seen,it); });
            }
            // explicit date
            var pd=odTsDecParseDateString(text);
            if(pd && pd.date) odTsDecAdd(out,seen,{type:'Datoformat',date:pd.date,value:text,confidence:95,source:'explicit',note:pd.note||'Fortolket dato'});
            else if(pd) odTsDecAdd(out,seen,{type:'Datoformat',date:pd,value:text,confidence:92,source:'explicit',note:'Fortolket dato'});

            // Google ei
            var ei=odTsDecGoogleEi(text);
            if(ei){ ei.source='text'; odTsDecAdd(out,seen,ei); }

            // URL params and common fields
            var paramRe=/[?&/#;](?:t|ts|timestamp|time|date|created_at|updated_at|published_at|posted_at|since|until|before|after)=([^&#\s]+)/ig, pm;
            while((pm=paramRe.exec(text))){
                var pv=decodeURIComponent(pm[1]||'');
                if(/^[+-]?\d{10,20}$/.test(pv)) odTsDecFromNum(Number(pv),'text',pv).forEach(function(it){ it.note=(it.note?it.note+' · ':'')+'URL/parameter'; odTsDecAdd(out,seen,it); });
                var pvd=odTsDecParseDateString(pv); if(pvd && pvd.date) odTsDecAdd(out,seen,{type:'Dato i parameter',date:pvd.date,value:pv,confidence:84,source:'text'});
                else if(pvd) odTsDecAdd(out,seen,{type:'Dato i parameter',date:pvd,value:pv,confidence:84,source:'text'});
            }

            // Wayback URL timestamps
            var wbRe=/web\.archive\.org\/web\/(\d{14})\//ig, wm;
            while((wm=wbRe.exec(text))){
                var wd=odTsDecParseDateString(wm[1]);
                if(wd && wd.date) odTsDecAdd(out,seen,{type:'Wayback',date:wd.date,value:wm[1],confidence:96,source:'text',note:'UTC fra Wayback URL'});
            }

            // Tweet/Discord/status IDs in URLs or raw
            var idRe=/status\/(\d{13,20})|discord(?:app)?\.com\/channels\/\d+\/\d+\/(\d{13,20})|\b(\d{17,20})\b/g, im;
            while((im=idRe.exec(text))){
                var idv=im[1]||im[2]||im[3]; if(!idv) continue;
                // avoid plain unix seconds being treated as snowflake too aggressively
                if(idv.length>=17) odTsDecFromNum(Number(idv),'text',idv).forEach(function(it){ if(it.type.indexOf('Snowflake')>-1||it.type.indexOf('Unix')>-1) odTsDecAdd(out,seen,it); });
            }

            // Generic numeric tokens in text
            var numRe=/\b[+-]?\d{10,20}\b/g, nm;
            while((nm=numRe.exec(text))){
                var nv=nm[0];
                if(/^1[3-9]\d{8,12}$/.test(nv) || nv.length===10 || nv.length===13 || nv.length===16 || nv.length===19){
                    odTsDecFromNum(Number(nv),'text',nv).forEach(function(it){ odTsDecAdd(out,seen,it); });
                }
            }

            // ISO/RFC date strings in text
            var dateRe=/\b\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?\b|\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+\d{1,2}\s+[A-Za-z]{3}\s+\d{4}\s+\d{2}:\d{2}:\d{2}(?:\s+[+-]\d{4}| GMT)?\b/g, dm;
            while((dm=dateRe.exec(text))){
                var dv=dm[0]; var dd=new Date(dv);
                if(odTsDecValid(dd)) odTsDecAdd(out,seen,{type:'Datoformat',date:dd,value:dv,confidence:90,source:'text',note:'Fundet i tekst'});
            }

            out.sort(function(a,b){ return b.confidence-a.confidence || a.ms-b.ms || a.type.localeCompare(b.type); });
            return out;
        }
