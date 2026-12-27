/* v9.733: Geo area search & geofencing - radius / polygon over cases + layers, GPX/KML/GeoJSON import, watch area, GeoJSON export. */
(function () {
  'use strict';
  var M = window.odMega;
  if (!M) return;
  var WATCH_KEY = 'hugin_geowatch_v1', LAYER_KEY = 'hugin_geolayers_v1';
  var $ = M.$, esc = M.esc;
  var lastMatches = [];

  function layerStore() { var d = M.read(LAYER_KEY, { layers: [] }); return { layers: Array.isArray(d.layers) ? d.layers : [] }; }
  function allPoints() {
    var pts = M.caseMapPoints().slice();
    layerStore().layers.forEach(function (l) { (l.points || []).forEach(function (p, i) { pts.push({ id: 'layer:' + l.id + ':' + i, kind: 'layer', title: p.label || ((l.name || 'Layer') + ' point ' + (i + 1)), lat: Number(p.lat), lon: Number(p.lon), source: 'Layer · ' + (l.name || l.type || 'file'), value: l.name || '', caseId: '', caseTitle: '' }); }); });
    M.graphState().nodes.forEach(function (n) {
      var p = M.parseCoords([n.name, n.notes].join(' '));
      if (p) pts.push({ id: 'graph:' + n.id, kind: 'graph', title: n.name, lat: p.lat, lon: p.lon, source: 'Graph node · ' + (n.type || 'other'), value: n.notes || '' });
    });
    return pts;
  }
  function parsePolygon(text) {
    if (!text) return [];
    var raw = String(text).trim();
    if (!raw) return [];
    if (raw[0] === '{' || raw[0] === '[') {
      try {
        var j = JSON.parse(raw);
        var coords = (j.type === 'Polygon' && j.coordinates && j.coordinates[0]) || (Array.isArray(j) ? j : []);
        return coords.map(function (c) { if (Array.isArray(c)) return { lat: Number(c[1]), lon: Number(c[0]) }; if (c && c.lat != null) return { lat: Number(c.lat), lon: Number(c.lon != null ? c.lon : c.lng) }; return null; }).filter(function (p) { return p && isFinite(p.lat) && isFinite(p.lon); });
      } catch (e) {}
    }
    var out = [];
    raw.split(/[;\n]+/).forEach(function (part) {
      part = part.trim(); if (!part) return;
      var p = M.parseCoords(part); if (p) out.push(p);
    });
    return out;
  }
  function pointInPoly(pt, poly) {
    if (!poly || poly.length < 3) return false;
    var x = pt.lon, y = pt.lat, inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i].lon, yi = poly[i].lat, xj = poly[j].lon, yj = poly[j].lat;
      var intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }
  async function resolveCenter(text) {
    var p = M.parseCoords(text);
    if (p) return p;
    if (typeof window.odDocParserLocation === 'function') {
      try { var r = window.odDocParserLocation(String(text || '').trim()); if (r && isFinite(r.lat) && isFinite(r.lon)) return { lat: Number(r.lat), lon: Number(r.lon) }; } catch (e) {}
    }
    return null;
  }
  async function search(opts) {
    opts = opts || {};
    var centerText = opts.center != null ? opts.center : (($('od-ga-center') || {}).value || '');
    var radius = Number(opts.radius != null ? opts.radius : (($('od-ga-radius') || {}).value || 0));
    var polyText = opts.polygon != null ? opts.polygon : (($('od-ga-poly') || {}).value || '');
    var poly = parsePolygon(polyText);
    var center = null;
    if (!poly.length) {
      center = await resolveCenter(centerText);
      if (!center) { M.status('od-ga-status', 'Enter a valid center as lat,lon or a known city/airport, or a polygon.', true); return { matches: [], error: 'center' }; }
      if (!isFinite(radius) || radius <= 0) { M.status('od-ga-status', 'Enter a radius in km (or a polygon).', true); return { matches: [], error: 'radius' }; }
    }
    var pts = allPoints(), matches = [];
    pts.forEach(function (pt) {
      if (!isFinite(pt.lat) || !isFinite(pt.lon)) return;
      var dist = null, inside = false;
      if (poly.length >= 3) inside = pointInPoly(pt, poly);
      else { dist = M.haversineKm([center.lat, center.lon], [pt.lat, pt.lon]); inside = dist <= radius; }
      if (inside) { var m = Object.assign({}, pt); if (dist != null) m.distanceKm = Number(dist.toFixed(2)); matches.push(m); }
    });
    if (poly.length >= 3) matches.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    else matches.sort(function (a, b) { return (a.distanceKm || 0) - (b.distanceKm || 0); });
    lastMatches = matches;
    render(matches, { poly: poly, center: center, radius: radius });
    M.status('od-ga-status', matches.length + ' feature' + (matches.length === 1 ? '' : 's') + ' inside ' + (poly.length >= 3 ? 'polygon (' + poly.length + ' vertices)' : radius + ' km radius') + '.', !matches.length);
    return { matches: matches, center: center, radius: radius, polygon: poly };
  }
  function render(matches, area) {
    var box = $('od-ga-out'); if (!box) return;
    if (!matches) { box.innerHTML = ''; return; }
    if (!matches.length) { box.innerHTML = '<div class="od-mega-note">No case findings, routes, graph nodes or layer points inside this area.</div>'; return; }
    box.innerHTML = '<div class="od-mega-stats"><div class="od-mega-stat"><b>' + matches.length + '</b><span>Features inside</span></div>' +
      (area && area.poly && area.poly.length >= 3 ? '<div class="od-mega-stat"><b>' + area.poly.length + '</b><span>Polygon vertices</span></div>' : '<div class="od-mega-stat"><b>' + esc((area && area.radius) || '') + '</b><span>Radius km</span></div>') +
      '<div class="od-mega-stat"><b>' + new Set(matches.map(function (m) { return m.caseId || m.kind; })).size + '</b><span>Sources</span></div></div>' +
      '<div class="od-mega-list">' + matches.slice(0, 100).map(function (m) {
        return '<div class="od-mega-row"><strong>' + esc(m.title) + '</strong> <span class="od-mega-chip">' + esc(m.kind) + '</span>' + (m.distanceKm != null ? ' <span class="meta">' + esc(m.distanceKm) + ' km</span>' : '') + '<div class="meta">' + esc((m.caseTitle ? m.caseTitle + ' · ' : '') + m.source || '') + ' · ' + esc(m.lat) + ', ' + esc(m.lon) + '</div></div>';
      }).join('') + '</div>';
  }
  function geojson(matches) {
    return { type: 'FeatureCollection', name: 'Hugin geo area results', features: (matches || []).map(function (m) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [m.lon, m.lat] }, properties: { title: m.title, kind: m.kind, source: m.source, caseId: m.caseId || '', caseTitle: m.caseTitle || '', distanceKm: m.distanceKm, value: m.value || '' } }; }) };
  }
  function exportGeo() {
    if (!lastMatches.length) { M.status('od-ga-status', 'Search an area with at least one hit first.', true); return false; }
    M.download('hugin-geo-area-' + new Date().toISOString().slice(0, 10) + '.geojson', JSON.stringify(geojson(lastMatches), null, 2), 'application/geo+json');
    M.status('od-ga-status', 'Exported ' + lastMatches.length + ' feature(s) as GeoJSON.', false);
    return true;
  }
  async function sendCase() {
    if (!lastMatches.length) { M.status('od-ga-status', 'Search an area with at least one hit first.', true); return null; }
    var items = lastMatches.slice(0, 50).map(function (m) { return { type: 'other', value: m.title, title: 'Geo area hit: ' + m.title, summary: 'Inside area · ' + (m.distanceKm != null ? m.distanceKm + ' km · ' : '') + 'coords ' + m.lat + ',' + m.lon + ' · ' + m.source + (m.caseTitle ? ' · ' + m.caseTitle : '') + '\nlat: ' + m.lat + ' lon: ' + m.lon }; });
    var res = await M.addIndicators(items, { source: 'Geo area search', tag: 'geofence', title: 'Geo area search', description: lastMatches.length + ' features matched the area.', caseSummary: 'Radius / polygon search across cases, graph and map layers.' });
    try { if (window.huginCaseNoteAdd) window.huginCaseNoteAdd('Geo area search: ' + lastMatches.length + ' feature(s) matched.'); } catch (e) {}
    try { if (window.huginEvidenceSave) await window.huginEvidenceSave({ title: 'Geo area result', tool: 'Geo area search', text: JSON.stringify(geojson(lastMatches), null, 2), kind: 'geofence', tags: ['geo', 'geofence'], caseId: res && res.caseId }); } catch (e) {}
    M.status('od-ga-status', 'Added ' + items.length + ' area hit(s) to case "' + ((res && res.caseTitle) || '') + '".', false);
    M.toast('Geo area hits saved to case', 'success');
    return res;
  }
  function saveWatch() {
    var poly = parsePolygon(($('od-ga-poly') || {}).value || '');
    var centerText = ($('od-ga-center') || {}).value || '', radius = Number(($('od-ga-radius') || {}).value || 0);
    return (async function () {
      var center = poly.length >= 3 ? null : await resolveCenter(centerText);
      if (poly.length < 3 && !center) { M.status('od-ga-status', 'Set a valid center or polygon before saving a watch area.', true); return null; }
      var w = { id: M.uid('watch'), polygon: poly, center: center, radius: radius, seen: [], createdAt: M.nowIso(), updatedAt: M.nowIso() };
      M.write(WATCH_KEY, w);
      M.status('od-ga-status', 'Watch area saved ' + (poly.length >= 3 ? '(' + poly.length + ' vertices)' : '(' + radius + ' km around ' + center.lat + ',' + center.lon + ')') + '.', false);
      return w;
    })();
  }
  async function checkWatch() {
    var w = M.read(WATCH_KEY, null);
    if (!w) { M.status('od-ga-status', 'Save a watch area first.', true); return null; }
    var res = await search({ center: w.center ? (w.center.lat + ',' + w.center.lon) : '', radius: w.radius, polygon: w.polygon && w.polygon.length ? w.polygon.map(function (p) { return p.lat + ',' + p.lon; }).join('\n') : '' });
    var seen = Array.isArray(w.seen) ? w.seen : [], fresh = [];
    (res.matches || []).forEach(function (m) { var key = m.kind + ':' + (m.caseId || '') + ':' + m.id + ':' + m.title; if (seen.indexOf(key) < 0) { fresh.push(Object.assign({ _key: key }, m)); seen.push(key); } });
    w.seen = seen.slice(-1000); w.updatedAt = M.nowIso(); M.write(WATCH_KEY, w);
    var box = $('od-ga-watch-out');
    if (box) box.innerHTML = fresh.length ? '<div class="od-mega-list">' + fresh.slice(0, 30).map(function (m) { return '<div class="od-mega-row flag"><strong>' + esc(m.title) + '</strong> <span class="meta">new in watch area · ' + esc(m.kind) + '</span><div>' + esc(m.source || '') + '</div></div>'; }).join('') + '</div>' : '<div class="od-mega-note">No new features since the last watch check.</div>';
    M.status('od-ga-status', 'Watch check: ' + fresh.length + ' new feature(s) · ' + (res.matches || []).length + ' total inside.', false);
    lastMatches = res.matches || [];
    render(lastMatches, { poly: w.polygon || [], center: w.center, radius: w.radius });
    return { newMatches: fresh, matches: res.matches || [] };
  }
  function addNewHitsToCase() {
    var w = M.read(WATCH_KEY, null); if (!w) return Promise.resolve(null);
    return (async function () {
      var box = $('od-ga-watch-out'); var titles = [];
      var res = await search({ center: w.center ? (w.center.lat + ',' + w.center.lon) : '', radius: w.radius, polygon: w.polygon && w.polygon.length ? w.polygon.map(function (p) { return p.lat + ',' + p.lon; }).join('\n') : '' });
      var seen = Array.isArray(w.seen) ? w.seen : [], fresh = [];
      (res.matches || []).forEach(function (m) { var key = m.kind + ':' + (m.caseId || '') + ':' + m.id + ':' + m.title; if (seen.indexOf(key) < 0) fresh.push(m); });
      if (!fresh.length) { M.status('od-ga-status', 'No new watch hits to add.', true); return null; }
      var items = fresh.map(function (m) { return { type: 'other', value: m.title, title: 'Geo watch hit: ' + m.title, summary: 'New watch-area hit\nlat: ' + m.lat + ' lon: ' + m.lon + '\n' + (m.source || '') }; });
      var r = await M.addIndicators(items, { source: 'Geo watch area', tag: 'geofence', title: 'Geo watch hits', description: fresh.length + ' new watch-area features.', caseSummary: 'Watch area produced new geographic hits.' });
      fresh.forEach(function (m) { var key = m.kind + ':' + (m.caseId || '') + ':' + m.id + ':' + m.title; if (seen.indexOf(key) < 0) seen.push(key); });
      w.seen = seen; w.updatedAt = M.nowIso(); M.write(WATCH_KEY, w);
      M.status('od-ga-status', 'Added ' + fresh.length + ' watch hit(s) to case.', false);
      M.toast('Geo watch hits saved to case', 'success');
      return r;
    })();
  }
  function parseLayer(text, name, type) {
    text = String(text || ''), name = name || ('Imported layer ' + new Date().toISOString().slice(0, 16).replace('T', ' '));
    var pts = [];
    var t = String(type || '').toLowerCase();
    if (!t) { t = /\<gpx/i.test(text) ? 'gpx' : (/\<kml/i.test(text) ? 'kml' : (text.trim()[0] === '{' || text.trim()[0] === '[' ? 'geojson' : 'text')); }
    if (t === 'gpx') {
      var r1 = /<(?:trkpt|wpt|rtept)[^>]*lat=["'](-?\d+(?:\.\d+)?)["'][^>]*lon=["'](-?\d+(?:\.\d+)?)["'][^>]*>/gi, m;
      while ((m = r1.exec(text))) { var la = Number(m[1]), lo = Number(m[2]); if (isFinite(la) && isFinite(lo)) pts.push({ lat: la, lon: lo, label: 'GPX point ' + (pts.length + 1) }); }
      var r2 = /<(?:trkpt|wpt|rtept)[^>]*lon=["'](-?\d+(?:\.\d+)?)["'][^>]*lat=["'](-?\d+(?:\.\d+)?)["'][^>]*>/gi;
      while ((m = r2.exec(text))) { var lo2 = Number(m[1]), la2 = Number(m[2]); if (isFinite(la2) && isFinite(lo2)) pts.push({ lat: la2, lon: lo2, label: 'GPX point ' + (pts.length + 1) }); }
    } else if (t === 'kml') {
      var names = []; var rn = /<name>([^<]*)<\/name>/gi, nm; while ((nm = rn.exec(text))) names.push(nm[1]);
      var rc = /<coordinates>([\s\S]*?)<\/coordinates>/gi, cm;
      while ((cm = rc.exec(text))) {
        String(cm[1]).trim().split(/\s+/).forEach(function (pair) {
          var a = pair.split(','); if (a.length < 2) return;
          var lo3 = Number(a[0]), la3 = Number(a[1]); if (isFinite(la3) && isFinite(lo3)) pts.push({ lat: la3, lon: lo3, label: names[pts.length] || ('KML point ' + (pts.length + 1)) });
        });
      }
    } else if (t === 'geojson' || text.trim()[0] === '{' || text.trim()[0] === '[') {
      try {
        var j = JSON.parse(text), feats = [];
        if (Array.isArray(j.features)) feats = j.features;
        else if (j.type === 'Feature') feats = [j];
        else if (j.type === 'FeatureCollection') feats = j.features || [];
        else if (Array.isArray(j)) { j.forEach(function (o) { if (o && o.lat != null && (o.lon != null || o.lng != null)) pts.push({ lat: Number(o.lat), lon: Number(o.lon != null ? o.lon : o.lng), label: String(o.label || o.name || 'Point') }); }); }
        feats.forEach(function (f, fi) {
          var g = f && f.geometry; if (!g) return;
          var label = String((f.properties && (f.properties.name || f.properties.title)) || ('Feature ' + (fi + 1)));
          function addCoord(c) { if (Array.isArray(c) && c.length >= 2) { var lo = Number(c[0]), la = Number(c[1]); if (isFinite(la) && isFinite(lo)) pts.push({ lat: la, lon: lo, label: label }); } }
          function walk(a) { if (!Array.isArray(a)) return; if (a.length >= 2 && typeof a[0] === 'number' && typeof a[1] === 'number') addCoord(a); else a.forEach(walk); }
          if (g.type === 'Point') addCoord(g.coordinates); else walk(g.coordinates);
        });
      } catch (e) {}
    } else {
      String(text).split(/[;\n]+/).forEach(function (part) { var p = M.parseCoords(part.trim()); if (p) pts.push({ lat: p.lat, lon: p.lon, label: 'Point ' + (pts.length + 1) }); });
    }
    return { id: M.uid('layer'), name: String(name).slice(0, 100), type: t, count: pts.length, points: pts.slice(0, 2000), createdAt: M.nowIso() };
  }
  function importLayer(text, name, type) {
    if (text == null) text = (($('od-ga-layer-input') || {}).value || '');
    if (!String(text || '').trim()) { M.status('od-ga-status', 'Paste GPX/KML/GeoJSON or choose a layer file first.', true); return null; }
    var l = parseLayer(text, name, type);
    if (!l.points.length) { M.status('od-ga-status', 'No coordinates found in the layer.', true); return null; }
    var d = layerStore(); d.layers = [l].concat(d.layers).slice(0, 12); M.write(LAYER_KEY, d);
    renderLayers();
    M.status('od-ga-status', 'Layer "' + l.name + '" imported · ' + l.count + ' point(s) (' + l.type.toUpperCase() + ').', false);
    return l;
  }
  function renderLayers() {
    var box = $('od-ga-layers'); if (!box) return;
    var layers = layerStore().layers;
    if (!layers.length) { box.innerHTML = '<div class="od-mega-note">No map layers imported yet. GPX, KML and GeoJSON are supported.</div>'; return; }
    box.innerHTML = '<div class="od-mega-list">' + layers.map(function (l) { return '<div class="od-mega-row"><strong>' + esc(l.name) + '</strong> <span class="od-mega-chip">' + esc(String(l.type).toUpperCase()) + '</span> <span class="meta">' + esc(l.count) + ' point(s)</span> <div class="meta">' + esc((l.points || []).slice(0, 3).map(function (p) { return p.lat + ',' + p.lon; }).join(' · ')) + '…</div></div>'; }).join('') + '</div>';
  }
  function clearLayers() { M.write(LAYER_KEY, { layers: [] }); renderLayers(); M.status('od-ga-status', 'Map layers cleared.', false); }
  function showFirst() {
    if (!lastMatches.length) { M.status('od-ga-status', 'Search an area first.', true); return false; }
    var m = lastMatches[0];
    if (typeof window.gtOpenPoint === 'function') { try { window.gtOpenPoint(m.lat, m.lon, m.title, 9); M.status('od-ga-status', 'Opened ' + m.title + ' on the map.', false); return true; } catch (e) {} }
    M.status('od-ga-status', 'First hit: ' + m.title + ' at ' + m.lat + ', ' + m.lon + '.', false);
    return false;
  }
  function init() {
    var card = M.addCard('geo-tab', {
      id: 'od-ga-card', title: 'Area search, layers & watch area', badge: 'GEOFENCE',
      sub: 'Search a radius or polygon across case findings, routes, graph nodes and imported GPX/KML/GeoJSON layers. Save a watch area for new hits.',
      html: '<div class="od-mega-grid3"><div class="od-mega-field"><label for="od-ga-center">Center (lat,lon or city)</label><input id="od-ga-center" type="text" placeholder="13.7563, 100.5018 or Bangkok" /></div><div class="od-mega-field"><label for="od-ga-radius">Radius (km)</label><input id="od-ga-radius" type="number" min="0.1" step="0.1" value="25" /></div><div class="od-mega-field"><label for="od-ga-poly">Polygon (optional: lat,lon per line)</label><input id="od-ga-poly" type="text" placeholder="13.7,100.4; 13.8,100.6; 13.6,100.6" /></div></div>' +
        '<div class="od-mega-btns"><button type="button" class="od-mega-btn primary" id="od-ga-search">Search area</button><button type="button" class="od-mega-btn" id="od-ga-watch-save">Save watch area</button><button type="button" class="od-mega-btn" id="od-ga-watch-check">Check watch</button><button type="button" class="od-mega-btn" id="od-ga-watch-case">Add new hits to case</button><button type="button" class="od-mega-btn" id="od-ga-export">Export GeoJSON</button><button type="button" class="od-mega-btn" id="od-ga-case">Send hits to case</button><button type="button" class="od-mega-btn" id="od-ga-show">Show first on map</button></div>' +
        '<div class="od-mega-status" id="od-ga-status" role="status" aria-live="polite">Ready.</div>' +
        '<div id="od-ga-out" class="od-mega-list"></div><div id="od-ga-watch-out"></div>' +
        '<div class="od-mega-field"><label for="od-ga-layer-input">Map layer file (GPX, KML or GeoJSON) or paste coordinates</label><textarea id="od-ga-layer-input" rows="3" placeholder="&lt;gpx&gt;… or GeoJSON FeatureCollection or lat,lon lines"></textarea></div>' +
        '<div class="od-mega-btns"><label class="od-mega-btn" for="od-ga-layer-file">Open layer file…</label><input id="od-ga-layer-file" type="file" class="od-file-native" accept=".gpx,.kml,.geojson,.json,.txt" style="max-width:210px" /><button type="button" class="od-mega-btn" id="od-ga-layer-import">Import layer</button><button type="button" class="od-mega-btn" id="od-ga-layers-clear">Clear layers</button></div>' +
        '<div id="od-ga-layers" class="od-mega-list"></div>'
    });
    if (!card) return;
    $('od-ga-search').addEventListener('click', function () { search(); });
    $('od-ga-watch-save').addEventListener('click', saveWatch);
    $('od-ga-watch-check').addEventListener('click', checkWatch);
    $('od-ga-watch-case').addEventListener('click', addNewHitsToCase);
    $('od-ga-export').addEventListener('click', exportGeo);
    $('od-ga-case').addEventListener('click', sendCase);
    $('od-ga-show').addEventListener('click', showFirst);
    $('od-ga-layer-import').addEventListener('click', function () { importLayer(); });
    $('od-ga-layers-clear').addEventListener('click', clearLayers);
    var lf = $('od-ga-layer-file'); if (lf) lf.addEventListener('change', function () { var f = lf.files && lf.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { var ta = $('od-ga-layer-input'); if (ta) ta.value = String(rd.result || ''); importLayer(rd.result, f.name, ''); }; rd.readAsText(f); });
    renderLayers();
  }
  window.odGeoAreaSearch = search;
  window.odGeoAreaExport = exportGeo;
  window.odGeoAreaSendCase = sendCase;
  window.odGeoWatchSave = saveWatch;
  window.odGeoWatchCheck = checkWatch;
  window.odGeoLayerImport = importLayer;
  window.odGeoLayerParse = parseLayer;
  window.odGeoLayerList = function () { return layerStore().layers; };
  window.odGeoAreaState = function () { return { matches: lastMatches, watch: M.read(WATCH_KEY, null), layers: layerStore().layers }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else setTimeout(init, 0);
})();
