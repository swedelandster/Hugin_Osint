/* v9.722: Geo draw & measure shapes (polygon, radius, distance) with GeoJSON export + address/coordinate batch geocoding via OSM. */
(function () {
  'use strict';
  var state = { mode: '', points: [], radiusKm: 5, shape: null, shapeLayers: [], addrMarkers: [] };
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function getMap() { try { if (typeof gtMap !== 'undefined' && gtMap) return gtMap; } catch (e) {} try { return window.gtMap || null; } catch (e2) { return null; } }
  function getLeaflet() { try { if (typeof L !== 'undefined' && L) return L; } catch (e) {} return window.L || null; }
  async function ensureMap() { try { if (typeof window.gtEnsureMap === 'function') return await window.gtEnsureMap(); } catch (e) {} return getMap(); }
  function haversine(a, b) {
    var R = 6371, toRad = Math.PI / 180, dLat = (b.lat - a.lat) * toRad, dLon = (b.lon - a.lon) * toRad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toRad) * Math.cos(b.lat * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function removeLayers(arr) { arr.forEach(function (l) { try { if (l && typeof l.remove === 'function') l.remove(); else { var m = getMap(); if (m && m.removeLayer) m.removeLayer(l); } } catch (e) {} }); arr.length = 0; }
  function parseLatLon(s) {
    if (!s) return null;
    var m = String(s).match(/(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)/);
    if (!m) return null;
    var lat = Number(m[1]), lon = Number(m[2]);
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon };
  }
  function setMode(mode) {
    state.mode = mode === state.mode ? '' : mode;
    state.points = [];
    var st = $('od-geodraw-status');
    if (state.mode === 'polygon') setStatus('od-geodraw-status', 'Polygon mode: click the map to add vertices, then press Finish polygon.');
    else if (state.mode === 'radius') setStatus('od-geodraw-status', 'Radius mode: click the map to choose the center, then press Finish radius.');
    else if (state.mode === 'distance') setStatus('od-geodraw-status', 'Distance mode: click two points on the map (first, then second).');
    else setStatus('od-geodraw-status', 'Draw mode off.');
    ['polygon', 'radius', 'distance'].forEach(function (m) {
      var b = $('od-geodraw-' + m); if (b) { b.classList.toggle('is-active', state.mode === m); b.setAttribute('aria-pressed', state.mode === m ? 'true' : 'false'); }
    });
  }
  function addPoint(lat, lon) {
    lat = Number(lat); lon = Number(lon);
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    state.points.push({ lat: lat, lon: lon });
    if (!state.mode) state.mode = 'polygon';
    if (state.mode === 'distance' && state.points.length >= 2) return finishShape();
    updatePointPreview();
    return { mode: state.mode, points: state.points.slice() };
  }
  function updatePointPreview() {
    var st = $('od-geodraw-status'); if (!st) return;
    if (!state.points.length) return;
    if (state.mode === 'polygon') setStatus('od-geodraw-status', 'Polygon: ' + state.points.length + ' point' + (state.points.length === 1 ? '' : 's') + ' — click more or press Finish polygon.');
    else if (state.mode === 'radius') setStatus('od-geodraw-status', 'Radius center: ' + state.points[0].lat.toFixed(5) + ', ' + state.points[0].lon.toFixed(5) + ' — press Finish radius.');
    else if (state.mode === 'distance') setStatus('od-geodraw-status', 'Distance: 1 of 2 points — click the second point.');
  }
  function onMapClick(ev) {
    if (!state.mode) return;
    var ll = ev && ev.latlng ? ev.latlng : null; if (!ll) return;
    addPoint(ll.lat, ll.lng != null ? ll.lng : ll.lon);
  }
  function finishShape() {
    var mode = state.mode, pts = state.points.slice();
    if (!mode || !pts.length) { setStatus('od-geodraw-status', 'Choose a draw mode and click the map first.', true); return null; }
    if (mode === 'polygon' && pts.length < 3) { setStatus('od-geodraw-status', 'A polygon needs at least 3 points (currently ' + pts.length + ').', true); return null; }
    if (mode === 'distance' && pts.length < 2) { setStatus('od-geodraw-status', 'Distance needs two points (currently ' + pts.length + ').', true); return null; }
    if (mode === 'radius') {
      var km = Number((($('od-geodraw-radius-km') || {}).value || state.radiusKm)) || 1;
      if (!(km > 0)) { setStatus('od-geodraw-status', 'Enter a positive radius in km.', true); return null; }
      state.radiusKm = km;
      state.shape = { type: 'radius', center: pts[0], radiusKm: km };
    } else if (mode === 'distance') {
      var km2 = haversine(pts[0], pts[1]);
      state.shape = { type: 'distance', points: pts.slice(0, 2), distanceKm: km2 };
    } else {
      state.shape = { type: 'polygon', points: pts.slice() };
    }
    state.points = [];
    drawShape();
    return state.shape;
  }
  function shapeCentroid(pts) { var s = pts.reduce(function (a, p) { return { lat: a.lat + p.lat, lon: a.lon + p.lon }; }, { lat: 0, lon: 0 }); return { lat: s.lat / pts.length, lon: s.lon / pts.length }; }
  function drawShape() {
    removeLayers(state.shapeLayers);
    var map = getMap(), LF = getLeaflet(), sh = state.shape;
    if (!sh) { renderShapeInfo(); return null; }
    if (map && LF) {
      try {
        if (sh.type === 'polygon' && typeof LF.polygon === 'function') {
          var poly = LF.polygon(sh.points.map(function (p) { return [p.lat, p.lon]; }), { color: '#f59e0b', weight: 2, fillOpacity: 0.18 });
          if (poly && poly.addTo) poly.addTo(map); state.shapeLayers.push(poly);
        } else if (sh.type === 'radius' && typeof LF.circle === 'function') {
          var circ = LF.circle([sh.center.lat, sh.center.lon], { radius: sh.radiusKm * 1000, color: '#22d3ee', weight: 2, fillOpacity: 0.12 });
          if (circ && circ.addTo) circ.addTo(map); state.shapeLayers.push(circ);
        } else if (sh.type === 'radius' && typeof LF.circleMarker === 'function') {
          var cm = LF.circleMarker([sh.center.lat, sh.center.lon], { radius: 6, color: '#22d3ee', fillColor: '#22d3ee', fillOpacity: 0.8 });
          if (cm && cm.addTo) cm.addTo(map); state.shapeLayers.push(cm);
        } else if (sh.type === 'distance' && typeof LF.polyline === 'function') {
          var line = LF.polyline(sh.points.map(function (p) { return [p.lat, p.lon]; }), { color: '#f472b6', weight: 2.5, dashArray: '6 5' });
          if (line && line.addTo) line.addTo(map); state.shapeLayers.push(line);
          [0, 1].forEach(function (i) { if (typeof LF.circleMarker === 'function') { var m = LF.circleMarker([sh.points[i].lat, sh.points[i].lon], { radius: 5, color: '#f472b6', fillColor: '#f472b6', fillOpacity: 0.85 }); if (m && m.addTo) m.addTo(map); state.shapeLayers.push(m); } });
        }
        if (typeof map.fitBounds === 'function') {
          if (sh.type === 'polygon') map.fitBounds(sh.points.map(function (p) { return [p.lat, p.lon]; }), { padding: [24, 24], maxZoom: 15 });
          else if (sh.type === 'distance') map.fitBounds(sh.points.map(function (p) { return [p.lat, p.lon]; }), { padding: [24, 24], maxZoom: 15 });
          else if (sh.type === 'radius') map.setView([sh.center.lat, sh.center.lon], 11);
        }
      } catch (e) {}
    }
    renderShapeInfo();
    return sh;
  }
  function shapeGeoJSON() {
    var sh = state.shape, features = [];
    if (sh) {
      if (sh.type === 'polygon') {
        var ring = sh.points.map(function (p) { return [p.lon, p.lat]; }); ring.push([sh.points[0].lon, sh.points[0].lat]);
        features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: { name: 'Drawn polygon', points: sh.points.length, area_km2: polygonAreaKm2(sh.points) } });
      } else if (sh.type === 'radius') {
        var ring2 = []; for (var i = 0; i <= 64; i++) { var a = i / 64 * 2 * Math.PI, dLat = (sh.radiusKm / 111.32) * Math.cos(a), dLon = (sh.radiusKm / (111.32 * Math.max(0.01, Math.cos(sh.center.lat * Math.PI / 180)))) * Math.sin(a); ring2.push([sh.center.lon + dLon, sh.center.lat + dLat]); }
        features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring2] }, properties: { name: 'Radius', center: sh.center, radius_km: sh.radiusKm, area_km2: Math.PI * sh.radiusKm * sh.radiusKm } });
      } else if (sh.type === 'distance') {
        features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: sh.points.map(function (p) { return [p.lon, p.lat]; }) }, properties: { name: 'Distance', distance_km: sh.distanceKm } });
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [sh.points[0].lon, sh.points[0].lat] }, properties: { role: 'start' } });
        features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [sh.points[1].lon, sh.points[1].lat] }, properties: { role: 'end', distance_km: sh.distanceKm } });
      }
    }
    return { type: 'FeatureCollection', name: 'hugin-geo-draw', features: features };
  }
  function polygonAreaKm2(pts) {
    if (!pts || pts.length < 3) return 0;
    var R = 6371, toRad = Math.PI / 180, area = 0;
    for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; area += (b.lon - a.lon) * toRad * (2 + Math.sin(a.lat * toRad) + Math.sin(b.lat * toRad)); }
    return Math.abs(area * R * R / 2);
  }
  function renderShapeInfo() {
    var box = $('od-geodraw-out'); if (!box) return;
    var sh = state.shape;
    if (!sh) { box.innerHTML = '<div class="od-small-muted">No shape drawn yet. Pick Polygon, Radius or Distance, then click the shared map (or enter coordinates below).</div>'; return; }
    if (sh.type === 'polygon') {
      var area = polygonAreaKm2(sh.points), per = 0; for (var i = 0; i < sh.points.length; i++) per += haversine(sh.points[i], sh.points[(i + 1) % sh.points.length]);
      box.innerHTML = '<div class="od-gd-info"><strong>Polygon</strong><span>' + sh.points.length + ' vertices · area ' + area.toFixed(2) + ' km² · perimeter ' + per.toFixed(2) + ' km</span></div><ol class="od-gd-points">' + sh.points.map(function (p) { return '<li>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + '</li>'; }).join('') + '</ol>';
      setStatus('od-geodraw-status', 'Polygon drawn: ' + sh.points.length + ' vertices · area ' + area.toFixed(2) + ' km² · perimeter ' + per.toFixed(2) + ' km');
    } else if (sh.type === 'radius') {
      var area2 = Math.PI * sh.radiusKm * sh.radiusKm;
      box.innerHTML = '<div class="od-gd-info"><strong>Radius circle</strong><span>center ' + sh.center.lat.toFixed(5) + ', ' + sh.center.lon.toFixed(5) + ' · radius ' + sh.radiusKm + ' km · area ' + area2.toFixed(2) + ' km²</span></div>';
      setStatus('od-geodraw-status', 'Radius circle drawn: ' + sh.radiusKm + ' km around ' + sh.center.lat.toFixed(5) + ', ' + sh.center.lon.toFixed(5) + ' · area ' + area2.toFixed(2) + ' km²');
    } else if (sh.type === 'distance') {
      box.innerHTML = '<div class="od-gd-info"><strong>Distance</strong><span>' + sh.points[0].lat.toFixed(5) + ', ' + sh.points[0].lon.toFixed(5) + ' → ' + sh.points[1].lat.toFixed(5) + ', ' + sh.points[1].lon.toFixed(5) + ' · ' + sh.distanceKm.toFixed(2) + ' km</span></div>';
      setStatus('od-geodraw-status', 'Distance measured: ' + sh.distanceKm.toFixed(2) + ' km');
    }
  }
  function clearDraw() {
    state.shape = null; state.points = []; state.mode = '';
    removeLayers(state.shapeLayers);
    ['polygon', 'radius', 'distance'].forEach(function (m) { var b = $('od-geodraw-' + m); if (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); } });
    renderShapeInfo();
    setStatus('od-geodraw-status', 'Drawing cleared.');
    return true;
  }
  function exportDraw() {
    var fc = shapeGeoJSON();
    window._odGeoDrawLast = fc;
    if (!fc.features.length) { setStatus('od-geodraw-status', 'Draw a shape before exporting.', true); return fc; }
    try {
      var blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
      var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'hugin-geo-shape.geojson'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
    } catch (e) {}
    setStatus('od-geodraw-status', 'Exported ' + fc.features.length + ' GeoJSON feature' + (fc.features.length === 1 ? '' : 's') + '.');
    return fc;
  }

  /* ===== Address / coordinate batch ===== */
  async function geocodeOne(q) {
    var url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q);
    var res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res || !res.ok) throw new Error('Nominatim HTTP ' + (res ? res.status : '?'));
    var arr = await res.json();
    if (!Array.isArray(arr) || !arr.length) throw new Error('No result');
    var r = arr[0];
    return { lat: Number(r.lat), lon: Number(r.lon), display: String(r.display_name || r.name || q) };
  }
  async function runAddressBatch() {
    var inp = $('od-geoaddr-input'), btn = $('od-geoaddr-run');
    var lines = String(inp ? inp.value : '').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) { setStatus('od-geoaddr-status', 'Enter one address or coordinate pair per line first.', true); return null; }
    if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, true, 'Geocoding…'); else btn.disabled = true; }
    setStatus('od-geoaddr-status', 'Geocoding ' + lines.length + ' line' + (lines.length === 1 ? '' : 's') + ' via OpenStreetMap Nominatim…');
    try {
      var map = await ensureMap(), LF = getLeaflet();
      var results = [];
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i], coords = parseLatLon(line), row;
        if (coords) row = { query: line, lat: coords.lat, lon: coords.lon, display: line, source: 'coordinates', ok: true };
        else {
          try { var g = await geocodeOne(line); row = { query: line, lat: g.lat, lon: g.lon, display: g.display, source: 'osm', ok: true }; }
          catch (e) { row = { query: line, lat: null, lon: null, display: '', source: 'osm', ok: false, error: String((e && e.message) || e) }; }
        }
        results.push(row);
        if (row.ok && isFinite(row.lat) && isFinite(row.lon) && map && LF) {
          try {
            var m = LF.circleMarker([row.lat, row.lon], { radius: 6, color: '#0e7490', fillColor: '#22d3ee', fillOpacity: 0.9, weight: 2 });
            if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + esc(row.query) + '</strong><br>' + esc(row.display) + '<br>' + row.lat.toFixed(5) + ', ' + row.lon.toFixed(5));
            if (m && m.addTo) m.addTo(map);
            state.addrMarkers.push(m);
            if (typeof window.odGeoRecordPoint === 'function') { try { window.odGeoRecordPoint({ lat: row.lat, lon: row.lon, label: row.query + ' · ' + row.display, at: new Date().toISOString(), source: 'Address batch' }); } catch (e2) {} }
          } catch (e3) {}
        }
      }
      var okRows = results.filter(function (r) { return r.ok; });
      if (map && typeof map.fitBounds === 'function' && okRows.length) { try { map.fitBounds(okRows.map(function (r) { return [r.lat, r.lon]; }), { padding: [24, 24], maxZoom: 14 }); } catch (e4) {} }
      window._odGeoAddrLast = { rows: results, ok: okRows.length, failed: results.length - okRows.length, at: new Date().toISOString() };
      renderAddressResults();
      setStatus('od-geoaddr-status', 'Geocoded ' + okRows.length + ' of ' + results.length + ' line' + (results.length === 1 ? '' : 's') + ' · plotted ' + okRows.length + ' marker' + (okRows.length === 1 ? '' : 's') + ' on the shared map.');
      return window._odGeoAddrLast;
    } finally { if (btn) { if (typeof window.odBusy === 'function') window.odBusy(btn, false); else btn.disabled = false; } }
  }
  function renderAddressResults() {
    var box = $('od-geoaddr-out'); if (!box) return;
    var last = window._odGeoAddrLast;
    if (!last || !last.rows.length) { box.innerHTML = '<div class="od-small-muted">No batch run yet. Addresses are geocoded with OpenStreetMap Nominatim; coordinate pairs are plotted directly.</div>'; return; }
    box.innerHTML = '<table class="od-gd-table"><thead><tr><th>#</th><th>Input</th><th>Resolved</th><th>Coordinates</th><th>Source</th></tr></thead><tbody>' + last.rows.map(function (r, i) {
      return '<tr' + (r.ok ? '' : ' class="is-bad"') + '><td>' + (i + 1) + '</td><td>' + esc(r.query) + '</td><td>' + (r.ok ? esc(r.display) : 'Error: ' + esc(r.error || 'not found')) + '</td><td>' + (r.ok ? r.lat.toFixed(5) + ', ' + r.lon.toFixed(5) : '—') + '</td><td>' + esc(r.source) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function clearAddressMarkers() { removeLayers(state.addrMarkers); window._odGeoAddrLast = null; renderAddressResults(); setStatus('od-geoaddr-status', 'Address markers cleared.'); return true; }

  window.odGeoDrawSetMode = setMode;
  window.odGeoDrawAddPoint = addPoint;
  window.odGeoDrawFinish = finishShape;
  window.odGeoDrawClear = clearDraw;
  window.odGeoDrawExport = exportDraw;
  window.odGeoDrawGeoJSON = shapeGeoJSON;
  window.odGeoDrawState = function () { return { mode: state.mode, points: state.points.slice(), shape: state.shape, layers: state.shapeLayers.length, addr: window._odGeoAddrLast || null, addrMarkers: state.addrMarkers.length }; };
  window.odGeoAddrBatch = runAddressBatch;
  window.odGeoAddrClear = clearAddressMarkers;

  function wire() {
    ['polygon', 'radius', 'distance'].forEach(function (m) { var b = $('od-geodraw-' + m); if (b) b.addEventListener('click', function () { setMode(m); }); });
    var fin = $('od-geodraw-finish'); if (fin) fin.addEventListener('click', finishShape);
    var clr = $('od-geodraw-clear'); if (clr) clr.addEventListener('click', clearDraw);
    var exp = $('od-geodraw-export'); if (exp) exp.addEventListener('click', exportDraw);
    var add = $('od-geodraw-add'); if (add) add.addEventListener('click', function () {
      var inp = $('od-geodraw-pt'), p = parseLatLon(inp ? inp.value : '');
      if (!p) { setStatus('od-geodraw-status', 'Enter coordinates as lat, lon.', true); return; }
      if (!state.mode) state.mode = 'polygon';
      addPoint(p.lat, p.lon);
      if (inp) inp.value = '';
    });
    var run = $('od-geoaddr-run'); if (run) run.addEventListener('click', runAddressBatch);
    var ac = $('od-geoaddr-clear'); if (ac) ac.addEventListener('click', clearAddressMarkers);
    async function bindMap() {
      var m = await ensureMap();
      if (m && typeof m.on === 'function' && !m.__odGeoDrawBound) { m.__odGeoDrawBound = true; m.on('click', onMapClick); }
    }
    var tab = $('geo-tab');
    if (tab) tab.addEventListener('click', function () { bindMap(); });
    renderShapeInfo(); renderAddressResults();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
