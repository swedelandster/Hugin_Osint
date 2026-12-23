        /* v9.509: visible full backup & restore */
        (function () {
            'use strict';
            var T = { en: { title: 'Full backup & restore', backup: 'Download full backup', restore: 'Restore backup', hint: 'The backup contains all browser data. You can choose encryption when downloading. Restoring overwrites all current data.', warn: 'Restoring overwrites all current data. Continue?', empty: 'Backup function is not available.' } };
            function lang() { try { var s = odLsGet('dork_engine_lang'); if (s) return s; } catch (e) { } var e = document.getElementById('languageSelect'); return (e && e.value) || 'en'; }
            function t() { return T[lang()] || T.en; }
            function render() {
                var box = document.getElementById('od-backup-ui'); if (!box) return;
                var d = t();
                box.innerHTML = '<h4>' + d.title + '</h4>' +
                    '<div class="od-backup-row"><button type="button" class="btn btn-sm btn-secondary" id="od-bak-full">' + d.backup + '</button>' +
                    '<button type="button" class="btn btn-sm btn-secondary" id="od-bak-restore">' + d.restore + '</button>' +
                    '<input type="file" id="od-bak-file" accept=".json,application/json" hidden></div>' +
                    '<p class="od-backup-hint">' + d.hint + '</p>';
                var full = document.getElementById('od-bak-full');
                if (full) full.addEventListener('click', function () {
                    if (typeof window.odFullBackup === 'function') window.odFullBackup();
                    else if (window.odToast) odToast(d.empty, 'err');
                });
                var btn = document.getElementById('od-bak-restore');
                var file = document.getElementById('od-bak-file');
                if (btn && file) btn.addEventListener('click', async function () {
                    var odOk = window.odAsk ? await window.odAsk(d.warn, { danger: true, title: 'Restore backup' }) : window.confirm(d.warn);
                    if (!odOk) return;
                    file.click();
                });
                if (file) file.addEventListener('change', function () {
                    if (typeof window.odFullRestore === 'function') window.odFullRestore(this);
                });
            }
            window.odBackupRender = render;
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(render, 0); });
            else setTimeout(render, 0);
        })();
