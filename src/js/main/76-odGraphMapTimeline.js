/* v9.722: Graph geospatial layout (plot geocoded nodes on a map) + timeline playback (year/date cutoff). */
(function () {
  'use strict';
  var GK = 'hugin_entity_graph_v1';
  var mapInst = null, mapLayers = [], events = [], playIdx = 0, playTimer = null, playing = false, rangeEvents = [];
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function readGraph() { try { var d = JSON.parse(localStorage.getItem(GK) || '{}') || {}; return { nodes: Array.isArray(d.nodes) ? d.nodes.filter(function (n) { return n && n.id && n.name; }) : [], edges: Array.isArray(d.edges) ? d.edges.filter(function (e) { return e && e.from && e.to; }) : [] }; } catch (e) { return { nodes: [], edges: [] }; } }
  function getLeaflet() { try { if (typeof L !== 'undefined' && L) return L; } catch (e) {} return window.L || null; }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function parseCoordsText(s) {
    if (!s) return null; s = String(s);
    var m = s.match(/lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)[^\n]{0,24}?(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)/i);
    if (!m) m = s.match(/(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)[^\n]{0,24}?lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)/i);
    var lat, lon;
    if (m) { if (/^(?:lon|lng|longitude)/i.test(m[0])) { lon = Number(m[1]); lat = Number(m[2]); } else { lat = Number(m[1]); lon = Number(m[2]); } }
    else { var p = s.match(/(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/); if (!p) return null; lat = Number(p[1]); lon = Number(p[2]); }
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon };
  }
  function nodeCoords(n) {
    if (!n) return null;
    var la = n.latitude != null ? n.latitude : (n.lat != null ? n.lat : null), lo = n.longitude != null ? n.longitude : (n.lng != null ? n.lng : (n.lon != null ? n.lon : null));
    if (la != null && lo != null) { var a = Number(la), b = Number(lo); if (isFinite(a) && isFinite(b) && a >= -90 && a <= 90 && b >= -180 && b <= 180) return { lat: a, lon: b }; }
    var cands = [n.coords, n.latlon, n.latlng, n.coordinates, n.notes, n.location, n.address];
    for (var i = 0; i < cands.length; i++) { if (cands[i] == null) continue; if (typeof cands[i] === 'object' && cands[i].lat != null && (cands[i].lon != null || cands[i].lng != null)) { var x = Number(cands[i].lat), y = Number(cands[i].lon != null ? cands[i].lon : cands[i].lng); if (isFinite(x) && isFinite(y) && x >= -90 && x <= 90 && y >= -180 && y <= 180) return { lat: x, lon: y }; } else { var r = parseCoordsText(cands[i]); if (r) return r; } }
    return null;
  }
  function geoPoints(g) { return g.nodes.map(function (n) { var c = nodeCoords(n); return c ? { id: n.id, name: String(n.name), type: String(n.type || 'other'), lat: c.lat, lon: c.lon } : null; }).filter(Boolean); }
  function geoFeatures(g) {
    var pts = geoPoints(g), byId = {}; pts.forEach(function (p) { byId[p.id] = p; });
    var features = pts.map(function (p) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { id: p.id, name: p.name, type: p.type } }; });
    g.edges.forEach(function (e) {
      var a = byId[e.from], b = byId[e.to]; if (!a || !b) return;
      features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] }, properties: { from: a.id, to: b.id, relation: e.label || '', provenance: e.provenance || null } });
    });
    return { type: 'FeatureCollection', name: 'hugin-graph-geo', features: features };
  }
  function clearMapLayers() { mapLayers.forEach(function (l) { try { if (l && typeof l.remove === 'function') l.remove(); else if (mapInst && mapInst.removeLayer) mapInst.removeLayer(l); } catch (e) {} }); mapLayers = []; }
  async function ensureGraphMap() {
    var el = $('od-gra-map'); if (!el) return null;
    var LF = getLeaflet(); if (!LF) return null;
    if (!mapInst) {
      try {
        if (typeof window.loadLeaflet === 'function') await window.loadLeaflet(); LF = getLeaflet() || LF;
      } catch (e) {}
      if (!LF || typeof LF.map !== 'function') return null;
      try { if (el._leaflet_id) { try { delete el._leaflet_id; } catch (e2) {} } } catch (e) {}
      mapInst = LF.map(el).setView([20, 0], 2);
      if (typeof LF.tileLayer === 'function') { try { LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(mapInst); } catch (e3) {} }
    } else { try { mapInst.invalidateSize(); } catch (e4) {} }
    return mapInst;
  }
  async function plotGraphMap() {
    var g = readGraph(), pts = geoPoints(g), edges = g.edges || [];
    setStatus('od-gra-map-status', 'Plotting ' + pts.length + ' geocoded node' + (pts.length === 1 ? '' : 's') + ' on the map…');
    var map = await ensureGraphMap(), LF = getLeaflet();
    clearMapLayers();
    if (!map || !LF) { setStatus('od-gra-map-status', 'The map could not be loaded.', true); return { points: pts, features: 0 }; }
    var byId = {}; pts.forEach(function (p) { byId[p.id] = p; });
    var relCount = 0;
    edges.forEach(function (e) {
      var a = byId[e.from], b = byId[e.to]; if (!a || !b) return;
      try {
        if (typeof LF.polyline === 'function') { var line = LF.polyline([[a.lat, a.lon], [b.lat, b.lon]], { color: '#22d3ee', weight: 2, opacity: 0.65, dashArray: '5 5' }); if (line && line.addTo) line.addTo(map); mapLayers.push(line); relCount++; }
      } catch (e2) {}
    });
    var edgeCounts = {};
    edges.forEach(function (e) { edgeCounts[e.from] = (edgeCounts[e.from] || 0) + 1; edgeCounts[e.to] = (edgeCounts[e.to] || 0) + 1; });
    pts.forEach(function (p) {
      try {
        if (typeof LF.circleMarker === 'function') {
          var colors = { person: '#a78bfa', domain: '#22d3ee', ip: '#4ade80', email: '#fbbf24', org: '#f472b6', phone: '#fb7185', wallet: '#f59e0b', iban: '#2dd4bf', passport: '#c084fc', address: '#a3e635', vehicle: '#38bdf8', device: '#e879f9', agency: '#f97316', travel: '#34d399', other: '#94a3b8' };
          var m = LF.circleMarker([p.lat, p.lon], { radius: 7, color: colors[p.type] || '#94a3b8', fillColor: colors[p.type] || '#94a3b8', fillOpacity: 0.85, weight: 2 });
          if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + esc(p.name) + '</strong><br>' + esc(p.type) + ' · ' + esc(String((edges.filter(function (e) { return e.from === p.id || e.to === p.id; })[0] || {}).label || '')) + '<br>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5));
          if (m && m.addTo) m.addTo(map); mapLayers.push(m);
        }
      } catch (e3) {}
    });
    if (typeof map.fitBounds === 'function' && pts.length) { try { map.fitBounds(pts.map(function (p) { return [p.lat, p.lon]; }), { padding: [24, 24], maxZoom: 13 }); } catch (e4) {} }
    var fc = geoFeatures(g);
    window._odGraphGeoLast = { points: pts, edges: relCount, geo: fc, at: new Date().toISOString() };
    renderGraphMap();
    setStatus('od-gra-map-status', 'Plotted ' + pts.length + ' geocoded node' + (pts.length === 1 ? '' : 's') + ' and ' + relCount + ' relation line' + (relCount === 1 ? '' : 's') + (pts.length ? '.' : ' — add coordinates (lat, lon) to node notes or fields.'), !pts.length);
    return window._odGraphGeoLast;
  }
  function renderGraphMap() {
    var box = $('od-gra-map-out'); if (!box) return;
    var last = window._odGraphGeoLast;
    if (!last) { box.innerHTML = '<div class="od-small-muted">No map plotted yet. Nodes with coordinates in latitude/longitude, lat/lon fields or in notes (e.g. "55.6761, 12.5683") appear on the map; relations between them are drawn as lines.</div>'; return; }
    box.innerHTML = '<div class="od-small-muted" style="margin-bottom:4px;">' + last.points.length + ' nodes · ' + last.edges + ' relation lines · ' + last.geo.features.length + ' GeoJSON features</div>' + (last.points.length ? '<div class="od-gra-map-points">' + last.points.map(function (p) { return '<span class="od-gra-map-chip">' + esc(p.name) + ' <small>' + p.lat.toFixed(3) + ', ' + p.lon.toFixed(3) + '</small></span>'; }).join('') + '</div>' : '');
  }
  function clearGraphMap() { clearMapLayers(); window._odGraphGeoLast = null; renderGraphMap(); setStatus('od-gra-map-status', 'Graph map cleared.'); return true; }
  function exportGraphMap() { var fc = geoFeatures(readGraph()); window._odGraphGeoExport = fc; try { var blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'hugin-graph-geo.geojson'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000); } catch (e) {} setStatus('od-gra-map-status', 'Exported ' + fc.features.length + ' GeoJSON feature' + (fc.features.length === 1 ? '' : 's') + '.'); return fc; }

  /* ===== Timeline playback ===== */
  function buildEvents(g) {
    var list = [];
    g.nodes.forEach(function (n) { var t = Date.parse(n.createdAt || n.addedAt || ''); if (isFinite(t)) list.push({ t: t, kind: 'node', label: 'Entity added: ' + n.name, id: n.id }); });
    g.edges.forEach(function (e) { var t = Date.parse((e.provenance && e.provenance.observedAt) || e.createdAt || ''); if (isFinite(t)) list.push({ t: t, kind: 'edge', label: 'Relation: ' + (e.label || 'related') }); });
    var by = {}, out = [];
    list.forEach(function (x) { var k = x.t + '|' + x.kind + '|' + x.label; if (by[k]) return; by[k] = 1; out.push(x); });
    out.sort(function (a, b) { return a.t - b.t || a.label.localeCompare(b.label); });
    return out;
  }
  function computeRange() {
    var g = readGraph(); events = buildEvents(g);
    var f = ($('od-gra-tl-from') || {}).value || '', t = ($('od-gra-tl-to') || {}).value || '';
    var from = f ? Date.parse(f + 'T00:00:00') : -Infinity, to = t ? Date.parse(t + 'T23:59:59') : Infinity;
    rangeEvents = events.filter(function (e) { return e.t >= from && e.t <= to; });
    if (playIdx >= rangeEvents.length) playIdx = Math.max(0, rangeEvents.length - 1);
    return rangeEvents;
  }
  function fmtDate(t) { try { return new Date(t).toISOString().slice(0, 10); } catch (e) { return ''; } }
  function applyCutoff() {
    if (!rangeEvents.length) { window.__odGraphCutoff = undefined; try { if (typeof window.huginERRender === 'function') window.huginERRender(); } catch (e) {} return 0; }
    var cur = rangeEvents[playIdx];
    window.__odGraphCutoff = cur.t;
    try { if (typeof window.huginERRender === 'function') window.huginERRender(); } catch (e2) {}
    return cur.t;
  }
  function renderTimelineStatus() {
    var st = $('od-gra-tl-status'), sl = $('od-gra-tl-slider'), badge = $('od-gra-tl-count'), list = $('od-gra-tl-list');
    if (badge) badge.textContent = String(rangeEvents.length);
    if (sl) { sl.max = String(Math.max(0, rangeEvents.length - 1)); sl.value = String(Math.max(0, Math.min(playIdx, Math.max(0, rangeEvents.length - 1)))); sl.disabled = !rangeEvents.length; }
    if (list) list.innerHTML = rangeEvents.length ? rangeEvents.map(function (e, i) { return '<button type="button" class="od-gra-tl-item' + (i === playIdx ? ' is-active' : '') + '" data-gra-tl-idx="' + i + '"><span>' + esc(fmtDate(e.t)) + '</span>' + esc(e.label) + '</button>'; }).join('') : '<div class="od-small-muted">No dated graph events in this range.</div>';
    if (!st) return;
    var g = readGraph();
    if (!events.length) { st.textContent = 'No dated nodes or relations yet. Add entities/relations with createdAt dates.'; return; }
    if (!rangeEvents.length) { st.textContent = 'No graph events in the selected date range (' + events.length + ' total).'; return; }
    var cur = rangeEvents[Math.min(playIdx, rangeEvents.length - 1)];
    var shownNodes = cur ? g.nodes.filter(function (n) { var t = Date.parse(n.createdAt || n.addedAt || ''); return isFinite(t) && t <= cur.t; }).length : g.nodes.length;
    st.textContent = (playing ? 'Playing' : 'Timeline') + ': ' + (playIdx + 1) + '/' + rangeEvents.length + ' · ' + fmtDate(cur.t) + ' · ' + cur.label + ' · ' + shownNodes + ' entities visible';
  }
  function stepTimeline(step) {
    computeRange(); if (!rangeEvents.length) { renderTimelineStatus(); return 0; }
    if (window.__odGraphCutoff === undefined && playIdx === 0) playIdx = 0;
    else playIdx = (playIdx + (step || 1)) % rangeEvents.length;
    applyCutoff(); renderTimelineStatus();
    return playIdx;
  }
  function stopPlay() { playing = false; if (playTimer) { clearInterval(playTimer); playTimer = null; } var b = $('od-gra-tl-play'); if (b) b.textContent = 'Play'; }
  async function startPlay() {
    computeRange(); if (!rangeEvents.length) { renderTimelineStatus(); return false; }
    stopPlay(); playIdx = 0; applyCutoff(); renderTimelineStatus(); playing = true;
    var b = $('od-gra-tl-play'); if (b) b.textContent = 'Pause';
    var speed = Number((($('od-gra-tl-speed') || {}).value) || 700) || 700;
    playTimer = setInterval(function () {
      if (playIdx >= rangeEvents.length - 1) { playIdx = rangeEvents.length - 1; applyCutoff(); renderTimelineStatus(); stopPlay(); return; }
      playIdx++; applyCutoff(); renderTimelineStatus();
    }, Math.max(150, speed));
    return true;
  }
  function resetTimeline() { stopPlay(); playIdx = 0; window.__odGraphCutoff = undefined; try { if (typeof window.huginERRender === 'function') window.huginERRender(); } catch (e) {} computeRange(); renderTimelineStatus(); return true; }
  function setTimelineIdx(i) { computeRange(); if (!rangeEvents.length) return 0; playIdx = Math.max(0, Math.min(rangeEvents.length - 1, Number(i) || 0)); applyCutoff(); renderTimelineStatus(); return playIdx; }

  window.odGraphGeoPoints = function () { return geoPoints(readGraph()); };
  window.odGraphGeoPlot = plotGraphMap;
  window.odGraphGeoClear = clearGraphMap;
  window.odGraphGeoExport = exportGraphMap;
  window.odGraphGeoFeatures = function () { return geoFeatures(readGraph()); };
  window.odGraphTimelineState = function () { return { events: events.slice(), range: rangeEvents.slice(), index: playIdx, playing: playing, cutoff: window.__odGraphCutoff || null }; };
  window.odGraphTimelineRefresh = function () { computeRange(); renderTimelineStatus(); return rangeEvents.slice(); };
  window.odGraphTimelineStep = function () { stopPlay(); return stepTimeline(1); };
  window.odGraphTimelineSet = setTimelineIdx;
  window.odGraphTimelinePlay = startPlay;
  window.odGraphTimelineStop = function () { stopPlay(); renderTimelineStatus(); return true; };
  window.odGraphTimelineReset = resetTimeline;

  function wire() {
    var plot = $('od-gra-map-plot'); if (plot) plot.addEventListener('click', function () { plotGraphMap(); });
    var clr = $('od-gra-map-clear'); if (clr) clr.addEventListener('click', clearGraphMap);
    var exp = $('od-gra-map-export'); if (exp) exp.addEventListener('click', exportGraphMap);
    var apply = $('od-gra-tl-apply'); if (apply) apply.addEventListener('click', function () { computeRange(); playIdx = 0; resetTimeline(); });
    var play = $('od-gra-tl-play'); if (play) play.addEventListener('click', function () { if (playing) { stopPlay(); renderTimelineStatus(); } else startPlay(); });
    var step = $('od-gra-tl-step'); if (step) step.addEventListener('click', function () { if (!rangeEvents.length) computeRange(); if (!rangeEvents.length) { renderTimelineStatus(); return; } stepTimeline(1); });
    var reset = $('od-gra-tl-reset'); if (reset) reset.addEventListener('click', resetTimeline);
    var sl = $('od-gra-tl-slider'); if (sl) sl.addEventListener('input', function () { setTimelineIdx(sl.value); });
    var list = $('od-gra-tl-list'); if (list) list.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-gra-tl-idx]') : null; if (b) setTimelineIdx(b.getAttribute('data-gra-tl-idx')); });
    var card = $('od-gra-extra-card'); if (card) card.addEventListener('toggle', function () { if (card.open) { computeRange(); renderTimelineStatus(); renderGraphMap(); } });
    renderGraphMap(); computeRange(); renderTimelineStatus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
