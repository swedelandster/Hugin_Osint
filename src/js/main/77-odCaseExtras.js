/* v9.722: Case extras - case map (geocoded findings + relations), review workflow (assignment/rejection/history) and structured case templates. */
(function () {
  'use strict';
  var CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1';
  var caseMapInst = null, caseMapLayers = [], cmPoints = [], cmRelations = [], cmCaseId = '', cmCaseTitle = '';
  var cmPlayTimer = null, cmPlayPlaying = false, cmPlayIdx = 0, cmPlayOrder = [], cmPlayLayers = [];
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nowIso() { return new Date().toISOString(); }
  function fmt(iso) { try { return iso ? new Date(iso).toLocaleString() : ''; } catch (e) { return String(iso || ''); } }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  function cases() { var d = read(CK, { cases: [] }); return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : []; }
  function saveCases(list) { write(CK, { version: 2, cases: list, updatedAt: nowIso() }); }
  function activeId() { try { var l = read(LK, {}); if (l && l.caseId) return String(l.caseId); var a = localStorage.getItem('od-case-active'); if (a) return String(a); } catch (e) {} return ''; }
  function activeCase() { var id = activeId(), list = cases(); return list.filter(function (c) { return c.id === id; })[0] || list[0] || null; }
  function caseTitle(c) { return String((c && (c.title || c.id)) || 'Case'); }
  function getLeaflet() { try { if (typeof L !== 'undefined' && L) return L; } catch (e) {} return window.L || null; }

  /* ================= 1. Case map ================= */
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
  function findingCoords(f) {
    if (!f) return null;
    var la = f.latitude != null ? f.latitude : (f.lat != null ? f.lat : null), lo = f.longitude != null ? f.longitude : (f.lng != null ? f.lng : (f.lon != null ? f.lon : null));
    if (la != null && lo != null) { var a = Number(la), b = Number(lo); if (isFinite(a) && isFinite(b) && a >= -90 && a <= 90 && b >= -180 && b <= 180) return { lat: a, lon: b }; }
    var cands = [f.coords, f.latlon, f.latlng, f.coordinates, f.gps, f.location, f.description, f.value, f.title, f.source];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] == null) continue;
      if (typeof cands[i] === 'object') { if (cands[i].lat != null && (cands[i].lon != null || cands[i].lng != null)) { var x = Number(cands[i].lat), y = Number(cands[i].lon != null ? cands[i].lon : cands[i].lng); if (isFinite(x) && isFinite(y) && x >= -90 && x <= 90 && y >= -180 && y <= 180) return { lat: x, lon: y }; } continue; }
      var r = parseCoordsText(cands[i]); if (r) return r;
    }
    return null;
  }
  function findingTimeMs(f) {
    if (!f) return 0;
    var cands = [f.observedAt, f.occurredAt, f.at, f.date, f.timestamp, f.time, f.createdAt, f.addedAt, f.updatedAt];
    for (var i = 0; i < cands.length; i++) {
      var v = cands[i]; if (v == null || v === '') continue;
      var n = typeof v === 'number' ? v : Date.parse(String(v));
      if (isFinite(n) && n > 0) { if (typeof v === 'number' && v < 1e12) n = v * 1000; return n; }
    }
    return 0;
  }
  function collectCaseMap(c) {
    var pts = [], byRef = {};
    (Array.isArray(c && c.findings) ? c.findings : []).forEach(function (f, i) {
      if (!f) return; var g = findingCoords(f); if (!g) return;
      var ts = findingTimeMs(f);
      var p = { id: f.id || ('f' + i), index: i, title: String(f.title || f.value || ('Finding ' + (i + 1))).slice(0, 140), lat: g.lat, lon: g.lon, source: String(f.source || f.url || ''), confidence: String(f.confidence || ''), status: String(f.status || ''), value: String(f.value || ''), ts: ts, at: ts ? new Date(ts).toISOString() : '' };
      pts.push(p);
      [p.id, p.title, p.value].forEach(function (k) { if (k) byRef[k.toLowerCase()] = p; });
    });
    var rels = [], seen = {};
    (Array.isArray(c && c.findings) ? c.findings : []).forEach(function (f) {
      if (!f || !Array.isArray(f.relations)) return;
      var srcId = f.id || ''; var a = byRef[String(srcId).toLowerCase()] || (f.title ? byRef[String(f.title).toLowerCase()] : null);
      if (!a) return;
      f.relations.forEach(function (r) {
        if (!r) return;
        var target = String(typeof r === 'string' ? r : (r.target || r.to || r.value || r.name || r.title || '')).toLowerCase().trim();
        if (!target) return;
        var b = byRef[target] || null;
        if (!b) { var keys = Object.keys(byRef); for (var i = 0; i < keys.length; i++) { if (keys[i] && (target.indexOf(keys[i]) >= 0 || keys[i].indexOf(target) >= 0)) { b = byRef[keys[i]]; break; } } }
        if (!b || b.id === a.id) return;
        var label = String((typeof r === 'object' && (r.type || r.relType || r.label || r.relation)) || 'related');
        var key = [a.id, b.id].sort().join('|') + '|' + label; if (seen[key]) return; seen[key] = 1;
        rels.push({ from: a.id, to: b.id, fromTitle: a.title, toTitle: b.title, label: label, a: a, b: b });
      });
    });
    // v9.730: case route legs (document parser / corridor builder) are plotted and played with the case map
    (Array.isArray(c && c.route) ? c.route : []).forEach(function (leg, li) {
      if (!leg) return;
      var ts = leg.at ? Date.parse(String(leg.at)) : 0; if (!isFinite(ts)) ts = 0;
      var at = ts ? new Date(ts).toISOString() : '';
      var mode = String(leg.mode || 'route');
      var ref = String(leg.ref || '');
      function mk(side, name, lat, lon) {
        if (lat == null || lon == null || lat === '' || lon === '') return null;
        var la = Number(lat), lo = Number(lon);
        if (!isFinite(la) || !isFinite(lo) || la < -90 || la > 90 || lo < -180 || lo > 180) return null;
        return { id: 'route_' + (leg.id || li) + '_' + side, index: pts.length, title: String(name || (side === 'a' ? 'Route start' : 'Route end')).slice(0, 140), lat: la, lon: lo, source: 'Case route · ' + mode + (ref ? ' · ' + ref : ''), confidence: '', status: '', value: String(leg.from || '') + ' → ' + String(leg.to || ''), ts: ts, at: at, route: true };
      }
      var a = mk('a', leg.from, leg.fromLat, leg.fromLon), b = mk('b', leg.to, leg.toLat, leg.toLon);
      if (a) { pts.push(a); byRef[a.id.toLowerCase()] = a; }
      if (b) { pts.push(b); byRef[b.id.toLowerCase()] = b; }
      if (a && b) rels.push({ from: a.id, to: b.id, fromTitle: a.title, toTitle: b.title, label: mode, a: a, b: b });
    });
    return { points: pts, relations: rels };
  }
  function refreshCaseMapSelect() {
    var sel = $('od-cm-case'); if (!sel) return;
    var list = cases(), cur = sel.value || activeId(), act = activeId();
    if (!list.length) { sel.innerHTML = '<option value="">No cases yet</option>'; return; }
    sel.innerHTML = list.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(caseTitle(c)) + (c.id === act ? ' (active)' : '') + '</option>'; }).join('');
    if (list.some(function (c) { return c.id === cur; })) sel.value = cur;
    else sel.value = list.some(function (c) { return c.id === act; }) ? act : list[0].id;
  }
  function clearCaseMapLayers() { caseMapLayers.forEach(function (l) { try { if (l && typeof l.remove === 'function') l.remove(); else if (caseMapInst && caseMapInst.removeLayer) caseMapInst.removeLayer(l); } catch (e) {} }); caseMapLayers = []; }
  async function ensureCaseMap() {
    var el = $('od-cm-map'); if (!el) return null;
    var LF = getLeaflet(); if (!LF) return null;
    if (!caseMapInst) {
      try { if (typeof window.loadLeaflet === 'function') { await window.loadLeaflet(); LF = getLeaflet() || LF; } } catch (e) {}
      if (!LF || typeof LF.map !== 'function') return null;
      try { if (el._leaflet_id) { try { delete el._leaflet_id; } catch (e2) {} } } catch (e) {}
      caseMapInst = LF.map(el).setView([20, 0], 2);
      if (typeof LF.tileLayer === 'function') { try { LF.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(caseMapInst); } catch (e3) {} }
    } else { try { caseMapInst.invalidateSize(); } catch (e4) {} }
    return caseMapInst;
  }
  async function showCaseMap(caseIdArg) {
    resetPlaybackState(false);
    var list = cases();
    if (!list.length) { setStatus('od-cm-status', 'No cases yet. Create a case with geocoded findings first.', true); return { points: 0, relations: 0 }; }
    var sel = $('od-cm-case'), id = caseIdArg || (sel && sel.value) || activeId() || list[0].id;
    var c = list.filter(function (x) { return x.id === id; })[0] || list[0];
    var col = collectCaseMap(c), map = await ensureCaseMap(), LF = getLeaflet();
    clearCaseMapLayers();
    cmCaseId = c.id; cmCaseTitle = caseTitle(c); cmPoints = col.points; cmRelations = col.relations;
    if (!map || !LF) { setStatus('od-cm-status', 'The map could not be loaded.', true); return { points: col.points.length, relations: col.relations.length, rendered: false }; }
    col.relations.forEach(function (r) {
      try { if (typeof LF.polyline === 'function') { var line = LF.polyline([[r.a.lat, r.a.lon], [r.b.lat, r.b.lon]], { color: '#f472b6', weight: 2, dashArray: '5 4', opacity: 0.8 }); if (line && line.bindPopup) line.bindPopup(esc(r.fromTitle) + ' —' + esc(r.label) + '→ ' + esc(r.toTitle)); if (line && line.addTo) line.addTo(map); caseMapLayers.push(line); } } catch (e) {}
    });
    col.points.forEach(function (p) {
      try {
        if (typeof LF.circleMarker !== 'function') return;
        var m = LF.circleMarker([p.lat, p.lon], { radius: 7, color: '#be185d', fillColor: '#f472b6', fillOpacity: 0.9, weight: 2 });
        if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + esc(p.title) + '</strong><br>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (p.confidence ? '<br>Confidence: ' + esc(p.confidence) : '') + (p.status ? ' · ' + esc(p.status) : '') + (p.source ? '<br>Source: ' + esc(p.source) : ''));
        if (m && m.addTo) m.addTo(map); caseMapLayers.push(m);
      } catch (e2) {}
    });
    if (col.points.length && typeof map.fitBounds === 'function') { try { map.fitBounds(col.points.map(function (p) { return [p.lat, p.lon]; }), { padding: [26, 26], maxZoom: 14 }); } catch (e3) {} }
    var total = (Array.isArray(c.findings) ? c.findings : []).length;
    window._odCaseMapLast = { caseId: c.id, caseTitle: caseTitle(c), points: col.points, relations: col.relations, layers: caseMapLayers.length, scanned: total, at: nowIso() };
    cmPlayOrder = computePlayOrder(col.points);
    cmPlayIdx = 0;
    renderCaseMap();
    renderCaseTimeline();
    updatePlayButton();
    setStatus('od-cm-status', col.points.length ? ('Case map: ' + col.points.length + ' geocoded finding' + (col.points.length === 1 ? '' : 's') + ' and ' + col.relations.length + ' relation line' + (col.relations.length === 1 ? '' : 's') + ' from ' + caseTitle(c) + ' (' + total + ' findings scanned).') : ('No geocoded findings in ' + caseTitle(c) + ' (' + total + ' findings scanned). Add lat, lon coordinates to findings.'), !col.points.length);
    return window._odCaseMapLast;
  }
  function renderCaseMap() {
    var box = $('od-cm-out'); if (!box) return;
    var last = window._odCaseMapLast;
    if (!last) { box.innerHTML = '<div class="od-small-muted">Show a case to plot its geocoded findings and draw lines between findings connected by relations.</div>'; return; }
    box.innerHTML = (last.points.length ? '<div class="od-cm-list">' + last.points.map(function (p) { return '<div class="od-cm-row"><strong>' + esc(p.title) + '</strong><span>' + p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + '</span>' + (p.confidence ? '<small>' + esc(p.confidence) + '</small>' : '') + '</div>'; }).join('') + '</div>' : '') +
      (last.relations.length ? '<div class="od-cm-rels"><b>Relations on map (' + last.relations.length + ')</b>' + last.relations.map(function (r) { return '<div>' + esc(r.fromTitle) + ' —' + esc(r.label) + '→ ' + esc(r.toTitle) + '</div>'; }).join('') + '</div>' : '');
  }
  function hideCaseMap() { resetPlaybackState(false); clearCaseMapLayers(); clearPlayLayers(); cmPlayIdx = 0; cmPlayPlaying = false; updatePlayButton(); renderCaseTimeline(); setStatus('od-cm-status', 'Case map hidden.'); return true; }

  /* ================= 1b. Play case geo-timeline ================= */
  function computePlayOrder(points) {
    return (points || []).map(function (p, i) { return i; }).sort(function (a, b) {
      var ta = points[a].ts || 0, tb = points[b].ts || 0;
      if (ta && tb && ta !== tb) return ta - tb;
      if (ta && !tb) return -1;
      if (!ta && tb) return 1;
      return a - b;
    });
  }
  function playTimeLabel(p) {
    if (!p || !p.at) return 'undated';
    return String(p.at).replace('T', ' ').replace(/\.\d+Z?$/, '').replace(/Z$/, '');
  }
  function setPlayStatus(msg, bad) { var el = $('od-cm-play-status'); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function clearPlayLayers() {
    cmPlayLayers.forEach(function (l) { try { if (l && typeof l.remove === 'function') l.remove(); else if (caseMapInst && caseMapInst.removeLayer) caseMapInst.removeLayer(l); } catch (e) {} });
    cmPlayLayers = [];
  }
  function stopPlayTimer() { if (cmPlayTimer) { try { clearInterval(cmPlayTimer); } catch (e) {} cmPlayTimer = null; } }
  function resetPlaybackState(clearLayers) {
    stopPlayTimer(); cmPlayPlaying = false; cmPlayIdx = 0;
    if (clearLayers) clearPlayLayers();
  }
  function updatePlayButton() {
    var btn = $('od-cm-play'); if (btn) btn.textContent = cmPlayPlaying ? '⏸ Playing…' : '▶ Play case';
  }
  function renderCaseTimeline() {
    var box = $('od-cm-timeline'); if (!box) return;
    var last = window._odCaseMapLast;
    if (!last || !cmPoints.length) { box.innerHTML = ''; return; }
    if (!cmPlayOrder.length) cmPlayOrder = computePlayOrder(cmPoints);
    var revealed = {};
    cmPlayOrder.slice(0, cmPlayIdx).forEach(function (pi) { revealed[pi] = true; });
    box.innerHTML = cmPlayOrder.map(function (pi, pos) {
      var p = cmPoints[pi];
      var active = pos === cmPlayIdx - 1;
      return '<button type="button" class="od-cm-ev' + (active ? ' is-active' : '') + (pos < cmPlayIdx - 1 ? ' is-done' : '') + '" data-cm-ev="' + esc(String(pi)) + '" title="Jump to ' + esc(p.title) + '"><b>' + (pos + 1) + '</b><span>' + esc(p.title) + '</span><time>' + esc(p.at ? p.at.slice(0, 16).replace('T', ' ') : 'undated') + '</time></button>';
    }).join('');
  }
  function drawPlayUpTo(count) {
    clearPlayLayers();
    var map = caseMapInst, LF = getLeaflet();
    if (!map || !LF) return;
    var showIdx = cmPlayOrder.slice(0, Math.max(0, Math.min(count, cmPlayOrder.length)));
    var pts = showIdx.map(function (pi) { return cmPoints[pi]; });
    if (pts.length >= 2 && typeof LF.polyline === 'function') {
      try {
        var line = LF.polyline(pts.map(function (p) { return [p.lat, p.lon]; }), { color: '#0891b2', weight: 3, opacity: 0.85 });
        if (line && line.addTo) line.addTo(map); cmPlayLayers.push(line);
      } catch (e) {}
    }
    if (typeof LF.circleMarker === 'function') {
      pts.forEach(function (p) {
        try {
          var m = LF.circleMarker([p.lat, p.lon], { radius: 6, color: '#0e7490', fillColor: '#22d3ee', fillOpacity: 0.95, weight: 2 });
          if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + esc(p.title) + '</strong><br>' + esc(playTimeLabel(p)) + '<br>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5));
          if (m && m.addTo) m.addTo(map); cmPlayLayers.push(m);
        } catch (e2) {}
      });
    }
  }
  function showPlaybackStatus(prefix) {
    if (!cmPlayOrder.length) { setPlayStatus('No geocoded findings to play.', true); return; }
    var pi = cmPlayOrder[Math.max(0, Math.min(cmPlayIdx - 1, cmPlayOrder.length - 1))];
    var p = cmPoints[pi];
    var msg = (prefix || 'Playback') + ': ' + cmPlayIdx + '/' + cmPlayOrder.length + ' · ' + playTimeLabel(p) + ' · ' + p.title;
    setPlayStatus(msg);
  }
  function playTick() {
    if (cmPlayIdx >= cmPlayOrder.length) {
      cmPlayPlaying = false; stopPlayTimer(); updatePlayButton();
      if (cmPlayOrder.length) setPlayStatus('Playback complete: ' + cmPlayOrder.length + '/' + cmPlayOrder.length + ' events · ' + cmCaseTitle + '.');
      return false;
    }
    cmPlayIdx++;
    drawPlayUpTo(cmPlayIdx);
    renderCaseTimeline();
    showPlaybackStatus('Playing');
    if (cmPlayIdx >= cmPlayOrder.length) {
      cmPlayPlaying = false; stopPlayTimer(); updatePlayButton();
      if (cmPlayOrder.length) setPlayStatus('Playback complete: ' + cmPlayOrder.length + '/' + cmPlayOrder.length + ' events · ' + cmCaseTitle + '.');
      return false;
    }
    return true;
  }
  async function playCase() {
    if (!cmPoints.length || !window._odCaseMapLast) {
      var res = await showCaseMap();
      if (!cmPlayOrder.length) { setPlayStatus('No geocoded findings to play.', true); return false; }
    }
    stopPlayTimer();
    if (cmPlayIdx >= cmPlayOrder.length) { cmPlayIdx = 0; drawPlayUpTo(0); renderCaseTimeline(); }
    var speed = Number(($('od-cm-speed') || {}).value) || 1;
    if (!(speed > 0)) speed = 1;
    cmPlayPlaying = true; updatePlayButton();
    playTick();
    if (cmPlayPlaying) {
      var delay = Math.max(120, Math.round(900 / speed));
      cmPlayTimer = setInterval(function () { if (!cmPlayPlaying) { stopPlayTimer(); return; } playTick(); }, delay);
    }
    return true;
  }
  function pauseCase() {
    stopPlayTimer(); cmPlayPlaying = false; updatePlayButton();
    if (cmPlayOrder.length) { setPlayStatus('Paused at ' + cmPlayIdx + '/' + cmPlayOrder.length + ' · ' + playTimeLabel(cmPoints[cmPlayOrder[Math.max(0, cmPlayIdx - 1)]])); }
    return true;
  }
  function stepCase() {
    stopPlayTimer(); cmPlayPlaying = false; updatePlayButton();
    if (!cmPlayOrder.length) { setPlayStatus('No geocoded findings to play.', true); return false; }
    if (cmPlayIdx >= cmPlayOrder.length) { cmPlayIdx = 0; drawPlayUpTo(0); renderCaseTimeline(); }
    playTick();
    return true;
  }
  function resetCasePlayback() {
    stopPlayTimer(); cmPlayPlaying = false; cmPlayIdx = 0; clearPlayLayers(); updatePlayButton(); renderCaseTimeline();
    setPlayStatus(cmPlayOrder.length ? ('Playback reset · ' + cmPlayOrder.length + ' event' + (cmPlayOrder.length === 1 ? '' : 's') + ' ready.') : 'No geocoded findings to play.');
    return true;
  }
  function jumpCaseEvent(pi) {
    var pos = cmPlayOrder.indexOf(Number(pi)); if (pos < 0) return false;
    stopPlayTimer(); cmPlayPlaying = false; updatePlayButton();
    cmPlayIdx = pos + 1; drawPlayUpTo(cmPlayIdx); renderCaseTimeline(); showPlaybackStatus('Playback');
    return true;
  }
  function playState() {
    var cur = cmPlayIdx > 0 ? cmPoints[cmPlayOrder[Math.max(0, Math.min(cmPlayIdx - 1, cmPlayOrder.length - 1))]] : null;
    return { playing: cmPlayPlaying, index: cmPlayIdx, total: cmPlayOrder.length, speed: Number(($('od-cm-speed') || {}).value) || 1, caseId: cmCaseId, caseTitle: cmCaseTitle, current: cur ? { title: cur.title, at: cur.at, lat: cur.lat, lon: cur.lon } : null, order: cmPlayOrder.map(function (pi) { return { title: cmPoints[pi].title, at: cmPoints[pi].at, lat: cmPoints[pi].lat, lon: cmPoints[pi].lon, ts: cmPoints[pi].ts }; }) };
  }
  function caseMapGeoJSON() {
    var features = cmPoints.map(function (p) { return { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { title: p.title, confidence: p.confidence, status: p.status, source: p.source, caseId: cmCaseId, caseTitle: cmCaseTitle } }; });
    cmRelations.forEach(function (r) { features.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[r.a.lon, r.a.lat], [r.b.lon, r.b.lat]] }, properties: { from: r.from, to: r.to, label: r.label, caseId: cmCaseId } }); });
    return { type: 'FeatureCollection', name: 'hugin-case-map-' + (cmCaseId || 'case'), features: features };
  }
  function exportCaseMap() { var fc = caseMapGeoJSON(); window._odCaseMapGeoExport = fc; try { var blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' }), url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'hugin-case-map-' + (cmCaseId || 'case') + '.geojson'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000); } catch (e) {} setStatus('od-cm-status', 'Exported ' + fc.features.length + ' case map feature' + (fc.features.length === 1 ? '' : 's') + ' as GeoJSON.'); return fc; }

  /* ================= 2. Review workflow ================= */
  function targetCaseForReview(caseIdArg) {
    var list = cases(); if (!list.length) return null;
    var id = caseIdArg || activeId(); return list.filter(function (c) { return c.id === id; })[0] || list[0];
  }
  function persistCaseUpdate(c) {
    var list = cases().map(function (x) { return x.id === c.id ? c : x; });
    c.updatedAt = nowIso(); saveCases(list);
    try { if (typeof window.huginCaseReload === 'function') window.huginCaseReload(); } catch (e) {}
  }
  function reviewAssign(findingId, reviewer, caseIdArg) {
    reviewer = String(reviewer || '').trim(); if (!reviewer) { setStatus('od-cr-status', 'Enter a reviewer name first.', true); return null; }
    var c = targetCaseForReview(caseIdArg); if (!c) { setStatus('od-cr-status', 'No case found.', true); return null; }
    var f = (c.findings || []).filter(function (x) { return x && x.id === findingId; })[0]; if (!f) { setStatus('od-cr-status', 'Finding not found.', true); return null; }
    var at = nowIso(), rv = (f.review && typeof f.review === 'object') ? f.review : { history: [] };
    rv.history = Array.isArray(rv.history) ? rv.history : [];
    rv.assignedTo = reviewer; rv.assignedAt = at; rv.reviewer = reviewer;
    rv.history.push({ at: at, reviewer: reviewer, action: 'assigned', status: String(f.status || 'unverified') });
    f.review = rv;
    persistCaseUpdate(c); renderReview();
    setStatus('od-cr-status', 'Assigned "' + (f.title || f.value || findingId) + '" to ' + reviewer + ' for review.');
    toast('Finding assigned for review', 'success');
    return rv;
  }
  function reviewRequest(findingId, by, caseIdArg) {
    var c = targetCaseForReview(caseIdArg); if (!c) { setStatus('od-cr-status', 'No case found.', true); return null; }
    var f = (c.findings || []).filter(function (x) { return x && x.id === findingId; })[0]; if (!f) { setStatus('od-cr-status', 'Finding not found.', true); return null; }
    var at = nowIso(), rv = (f.review && typeof f.review === 'object') ? f.review : { history: [] };
    rv.history = Array.isArray(rv.history) ? rv.history : [];
    if (rv.requested) {
      rv.requested = false; rv.requestedAt = '';
      rv.history.push({ at: at, reviewer: String(by || ''), action: 'request-cancelled', status: String(f.status || 'unverified') });
      f.review = rv; persistCaseUpdate(c); renderReview();
      setStatus('od-cr-status', 'Review request cancelled for "' + (f.title || f.value || findingId) + '".');
      return rv;
    }
    var who = String(by || rv.assignedTo || '').trim();
    rv.requested = true; rv.requestedAt = at; rv.requestedBy = who || 'Anyone';
    if (who) { rv.assignedTo = who; rv.reviewer = who; }
    rv.history.push({ at: at, reviewer: rv.requestedBy, action: 'review-requested', status: String(f.status || 'unverified') });
    f.review = rv;
    persistCaseUpdate(c); renderReview();
    setStatus('od-cr-status', 'Review requested for "' + (f.title || f.value || findingId) + '"' + (who ? ' - assigned to ' + who : '') + '. A reviewer can confirm or reject it below.');
    toast('Review requested', 'success');
    try { if (window.huginDesktop && window.huginDesktop.notify) window.huginDesktop.notify('Review requested', String(f.title || f.value || findingId)); } catch (e) {}
    return rv;
  }
  function reviewSave(findingId, status, reason, note, reviewer, caseIdArg) {
    var c = targetCaseForReview(caseIdArg); if (!c) { setStatus('od-cr-status', 'No case found.', true); return null; }
    var f = (c.findings || []).filter(function (x) { return x && x.id === findingId; })[0]; if (!f) { setStatus('od-cr-status', 'Finding not found.', true); return null; }
    var st = ['unverified', 'verified', 'rejected'].indexOf(String(status)) >= 0 ? String(status) : String(f.status || 'unverified');
    var rvName = String(reviewer || (f.review && f.review.reviewer) || '').trim();
    if (!rvName) { setStatus('od-cr-status', 'Enter a reviewer name first.', true); return null; }
    reason = String(reason || '').trim(); note = String(note || '').trim();
    if (st === 'rejected' && !reason) { setStatus('od-cr-status', 'A rejection reason is required when rejecting a finding.', true); return null; }
    var at = nowIso(), from = String(f.status || 'unverified');
    var rv = (f.review && typeof f.review === 'object') ? f.review : { history: [] };
    rv.history = Array.isArray(rv.history) ? rv.history : [];
    rv.reviewer = rvName; rv.status = st; rv.rejectionReason = st === 'rejected' ? reason : ''; rv.note = note; rv.reviewedAt = at;
    rv.requested = false; rv.requestedAt = '';
    rv.history.push({ at: at, reviewer: rvName, action: 'reviewed', from: from, to: st, status: st, rejectionReason: st === 'rejected' ? reason : '', note: note });
    f.review = rv; f.status = st; f.reviewedBy = rvName; f.reviewedAt = at;
    if (st === 'rejected') { f.rejectionReason = reason; } else { delete f.rejectionReason; }
    persistCaseUpdate(c); renderReview();
    setStatus('od-cr-status', 'Reviewed "' + (f.title || f.value || findingId) + '": ' + from + ' → ' + st + (st === 'rejected' ? ' · reason: ' + reason : '') + ' by ' + rvName + '.');
    toast('Review saved: ' + st, 'success');
    return rv;
  }
  function reviewList() {
    var c = activeCase(); if (!c) return [];
    return (Array.isArray(c.findings) ? c.findings : []).filter(Boolean).map(function (f) { var rv = f.review || {}; return { id: f.id, title: f.title || f.value || f.id, status: f.status || 'unverified', requested: !!rv.requested, requestedAt: rv.requestedAt || '', requestedBy: rv.requestedBy || '', value: f.value || '', description: f.description || '', url: f.url || '', source: f.source || '', type: f.type || '', confidence: f.confidence || '', tags: Array.isArray(f.tags) ? f.tags.slice() : [], createdAt: f.createdAt || f.updatedAt || '', updatedAt: f.updatedAt || '', evidence: Array.isArray(f.evidence) ? f.evidence.slice() : [], reviewer: rv.reviewer || rv.assignedTo || f.reviewedBy || '', assignedTo: rv.assignedTo || '', assignedAt: rv.assignedAt || '', reviewedAt: rv.reviewedAt || '', rejectionReason: rv.rejectionReason || '', history: Array.isArray(rv.history) ? rv.history.slice() : [] }; });
  }
  function renderReview() {
    var box = $('od-cr-list'); if (!box) return;
    var c = activeCase();
    var badge = $('od-cr-count'); if (badge) badge.textContent = c ? String((c.findings || []).length) : '0';
    if (!c) { box.innerHTML = '<div class="od-small-muted">No active case. Create or select a case with findings first.</div>'; return; }
    var rows = reviewList();
    if (!rows.length) { box.innerHTML = '<div class="od-small-muted">No findings in "' + esc(caseTitle(c)) + '" yet. Add findings to assign and review them here.</div>'; return; }
    box.innerHTML = rows.map(function (r) {
      var hist = r.history.slice(-3).reverse().map(function (h) { return '<div class="od-cr-hist-row"><span>' + esc(fmt(h.at)) + '</span><b>' + esc(h.reviewer || '') + '</b> ' + esc(h.action === 'assigned' ? 'assigned for review' : ('reviewed ' + (h.from || '') + ' → ' + (h.to || h.status || ''))) + (h.rejectionReason ? ' · ' + esc(h.rejectionReason) : '') + (h.note ? ' · ' + esc(h.note) : '') + '</div>'; }).join('');
      return '<div class="od-cr-item" data-cr-id="' + esc(r.id) + '"><div class="od-cr-head"><strong>' + esc(r.title) + '</strong>' + (r.requested ? '<span class="od-cr-req">Review requested' + (r.requestedBy ? ' by ' + esc(r.requestedBy) : '') + '</span>' : '') + '<span class="od-cr-status od-cr-status-' + esc(r.status) + '">' + esc(r.status) + '</span>' + (r.reviewer ? '<small>Reviewer: ' + esc(r.reviewer) + '</small>' : '') + '</div>' +
        '<div class="od-cr-data">' +
          (r.value ? '<div><b>Value</b> <code>' + esc(r.value) + '</code></div>' : '') +
          (r.description ? '<div><b>Description</b> ' + esc(r.description) + '</div>' : '') +
          (r.url ? '<div><b>Source URL</b> <a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.url.slice(0, 90)) + '</a></div>' : '') +
          '<div><b>Source</b> ' + esc(r.source || '-') + ' - <b>Type</b> ' + esc(r.type || '-') + ' - <b>Confidence</b> ' + esc(r.confidence || '-') + '</div>' +
          (r.tags.length ? '<div><b>Tags</b> ' + r.tags.map(function (t) { return '<span class="od-cr-tag">' + esc(t) + '</span>'; }).join(' ') + '</div>' : '') +
          '<div><b>Created</b> ' + esc(fmt(r.createdAt)) + (r.updatedAt ? ' - <b>Updated</b> ' + esc(fmt(r.updatedAt)) : '') + '</div>' +
          (r.evidence.length ? '<div><b>Evidence</b> ' + r.evidence.map(function (e) { return '<code>' + esc(String(e.sha256 || e.id || '').slice(0, 16)) + '</code> ' + esc(e.title || e.kind || ''); }).join(' - ') + '</div>' : '') +
        '</div>' +
        '<div class="od-cr-fields"><label>Status<select data-cr-field="status"><option value="unverified"' + (r.status === 'unverified' ? ' selected' : '') + '>Unverified</option><option value="verified"' + (r.status === 'verified' ? ' selected' : '') + '>Verified</option><option value="rejected"' + (r.status === 'rejected' ? ' selected' : '') + '>Rejected</option></select></label><label>Rejection reason<input type="text" data-cr-field="reason" placeholder="Required when rejecting" value="' + esc(r.rejectionReason) + '"/></label><label>Review note<input type="text" data-cr-field="note" placeholder="Optional reviewer note"/></label></div>' +
        '<div class="od-cr-actions"><button type="button" class="btn ' + (r.requested ? 'btn-success' : 'btn-secondary') + ' btn-sm" data-cr-request="' + esc(r.id) + '">' + (r.requested ? 'Cancel review' : 'To review') + '</button><button type="button" class="btn btn-secondary btn-sm" data-cr-assign="' + esc(r.id) + '">Assign for review</button><button type="button" class="btn btn-primary btn-sm" data-cr-save="' + esc(r.id) + '">Save review</button></div>' +
        (hist ? '<div class="od-cr-history"><b>Reviewer history (' + r.history.length + ')</b>' + hist + '</div>' : '') + '</div>';
    }).join('');
  }
  function reviewerName() { return String((($('od-cr-reviewer') || {}).value) || '').trim(); }

  function fillReviewerList() {
    var dl = $('od-cr-reviewer-list');
    if (!dl) return [];
    var names = [];
    try { names = (window.odCollabTeam ? window.odCollabTeam() : []).map(function (m) { return m && m.name; }).filter(Boolean); } catch (e) {}
    dl.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join('');
    return names;
  }
  window.odCaseReviewFillList = fillReviewerList;

  window.odCaseReviewExport = function () {
    var c = activeCase(), rows = reviewList();
    if (!c || !rows.length) { setStatus('od-cr-status', 'No findings to export in the active case.', true); return ''; }
    var head = ['Finding ID', 'Title', 'Status', 'Review requested', 'Requested by', 'Requested at', 'Reviewer', 'Reviewed at', 'Rejection reason', 'Value', 'URL', 'Source', 'Confidence', 'Tags', 'Created'];
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var csv = [head.map(q).join(',')].concat(rows.map(function (r) {
      return [r.id, r.title, r.status, r.requested ? 'yes' : 'no', r.requestedBy, r.requestedAt, r.reviewer, r.reviewedAt, r.rejectionReason, r.value, r.url, r.source, r.confidence, r.tags.join(' '), r.createdAt].map(q).join(',');
    })).join('\n');
    try {
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'hugin-review-' + String(c.id || 'case') + '.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 800);
      setStatus('od-cr-status', 'Exported ' + rows.length + ' finding(s) to CSV.');
    } catch (e) { setStatus('od-cr-status', 'Export failed: ' + e.message, true); }
    return csv;
  };

  /* ================= 3. Structured case templates ================= */
  var STRUCT = {
    person: { label: 'Person', title: 'Person case', fields: [['fullName', 'Full name', 'text'], ['aliases', 'Aliases / name variants', 'text'], ['nationality', 'Nationality', 'text'], ['dob', 'Date of birth', 'text'], ['identifiers', 'Identifiers (passport, national ID, accounts)', 'textarea'], ['addresses', 'Addresses', 'textarea'], ['associates', 'Known associates', 'textarea'], ['notes', 'Scope and open questions', 'textarea']] },
    company: { label: 'Company', title: 'Company case', fields: [['legalName', 'Legal name', 'text'], ['registration', 'Registration number', 'text'], ['jurisdiction', 'Jurisdiction / country', 'text'], ['incorporated', 'Incorporated date', 'text'], ['owners', 'Owners / beneficial owners', 'textarea'], ['officers', 'Directors / officers', 'textarea'], ['addresses', 'Registered and operating addresses', 'textarea'], ['notes', 'Scope and open questions', 'textarea']] },
    incident: { label: 'Incident', title: 'Incident case', fields: [['incidentType', 'Incident type', 'text'], ['occurredAt', 'Date and time', 'text'], ['location', 'Location / coordinates', 'text'], ['affected', 'Affected systems / people', 'text'], ['summary', 'What happened', 'textarea'], ['indicators', 'Indicators (domains, IPs, hashes)', 'textarea'], ['actions', 'Actions taken / next steps', 'textarea']] }
  };
  function structTemplate(type) { return STRUCT[String(type || '').toLowerCase()] || null; }
  function renderStructuredForm(type, existingFields) {
    type = String(type || 'person').toLowerCase(); var tpl = structTemplate(type) || STRUCT.person;
    var box = $('od-cf-form'); if (!box) return;
    box.innerHTML = '<div class="od-cf-grid">' + tpl.fields.map(function (f) {
      var val = existingFields && existingFields[f[0]] != null ? String(existingFields[f[0]]) : '';
      return '<label class="od-cf-field' + (f[2] === 'textarea' ? ' is-wide' : '') + '"><span>' + esc(f[1]) + '</span>' + (f[2] === 'textarea' ? '<textarea rows="2" data-cf-field="' + esc(f[0]) + '" placeholder="' + esc(f[1]) + '">' + esc(val) + '</textarea>' : '<input type="text" data-cf-field="' + esc(f[0]) + '" placeholder="' + esc(f[1]) + '" value="' + esc(val) + '"/>') + '</label>';
    }).join('') + '</div>';
  }
  function loadStructured(typeArg) {
    var sel = $('od-cf-type'), type = String(typeArg || (sel ? sel.value : 'person')).toLowerCase();
    if (sel) sel.value = type;
    var c = activeCase(), existing = {};
    if (c && c.structured && c.structured.type === type && c.structured.fields) existing = c.structured.fields;
    renderStructuredForm(type, existing);
    var tpl = structTemplate(type) || STRUCT.person;
    var summary = $('od-cf-summary');
    if (summary) summary.innerHTML = c ? ('Structured template <b>' + esc(tpl.label) + '</b> on case <b>' + esc(caseTitle(c)) + '</b>' + (c.structured && c.structured.type === type ? ' · loaded saved fields' : ' · not saved yet')) : 'No active case. Save creates a case if needed.';
    setStatus('od-cf-status', 'Loaded ' + tpl.label + ' template with ' + tpl.fields.length + ' fixed fields.');
    return { type: type, fields: existing };
  }
  function readStructuredForm() {
    var fields = {}; document.querySelectorAll('#od-cf-form [data-cf-field]').forEach(function (el) { fields[el.getAttribute('data-cf-field')] = String(el.value || '').trim(); }); return fields;
  }
  function saveStructured(fieldsArg, typeArg) {
    var sel = $('od-cf-type'), type = String(typeArg || (sel ? sel.value : 'person')).toLowerCase();
    var tpl = structTemplate(type) || STRUCT.person;
    var fields = fieldsArg || readStructuredForm();
    var list = cases(), ac = activeCase(), c = null;
    if (ac) { var idx = list.findIndex(function (x) { return x.id === ac.id; }); if (idx >= 0) c = list[idx]; }
    if (!c) {
      c = { id: 'case_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), title: tpl.title, status: 'open', priority: 'normal', summary: '', owner: '', folder: '', tags: ['structured', type], createdAt: nowIso(), updatedAt: nowIso(), notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [] };
      list.unshift(c);
    }
    c.structured = { type: type, fields: fields, updatedAt: nowIso() };
    c.updatedAt = nowIso();
    if (!Array.isArray(c.tags)) c.tags = []; if (c.tags.indexOf(type) < 0) c.tags.push(type);
    saveCases(list);
    try { if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id); } catch (e) {} try { localStorage.setItem('od-case-active', c.id); } catch (e2) {}
    try { if (typeof window.huginCaseReload === 'function') window.huginCaseReload(); } catch (e3) {}
    refreshCaseMapSelect(); renderReview(); loadStructured(type);
    var filled = Object.keys(fields).filter(function (k) { return fields[k]; }).length;
    setStatus('od-cf-status', 'Saved ' + tpl.label + ' structured fields to "' + caseTitle(c) + '" (' + filled + ' of ' + tpl.fields.length + ' filled).');
    toast('Structured case fields saved', 'success');
    return c.structured;
  }
  function newStructuredCase(typeArg, titleArg) {
    var sel = $('od-cf-type'), type = String(typeArg || (sel ? sel.value : 'person')).toLowerCase();
    var tpl = structTemplate(type) || STRUCT.person, list = cases(), now = nowIso();
    var c = { id: 'case_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6), title: String(titleArg || ('New ' + type + ' case')).slice(0, 160), status: 'open', priority: 'normal', summary: '', owner: '', folder: '', tags: ['structured', type], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [], structured: { type: type, fields: {}, updatedAt: now, template: tpl.label } };
    list.unshift(c); saveCases(list);
    try { localStorage.setItem('od-case-active', c.id); var lk = read(LK, {}); lk.caseId = c.id; write(LK, lk); } catch (e) {}
    try { if (typeof window.huginCaseSetActive === 'function') window.huginCaseSetActive(c.id); } catch (e2) {}
    try { if (typeof window.huginCaseReload === 'function') window.huginCaseReload(); } catch (e3) {}
    refreshCaseMapSelect(); renderReview(); loadStructured(type);
    setStatus('od-cf-status', 'Created new ' + tpl.label + ' case "' + c.title + '" with ' + tpl.fields.length + ' structured fields.');
    toast('New structured case created', 'success');
    return c;
  }
  function structuredState() { var c = activeCase(); return { caseId: c ? c.id : '', title: c ? caseTitle(c) : '', structured: c && c.structured ? c.structured : null, templates: Object.keys(STRUCT) }; }

  window.odCaseMapShow = showCaseMap;
  window.odCaseMapHide = hideCaseMap;
  window.odCaseMapExport = exportCaseMap;
  window.odCaseMapGeoJSON = caseMapGeoJSON;
  window.odCaseMapState = function () { return window._odCaseMapLast || null; };
  window.odCaseMapPlay = playCase;
  window.odCaseMapPause = pauseCase;
  window.odCaseMapStep = stepCase;
  window.odCaseMapReset = resetCasePlayback;
  window.odCaseMapPlayState = playState;
  window.odCaseReviewList = reviewList;
  window.odCaseReviewAssign = reviewAssign;
  window.odCaseReviewSave = reviewSave;
  window.odCaseStructuredTemplates = function () { return Object.keys(STRUCT); };
  window.odCaseStructuredLoad = loadStructured;
  window.odCaseStructuredSave = saveStructured;
  window.odCaseStructuredNew = newStructuredCase;
  window.odCaseStructuredState = structuredState;

  function wire() {
    var cmShow = $('od-cm-show'); if (cmShow) cmShow.addEventListener('click', function () { showCaseMap(); });
    var cmHide = $('od-cm-hide'); if (cmHide) cmHide.addEventListener('click', hideCaseMap);
    var cmExp = $('od-cm-export'); if (cmExp) cmExp.addEventListener('click', exportCaseMap);
    var cmSel = $('od-cm-case'); if (cmSel) cmSel.addEventListener('change', function () { showCaseMap(cmSel.value); });
    var cmPlay = $('od-cm-play'); if (cmPlay) cmPlay.addEventListener('click', function () { playCase(); });
    var cmPause = $('od-cm-pause'); if (cmPause) cmPause.addEventListener('click', pauseCase);
    var cmStep = $('od-cm-step'); if (cmStep) cmStep.addEventListener('click', stepCase);
    var cmReset = $('od-cm-reset'); if (cmReset) cmReset.addEventListener('click', resetCasePlayback);
    var cmSpeed = $('od-cm-speed'); if (cmSpeed) cmSpeed.addEventListener('change', function () { if (cmPlayPlaying) { stopPlayTimer(); var sp = Number(cmSpeed.value) || 1; cmPlayTimer = setInterval(function () { if (!cmPlayPlaying) { stopPlayTimer(); return; } playTick(); }, Math.max(120, Math.round(900 / sp))); } });
    var cmTl = $('od-cm-timeline'); if (cmTl) cmTl.addEventListener('click', function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-cm-ev]') : null; if (b) jumpCaseEvent(b.getAttribute('data-cm-ev')); });
    var cmCard = $('od-case-map-card'); if (cmCard) cmCard.addEventListener('toggle', function () { if (cmCard.open) refreshCaseMapSelect(); });
    var crList = $('od-cr-list'); if (crList) crList.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!b) return;
      var item = b.closest('[data-cr-id]'); if (!item) return; var id = item.getAttribute('data-cr-id');
      var rv = reviewerName();
      if (b.hasAttribute('data-cr-request')) { reviewRequest(id, rv); return; }
      if (b.hasAttribute('data-cr-assign')) { reviewAssign(id, rv); return; }
      if (b.hasAttribute('data-cr-save')) {
        var st = (item.querySelector('[data-cr-field="status"]') || {}).value || 'unverified';
        var reason = (item.querySelector('[data-cr-field="reason"]') || {}).value || '';
        var note = (item.querySelector('[data-cr-field="note"]') || {}).value || '';
        reviewSave(id, st, reason, note, rv);
      }
    });
    var cfLoad = $('od-cf-load'); if (cfLoad) cfLoad.addEventListener('click', function () { loadStructured(); });
    var cfType = $('od-cf-type'); if (cfType) cfType.addEventListener('change', function () { loadStructured(cfType.value); });
    var cfSave = $('od-cf-save'); if (cfSave) cfSave.addEventListener('click', function () { saveStructured(); });
    var cfNew = $('od-cf-new'); if (cfNew) cfNew.addEventListener('click', function () { newStructuredCase(); });
    var tab = $('case-tab');
    if (tab && typeof MutationObserver !== 'undefined') { try { new MutationObserver(function () { if (tab.classList.contains('active')) { refreshCaseMapSelect(); renderReview(); } }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e) {} }
    fillReviewerList(); refreshCaseMapSelect(); renderReview(); renderCaseMap(); loadStructured('person');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