/* updated by tools/check-engines.js --write-src; empty until first CI run */
window.OD_ENGINE_HEALTH = {};
/* v9.516: Live OSINT layers + OSIRIS launcher (USGS, EONET, TfL CCTV, OpenSky, conflicts). */
(function () {
  'use strict';
  var D = { en: { title:'Live OSINT layers', intro:'Live layers directly on the map. Enable a layer and the markers are fetched from the source.', osirisTitle:'OSIRIS', osirisHint:'Open the full OSIRIS dashboard (flights, CCTV, conflict, news and more). The live site cannot be embedded, so it opens in a new tab. If you self-host OSIRIS, enter your local URL.', open:'Open OSIRIS', flightsNote:'Flights and satellites need a proxy or OSIRIS; CCTV, earthquakes, fires and weather load directly.', layers:'Layers', quakes:'Earthquakes', wildfires:'Wildfires', weather:'Severe weather', conflicts:'Conflict zones', flights:'Flights', cctv:'CCTV (London)', refresh:'Refresh', auto:'Auto-refresh', off:'Off', min:'min', time:'Time window', h1:'1 hour', h24:'24 hours', d7:'7 days', proxy:'Use CORS proxy', proxyHint:'Flights (OpenSky) need a CORS proxy from API & Proxy. CCTV, earthquakes, fires and weather load directly.', noProxy:'Flights need a CORS proxy – set it under API & Proxy.', updated:'Updated {t}', loading:'Loading', ready:'Ready – enable a layer.', none:'No data right now.', error:'Could not fetch', export:'Export GeoJSON', attribution:'Sources: USGS · NASA EONET · TfL JamCams · OpenSky · OSIRIS conflict zones (MIT). Tiles: Esri/OSM.', mapOffline:'The map cannot be shown – data is still fetched and can be exported.', source:'Source', magnitude:'Magnitude', depth:'Depth', severity:'Severity', high:'High', elevated:'Elevated', count:'{n} points', flightAlt:'Altitude', flightSpeed:'Speed', camera:'Camera', openStream:'Open stream' } };
  var EXTRA = { en:{iss:'ISS (live)',cctv_ca:'CCTV (California)',saveCase:'Save to case',loadCase:'Load from case',noCase:'No active case.',saved:'Layers saved to the case.',loaded:'Layers loaded from the case.',noSaved:'No saved layers for this case.'} };
  var LAYERS = ['quakes', 'wildfires', 'weather', 'conflicts', 'flights', 'cctv', 'cctv_ca', 'iss'];
  var STORE = 'od_live_layers_v1', URLKEY = 'od_osiris_url';
  var state = {}, groups = {}, counts = { quakes:0, wildfires:0, weather:0, conflicts:0, flights:0, cctv:0, cctv_ca:0, iss:0 }, data = [], timer = null, refreshMin = 10, timeRange = 24, useProxy = false, bound = false, zoomBound = false, zoomTimer = null;
  var USGS = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/';
  var QUAKE_FEED = { 1: 'all_hour.geojson', 24: '2.5_day.geojson', 168: '4.5_week.geojson' };
  var EONET_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100&category=';
  var CCTV_URL = 'https://api.tfl.gov.uk/Place/Type/JamCam';
  var CALTRANS_URL = 'https://cwwp2.dot.ca.gov/data/d3/cctv/cctvStatusD03.json';
  var ISS_URL = 'https://api.wheretheiss.at/v1/satellites/25544';
  var CASE_STATE = 'od_live_case_state_v1';
  var ZONES = [
    ['Ukraine', 49.0, 32.0, 'high'], ['Gaza', 31.4, 34.4, 'high'], ['Sudan', 15.5, 30.5, 'high'], ['Myanmar', 19.8, 96.0, 'high'],
    ['DRC', -2.5, 23.0, 'high'], ['Yemen', 15.5, 48.0, 'high'], ['Syria', 35.0, 38.5, 'high'], ['Lebanon', 33.9, 35.9, 'high'],
    ['Sahel', 15.0, 0.0, 'high'], ['Somalia', 5.0, 46.0, 'high'], ['Red Sea', 15.0, 41.0, 'high'], ['Taiwan Strait', 24.0, 119.5, 'elevated'],
    ['Korean DMZ', 38.0, 127.0, 'elevated'], ['Iraq', 33.0, 44.0, 'elevated'], ['Ethiopia', 9.0, 40.0, 'elevated']
  ];
  function lang() { try { var s = localStorage.getItem('dork_engine_lang'); if (s && D[s]) return s; } catch (e) {} var e = document.getElementById('languageSelect'); return (e && D[e.value]) ? e.value : 'en'; }
  function t(k) { var e = (typeof EXTRA === 'object' && EXTRA) || {}; if (typeof e[k] === 'string') return e[k]; var d = D.en || {}; return d[k] == null ? k : d[k]; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function loadState() { try { var o = JSON.parse(localStorage.getItem(STORE) || '{}'); LAYERS.forEach(function (k) { state[k] = !!o[k]; }); refreshMin = Number(o.refresh) || 0; timeRange = [1,24,168].indexOf(Number(o.time)) >= 0 ? Number(o.time) : 24; useProxy = !!o.proxy; } catch (e) { LAYERS.forEach(function (k) { state[k] = false; }); } }
  function saveState() { try { var o = {}; LAYERS.forEach(function (k) { o[k] = !!state[k]; }); o.refresh = refreshMin; o.time = timeRange; o.proxy = useProxy; localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }
  function els(id) { return document.getElementById(id); }
  function status(msg, cls) { var s = els('od-live-status'); if (s) { s.textContent = msg; s.className = 'od-live-status ' + (cls || ''); } }
  function osirisURL() { var e = els('od-osiris-url'); var v = (e && e.value || '').trim() || 'https://osirisai.live'; if (!/^https?:\/\//i.test(v)) v = 'https://' + v; return v; }
  function saveURL() { try { localStorage.setItem(URLKEY, osirisURL()); } catch (e) {} }
  function render() {
    var b = els('od-live-body'); if (!b) return;
    var title = els('od-live-title'); if (title) title.textContent = t('title');
    var savedURL = 'https://osirisai.live'; try { savedURL = localStorage.getItem(URLKEY) || savedURL; } catch (e) {}
    var btns = LAYERS.map(function (k) {
      return '<button type="button" class="od-live-btn' + (state[k] ? ' on' : '') + '" data-layer="' + k + '"><span class="od-live-dot"></span>' + esc(t(k)) + '<span class="od-live-n" id="od-live-n-' + k + '">' + (counts[k] || 0) + '</span></button>';
    }).join('');
    b.innerHTML =
      '<p class="od-live-intro">' + esc(t('intro')) + '</p>' +
      '<div class="od-live-block"><div class="od-live-h">◈ ' + esc(t('osirisTitle')) + '</div><p>' + esc(t('osirisHint')) + '</p>' +
      '<div class="od-live-row"><input type="url" id="od-osiris-url" aria-label="OSIRIS server URL" value="' + esc(savedURL) + '" spellcheck="false" autocomplete="off"/><button type="button" class="btn btn-primary btn-sm" id="od-osiris-open">' + esc(t('open')) + '</button></div>' +
      '<p class="od-live-note">' + esc(t('flightsNote')) + '</p></div>' +
      '<div class="od-live-h">' + esc(t('layers')) + '</div><div class="od-live-grid">' + btns + '</div>' +
      '<div class="od-live-row od-live-actions"><button type="button" class="btn btn-secondary btn-sm" id="od-live-refresh">↻ ' + esc(t('refresh')) + '</button>' +
      '<label class="od-live-auto">' + esc(t('auto')) + ' <select id="od-live-auto">' +
      [0, 5, 10, 15].map(function (m) { return '<option value="' + m + '"' + (refreshMin === m ? ' selected' : '') + '>' + (m ? m + ' ' + t('min') : t('off')) + '</option>'; }).join('') + '</select></label>' +
      '<label class="od-live-auto">' + esc(t('time')) + ' <select id="od-live-time">' +
      [[1,t('h1')],[24,t('h24')],[168,t('d7')]].map(function (x) { return '<option value="' + x[0] + '"' + (timeRange === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>' +
      '<label class="od-live-auto od-live-proxy"><input type="checkbox" id="od-live-proxy"' + (useProxy ? ' checked' : '') + '/> ' + esc(t('proxy')) + '</label>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-export">' + esc(t('export')) + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-save">' + esc(t('saveCase')) + '</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" id="od-live-load">' + esc(t('loadCase')) + '</button></div>' +
      '<p class="od-live-note">' + esc(t('proxyHint')) + '</p>' +
      '<div id="od-live-status" class="od-live-status"></div><p class="od-live-note">' + esc(t('attribution')) + '</p>';
    paintCounts();
    var u = els('od-osiris-url'); if (u) u.addEventListener('change', saveURL);
    var op = els('od-osiris-open'); if (op) op.addEventListener('click', function () { saveURL(); try { window.open(osirisURL(), '_blank', 'noopener'); } catch (e) {} });
    b.querySelectorAll('.od-live-btn').forEach(function (x) { x.addEventListener('click', function () { toggle(x.getAttribute('data-layer')); }); });
    var rf = els('od-live-refresh'); if (rf) rf.addEventListener('click', function () { loadAll(true); });
    var au = els('od-live-auto'); if (au) au.addEventListener('change', function () { refreshMin = Number(au.value) || 0; saveState(); schedule(); });
    var tm = els('od-live-time'); if (tm) tm.addEventListener('change', function () { timeRange = Number(tm.value) || 24; saveState(); ['quakes', 'wildfires', 'weather'].forEach(function (k) { if (state[k]) loadLayer(k).catch(function (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); }); }); });
    var px = els('od-live-proxy'); if (px) px.addEventListener('change', function () { useProxy = !!px.checked; saveState(); if (state.flights) loadLayer('flights').catch(function (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); }); });
    var ex = els('od-live-export'); if (ex) ex.addEventListener('click', exportGeoJSON);
    var sv = els('od-live-save'); if (sv) sv.addEventListener('click', saveToCase);
    var ld = els('od-live-load'); if (ld) ld.addEventListener('click', loadFromCase);
    status(data.length ? t('updated').replace('{t}', new Date().toLocaleTimeString()) : t('ready'));
  }
  function paintCounts() {
    LAYERS.forEach(function (k) { var n = els('od-live-n-' + k); if (n) n.textContent = counts[k] || 0; });
    var total = LAYERS.reduce(function (a, k) { return a + (counts[k] || 0); }, 0);
    var c = els('od-live-count'); if (c) c.textContent = total;
    var body = els('od-live-body'); if (body) body.querySelectorAll('.od-live-btn').forEach(function (b) { b.classList.toggle('on', !!state[b.getAttribute('data-layer')]); });
  }
  function schedule() { if (timer) { clearInterval(timer); timer = null; } if (refreshMin > 0) timer = setInterval(function () { if (!document.hidden && els('od-live-card') && els('od-live-card').open) loadAll(); }, refreshMin * 60000); }
  function proxyBase() { var e = els('api-proxy-url'); return (e && e.value || '').trim(); }
  function maybeProxy(url) { if (!useProxy) return url; var p = proxyBase(); return p ? p + encodeURIComponent(url) : url; }
  function bindZoom() {
    if (!gtMap || zoomBound) return; zoomBound = true;
    gtMap.on('zoomend', function () {
      if (zoomTimer) clearTimeout(zoomTimer);
      zoomTimer = setTimeout(function () {
        ['flights', 'cctv'].forEach(function (k) { if (state[k]) draw(k, data.filter(function (f) { return f.properties.layer === k; })); });
      }, 220);
    });
  }
  async function ensureMap() { try { if (typeof gtEnsureMap === 'function') { var m = await gtEnsureMap(); bindZoom(); return m; } } catch (e) {} return null; }
  function pointFeature(layer, lat, lon, props) { return { type:'Feature', geometry:{ type:'Point', coordinates:[lon, lat] }, properties: Object.assign({ layer:layer }, props) }; }
  async function fetchJSON(url) {
    var ctrl = new AbortController(), moment = setTimeout(function () { ctrl.abort(); }, 15000);
    try { var r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(moment); }
  }
  function cutoff() { return Date.now() - timeRange * 3600000; }
  function quakeFeatures(j) {
    var out = [], cut = cutoff();
    (j.features || []).forEach(function (f) {
      var p = f.properties || {}, c = (f.geometry || {}).coordinates || [];
      if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) return;
      if (p.time && p.time < cut) return;
      out.push(pointFeature('quakes', c[1], c[0], { title: p.place || 'Earthquake', mag: p.mag, depth: c[2], time: p.time, url: p.url }));
    });
    return out;
  }
  function eonetFeatures(j, layer) {
    /* v9.613: EONET events are open events, often older than the quake time window –
       do not filter them by time or every wildfire disappears. */
    var out = [];
    (j.events || []).forEach(function (ev) {
      var geo = (ev.geometry || []).slice(-1)[0]; if (!geo) return;
      var lat = null, lon = null, cs = geo.coordinates;
      if (geo.type === 'Point') { lon = cs[0]; lat = cs[1]; }
      else if (geo.type === 'Polygon' && cs[0]) { var a = cs[0]; lon = a.reduce(function (s, x) { return s + x[0]; }, 0) / a.length; lat = a.reduce(function (s, x) { return s + x[1]; }, 0) / a.length; }
      else if (geo.type === 'MultiPolygon' && cs[0] && cs[0][0]) { var b = cs[0][0]; lon = b.reduce(function (s, x) { return s + x[0]; }, 0) / b.length; lat = b.reduce(function (s, x) { return s + x[1]; }, 0) / b.length; }
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var src = (ev.sources && ev.sources[0] && ev.sources[0].url) || '';
      out.push(pointFeature(layer, lat, lon, { title: ev.title || 'Event', category: ((ev.categories && ev.categories[0]) || {}).title || '', date: geo.date || '', magnitude: geo.magnitudeValue, unit: geo.magnitudeUnit, url: src, eonet: ev.id }));
    });
    return out;
  }
  function conflictFeatures() { return ZONES.map(function (z) { return pointFeature('conflicts', z[1], z[2], { title:z[0], severity:z[3] }); }); }
  function cctvFeatures(j) {
    return (Array.isArray(j) ? j : []).map(function (c) {
      var p = {}; (c.additionalProperties || []).forEach(function (x) { if (x && x.key) p[x.key] = x.value; });
      var lat = Number(c.lat), lon = Number(c.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return pointFeature('cctv', lat, lon, { title: c.commonName || c.id || 'Camera', image: p.imageUrl || '', video: p.videoUrl || '', camera: c.id || '' });
    }).filter(Boolean);
  }
  function flightFeatures(j) {
    return (j.states || []).slice(0, 400).map(function (s) {
      var lon = s[5], lat = s[6];
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return pointFeature('flights', lat, lon, { title: String(s[1] || s[0] || '').trim() || String(s[0] || ''), country: s[2] || '', alt: s[7], speed: s[9], heading: s[10], icao: s[0] || '' });
    }).filter(Boolean);
  }
  async function fetchFlights() {
    if (!proxyBase()) throw new Error(t('noProxy'));
    if (!gtMap || !gtMap.getBounds) throw new Error(t('mapOffline'));
    var b = gtMap.getBounds();
    var url = 'https://opensky-network.org/api/states/all?lamin=' + b.getSouth().toFixed(3) + '&lomin=' + b.getWest().toFixed(3) + '&lamax=' + b.getNorth().toFixed(3) + '&lomax=' + b.getEast().toFixed(3);
    return flightFeatures(await fetchJSON(maybeProxy(url)));
  }
  function caltransFeatures(j) {
    var out = [];
    ((j && j.data) || []).forEach(function (row) {
      var c = row && row.cctv; if (!c || !c.location) return;
      if (String(c.inService) === 'false') return;
      var lat = Number(c.location.latitude), lon = Number(c.location.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var img = (c.imageData && c.imageData.static && c.imageData.static.currentImageURL) || '';
      var vid = (c.imageData && c.imageData.streamingVideoURL) || '';
      out.push(pointFeature('cctv_ca', lat, lon, { title: c.location.locationName || c.location.nearbyPlace || 'Camera', image: img, video: vid, camera: 'Caltrans ' + (c.location.district || '') }));
    });
    return out;
  }
  async function issFeatures() {
    var j = await fetchJSON(ISS_URL);
    var lat = Number(j.latitude), lon = Number(j.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    return [pointFeature('iss', lat, lon, { title: 'ISS', alt: j.altitude, speed: j.velocity, url: 'https://wheretheiss.at/' })];
  }
  function caseId() { try { return localStorage.getItem('od-case-active') || ''; } catch (e) { return ''; } }
  function saveToCase() {
    var id = caseId(); if (!id) { status(t('noCase'), 'warn'); return; }
    var st = { layers: {}, time: timeRange, refresh: refreshMin, proxy: useProxy };
    LAYERS.forEach(function (k) { st.layers[k] = !!state[k]; });
    try { if (gtMap && gtMap.getCenter) { var c = gtMap.getCenter(); st.center = [c.lat, c.lng]; st.zoom = gtMap.getZoom(); } } catch (e) { }
    var all = {}; try { all = JSON.parse(localStorage.getItem(CASE_STATE) || '{}'); } catch (e) { }
    all[id] = st; try { localStorage.setItem(CASE_STATE, JSON.stringify(all)); } catch (e) { }
    status(t('saved'));
  }
  async function loadFromCase() {
    var id = caseId(); if (!id) { status(t('noCase'), 'warn'); return; }
    var all = {}; try { all = JSON.parse(localStorage.getItem(CASE_STATE) || '{}'); } catch (e) { }
    var st = all[id]; if (!st) { status(t('noSaved'), 'warn'); return; }
    timeRange = [1,24,168].indexOf(Number(st.time)) >= 0 ? Number(st.time) : 24; refreshMin = Number(st.refresh) || 0; useProxy = !!st.proxy;
    LAYERS.forEach(function (k) { state[k] = !!(st.layers && st.layers[k]); });
    saveState(); render(); await ensureMap();
    if (gtMap && st.center && st.zoom && gtMap.setView) { try { gtMap.setView(st.center, st.zoom); } catch (e) { } }
    await loadAll(true); status(t('loaded'));
  }
  function popup(f) {
    var p = f.properties, h = '<b>' + esc(p.title) + '</b>';
    if (p.mag != null) h += '<br>' + esc(t('magnitude')) + ': ' + esc(p.mag) + (p.depth != null ? ' · ' + esc(t('depth')) + ': ' + esc(p.depth) + ' km' : '');
    if (p.category) h += '<br>' + esc(p.category) + (p.magnitude != null ? ' · ' + esc(p.magnitude) + ' ' + esc(p.unit || '') : '');
    if (p.severity) h += '<br>' + esc(t('severity')) + ': ' + esc(t(p.severity));
    if (p.country) h += '<br>' + esc(p.country);
    if (p.alt != null) h += '<br>' + esc(t('flightAlt')) + ': ' + esc(Math.round(p.alt)) + ' m';
    if (p.speed != null) h += ' · ' + esc(t('flightSpeed')) + ': ' + esc(Math.round(p.speed * 3.6)) + ' km/h';
    if (p.camera) h += '<br><small>' + esc(t('camera')) + ': ' + esc(p.camera) + '</small>';
    if (p.speed != null && !p.speedUnit) h += '<br>' + esc(t('flightSpeed')) + ': ' + esc(Math.round(p.speed)) + ' m/s';
    if (p.date) h += '<br><small>' + esc(String(p.date).slice(0, 10)) + '</small>';
    if (p.image) h += '<br><img src="' + esc(p.image) + '" alt="" loading="lazy" style="width:220px;max-width:100%;border-radius:5px;margin-top:8px"/>';
    if (p.video) h += '<br><a href="' + esc(p.video) + '" target="_blank" rel="noopener">' + esc(t('openStream')) + ' ↗</a>';
    if (p.url) h += '<br><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(t('source')) + ' ↗</a>';
    return h;
  }
  function clusterIcon(n) { return L.divIcon({ className: '', html: '<div class="od-live-cluster">' + n + '</div>', iconSize: [36, 36], iconAnchor: [18, 18] }); }
  function planeIcon() { return L.divIcon({ className: '', html: '<div class="od-live-plane">✈</div>', iconSize: [22, 22], iconAnchor: [11, 11] }); }
  function draw(layer, feats) {
    if (!window.L || !gtMap) return false;
    if (groups[layer]) { try { gtMap.removeLayer(groups[layer]); } catch (e) {} }
    groups[layer] = L.layerGroup().addTo(gtMap);
    var z = gtMap.getZoom(), clusterable = (layer === 'cctv' || layer === 'cctv_ca' || layer === 'flights');
    var cell = !clusterable ? 0 : z >= 9 ? 0 : z >= 7 ? 0.5 : z >= 5 ? 2 : 8;
    var buckets = {}, singles = [];
    if (cell > 0) {
      feats.forEach(function (f) {
        var c = f.geometry.coordinates, k = Math.floor((c[1] + 90) / cell) + ':' + Math.floor((c[0] + 180) / cell);
        (buckets[k] = buckets[k] || []).push(f);
      });
      Object.keys(buckets).forEach(function (k) {
        var arr = buckets[k];
        if (arr.length === 1) { singles.push(arr[0]); return; }
        var lat = 0, lon = 0;
        arr.forEach(function (f) { lat += f.geometry.coordinates[1]; lon += f.geometry.coordinates[0]; });
        L.marker([lat / arr.length, lon / arr.length], { icon: clusterIcon(arr.length) }).on('click', function () { gtMap.setView([lat / arr.length, lon / arr.length], Math.min(13, gtMap.getZoom() + 2)); }).addTo(groups[layer]);
      });
      singles.forEach(function (f) { addPoint(layer, f); });
    } else feats.forEach(function (f) { addPoint(layer, f); });
    return true;
  }
  function addPoint(layer, f) {
    var c = f.geometry.coordinates, p = f.properties;
    if (layer === 'flights') {
      L.marker([c[1], c[0]], { icon: planeIcon() }).bindPopup(popup(f)).addTo(groups[layer]);
      return;
    }
    var col = layer === 'quakes' ? (p.mag >= 6 ? '#ff3b5c' : p.mag >= 4.5 ? '#fbbf24' : '#3dff9a') : layer === 'wildfires' ? '#ff6b35' : layer === 'weather' ? '#a78bfa' : layer === 'cctv' ? '#22d3ee' : layer === 'cctv_ca' ? '#f59e0b' : layer === 'iss' ? '#e879f9' : (p.severity === 'high' ? '#ff3b5c' : '#fbbf24');
    var rad = layer === 'quakes' ? Math.max(4, Math.min(12, (Number(p.mag) || 2.5) * 1.7)) : layer === 'conflicts' ? 9 : layer === 'cctv' ? 6 : 6;
    L.circleMarker([c[1], c[0]], { radius: rad, color: col, weight: 1.5, fillColor: col, fillOpacity: 0.45 }).bindPopup(popup(f)).addTo(groups[layer]);
  }
  async function loadLayer(layer) {
    if (!state[layer]) return;
    status(t('loading') + ' · ' + t(layer));
    var feats = [];
    if (layer === 'quakes') feats = quakeFeatures(await fetchJSON(USGS + (QUAKE_FEED[timeRange] || QUAKE_FEED[24])));
    else if (layer === 'wildfires') feats = eonetFeatures(await fetchJSON(EONET_URL + 'wildfires'), 'wildfires');
    else if (layer === 'weather') {
      var a = await fetchJSON(EONET_URL + 'severeStorms');
      var b = await fetchJSON(EONET_URL + 'volcanoes');
      feats = eonetFeatures(a, 'weather').concat(eonetFeatures(b, 'weather'));
    } else if (layer === 'conflicts') feats = conflictFeatures();
    else if (layer === 'cctv') feats = cctvFeatures(await fetchJSON(CCTV_URL));
    else if (layer === 'cctv_ca') feats = caltransFeatures(await fetchJSON(CALTRANS_URL));
    else if (layer === 'iss') feats = await issFeatures();
    else if (layer === 'flights') feats = await fetchFlights();
    counts[layer] = feats.length;
    data = data.filter(function (f) { return f.properties.layer !== layer; }).concat(feats);
    var drawn = draw(layer, feats);
    paintCounts();
    var msg = t('updated').replace('{t}', new Date().toLocaleTimeString());
    if (!drawn) msg += ' · ' + t('mapOffline');
    status(msg + ' · ' + t('count').replace('{n}', feats.length));
  }
  async function toggle(layer) {
    state[layer] = !state[layer]; saveState();
    if (state[layer]) { await ensureMap(); try { await loadLayer(layer); } catch (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); } }
    else { if (groups[layer] && gtMap) { try { gtMap.removeLayer(groups[layer]); } catch (e) {} } groups[layer] = null; counts[layer] = 0; data = data.filter(function (f) { return f.properties.layer !== layer; }); paintCounts(); status(t('ready')); }
  }
  async function loadAll(force) {
    await ensureMap();
    var active = LAYERS.filter(function (k) { return state[k]; });
    if (!active.length) { status(t('ready')); return; }
    for (var i = 0; i < active.length; i++) { try { await loadLayer(active[i]); } catch (e) { status(t('error') + ': ' + (e && e.message || e), 'err'); } }
    if (force) status(t('updated').replace('{t}', new Date().toLocaleTimeString()));
  }
  function exportGeoJSON() {
    var fc = { type:'FeatureCollection', features:data };
    var txt = JSON.stringify(fc, null, 2);
    try { if (typeof gtDownload === 'function') { gtDownload('hugin-live-osint.geojson', txt, 'application/geo+json'); return; } } catch (e) {}
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type:'application/geo+json' })); a.download = 'hugin-live-osint.geojson'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); } catch (e) {}
  }
  function init() {
    if (!els('od-live-body')) return;
    loadState(); render(); schedule();
    var card = els('od-live-card');
    if (card && !bound) { bound = true; card.addEventListener('toggle', function () { if (card.open && LAYERS.some(function (k) { return state[k]; })) loadAll(); }); }
  }
  window.odLiveRender = render;
  window.odLiveApplyLang = function () { render(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* v9.515: move misplaced tools from Quick Tools to the right tabs. */
(function () {
  'use strict';
  function cardOf(id) { var e = document.getElementById(id); return e ? e.closest('.card') : null; }
  function move() {
    var net = document.getElementById('bc-net-tab'), id = document.getElementById('bc-id-tab');
    var tools = document.getElementById('tools-tab');
    if (!net || !id || !tools) return;
    var netGrid = net.querySelector('.grid-2');
    var idGrid = id.querySelector('.grid-2');
    var emlCard = cardOf('od-eml-card');
    if (emlCard) {
      var h4 = emlCard.querySelector('h4');
      if (h4 && !emlCard.querySelector('h3')) {
        var h3 = document.createElement('h3');
        h3.innerHTML = h4.innerHTML;
        var key = h4.getAttribute('data-soc-key');
        if (key) h3.setAttribute('data-soc-key', key);
        h4.replaceWith(h3);
      }
    }
    var moves = [
      [cardOf('rep-target'), netGrid],
      [cardOf('dns-input'), netGrid],
      [cardOf('url-analyzer-input'), netGrid],
      [document.getElementById('od-ipintel-card'), netGrid],
      [document.getElementById('od-ct-card'), netGrid],
      [document.getElementById('od-asn-card'), netGrid],
      [document.getElementById('od-soc-card'), idGrid],
      [cardOf('od-eml-card'), idGrid]
    ];
    moves.forEach(function (m) {
      var c = m[0], parent = m[1];
      if (!c || !parent) return;
      c.removeAttribute('data-od-tool-group');
      c.removeAttribute('data-od-hidden');
      parent.appendChild(c);
    });
    /* v9.531: OSINT Timestamp must always sit at the bottom of Network & domain,
       after the moved cards, so the remaining cards sit side by side. */
    var tsdec = document.getElementById('od-tsdec-card');
    if (tsdec && tsdec.parentNode) tsdec.parentNode.appendChild(tsdec);
    document.querySelectorAll('#od-tool-nav [data-od-tool-group="net"], #od-tool-nav [data-od-tool-group="id"], #od-tool-nav [data-od-tool-group="local"]').forEach(function (b) { b.remove(); });
    var active = document.querySelector('#od-tool-nav .od-tool-active');
    if (!active) { var first = document.querySelector('#od-tool-nav [data-od-tool-group]'); if (first) first.classList.add('od-tool-active'); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', move); else move();
})();
/* v9.518: preset health – last verified + dead-engine marks from CI. */
(function () {
  'use strict';
  function data() { return window.OD_PRESET_HEALTH || { checkedAt:'', counts:{}, presets:{} }; }
  function engineId(name) {
    var n = String(name || '').trim().toLowerCase(); if (!n) return '';
    var btns = document.querySelectorAll('#search-engine-list .engine-btn[data-engine]');
    for (var i = 0; i < btns.length; i++) {
      var c = btns[i].cloneNode(true);
      c.querySelectorAll('.eng-type-badge,.eng-health-badge').forEach(function (x) { x.remove(); });
      if ((c.textContent || '').trim().replace(/\s+/g, ' ').toLowerCase() === n) return btns[i].getAttribute('data-engine');
    }
    return '';
  }
  function health(value, engine) {
    var d = data(), e = d.presets && d.presets[String(value || '')];
    var state = e && e.state ? String(e.state).toUpperCase() : '';
    var id = engineId(engine);
    var eh = (window.OD_ENGINE_HEALTH || {})[id] || '';
    if (eh === 'MISSING' || eh === 'EMPTY' || state === 'DEAD_ENGINE') state = 'DEAD_ENGINE';
    else if (!state) state = d.checkedAt ? 'OK' : 'UNKNOWN';
    return { state: state === 'DEAD_ENGINE' ? 'dead' : state === 'OK' ? 'ok' : 'unknown', checkedAt: (e && e.checkedAt) || d.checkedAt || '', engine: engine || '', engineId: id };
  }
  function summary() {
    var d = data(), dead = Number(d.counts && d.counts.dead) || 0;
    return { checkedAt: d.checkedAt || '', dead: dead, total: Number(d.counts && d.counts.total) || 0 };
  }
  window.odPresetHealth = health;
  window.odPresetHealthSummary = summary;
})();
/* generated by tools/check-presets.js – do not edit by hand */
window.OD_PRESET_HEALTH = {"checkedAt":"2026-12-04T13:42:49.144Z","counts":{"total":793,"dead":0},"presets":{}};
/* v9.519: accessibility + lazy dashboard render. */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function initSkip() {
    if (document.querySelector('.skip-link')) return;
    var main = document.querySelector('main.workspace');
    if (main && !main.id) main.id = 'main-workspace';
    if (main) main.setAttribute('tabindex', '-1');
    var a = document.createElement('a');
    a.className = 'skip-link'; a.href = '#main-workspace'; a.textContent = 'Skip to content';
    document.body.insertBefore(a, document.body.firstChild);
  }
  function initTabs() {
    var list = document.getElementById('tab-list'); if (!list) return;
    var lis = Array.prototype.slice.call(list.querySelectorAll('li'));
    lis.forEach(function (li) {
      var m = String(li.getAttribute('onclick') || '').match(/odSwitchTab\('([^']+)'/);
      var sec = m ? m[1] : '';
      li.setAttribute('role', 'tab');
      li.setAttribute('tabindex', '0');
      if (sec) { li.setAttribute('aria-controls', sec); if (!li.id) li.id = 'tabbtn-' + sec; }
      if (!li.getAttribute('aria-selected')) li.setAttribute('aria-selected', li.classList.contains('active') ? 'true' : 'false');
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); li.click(); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var i = lis.indexOf(li), n = e.key === 'ArrowRight' ? (i + 1) % lis.length : (i - 1 + lis.length) % lis.length;
          lis[n].focus();
        }
      });
    });
    sync();
    var orig = window.odSwitchTab;
    if (typeof orig === 'function' && !orig.__a11yWrapped) {
      var wrapped = function () { var r = orig.apply(this, arguments); setTimeout(sync, 0); return r; };
      wrapped.__a11yWrapped = true; window.odSwitchTab = wrapped;
    }
  }
  function sync() {
    var list = document.getElementById('tab-list'); if (!list) return;
    list.querySelectorAll('li').forEach(function (li) {
      var sec = li.getAttribute('aria-controls');
      var active = sec ? !!document.getElementById(sec) && document.getElementById(sec).classList.contains('active') : li.classList.contains('active');
      li.setAttribute('aria-selected', active ? 'true' : 'false');
      li.setAttribute('tabindex', active ? '0' : '-1');
      if (active) li.classList.add('active'); else li.classList.remove('active');
    });
  }
  function trap(e) {
    if (e.key !== 'Tab') return;
    var ov = document.querySelector('.od-enc-overlay.on, #od-lock-screen');
    if (!ov) return;
    var f = Array.prototype.slice.call(ov.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function labels() {
    document.querySelectorAll('button.transparent-control').forEach(function (b) {
      if (!b.getAttribute('aria-label') && b.title) b.setAttribute('aria-label', b.title);
    });
  }
  function lazyDashboard(e) {
    var li = e.target && e.target.closest ? e.target.closest('#tab-list li') : null;
    if (!li) return;
    if (String(li.getAttribute('onclick') || '').indexOf('dashboard-tab') < 0) return;
    setTimeout(function () {
      var run = function () { try { if (typeof window.renderDashboard === 'function') window.renderDashboard(); } catch (err) { } };
      if (typeof window.odLoadVendor === 'function') window.odLoadVendor('chart').then(run, run); else run();
    }, 90);
  }
  ready(function () { initSkip(); initTabs(); labels(); document.addEventListener('keydown', trap); document.addEventListener('click', lazyDashboard); });
})();
/* v9.519: PWA registration when served over http(s); file:// keeps working. */
(function () {
  'use strict';
  if (!/^https?:$/.test(location.protocol)) return;
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    try { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () { }); } catch (e) { }
  });
})();
/* v9.520: case timeline, case merge and graph entity auto-extraction. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', GK = 'hugin_entity_graph_v1', AK = 'od-case-active';
  var T = { en:{timeline:'Timeline',merge:'Merge cases',created:'Case created',updated:'Last updated',finding:'Finding',note:'Note',link:'Source',custody:'Custody',snapshot:'Snapshot',noEvents:'No events yet.',source:'Source',target:'Target',mergeBtn:'Merge into target',mergeWarn:'Findings, notes, sources and snapshots are merged. The custody chain is not merged, keeping the target chain valid. The source case is deleted.',noCases:'You need at least two cases.',merged:'Cases merged.',extract:'Auto-extract entities',activeCase:'Active case',allCases:'All cases',scan:'Scan',selectAll:'Select all',addSelected:'Add selected',noFound:'No new entities found.',added:'Entities added to the graph.',typeEmail:'email',typeIp:'ip',typeDomain:'domain',typeUrl:'url',typeHandle:'handle',typeCrypto:'crypto',typeHash:'hash',typePerson:'person'} };
  function lang() { try { var s = localStorage.getItem('dork_engine_lang'); if (s && T[s]) return s; } catch (e) {} var e = document.getElementById('languageSelect'); return (e && T[e.value]) ? e.value : 'en'; }
  function t(k) { var d = T[lang()] || T.en; return d[k] == null ? (T.en[k] || k) : d[k]; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function readCases() { try { var d = JSON.parse(localStorage.getItem(CK) || '{}'); return Array.isArray(d.cases) ? d.cases : []; } catch (e) { return []; } }
  function activeId() { try { return localStorage.getItem(AK) || ''; } catch (e) { return ''; } }
  function activeCase() { var cs = readCases(); var id = activeId(); return cs.find(function (c) { return c.id === id; }) || cs[0] || null; }
  function fmt(v) { try { var d = new Date(v); return isFinite(d) ? d.toLocaleString() : ''; } catch (e) { return ''; } }
  var odTimelineEvents = [];
  function timeline(c) {
    var box = document.getElementById('od-case-timeline'); if (!box) return;
    var title = document.getElementById('od-ct-timeline-title'); if (title) title.textContent = t('timeline');
    odTimelineEvents = [];
    if (!c) { box.innerHTML = '<div class="od-ge-empty">' + esc(t('noEvents')) + '</div>'; return; }
    var ev = [];
    function add(at, type, title, detail) { var ts = Date.parse(at || ''); if (!isFinite(ts)) ts = Date.parse(c.updatedAt || '') || Date.now(); ev.push({ ts: ts, at: at, type: type, title: title || '', detail: detail || '' }); }
    add(c.createdAt, 'created', c.title || t('created'), '');
    (c.findings || []).forEach(function (f) { add(f.createdAt, 'finding', f.title || t('finding'), [f.value, f.source].filter(Boolean).join(' · ')); });
    (c.notes || []).forEach(function (n) { add(n.createdAt, 'note', t('note'), n.text || ''); });
    (c.links || []).forEach(function (l) { add(l.createdAt, 'link', l.title || t('link'), l.url || ''); });
    (c.custody || []).forEach(function (e) { add(e.at, 'custody', e.action || t('custody'), e.actor || ''); });
    (c.snapshots || []).forEach(function (s) { add(s.createdAt || s.at, 'snapshot', t('snapshot'), s.id || ''); });
    add(c.updatedAt, 'updated', t('updated'), '');
    ev.sort(function (a, b) { return a.ts - b.ts; });
    var seen = {};
    odTimelineEvents = ev.filter(function (e) { var k = e.ts + '|' + e.type + '|' + e.title + '|' + e.detail; if (seen[k]) return false; seen[k] = 1; return true; });
    box.innerHTML = odTimelineEvents.map(function (e) {
      return '<div class="od-tl-item"><span class="od-tl-dot"></span><div class="od-tl-body"><div class="od-tl-time">' + esc(fmt(e.at)) + ' · ' + esc(e.type) + '</div><div class="od-tl-title">' + esc(e.title) + '</div>' + (e.detail ? '<div class="od-tl-detail">' + esc(e.detail) + '</div>' : '') + '</div></div>';
    }).join('') || '<div class="od-ge-empty">' + esc(t('noEvents')) + '</div>';
  }
  /* v9.700: one timeline across all cases */
  window.odTimelineAll = function () {
    var box = document.getElementById('od-case-timeline'); if (!box) return;
    var title = document.getElementById('od-ct-timeline-title'); if (title) title.textContent = 'All cases timeline';
    var ev = [];
    readCases().forEach(function (c) {
      var pre = '[' + (c.title || c.id) + '] ';
      function add(at, type, tt, detail) { var ts = Date.parse(at || ''); if (!isFinite(ts)) ts = Date.parse(c.updatedAt || '') || Date.now(); ev.push({ ts: ts, at: at, type: type, title: pre + (tt || ''), detail: detail || '' }); }
      add(c.createdAt, 'created', c.title || 'created', '');
      (c.findings || []).forEach(function (fd) { add(fd.createdAt, 'finding', fd.title || 'finding', [fd.value, fd.source].filter(Boolean).join(' · ')); });
      (c.notes || []).forEach(function (n) { add(n.createdAt, 'note', 'note', n.text || ''); });
      (c.links || []).forEach(function (l) { add(l.createdAt, 'link', l.title || 'link', l.url || ''); });
      (c.custody || []).forEach(function (e) { add(e.at, 'custody', e.action || 'custody', e.actor || ''); });
      (c.snapshots || []).forEach(function (sn) { add(sn.createdAt || sn.at, 'snapshot', 'snapshot', sn.id || ''); });
      add(c.updatedAt, 'updated', 'updated', '');
    });
    ev.sort(function (a, b) { return a.ts - b.ts; });
    var seen = {};
    odTimelineEvents = ev.filter(function (e) { var k = e.ts + '|' + e.type + '|' + e.title + '|' + e.detail; if (seen[k]) return false; seen[k] = 1; return true; });
    box.innerHTML = odTimelineEvents.map(function (e) {
      return '<div class="od-tl-item"><span class="od-tl-dot"></span><div class="od-tl-body"><div class="od-tl-time">' + esc(fmt(e.at)) + ' · ' + esc(e.type) + '</div><div class="od-tl-title">' + esc(e.title) + '</div>' + (e.detail ? '<div class="od-tl-detail">' + esc(e.detail) + '</div>' : '') + '</div></div>';
    }).join('') || '<div class="od-ge-empty">' + esc(t('noEvents')) + '</div>';
  };
  function odIcStamp(ts) { var d = new Date(ts); return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); }
  window.odTimelineExport = function (kind) {
    if (!odTimelineEvents.length) { if (window.odToast) window.odToast(t('noEvents'), 'warn'); return; }
    var text, name, mime;
    if (kind === 'ics') {
      var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hugin OSINT//Timeline//EN', 'CALSCALE:GREGORIAN'];
      odTimelineEvents.forEach(function (e, i) {
        lines.push('BEGIN:VEVENT', 'UID:hugin-' + i + '-' + e.ts + '@local', 'DTSTAMP:' + odIcStamp(Date.now()), 'DTSTART:' + odIcStamp(e.ts));
        lines.push('SUMMARY:' + String((e.type ? '[' + e.type + '] ' : '') + e.title).replace(/[\r\n]+/g, ' ').slice(0, 180));
        if (e.detail) lines.push('DESCRIPTION:' + String(e.detail).replace(/[\r\n]+/g, '\\n').slice(0, 900));
        lines.push('END:VEVENT');
      });
      lines.push('END:VCALENDAR');
      text = lines.join('\r\n'); name = 'hugin-timeline.ics'; mime = 'text/calendar';
    } else {
      function q(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
      text = 'timestamp,type,title,detail\n' + odTimelineEvents.map(function (e) { return [new Date(e.ts).toISOString(), e.type, e.title, e.detail].map(q).join(','); }).join('\n');
      name = 'hugin-timeline.csv'; mime = 'text/csv';
    }
    var blob = new Blob([text], { type: mime + ';charset=utf-8' });
    if (typeof window.odEncNativeDownload === 'function') { window.odEncNativeDownload(blob, name); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  };
  function mergeBody() {
    var box = document.getElementById('od-case-merge-body'); if (!box) return;
    var title = document.getElementById('od-ct-merge-title'); if (title) title.textContent = t('merge');
    var cs = readCases();
    if (cs.length < 2) { box.innerHTML = '<div class="od-ge-empty">' + esc(t('noCases')) + '</div>'; return; }
    var active = activeId();
    box.innerHTML = '<div class="od-ct-row"><label>' + esc(t('source')) + ' <select id="od-merge-src">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id !== active ? ' selected' : '') + '>' + esc(c.title || c.id) + '</option>'; }).join('') + '</select></label><label>' + esc(t('target')) + ' <select id="od-merge-dst">' + cs.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === active ? ' selected' : '') + '>' + esc(c.title || c.id) + '</option>'; }).join('') + '</select></label><button type="button" class="btn btn-primary btn-sm" id="od-merge-go">' + esc(t('mergeBtn')) + '</button></div><p class="od-ct-note od-ct-warn">' + esc(t('mergeWarn')) + '</p>';
    var go = document.getElementById('od-merge-go'); if (go) go.addEventListener('click', async function () {
      var srcId = document.getElementById('od-merge-src').value, dstId = document.getElementById('od-merge-dst').value;
      if (!srcId || !dstId || srcId === dstId) return;
      var src = cs.find(function (c) { return c.id === srcId; }), dst = cs.find(function (c) { return c.id === dstId; });
      if (!src || !dst) return;
      if (!(window.odAsk ? await window.odAsk(t('mergeWarn'), { danger: true, title: 'Merge cases' }) : window.confirm(t('mergeWarn')))) return;
      function dedupe(a, b, key) { var seen = {}; return (a || []).concat(b || []).filter(function (x) { var k = key(x); if (seen[k]) return false; seen[k] = 1; return true; }); }
      dst.findings = dedupe(dst.findings, src.findings, function (x) { return (x.title || '') + '|' + (x.value || '') + '|' + (x.url || ''); });
      dst.notes = dedupe(dst.notes, src.notes, function (x) { return x.text || ''; });
      dst.links = dedupe(dst.links, src.links, function (x) { return x.url || ''; });
      dst.snapshots = dedupe(dst.snapshots, src.snapshots, function (x) { return x.id || ''; });
      if (src.summary && String(dst.summary || '').indexOf(src.summary) < 0) dst.summary = [dst.summary, src.summary].filter(Boolean).join('\n\n');
      dst.updatedAt = new Date().toISOString();
      var next = cs.filter(function (c) { return c.id !== srcId; });
      try { localStorage.setItem(CK, JSON.stringify({ version: 2, cases: next, updatedAt: new Date().toISOString() })); localStorage.setItem(AK, dst.id); } catch (e) { }
      if (window.huginCaseReload) window.huginCaseReload();
      if (window.odToast) odToast(t('merged'), 'success');
      mergeBody(); timeline(dst);
    });
  }
  var RX = {
    email: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    ip: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    url: /https?:\/\/[^\s<>"']+/gi,
    handle: /(^|[\s(])@[A-Za-z0-9_]{2,30}/g,
    crypto: /\b(?:bc1[a-z0-9]{20,60}|0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g,
    hash: /\b[a-fA-F0-9]{32,64}\b/g,
    domain: /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}\b/gi
  };
  function textOf(c) {
    var out = [c.title, c.summary, c.owner].filter(Boolean).join('\n');
    (c.findings || []).forEach(function (f) { out += '\n' + [f.title, f.value, f.description, f.source, f.url].filter(Boolean).join(' '); });
    (c.notes || []).forEach(function (n) { out += '\n' + (n.text || ''); });
    (c.links || []).forEach(function (l) { out += '\n' + [l.title, l.url].filter(Boolean).join(' '); });
    return out;
  }
  function extract(cs) {
    var found = {}, text = cs.map(textOf).join('\n');
    function push(type, value) { value = String(value || '').trim(); if (!value) return; var k = type + '|' + value.toLowerCase(); if (!found[k]) found[k] = { type: type, value: value }; }
    cs.forEach(function (c) { if (c.owner) push('person', c.owner); });
    var m;
    RX.email.lastIndex = 0; while ((m = RX.email.exec(text))) push('email', m[0]);
    RX.ip.lastIndex = 0; while ((m = RX.ip.exec(text))) { var p = m[0].split('.'); if (p.every(function (x) { return +x <= 255; })) push('ip', m[0]); }
    RX.url.lastIndex = 0; while ((m = RX.url.exec(text))) { try { var u = new URL(m[0].replace(/[),.;]+$/, '')); push('domain', u.hostname.replace(/^www\./i, '')); } catch (e) { } }
    RX.handle.lastIndex = 0; while ((m = RX.handle.exec(text))) push('handle', '@' + m[0].replace(/^[^@]*@/, ''));
    RX.crypto.lastIndex = 0; while ((m = RX.crypto.exec(text))) push('crypto', m[0]);
    RX.domain.lastIndex = 0; while ((m = RX.domain.exec(text))) { var d = m[0].replace(/^www\./i, ''); if (!/\.(?:png|jpe?g|gif|webp|pdf|html?|js|css|json|xml|txt)$/i.test(d)) push('domain', d); }
    RX.hash.lastIndex = 0; while ((m = RX.hash.exec(text))) push('hash', m[0]);
    var graph = {}; try { (JSON.parse(localStorage.getItem(GK) || '{}').nodes || []).forEach(function (n) { graph[String(n.name || '').toLowerCase()] = 1; }); } catch (e) { }
    return Object.keys(found).map(function (k) { return found[k]; }).filter(function (x) { return !graph[x.value.toLowerCase()]; }).sort(function (a, b) { return a.type.localeCompare(b.type) || a.value.localeCompare(b.value); });
  }
  function extractBody() {
    var box = document.getElementById('od-graph-extract-body'); if (!box) return;
    var title = document.getElementById('od-ge-title'); if (title) title.textContent = t('extract');
    box.innerHTML = '<div class="od-ct-row"><label>' + esc(t('source')) + ' <select id="od-ge-source"><option value="active">' + esc(t('activeCase')) + '</option><option value="all">' + esc(t('allCases')) + '</option></select></label><button type="button" class="btn btn-primary btn-sm" id="od-ge-scan">' + esc(t('scan')) + '</button></div><div id="od-ge-results"></div><div class="od-ct-row"><button type="button" class="btn btn-secondary btn-sm" id="od-ge-all">' + esc(t('selectAll')) + '</button><button type="button" class="btn btn-success btn-sm" id="od-ge-add">' + esc(t('addSelected')) + '</button></div>';
    var results = document.getElementById('od-ge-results');
    function scan() { var all = document.getElementById('od-ge-source').value === 'all'; var cs = all ? readCases() : [activeCase()].filter(Boolean); var list = extract(cs); if (!list.length) { results.innerHTML = '<div class="od-ge-empty">' + esc(t('noFound')) + '</div>'; return; } results.innerHTML = '<div class="od-ge-list">' + list.map(function (x) { return '<label class="od-ge-item"><input type="checkbox" checked data-ge-type="' + esc(x.type) + '" data-ge-val="' + esc(x.value) + '"/><b>' + esc(t('type' + x.type.charAt(0).toUpperCase() + x.type.slice(1)) || x.type) + '</b><span title="' + esc(x.value) + '">' + esc(x.value) + '</span></label>'; }).join('') + '</div>'; }
    document.getElementById('od-ge-scan').addEventListener('click', scan);
    document.getElementById('od-ge-all').addEventListener('click', function () { results.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = true; }); });
    document.getElementById('od-ge-add').addEventListener('click', function () {
      var vals = Array.prototype.slice.call(results.querySelectorAll('input[type=checkbox]:checked')).map(function (c) { return { type: c.getAttribute('data-ge-type'), value: c.getAttribute('data-ge-val') }; });
      if (!vals.length) return;
      var g = { version: 1, nodes: [], edges: [] }; try { g = JSON.parse(localStorage.getItem(GK) || '{}'); } catch (e) { }
      g.nodes = Array.isArray(g.nodes) ? g.nodes : []; g.edges = Array.isArray(g.edges) ? g.edges : [];
      var have = {}; g.nodes.forEach(function (n) { have[String(n.name || '').toLowerCase()] = 1; });
      vals.forEach(function (v) { if (have[v.value.toLowerCase()]) return; var type = v.type === 'domain' || v.type === 'url' ? 'domain' : (v.type === 'email' || v.type === 'ip' || v.type === 'person') ? v.type : 'other'; g.nodes.push({ id: 'er_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), name: v.value, type: type, notes: 'Auto-extracted', createdAt: new Date().toISOString() }); have[v.value.toLowerCase()] = 1; });
      try { localStorage.setItem(GK, JSON.stringify(g)); } catch (e) { }
      if (window.huginERRender) window.huginERRender();
      if (window.odToast) odToast(t('added'), 'success');
      scan();
    });
    scan();
  }
  function renderAll() { timeline(activeCase()); mergeBody(); extractBody(); }
  function init() {
    if (!document.getElementById('od-case-timeline-card')) return;
    renderAll();
    var w = document.getElementById('hc-workspace');
    if (w && window.MutationObserver) new MutationObserver(function () { timeline(activeCase()); }).observe(w, { childList: true });
    document.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('.hc-case-item')) setTimeout(function () { timeline(activeCase()); mergeBody(); }, 60);
      else if (e.target.closest('li[data-case-tab]')) setTimeout(renderAll, 120);
    });
  }
  window.odCaseToolsRender = renderAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
/* v9.521: opt-in clipboard auto-clear after 60 seconds. */
(function () {
  'use strict';
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;
  var orig = navigator.clipboard.writeText.bind(navigator.clipboard), wrapped = false;
  try {
    navigator.clipboard.writeText = function (text) {
      return orig(text).then(function (r) {
        try {
          if (localStorage.getItem('od_clip_clear') === '1' && String(text || '').length) {
            setTimeout(function () {
              try { if (localStorage.getItem('od_clip_clear') === '1' && document.hasFocus()) orig(''); } catch (e) { }
            }, 60000);
          }
        } catch (e) { }
        return r;
      });
    };
    wrapped = true;
  } catch (e) { }
  window.odClipboardWrapped = wrapped;
})();
/* v9.522: lazy execution of bundled vendor libs (Chart.js / Cytoscape stack). */
(function () {
  'use strict';
  var cache = {};
  var MAP = {
    chart: ['od-vendor-chart'],
    cy: ['od-vendor-layout', 'od-vendor-cose', 'od-vendor-cyto', 'od-vendor-fcose'],
    leaflet: ['od-vendor-leaflet-css', 'od-vendor-leaflet']
  };
  function runOne(id) {
    var el = document.getElementById(id); if (!el) return;
    var s = document.createElement('script');
    s.textContent = el.textContent; document.head.appendChild(s); s.remove();
  }
  window.odLoadVendor = function (name) {
    if (cache[name]) return cache[name];
    var ids = MAP[name] || []; if (!ids.length) return Promise.resolve();
    cache[name] = new Promise(function (resolve) {
      try { ids.forEach(runOne); } catch (e) { }
      resolve();
    });
    return cache[name];
  };
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('li[data-er-i18n="tab"]')) {
      if (window.odLoadVendor) window.odLoadVendor('cy').then(function () { setTimeout(function () { try { if (window.huginERRender) huginERRender(); } catch (err) { } }, 60); });
    }
    var dashLi = e.target.closest('li[data-key="tab-dash"]');
    if (dashLi && window.odLoadVendor) window.odLoadVendor('chart');
  });
})();
/* v9.523: chronolocation – solar position/shadow, tide, distance & bearing. */
(function () {
  'use strict';
  var T = { en:{title:'Chronolocation',lat:'Latitude',lon:'Longitude',date:'Date (UTC)',time:'Time (UTC)',height:'Object height (m)',sun:'Sun & shadow',tide:'Tide',dist:'Distance & bearing',lat2:'Point B – latitude',lon2:'Point B – longitude',calc:'Calculate',sunOut:'Solar elevation: {e}° · azimuth: {a}° · shadow length: {s}',noShadow:'The sun is below the horizon.',tideOut:'Tide (next 24 h):',distOut:'Distance: {km} km · bearing: {b}°',err:'Could not fetch data.',loading:'Loading…',tz:'Time zone: {tz}'} };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'en';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function solar(lat,lon,date,time,height){
    var d=new Date(date+'T'+(time||'12:00')+':00Z'); if(isNaN(d)) return null;
    var jd=d.getTime()/86400000+2440587.5, n=jd-2451545.0;
    var L=(280.460+0.9856474*n)%360, g=((357.528+0.9856003*n)%360)*Math.PI/180;
    var lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*Math.PI/180;
    var eps=(23.439-0.0000004*n)*Math.PI/180;
    var dec=Math.asin(Math.sin(eps)*Math.sin(lam));
    var ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam));
    var T=(jd-2451545)/36525, gmst=(280.46061837+360.98564736629*(jd-2451545)+0.000387933*T*T)%360;
    var ha=((gmst+lon-ra*180/Math.PI)+540)%360-180, latr=lat*Math.PI/180;
    var el=Math.asin(Math.sin(latr)*Math.sin(dec)+Math.cos(latr)*Math.cos(dec)*Math.cos(ha*Math.PI/180));
    var az=Math.atan2(-Math.sin(ha*Math.PI/180),Math.tan(dec)*Math.cos(latr)-Math.sin(latr)*Math.cos(ha*Math.PI/180))*180/Math.PI;
    az=(az+360)%360;
    var sh=el>0?height/Math.tan(el):null;
    return {el:el*180/Math.PI,az:az,shadow:sh};
  }
  function hav(a,b,c,d){var R=6371,r=Math.PI/180;var dLat=(c-a)*r,dLon=(d-b)*r;var x=Math.sin(dLat/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x));}
  function bearing(a,b,c,d){var r=Math.PI/180;var y=Math.sin((d-b)*r)*Math.cos(c*r);var x=Math.cos(a*r)*Math.sin(c*r)-Math.sin(a*r)*Math.cos(c*r)*Math.cos((d-b)*r);return (Math.atan2(y,x)*180/Math.PI+360)%360;}
  function card(){
    if(document.getElementById('od-chrono-card'))return;
    var geo=document.getElementById('geo-tab'); if(!geo)return;
    var d=document.createElement('details'); d.className='card'; d.id='od-chrono-card';
    d.innerHTML='<summary><span>☀ '+esc(t('title'))+'</span></summary><div class="od-chrono-body">'+
      '<div class="od-chrono-grid"><label>'+esc(t('lat'))+' <input id="od-ch-lat" type="number" step="any" value="55.6761"/></label><label>'+esc(t('lon'))+' <input id="od-ch-lon" type="number" step="any" value="12.5683"/></label>'+
      '<label>'+esc(t('date'))+' <input id="od-ch-date" type="text" placeholder="YYYY-MM-DD" inputmode="numeric" autocomplete="off"/></label><label>'+esc(t('time'))+' <input id="od-ch-time" type="time" value="12:00"/></label><label>'+esc(t('height'))+' <input id="od-ch-height" type="number" step="any" value="1.7"/></label>'+
      '<label>'+esc(t('lat2'))+' <input id="od-ch-lat2" type="number" step="any"/></label><label>'+esc(t('lon2'))+' <input id="od-ch-lon2" type="number" step="any"/></label></div>'+
      '<div class="od-chrono-actions"><button type="button" class="btn btn-primary btn-sm" id="od-ch-sun">'+esc(t('sun'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-tide">'+esc(t('tide'))+'</button><button type="button" class="btn btn-secondary btn-sm" id="od-ch-dist">'+esc(t('dist'))+'</button></div>'+
      '<pre id="od-ch-out" class="od-chrono-out"></pre></div>';
    geo.appendChild(d);
    var dateEl=document.getElementById('od-ch-date'); if(dateEl&&!dateEl.value) dateEl.value=new Date().toISOString().slice(0,10);
    function nums(){return {lat:Number(document.getElementById('od-ch-lat').value),lon:Number(document.getElementById('od-ch-lon').value),date:document.getElementById('od-ch-date').value,time:document.getElementById('od-ch-time').value,h:Number(document.getElementById('od-ch-height').value)||1.7};}
    function out(txt){document.getElementById('od-ch-out').textContent=txt;}
    document.getElementById('od-ch-sun').addEventListener('click',function(){var n=nums();var s=solar(n.lat,n.lon,n.date,n.time,n.h);if(!s){out(t('err'));return;}out(t('sunOut').replace('{e}',s.el.toFixed(2)).replace('{a}',s.az.toFixed(1)).replace('{s}',s.shadow==null?t('noShadow'):s.shadow.toFixed(2)+' m'));});
    document.getElementById('od-ch-tide').addEventListener('click',async function(){var n=nums();out(t('loading'));try{var url='https://marine-api.open-meteo.com/v1/marine?latitude='+n.lat+'&longitude='+n.lon+'&hourly=sea_level_height_msl&timezone=auto&forecast_days=2';var r=await fetch(url);var j=await r.json();var h=(j.hourly&&j.hourly.time)||[];var v=(j.hourly&&j.hourly.sea_level_height_msl)||[];var lines=[t('tz').replace('{tz}',j.timezone||'—'),t('tideOut')];for(var i=0;i<Math.min(24,h.length);i++){lines.push(h[i].slice(5,16).replace('T',' ')+'  '+(v[i]==null?'—':Number(v[i]).toFixed(2)+' m'));}out(lines.join('\n'));}catch(e){out(t('err'));}});
    document.getElementById('od-ch-dist').addEventListener('click',function(){var n=nums();var a=Number(document.getElementById('od-ch-lat2').value),b=Number(document.getElementById('od-ch-lon2').value);if(!isFinite(a)||!isFinite(b)){out(t('err'));return;}out(t('distOut').replace('{km}',hav(n.lat,n.lon,a,b).toFixed(2)).replace('{b}',bearing(n.lat,n.lon,a,b).toFixed(1)));});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
  window.odChronoApplyLang=function(){var d=document.getElementById('od-chrono-card');if(!d)return;var open=d.open;d.remove();card();var n=document.getElementById('od-chrono-card');if(n){var sl=document.querySelector('[data-od-hub-slot="od-chrono-card"]');if(sl&&n.parentElement!==sl)sl.appendChild(n);n.open=true;}};
})();
/* v9.523: case tasks, report templates/redaction and bulk import/endpoint sync. */
(function () {
  'use strict';
  var CK='hugin_case_management_v1', GK='hugin_entity_graph_v1', AK='od-case-active';
  var T={ en:{title:'Tasks, report & import',tasks:'Tasks',taskTitle:'Task',assignee:'Assignee',due:'Due',add:'Add',todo:'To do',doing:'In progress',done:'Done',noTasks:'No tasks yet.',report:'Report',template:'Template',standard:'Standard',brief:'Brief',technical:'Technical',redact:'Redact personal data',export:'Export HTML',import:'Bulk import',target:'Import to',findings:'Findings',graph:'Graph',choose:'Choose file (CSV/JSON)',run:'Import',endpoint:'Endpoint sync (JSON)',url:'URL',key:'API key',send:'Send case',imported:'Imported: {n}',none:'Nothing to import.',sent:'Case sent.',failed:'Import/sync failed.',exhibit:'Exhibit'} };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'en';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function cases(){try{var d=JSON.parse(localStorage.getItem(CK)||'{}');return Array.isArray(d.cases)?d.cases:[];}catch(e){return[];}}
  function active(){var cs=cases(),id='';try{id=localStorage.getItem(AK)||'';}catch(e){}return cs.find(function(c){return c.id===id;})||cs[0]||null;}
  function saveCase(c){var cs=cases();var i=cs.findIndex(function(x){return x.id===c.id;});if(i>=0)cs[i]=c;else cs.push(c);c.updatedAt=new Date().toISOString();try{localStorage.setItem(CK,JSON.stringify({version:2,cases:cs,updatedAt:new Date().toISOString()}));localStorage.setItem(AK,c.id);if(window.odCollabMarkWorkspaceDirty){try{window.odCollabMarkWorkspaceDirty(c.id);}catch(e){}}}catch(e){}if(window.huginCaseReload)window.huginCaseReload();}
  function saveGraph(g){try{localStorage.setItem(GK,JSON.stringify(g));}catch(e){}if(window.huginERRender)window.huginERRender();}
  function card(){
    if(document.getElementById('od-case-extra-card'))return;
    var sec=document.getElementById('case-tab');if(!sec)return;
    var d=document.createElement('details');d.className='card';d.id='od-case-extra-card';
    d.innerHTML='<summary><span>☑ '+esc(t('title'))+'</span></summary><div class="od-case-extra-body">'+
      '<div class="od-extra-h">'+esc(t('tasks'))+'</div><div class="od-task-form"><input id="od-task-title" type="text" placeholder="'+esc(t('taskTitle'))+'"/><input id="od-task-assignee" type="text" list="od-task-assignee-list" placeholder="'+esc(t('assignee'))+'"/><datalist id="od-task-assignee-list"></datalist><input id="od-task-due" type="text" placeholder="YYYY-MM-DD" inputmode="numeric" autocomplete="off"/><button type="button" class="btn btn-primary btn-sm" id="od-task-add">'+esc(t('add'))+'</button></div><div id="od-task-board" class="od-task-board"></div>'+
      '<div class="od-extra-h">'+esc(t('report'))+'</div><div class="od-extra-row"><label>'+esc(t('template'))+' <select id="od-rep-template"><option value="standard">'+esc(t('standard'))+'</option><option value="brief">'+esc(t('brief'))+'</option><option value="technical">'+esc(t('technical'))+'</option></select></label><label class="od-extra-check"><input type="checkbox" id="od-rep-redact"/> '+esc(t('redact'))+'</label><button type="button" class="btn btn-secondary btn-sm" id="od-rep-export">'+esc(t('export'))+'</button></div>'+
      '<div class="od-extra-h">'+esc(t('import'))+'</div><div class="od-extra-row"><label>'+esc(t('target'))+' <select id="od-imp-target"><option value="findings">'+esc(t('findings'))+'</option><option value="graph">'+esc(t('graph'))+'</option></select></label><label class="od-file-pick"><span>' + esc(t('choose')) + '</span><input type="file" id="od-imp-file" class="od-file-native" accept=".csv,.json,text/csv,application/json"/></label><button type="button" class="btn btn-secondary btn-sm" id="od-imp-run">'+esc(t('run'))+'</button></div>'+
      '<div class="od-extra-row"><label>'+esc(t('endpoint'))+' <input type="url" id="od-sync-url" placeholder="https://…"/></label><label>'+esc(t('key'))+' <input type="password" id="od-sync-key"/></label><button type="button" class="btn btn-secondary btn-sm" id="od-sync-send">'+esc(t('send'))+'</button></div><div id="od-case-extra-status" class="od-extra-status"></div></div>';
     sec.appendChild(d);
    function status(m){document.getElementById('od-case-extra-status').textContent=m||'';}
    function renderTasks(){
      var dl=document.getElementById('od-task-assignee-list');
      if(dl && typeof window.odCollabTeam==='function'){try{dl.innerHTML=(window.odCollabTeam()||[]).map(function(m){return '<option value="'+esc(m.name)+'"></option>';}).join('');}catch(e){}}
      var c=active(),box=document.getElementById('od-task-board');if(!box)return;
      var tasks=(c&&c.tasks)||[];var cols=[['todo',t('todo')],['doing',t('doing')],['done',t('done')]];
      if(!tasks.length){box.innerHTML='<div class="od-ge-empty">'+esc(t('noTasks'))+'</div>';return;}
      box.innerHTML=cols.map(function(col){var items=tasks.filter(function(x){return (x.status||'todo')===col[0];});return '<div class="od-task-col"><b>'+esc(col[1])+'</b>'+items.map(function(x){return '<div class="od-task-item"><span>'+esc(x.title)+'</span><small>'+esc([x.assignee,x.due].filter(Boolean).join(' · '))+'</small><div><select data-task-status="'+esc(x.id)+'"><option value="todo"'+(x.status==='todo'||!x.status?' selected':'')+'>'+esc(t('todo'))+'</option><option value="doing"'+(x.status==='doing'?' selected':'')+'>'+esc(t('doing'))+'</option><option value="done"'+(x.status==='done'?' selected':'')+'>'+esc(t('done'))+'</option></select><button type="button" data-task-del="'+esc(x.id)+'">✕</button></div></div>';}).join('')+'</div>';}).join('');
      box.querySelectorAll('[data-task-status]').forEach(function(s){s.addEventListener('change',function(){var c2=active();if(!c2)return;var x=(c2.tasks||[]).find(function(y){return y.id===s.getAttribute('data-task-status');});if(x){x.status=s.value;saveCase(c2);renderTasks();}});});
      box.querySelectorAll('[data-task-del]').forEach(function(b){b.addEventListener('click',function(){var c2=active();if(!c2)return;c2.tasks=(c2.tasks||[]).filter(function(y){return y.id!==b.getAttribute('data-task-del');});saveCase(c2);renderTasks();});});
    }
    document.getElementById('od-task-add').addEventListener('click',function(){var c=active();if(!c)return;var title=document.getElementById('od-task-title').value.trim();if(!title)return;var assignee=document.getElementById('od-task-assignee').value.trim();c.tasks=c.tasks||[];c.tasks.push({id:'task_'+Date.now().toString(36),title:title,assignee:assignee,due:document.getElementById('od-task-due').value,status:'todo',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});saveCase(c);if(window.odCollabTaskAssigned){try{window.odCollabTaskAssigned(assignee,title);}catch(e){}}document.getElementById('od-task-title').value='';document.getElementById('od-task-assignee').value='';document.getElementById('od-task-due').value='';renderTasks();});
    function redact(s){return String(s==null?'':s).replace(/[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/gi,function(m,d){return '***@'+d;}).replace(/\+?\d[\d\s().-]{6,}\d/g,'••••');}
    document.getElementById('od-rep-export').addEventListener('click',function(){var c=active();if(!c){status(t('none'));return;}var red=document.getElementById('od-rep-redact').checked;var tpl=document.getElementById('od-rep-template').value;function v(x){return red?redact(x):x;}var lines=['<!doctype html><html><head><meta charset="utf-8"><title>'+esc(v(c.title))+'</title><style>body{font-family:Segoe UI,Arial,sans-serif;max-width:900px;margin:40px auto;line-height:1.5;color:#111}h1{margin:0 0 4px}h2{margin-top:26px;border-bottom:1px solid #ddd;padding-bottom:4px}.meta{color:#555;font-size:13px}.item{border-left:3px solid #0e7490;padding:8px 12px;margin:8px 0;background:#f7fbfd}</style></head><body>','<h1>'+esc(v(c.title))+'</h1><p class="meta">'+esc(v([c.owner,c.status,c.priority,c.updatedAt].filter(Boolean).join(' · ')))+'</p>'];if(c.summary)lines.push('<h2>Summary</h2><p>'+esc(v(c.summary))+'</p>');lines.push('<h2>Findings</h2>');(c.findings||[]).forEach(function(f,i){lines.push('<div class="item"><b>'+esc(t('exhibit'))+' E-'+String(i+1).padStart(2,'0')+' · '+esc(v(f.title||''))+'</b><br>'+esc(v([f.type,f.value,f.source].filter(Boolean).join(' · ')))+(f.description?'<br>'+esc(v(f.description)):'')+'</div>');});if(tpl!=='brief'){lines.push('<h2>Notes</h2>');(c.notes||[]).forEach(function(n){lines.push('<p>'+esc(v(n.text||''))+'</p>');});lines.push('<h2>Sources</h2>');(c.links||[]).forEach(function(l){lines.push('<p>'+esc(v(l.title||''))+' – '+esc(v(l.url||''))+'</p>');});}if(tpl==='technical'){lines.push('<h2>Custody</h2>');(c.custody||[]).forEach(function(x){lines.push('<p>'+esc(fmt(x.at))+' · '+esc(v(x.action||''))+' · '+esc(v(x.actor||''))+'</p>');});lines.push('<h2>Snapshots</h2><p>'+esc(String((c.snapshots||[]).length))+'</p>');}lines.push('</body></html>');var blob=new Blob([lines.join('\n')],{type:'text/html'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='case-report-'+esc(c.id)+'.html';a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);status('');});
    function fmt(v){try{return new Date(v).toLocaleString();}catch(e){return '';}}
    function parseCSV(txt){var rows=[],row=[],cur='',q=false;for(var i=0;i<txt.length;i++){var ch=txt[i];if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}else if(ch==='"')q=true;else if(ch===','){row.push(cur);cur='';}else if(ch==='\n'){row.push(cur);rows.push(row);row=[];cur='';}else if(ch!=='\r')cur+=ch;}if(cur||row.length){row.push(cur);rows.push(row);}return rows;}
    document.getElementById('od-imp-run').addEventListener('click',function(){var f=document.getElementById('od-imp-file').files[0];if(!f){status(t('none'));return;}var target=document.getElementById('od-imp-target').value;var fr=new FileReader();fr.onload=function(){try{var txt=String(fr.result||''),items=[];if(/\.json$/i.test(f.name)){var j=JSON.parse(txt);items=Array.isArray(j)?j:(j.findings||j.entities||j.items||[]);}else{var rows=parseCSV(txt);var head=(rows.shift()||[]).map(function(x){return x.trim().toLowerCase();});items=rows.filter(function(r){return r.some(Boolean);}).map(function(r){var o={};head.forEach(function(k,i){o[k]=r[i];});return o;});}if(target==='graph'){var g={version:1,nodes:[],edges:[]};try{g=JSON.parse(localStorage.getItem(GK)||'{}');}catch(e){}g.nodes=Array.isArray(g.nodes)?g.nodes:[];g.edges=Array.isArray(g.edges)?g.edges:[];var have={};g.nodes.forEach(function(n){have[String(n.name).toLowerCase()]=1;});var add=0;items.forEach(function(x){var val=x.name||x.value||x.entity||x.title;if(!val)return;var v=String(val).trim();if(have[v.toLowerCase()])return;var ty=(x.type||(/@/.test(v)?'email':/^\d{1,3}(\.\d{1,3}){3}$/.test(v)?'ip':/\.[a-z]{2,}$/i.test(v)?'domain':'other'));g.nodes.push({id:'er_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6),name:v,type:ty,notes:'Imported',createdAt:new Date().toISOString()});have[v.toLowerCase()]=1;add++;});saveGraph(g);status(t('imported').replace('{n}',add));}else{var c=active();if(!c){status(t('none'));return;}c.findings=c.findings||[];var add=0;items.forEach(function(x){var title=x.title||x.name||x.value;if(!title)return;var key=(title+'|'+(x.value||'')+'|'+(x.url||'')).toLowerCase();if(c.findings.some(function(f){return (f.title+'|'+(f.value||'')+'|'+(f.url||'')).toLowerCase()===key;}))return;c.findings.push({title:String(title),value:x.value||'',type:x.type||'other',source:x.source||'',url:x.url||'',description:x.description||'',tags:x.tags||[],createdAt:new Date().toISOString()});add++;});saveCase(c);status(t('imported').replace('{n}',add));}}catch(e){status(t('failed'));}};fr.readAsText(f);});
    document.getElementById('od-sync-send').addEventListener('click',async function(){var c=active();if(!c){status(t('none'));return;}var url=document.getElementById('od-sync-url').value.trim();if(!url){status(t('failed'));return;}var key=document.getElementById('od-sync-key').value;try{var r=await fetch(url,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},key?{'Authorization':'Bearer '+key}:{}),body:JSON.stringify({app:'Hugin',case:c})});status(r.ok?t('sent'):t('failed'));}catch(e){status(t('failed'));}});
    renderTasks();
    window.odCaseExtraRender=function(){renderTasks();};
    window.odCaseExtraApplyLang=function(){var el=document.getElementById('od-case-extra-card');if(el){el.remove();card();var n=document.getElementById('od-case-extra-card');var sl=document.querySelector('[data-od-hub-slot="od-case-extra-card"]');if(n&&sl&&n.parentElement!==sl)sl.appendChild(n);if(n)n.open=true;}};
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
/* v9.523: watchlist – periodic dork monitoring with hash diff. */
(function () {
  'use strict';
  var KEY='od_watchlist_v1';
  var SETTINGS_KEY='od_watchlist_settings_v1';
   var T={ en:{title:'Watchlist',query:'Dork / search or https:// URL (page, RSS, Atom, sitemap)',engine:'Engine',interval:'Interval',add:'Add',manual:'Manual',min15:'15 min',h1:'1 hour',h24:'24 hours',check:'Check now',del:'Delete',pause:'Pause',resume:'Resume',paused:'Paused',quiet:'Quiet hours',quietFrom:'From',quietTo:'To',quietOff:'Quiet hours off',quietOn:'Quiet hours on',quietNow:'Quiet hours active now',quietNote:'During quiet hours browser and desktop notifications are muted; checks, captures and webhooks still run.',none:'No watches yet.',first:'First check',same:'No change',changed:'Changed since last',error:'Error',running:'Checking…',diff:'View diff',diffTitle:'Content diff',noDiff:'No stored content to compare yet.',imgChanged:'Image changed',feedNew:'New feed/sitemap entries',hint:'Checks a direct URL or a dork search through the CORS proxy in API & Proxy. Pasted RSS, Atom and sitemap XML URLs are detected automatically: new entries are listed in the diff and captured to the selected case as findings and evidence. Page changes are compared by hash; View diff shows what changed. Runs only while the app is open. Choose a case to automatically capture changes as evidence, a finding and a custody entry.'} };
  function lang(){try{var s=localStorage.getItem('dork_engine_lang');if(s&&T[s])return s;}catch(e){}var e=document.getElementById('languageSelect');return (e&&T[e.value])?e.value:'en';}
  function t(k){var d=T[lang()]||T.en;return d[k]==null?(T.en[k]||k):d[k];}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function load(){try{var a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
  function save(a){try{localStorage.setItem(KEY,JSON.stringify(a));}catch(e){}}
  function loadSettings(){
    var s={quietEnabled:false,quietStart:'22:00',quietEnd:'07:00'};
    try{var raw=JSON.parse(localStorage.getItem(SETTINGS_KEY)||'null');if(raw&&typeof raw==='object'){
      s.quietEnabled=!!raw.quietEnabled;
      if(/^\d{2}:\d{2}$/.test(String(raw.quietStart||'')))s.quietStart=String(raw.quietStart);
      if(/^\d{2}:\d{2}$/.test(String(raw.quietEnd||'')))s.quietEnd=String(raw.quietEnd);
    }}catch(e){}
    return s;
  }
  function saveSettings(s){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({quietEnabled:!!s.quietEnabled,quietStart:s.quietStart||'22:00',quietEnd:s.quietEnd||'07:00'}));}catch(e){}}
  function minutesOf(v){var m=/^(\d{1,2}):(\d{2})$/.exec(String(v||'').trim());if(!m)return -1;var h=Number(m[1]),mi=Number(m[2]);if(h<0||h>23||mi<0||mi>59)return -1;return h*60+mi;}
  function isQuiet(now){
    var s=loadSettings();if(!s.quietEnabled)return false;
    var curMin;
    if(typeof now==='number'){var d=new Date(now);curMin=d.getHours()*60+d.getMinutes();}
    else if(now instanceof Date){curMin=now.getHours()*60+now.getMinutes();}
    else{var d2=new Date();curMin=d2.getHours()*60+d2.getMinutes();}
    var a=minutesOf(s.quietStart),b=minutesOf(s.quietEnd);
    if(a<0||b<0||a===b)return false;
    return a<b?(curMin>=a&&curMin<b):(curMin>=a||curMin<b);
  }
  window.odWatchIsQuiet=function(now){return isQuiet(now);};
  function proxy(url){try{var p=(document.getElementById('api-proxy-url')||{}).value||'';return p?p+encodeURIComponent(url):url;}catch(e){return url;}}
  function urlFor(engine,q){var raw=String(q||'').trim();if(/^https?:\/\//i.test(raw))return raw;try{if(typeof buildEngineUrl==='function'){var u=buildEngineUrl(engine,q);if(u)return u;}}catch(e){}return 'https://www.google.com/search?q='+encodeURIComponent(q);}
   async function hash(txt){try{var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return Array.from(new Uint8Array(b)).slice(0,8).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}catch(e){var h=0;for(var i=0;i<txt.length;i++)h=(h*31+txt.charCodeAt(i))|0;return String(h);}}
   function blobToDataUrl(b){return new Promise(function(res){var fr=new FileReader();fr.onload=function(){res(fr.result);};fr.readAsDataURL(b);});}
   function downscale(du,max){return new Promise(function(res){var img=new Image();img.onload=function(){var s=Math.min(1,max/Math.max(img.width,img.height));var c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);try{res(c.toDataURL('image/png'));}catch(e){res(du);}};img.onerror=function(){res(du);};img.src=du;});}
   async function hashBlob(b){try{var buf=await b.arrayBuffer();var h=await crypto.subtle.digest('SHA-256',buf);return Array.from(new Uint8Array(h)).slice(0,8).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}catch(e){return String(b.size);}}
   function diffLines(aStr,bStr){
     var a=String(aStr||'').split('\n'),b=String(bStr||'').split('\n');
     if(a.length>400)a=a.slice(0,400);if(b.length>400)b=b.slice(0,400);
     var n=a.length,m=b.length,dp=[];
     for(var i=0;i<=n;i++){dp[i]=new Array(m+1).fill(0);}
     for(var i=n-1;i>=0;i--)for(var j=m-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);
     var out=[],i=0,j=0;
     while(i<n&&j<m){if(a[i]===b[j]){out.push({t:'ctx',s:a[i]});i++;j++;}else if(dp[i+1][j]>=dp[i][j+1]){out.push({t:'del',s:a[i]});i++;}else{out.push({t:'add',s:b[j]});j++;}}
     while(i<n){out.push({t:'del',s:a[i++]});}while(j<m){out.push({t:'add',s:b[j++]});}
     return out;
   }
   function xmlTxt(node){return node?String(node.textContent||'').replace(/\s+/g,' ').trim():'';}
   function parseFeed(txt){
     var raw=String(txt||'');
     if(!/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!DOCTYPE[^>]*>\s*)?<(?:rss|feed|urlset|sitemapindex)[\s>]/i.test(raw))return null;
     function strip(v){return String(v||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();}
     function pick(x,tag){var m=String(x||'').match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i'));return m?strip(m[1]):'';}
     var kind='',title='',entries=[];
     try{
       var doc=null;
       if(typeof DOMParser!=='undefined'){try{doc=new DOMParser().parseFromString(raw,'application/xml');if(doc&&doc.getElementsByTagName('parsererror').length)doc=null;}catch(e){doc=null;}}
       if(doc){
         var root=doc.documentElement||{},rn=String(root.localName||root.nodeName||'').toLowerCase();
         function list(name){var n=doc.getElementsByTagName(name),a=[];for(var i=0;i<n.length;i++)a.push(n[i]);return a;}
         function child(node,name){var n=node.getElementsByTagName(name);return n&&n.length?n[0]:null;}
         function ct(node,name){return xmlTxt(child(node,name));}
         if(rn==='rss'){kind='rss';var ch=doc.getElementsByTagName('channel')[0];title=ch?ct(ch,'title'):'';entries=list('item').map(function(it){var t=ct(it,'title'),link=ct(it,'link')||ct(it,'guid'),id=ct(it,'guid')||link||t,up=ct(it,'pubDate')||ct(it,'date')||ct(it,'updated'),sum=strip(ct(it,'description')||ct(it,'content:encoded')||ct(it,'content'));return {id:id,title:t||link||'(untitled)',link:link,updated:up,summary:sum.slice(0,240)};});}
         else if(rn==='feed'){kind='atom';var ft=doc.getElementsByTagName('title')[0];title=xmlTxt(ft);entries=list('entry').map(function(en){var t=ct(en,'title'),links=[];var lns=en.getElementsByTagName('link');for(var i=0;i<lns.length;i++)links.push(lns[i]);var lk='';for(var j=0;j<links.length;j++){var rel=String(links[j].getAttribute('rel')||'alternate').toLowerCase();var href=links[j].getAttribute('href')||xmlTxt(links[j]);if(href&&(!lk||rel==='alternate'))lk=href;}var id=ct(en,'id')||lk||t,up=ct(en,'updated')||ct(en,'published'),sum=strip(ct(en,'summary')||ct(en,'content'));return {id:id,title:t||lk||'(untitled)',link:lk,updated:up,summary:sum.slice(0,240)};});}
         else if(rn==='urlset'||rn==='sitemapindex'){kind='sitemap';var nodes=list(rn==='urlset'?'url':'sitemap');entries=nodes.map(function(x){var lk=ct(x,'loc'),up=ct(x,'lastmod');return {id:lk,title:lk,link:lk,updated:up,summary:''};}).filter(function(e){return !!e.link;});}
       }
     }catch(e){doc=null;}
     if(!kind){
       if(/<rss[\s>]/i.test(raw)){kind='rss';entries=(raw.match(/<item[\s>][\s\S]*?<\/item>/gi)||[]).map(function(it){var t=pick(it,'title'),link=pick(it,'link')||pick(it,'guid'),up=pick(it,'pubDate');return {id:pick(it,'guid')||link||t,title:t||link||'(untitled)',link:link,updated:up,summary:pick(it,'description').slice(0,240)};});}
       else if(/<feed[\s>]/i.test(raw)){kind='atom';entries=(raw.match(/<entry[\s>][\s\S]*?<\/entry>/gi)||[]).map(function(en){var t=pick(en,'title'),lm=en.match(/<link[^>]*href=["']([^"']+)["']/i),lk=lm?lm[1]:pick(en,'link'),up=pick(en,'updated')||pick(en,'published');return {id:pick(en,'id')||lk||t,title:t||lk||'(untitled)',link:lk,updated:up,summary:pick(en,'summary').slice(0,240)};});}
       else if(/<(?:urlset|sitemapindex)[\s>]/i.test(raw)){kind='sitemap';entries=(raw.match(/<(?:url|sitemap)[\s>][\s\S]*?<\/(?:url|sitemap)>/gi)||[]).map(function(x){var lk=pick(x,'loc'),up=pick(x,'lastmod');return {id:lk,title:lk,link:lk,updated:up,summary:''};}).filter(function(e){return !!e.link;});}
     }
     return kind?{kind:kind,title:title,entries:entries}:null;
   }
   window.huginWatchParseFeed=parseFeed;
   function showDiff(x){
     var ov=document.createElement('div');ov.className='od-wdiff-modal';
     var body;
     if(x.kind==='feed'&&Array.isArray(x.newEntries)&&x.newEntries.length){
       body='<div class="od-wdiff-stat">'+esc(t('feedNew'))+': +'+x.newEntries.length+'</div><div class="od-wdiff-body">'+x.newEntries.map(function(e){return '<div class="od-wf-entry"><a href="'+esc(e.link||'#')+'" target="_blank" rel="noopener noreferrer">'+esc(e.title||e.id||'(untitled)')+'</a>'+(e.updated?'<small>'+esc(e.updated)+'</small>':'')+(e.summary?'<small>'+esc(e.summary)+'</small>':'')+'</div>';}).join('')+'</div>';
     }else if(x.kind==='img'&&x.lastImg){
       body='<div class="od-wdiff-stat">'+esc(t('imgChanged'))+'</div><div class="od-wdiff-img"><figure><img src="'+esc(x.prevImg||x.lastImg)+'" alt="previous"><figcaption>Previous</figcaption></figure><figure><img src="'+esc(x.lastImg)+'" alt="current"><figcaption>Current</figcaption></figure></div>';
     }else if(x.lastContent){
       var rows=diffLines(x.prevContent||'',x.lastContent);
       var adds=rows.filter(function(r){return r.t==='add';}).length,removals=rows.filter(function(r){return r.t==='del';}).length;
       body='<div class="od-wdiff-stat">+'+adds+' / −'+removals+' lines</div><div class="od-wdiff-body">'+rows.map(function(r){return '<div class="od-wdiff-line od-wdiff-'+r.t+'">'+(r.t==='add'?'+ ':r.t==='del'?'− ':'  ')+esc(r.s)+'</div>';}).join('')+'</div>';
     }else{body='<div class="od-wdiff-stat">'+esc(t('noDiff'))+'</div>';}
     ov.innerHTML='<div class="od-wdiff-box"><div class="od-wdiff-head"><b>'+esc(t('diffTitle'))+' · '+esc(x.query)+'</b><button type="button" class="od-wdiff-x">✕</button></div>'+body+'</div>';
     document.body.appendChild(ov);
     ov.addEventListener('click',function(e){if(e.target===ov||e.target.classList.contains('od-wdiff-x'))ov.remove();});
   }
  function card(){
    if(document.getElementById('od-watch-card'))return;
    var sec=document.getElementById('bc-net-tab');if(!sec)return;
    var d=document.createElement('details');d.className='card';d.id='od-watch-card';
    d.innerHTML='<summary><span>'+esc(t('title'))+'</span></summary><div class="od-watch-body"><div class="od-watch-form"><input id="od-watch-query" aria-label="Watch query" placeholder="'+esc(t('query'))+'"/><select id="od-watch-engine" aria-label="Watch search engine"><option value="google">Google</option><option value="bing">Bing</option><option value="duckduckgo">DuckDuckGo</option></select><select id="od-watch-interval" aria-label="Watch interval"><option value="0">'+esc(t('manual'))+'</option><option value="15">'+esc(t('min15'))+'</option><option value="60" selected>'+esc(t('h1'))+'</option><option value="1440">'+esc(t('h24'))+'</option></select><select id="od-watch-case" aria-label="Capture changes to case"><option value="">No case capture</option></select><label class="od-watch-opt"><input type="checkbox" id="od-watch-notify" checked/> Notify</label><input id="od-watch-webhook" type="url" aria-label="Optional webhook URL" placeholder="Optional webhook URL (POST on change)"/><button type="button" class="btn btn-primary btn-sm" id="od-watch-add">'+esc(t('add'))+'</button></div><div class="od-watch-quiet"><label class="od-watch-opt"><input type="checkbox" id="od-watch-quiet-on"/> '+esc(t('quiet'))+'</label><label>'+esc(t('quietFrom'))+' <input type="time" id="od-watch-quiet-start" value="22:00" aria-label="Quiet hours start"/></label><label>'+esc(t('quietTo'))+' <input type="time" id="od-watch-quiet-end" value="07:00" aria-label="Quiet hours end"/></label><span id="od-watch-quiet-status" class="od-watch-quiet-status" role="status" aria-live="polite"></span><span class="od-watch-quiet-note">'+esc(t('quietNote'))+'</span></div><div id="od-watch-list" class="od-watch-list"></div><p class="od-watch-hint">'+esc(t('hint'))+'</p></div>';
     var vp=document.getElementById('od-vp-card');
     if(vp&&vp.parentElement)vp.parentElement.insertBefore(d,vp.nextSibling);
     else{var grid=sec.querySelector('.grid-2')||sec;grid.appendChild(d);}
    function fillWatchCases(){
      var sel=document.getElementById('od-watch-case'); if(!sel) return;
      var cur=sel.value||'', cases=[]; try{var doc=JSON.parse(localStorage.getItem('hugin_case_management_v1')||'{}');cases=Array.isArray(doc.cases)?doc.cases:[];}catch(e){}
      sel.innerHTML='<option value="">No case capture</option>'+cases.filter(function(c){return c&&c.id;}).map(function(c){return '<option value="'+esc(c.id)+'">'+esc(String(c.title||c.titleKey||c.id).slice(0,80))+'</option>';}).join('');
      if(cur&&Array.prototype.some.call(sel.options,function(o){return o.value===cur;}))sel.value=cur;
    }
    function updateQuietState(){
      var s=loadSettings();
      var on=document.getElementById('od-watch-quiet-on');if(on)on.checked=!!s.quietEnabled;
      var st=document.getElementById('od-watch-quiet-start');if(st&&st.value!==s.quietStart)st.value=s.quietStart;
      var en=document.getElementById('od-watch-quiet-end');if(en&&en.value!==s.quietEnd)en.value=s.quietEnd;
      var el=document.getElementById('od-watch-quiet-status');
      if(el){var q=!!s.quietEnabled&&isQuiet();el.textContent=s.quietEnabled?(q?t('quietNow'):t('quietOn')):t('quietOff');el.classList.toggle('is-quiet',q);}
    }
    function wireQuiet(){
      var on=document.getElementById('od-watch-quiet-on');
      var st=document.getElementById('od-watch-quiet-start');
      var en=document.getElementById('od-watch-quiet-end');
      function apply(){var s=loadSettings();if(on)s.quietEnabled=!!on.checked;if(st&&st.value)s.quietStart=st.value;if(en&&en.value)s.quietEnd=en.value;saveSettings(s);updateQuietState();}
      if(on)on.addEventListener('change',apply);
      if(st)st.addEventListener('change',apply);
      if(en)en.addEventListener('change',apply);
      updateQuietState();
    }
    window.odWatchSettings=function(){return loadSettings();};
    window.odWatchSettingsSave=function(s){var cur=loadSettings();if(s&&typeof s==='object'){if('quietEnabled'in s)cur.quietEnabled=!!s.quietEnabled;if(typeof s.quietStart==='string')cur.quietStart=s.quietStart;if(typeof s.quietEnd==='string')cur.quietEnd=s.quietEnd;}saveSettings(cur);updateQuietState();return cur;};
    function render(){
      fillWatchCases();
      var box=document.getElementById('od-watch-list');var a=load();
      if(!a.length){box.innerHTML='<div class="od-ge-empty">'+esc(t('none'))+'</div>';return;}
      box.innerHTML=a.map(function(x){var st=x.state||'';var canDiff=(st==='changed'&&(x.lastContent||x.lastImg||(Array.isArray(x.newEntries)&&x.newEntries.length)));return '<div class="od-watch-item'+(x.paused?' is-paused':'')+'"><div><b>'+esc(x.query)+'</b>'+(x.kind==='feed'?'<span class="od-watch-feed">'+esc(String(x.feedKind||'feed').toUpperCase())+(Array.isArray(x.newEntries)?' +'+x.newEntries.length:'')+'</span>':'')+(x.paused?'<span class="od-watch-paused">'+esc(t('paused'))+'</span>':'')+'<small>'+esc(x.engine)+' · '+(x.interval?x.interval+' min':t('manual'))+' · '+esc(x.lastRun?new Date(x.lastRun).toLocaleString():t('first'))+(x.lastChangedAt?' · changed '+esc(new Date(x.lastChangedAt).toLocaleString()):'')+(x.capture&&x.capture.caseTitle?' · captured → '+esc(x.capture.caseTitle):'')+'</small></div><span class="od-watch-state '+st+'">'+esc(st==='changed'?t('changed'):st==='same'?t('same'):st==='error'?t('error'):t('first'))+'</span>'+(canDiff?'<button type="button" class="od-watch-diff-btn" data-watch-diff="'+esc(x.id)+'">'+esc(t('diff'))+'</button>':'')+'<button type="button" data-watch-check="'+esc(x.id)+'">'+esc(t('check'))+'</button><button type="button" data-watch-pause="'+esc(x.id)+'" aria-pressed="'+(x.paused?'true':'false')+'" title="'+esc(x.paused?t('resume'):t('pause'))+'">'+esc(x.paused?t('resume'):t('pause'))+'</button><button type="button" data-watch-del="'+esc(x.id)+'">✕</button></div>';}).join('');
      box.querySelectorAll('[data-watch-check]').forEach(function(b){b.addEventListener('click',function(){check(b.getAttribute('data-watch-check'));});});
      box.querySelectorAll('[data-watch-diff]').forEach(function(b){b.addEventListener('click',function(){var x=load().find(function(y){return y.id===b.getAttribute('data-watch-diff');});if(x)showDiff(x);});});
      box.querySelectorAll('[data-watch-pause]').forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-watch-pause'),a=load();var w=a.find(function(y){return y.id===id;});if(!w)return;w.paused=!w.paused;save(a);render();});});
      box.querySelectorAll('[data-watch-del]').forEach(function(b){b.addEventListener('click',function(){save(load().filter(function(x){return x.id!==b.getAttribute('data-watch-del');}));render();});});
    }
    async function check(id){
      var a=load(),x=a.find(function(y){return y.id===id;});if(!x)return;
      x.state='running';x.lastRun=Date.now();save(a);render();
      try{
        var r=await fetch(proxy(urlFor(x.engine,x.query)),{cache:'no-store'});
        var ct=(r.headers&&r.headers.get)?(r.headers.get('content-type')||''):'';
        var prevHash=x.lastHash;
        if(/^image\//.test(ct)){
          var blob=await r.blob();var du=await blobToDataUrl(blob);var th=await downscale(du,400);var h=await hashBlob(blob);
          x.prevImg=x.lastImg||'';x.lastImg=th;x.kind='img';x.lastHash=h;x.newEntries=[];
          if(!prevHash)x.state='first';else x.state=(x.lastHash!==prevHash)?'changed':'same';
        }else{
          var txt=await r.text();
          var fp=null;
          try{fp=parseFeed(txt);}catch(e){fp=null;}
          if(fp){
            var feedKey=function(e){return String(e.id||e.link||((e.title||'')+'|'+(e.updated||'')));};
            var keys=fp.entries.map(feedKey);
            var newHash=await hash(keys.join('\n'));
            var oldKeys={};(Array.isArray(x.feedKeys)?x.feedKeys:[]).forEach(function(k){oldKeys[k]=1;});
            var fresh=prevHash?fp.entries.filter(function(e){return !oldKeys[feedKey(e)];}):[];
            x.kind='feed';x.feedKind=fp.kind;x.feedTitle=fp.title||'';x.entries=fp.entries.slice(0,500);x.feedKeys=keys.slice(0,500);x.lastHash=newHash;x.lastContent='';x.prevContent='';
            x.newEntries=fresh.map(function(e){return {id:e.id,title:e.title,link:e.link,updated:e.updated,summary:e.summary};});
            if(!prevHash)x.state='first';else x.state=fresh.length?'changed':'same';
          }else{
            var h2=await hash(txt);x.prevContent=x.lastContent||'';x.lastContent=txt.slice(0,60000);x.kind='txt';x.lastHash=h2;x.newEntries=[];
            if(!prevHash)x.state='first';else x.state=(x.lastHash!==prevHash)?'changed':'same';
          }
        }
        var quietNow=(x.state==='changed')?isQuiet():false;
        if(x.state==='changed'){
          x.lastChangedAt=Date.now();
          if(!quietNow&&x.notify!==false&&'Notification'in window&&Notification.permission==='granted'){try{new Notification('Hugin watch',{body:x.query});}catch(e){}}
          if(x.caseId&&typeof window.huginWatchCaptureChange==='function'){
            try{
              var meta={prevHash:prevHash,hash:x.lastHash,prevContent:x.prevContent||'',currentContent:x.kind==='txt'?x.lastContent:'',kind:x.kind};
              if(x.kind==='feed')meta.feed={kind:x.feedKind,title:x.feedTitle,entries:x.newEntries||[]};
              var cap=await window.huginWatchCaptureChange(x,meta);
              if(cap&&cap.ok){x.capture={findingId:cap.findingId,evidenceId:cap.evidenceId,evidenceHash:cap.evidenceHash,hash:x.lastHash,at:new Date().toISOString(),caseId:x.caseId,caseTitle:cap.caseTitle};}
            }catch(e){}
          }
          if(x.webhook){try{fetch(x.webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({watch:x.id,query:x.query,url:urlFor(x.engine,x.query),previousHash:prevHash,currentHash:x.lastHash,state:x.state,kind:x.kind,newEntries:x.kind==='feed'?(x.newEntries||[]).length:undefined,at:new Date().toISOString()})}).catch(function(){});}catch(e){}}
        }
      }catch(e){x.state='error';}
      x.nextAt=Date.now()+(Number(x.interval)||0)*60000;save(a);render();
      try{if(window.odBannerPulse)window.odBannerPulse(0.5);}catch(e){}
      if(x.state==='changed'&&!isQuiet()){try{if(window.huginDesktop&&window.huginDesktop.notify)window.huginDesktop.notify('Watchlist change',String(x.query||'A watched page changed'));}catch(e){}}
    }
    var notifyEl=document.getElementById('od-watch-notify');
    if(notifyEl)notifyEl.addEventListener('change',function(){if(notifyEl.checked&&'Notification'in window&&Notification.permission==='default'&&Notification.requestPermission){try{Notification.requestPermission();}catch(e){}}});
    document.getElementById('od-watch-add').addEventListener('click',function(){var q=document.getElementById('od-watch-query').value.trim();if(!q)return;var isUrl=/^https?:\/\//i.test(q),a=load(),wh=(document.getElementById('od-watch-webhook')||{}).value||'';var notify=notifyEl?!!notifyEl.checked:true;var caseSel=document.getElementById('od-watch-case'),caseId=String(caseSel?caseSel.value:'').trim();if(notify&&'Notification'in window&&Notification.permission==='default'&&Notification.requestPermission){try{Notification.requestPermission();}catch(e){}}a.unshift({id:'w'+Date.now().toString(36),query:q,engine:isUrl?'url':document.getElementById('od-watch-engine').value,interval:Number(document.getElementById('od-watch-interval').value)||0,notify:notify,webhook:String(wh||'').trim(),caseId:caseId,nextAt:Date.now(),lastHash:'',state:'',lastRun:0});save(a);document.getElementById('od-watch-query').value='';var wEl=document.getElementById('od-watch-webhook');if(wEl)wEl.value='';if(caseSel)caseSel.value='';render();});
    wireQuiet();
    render();
    window.odWatchRender=render;
    window.odWatchCheck=check;
    window.odWatchApplyLang=function(){var el=document.getElementById('od-watch-card');if(el){el.remove();card();var n=document.getElementById('od-watch-card');var sl=document.querySelector('[data-od-hub-slot="od-watch-card"]');if(n&&sl&&n.parentElement!==sl)sl.appendChild(n);if(n)n.open=true;}};
    window.odWatchCheckAll=async function(){var a=load();for(var i=0;i<a.length;i++){if(a[i].paused)continue;if(a[i].nextAt<=Date.now())await check(a[i].id);}};
    setInterval(function(){if(!document.hidden&&typeof window.odWatchCheckAll==='function')window.odWatchCheckAll();},60000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',card);else card();
})();
/* v9.525: Electron desktop bridge – open .hugin backups. */
(function () {
  'use strict';
  if (!window.huginDesktop) return;
  if (typeof window.huginDesktop.onUpdateAvailable === 'function') {
    window.huginDesktop.onUpdateAvailable(function (version) {
      var badge = document.getElementById('od-ver-logo-badge');
      if (badge) { badge.style.display = 'inline-flex'; badge.setAttribute('data-ver', String(version || '')); }
      var dl = document.getElementById('od-ver-download');
      if (dl) { dl.style.display = 'inline-flex'; dl.setAttribute('data-ver', String(version || '')); dl.setAttribute('data-desktop-update', '1'); }
    });
  }
  if (typeof window.huginDesktop.onOpenBackup !== 'function') return;
  window.huginDesktop.onOpenBackup(async function (text) {
    try {
      if (typeof window.odFullRestore !== 'function') return;
      var odRestoreMsg = 'Restore the opened Hugin backup? Current data will be overwritten.';
      if (!(window.odAsk ? await window.odAsk(odRestoreMsg, { danger: true, title: 'Restore backup' }) : window.confirm(odRestoreMsg))) return;
      var file = new File([text], 'desktop-open.hugin', { type: 'application/json' });
      window.odFullRestore({ files: [file] });
    } catch (e) { }
  });
})();
