/* v9.721: Geo Location timeline playback and active-case geocoded findings layer. */
(function () {
  'use strict';
  var TK = 'hugin_geo_timeline_v1', CK = 'hugin_case_management_v1', LK = 'hugin_invest_link_v1';
  var playLayers = [], caseLayers = [], playTimer = null, playIdx = 0, range = [], playing = false;
  var casePoints = [], lastCaseId = null, lastCaseTitle = '';

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(iso) {
    try { var d = new Date(iso); if (isNaN(d.getTime())) return String(iso || ''); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); } catch (e) { return String(iso || ''); }
  }
  function setStatus(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function getMap() { try { if (typeof gtMap !== 'undefined' && gtMap) return gtMap; } catch (e) {} try { return window.gtMap || null; } catch (e2) { return null; } }
  function getLeaflet() { try { if (typeof L !== 'undefined' && L) return L; } catch (e) {} return window.L || null; }
  function uid() { return 'gp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }

  function readTimeline() {
    var a = read(TK, []);
    if (!Array.isArray(a)) return [];
    return a.filter(function (p) { return p && isFinite(Number(p.lat)) && isFinite(Number(p.lon)) && p.at; }).map(function (p) {
      return { id: String(p.id || uid()), lat: Number(p.lat), lon: Number(p.lon), label: String(p.label || 'Point'), at: String(p.at), source: String(p.source || '') };
    }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
  }
  function writeTimeline(a) { write(TK, a.slice(-300)); }

  function recordPoint(p) {
    if (!p) return null;
    var lat = Number(p.lat), lon = Number(p.lon);
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    var t = p.at != null && p.at !== '' ? Date.parse(p.at) : NaN;
    if (!isFinite(t)) t = Date.now();
    var item = { id: uid(), lat: lat, lon: lon, label: String(p.label || 'Point').slice(0, 160), at: new Date(t).toISOString(), source: String(p.source || 'Shared map').slice(0, 80) };
    var all = readTimeline();
    all.push(item);
    all.sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
    writeTimeline(all);
    refreshRange(false);
    return item;
  }

  /* Wrap shared map marker/clear functions so every plotted point enters the timeline. */
  function wrapMapFns() {
    if (typeof window.gtAddMarker === 'function' && !window.gtAddMarker.__odGeoWrapped) {
      var origAdd = window.gtAddMarker;
      var wrapped = function (data, label) {
        var res = origAdd.apply(this, arguments);
        try {
          if (data) {
            var lat = Number(data.latitude != null ? data.latitude : data.lat);
            var lon = Number(data.longitude != null ? data.longitude : data.lon);
            if (isFinite(lat) && isFinite(lon)) {
              var allowed = data.at || data.time || data.timestamp || data.date;
              var extra = (data.city || data.country) ? ' · ' + [data.city, data.country].filter(Boolean).join(', ') : '';
              recordPoint({ lat: lat, lon: lon, label: String(label || data.ip || 'Point') + extra, at: allowed, source: String(label || 'Shared map') });
            }
          }
        } catch (e) {}
        return res;
      };
      wrapped.__odGeoWrapped = true;
      window.gtAddMarker = wrapped;
    }
    if (typeof window.gtClearMap === 'function' && !window.gtClearMap.__odGeoWrapped) {
      var origClear = window.gtClearMap;
      var wrappedClear = function () {
        stopPlay();
        removePlayLayers();
        writeTimeline([]);
        refreshRange(true);
        return origClear.apply(this, arguments);
      };
      wrappedClear.__odGeoWrapped = true;
      window.gtClearMap = wrappedClear;
    }
  }

  function removeLayerSafe(layer) {
    if (!layer) return;
    try { if (typeof layer.remove === 'function') { layer.remove(); return; } } catch (e) {}
    try { var m = getMap(); if (m && typeof m.removeLayer === 'function') m.removeLayer(layer); } catch (e2) {}
  }
  function removePlayLayers() { playLayers.forEach(removeLayerSafe); playLayers = []; }
  function removeCaseLayers() { caseLayers.forEach(removeLayerSafe); caseLayers = []; }

  function rangeBounds() {
    var f = $('od-geo-tl-from'), t = $('od-geo-tl-to');
    var from = f && f.value ? Date.parse(f.value) : NaN, to = t && t.value ? Date.parse(t.value) : NaN;
    return { from: isFinite(from) ? from : -Infinity, to: isFinite(to) ? to : Infinity };
  }
  function computeRange() {
    var all = readTimeline(), b = rangeBounds();
    range = all.filter(function (p) { var t = Date.parse(p.at); return t >= b.from && t <= b.to; });
    if (playIdx >= range.length) playIdx = Math.max(0, range.length - 1);
    return range;
  }

  function renderList() {
    var box = $('od-geo-tl-list'); if (!box) return;
    if (!range.length) { box.innerHTML = '<div class="od-small-muted">No points in the selected range.</div>'; return; }
    box.innerHTML = range.map(function (p, i) {
      return '<button type="button" class="od-geo-tl-item' + (i === playIdx && playLayers.length ? ' is-active' : '') + '" data-geo-tl-idx="' + i + '"><span class="od-geo-tl-time">' + esc(fmt(p.at)) + '</span><span class="od-geo-tl-label">' + esc(p.label) + '</span><span class="od-geo-tl-coord">' + p.lat.toFixed(4) + ', ' + p.lon.toFixed(4) + '</span></button>';
    }).join('');
  }
  function updateCount() {
    var all = readTimeline(), badge = $('od-geo-tl-count');
    if (badge) badge.textContent = String(all.length);
  }
  function updateSlider() {
    var sl = $('od-geo-tl-slider'); if (!sl) return;
    sl.max = String(Math.max(0, range.length - 1));
    sl.value = String(Math.max(0, Math.min(playIdx, Math.max(0, range.length - 1))));
    sl.disabled = !range.length;
  }
  function updateStatus() {
    var all = readTimeline();
    updateCount(); updateSlider(); renderList();
    if (!all.length) { setStatus('od-geo-tl-status', 'No timeline points yet. Shared map points are recorded automatically with timestamps.'); return; }
    if (!range.length) { setStatus('od-geo-tl-status', 'No timeline points in the selected date range (' + all.length + ' stored).', true); return; }
    var p = range[Math.min(playIdx, range.length - 1)];
    var shown = playLayers.length ? (playIdx + 1) : 0;
    setStatus('od-geo-tl-status', (playing ? 'Playing' : 'Timeline') + ': ' + shown + '/' + range.length + ' shown' + (shown ? ' · current: ' + fmt(p.at) + ' · ' + p.label : ' · press Play or Step to start') + ' · ' + all.length + ' stored');
  }

  async function ensureMap() {
    try { if (typeof window.gtEnsureMap === 'function') return await window.gtEnsureMap(); } catch (e) {}
    return getMap();
  }

  function drawPlayback() {
    removePlayLayers();
    var map = getMap(), LF = getLeaflet();
    if (!map || !LF || !range.length) { updateStatus(); return; }
    var upTo = range.slice(0, playIdx + 1);
    try {
      if (upTo.length > 1 && typeof LF.polyline === 'function') {
        var line = LF.polyline(upTo.map(function (p) { return [p.lat, p.lon]; }), { color: '#f97316', weight: 2.5, opacity: 0.9, dashArray: '6 5' });
        if (line && typeof line.addTo === 'function') line.addTo(map);
        playLayers.push(line);
      }
      upTo.forEach(function (p, i) {
        if (typeof LF.circleMarker !== 'function') return;
        var isCur = i === upTo.length - 1;
        var m = LF.circleMarker([p.lat, p.lon], { radius: isCur ? 8 : 5, color: isCur ? '#f97316' : '#0e7490', fillColor: isCur ? '#fb923c' : '#22d3ee', fillOpacity: isCur ? 0.95 : 0.65, weight: isCur ? 3 : 1.5 });
        if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + (i + 1) + '. ' + esc(p.label) + '</strong><br>' + esc(fmt(p.at)) + '<br>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (p.source ? '<br><small>' + esc(p.source) + '</small>' : ''));
        if (m && typeof m.addTo === 'function') m.addTo(map);
        playLayers.push(m);
      });
      if (typeof map.fitBounds === 'function' && range.length) {
        try { map.fitBounds(range.map(function (p) { return [p.lat, p.lon]; }), { padding: [24, 24], maxZoom: 13 }); } catch (e) {}
      }
    } catch (e) {}
    updateStatus();
  }

  function renderCasePoints(points, map, LF, c) {
    if (!map || !LF || typeof LF.circleMarker !== 'function') return;
    points.forEach(function (p, i) {
      var m = LF.circleMarker([p.lat, p.lon], { radius: 7, color: '#be185d', fillColor: '#f472b6', fillOpacity: 0.85, weight: 2 });
      if (m && typeof m.bindPopup === 'function') m.bindPopup('<strong>' + esc(p.title) + '</strong><br>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (p.confidence ? '<br>Confidence: ' + esc(p.confidence) : '') + (p.source ? '<br>Source: ' + esc(p.source) : '') + '<br><small>Case: ' + esc(c.title) + '</small>');
      if (m && typeof m.addTo === 'function') m.addTo(map);
      caseLayers.push(m);
    });
    if (points.length && typeof map.fitBounds === 'function') {
      try { map.fitBounds(points.map(function (p) { return [p.lat, p.lon]; }), { padding: [26, 26], maxZoom: 14 }); } catch (e) {}
    }
  }

  function refreshRange(reset) {
    computeRange();
    if (reset) { playIdx = 0; }
    updateStatus();
  }

  function stepForward() {
    if (!range.length) return 0;
    if (!playLayers.length) playIdx = Math.max(0, Math.min(range.length - 1, playIdx));
    else playIdx = (playIdx + 1) % range.length;
    drawPlayback();
    return playIdx;
  }
  function stopPlay() {
    playing = false;
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    var b = $('od-geo-tl-play'); if (b) b.textContent = 'Play';
  }
  function playTick() {
    if (!range.length) { stopPlay(); return; }
    if (playIdx >= range.length - 1) {
      drawPlayback();
      stopPlay();
      updateStatus();
      return;
    }
    stepForward();
  }
  async function startPlay() {
    computeRange();
    if (!range.length) { updateStatus(); return false; }
    await ensureMap();
    if (!getMap() || !getLeaflet()) { setStatus('od-geo-tl-status', 'The shared map is not available for playback.', true); return false; }
    if (playIdx >= range.length - 1) playIdx = 0;
    drawPlayback();
    playing = true;
    var b = $('od-geo-tl-play'); if (b) b.textContent = 'Pause';
    var speedEl = $('od-geo-tl-speed'), speed = speedEl ? Number(speedEl.value) || 600 : 600;
    if (playTimer) clearInterval(playTimer);
    playTimer = setInterval(playTick, Math.max(120, speed));
    return true;
  }
  function togglePlay() {
    if (playing) { stopPlay(); updateStatus(); return false; }
    return startPlay();
  }

  /* ===== Active case geocoded findings layer ===== */
  function parseCoordsText(s) {
    if (!s) return null;
    s = String(s);
    var m = s.match(/lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)[^\n]{0,24}?(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)/i);
    if (!m) m = s.match(/(?:lon|lng|longitude)\s*[:=]\s*(-?\d{1,3}(?:\.\d+)?)[^\n]{0,24}?lat(?:itude)?\s*[:=]\s*(-?\d{1,2}(?:\.\d+)?)/i);
    var lat, lon;
    if (m) {
      if (/^(?:lon|lng|longitude)/i.test(m[0])) { lon = Number(m[1]); lat = Number(m[2]); }
      else { lat = Number(m[1]); lon = Number(m[2]); }
    } else {
      var p = s.match(/(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/);
      if (!p) return null;
      lat = Number(p[1]); lon = Number(p[2]);
    }
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon };
  }
  function findingCoords(f) {
    if (!f) return null;
    var la = f.latitude != null ? f.latitude : (f.lat != null ? f.lat : null);
    var lo = f.longitude != null ? f.longitude : (f.lng != null ? f.lng : (f.lon != null ? f.lon : null));
    if (la != null && lo != null && isFinite(Number(la)) && isFinite(Number(lo))) {
      var a = Number(la), b = Number(lo);
      if (a >= -90 && a <= 90 && b >= -180 && b <= 180) return { lat: a, lon: b };
    }
    var candidates = [f.coords, f.latlon, f.latlng, f.coordinates, f.gps, f.location, f.description, f.value, f.title, f.source];
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] == null) continue;
      if (typeof candidates[i] === 'object') {
        var o = candidates[i];
        if (o.lat != null && (o.lon != null || o.lng != null)) { var x = Number(o.lat), y = Number(o.lon != null ? o.lon : o.lng); if (isFinite(x) && isFinite(y) && x >= -90 && x <= 90 && y >= -180 && y <= 180) return { lat: x, lon: y }; }
        continue;
      }
      var r = parseCoordsText(candidates[i]);
      if (r) return r;
    }
    return null;
  }
  function allCases() {
    var d = read(CK, { cases: [] });
    return Array.isArray(d.cases) ? d.cases.filter(function (c) { return c && c.id; }) : [];
  }
  function activeCaseId() {
    try {
      var l = read(LK, {});
      if (l && l.caseId) return String(l.caseId);
      var a = localStorage.getItem('od-case-active');
      if (a) return String(a);
    } catch (e) {}
    return '';
  }
  function caseTitle(c) { return String((c && (c.title || c.id)) || 'Case'); }
  function collectCasePoints(c) {
    var out = [];
    ((c && c.findings) || []).forEach(function (f, i) {
      if (!f) return;
      var g = findingCoords(f);
      if (!g) return;
      out.push({ id: f.id || ('f' + i), index: i, title: String(f.title || f.value || ('Finding ' + (i + 1))).slice(0, 140), lat: g.lat, lon: g.lon, source: String(f.source || f.url || ''), confidence: String(f.confidence || ''), status: String(f.status || '') });
    });
    return out;
  }
  function refreshCaseSelect() {
    var sel = $('od-geo-case-sel'); if (!sel) return;
    var cases = allCases(), cur = sel.value || activeCaseId(), found = false;
    if (!cases.length) { sel.innerHTML = '<option value="">No cases yet</option>'; return; }
    var act = activeCaseId();
    sel.innerHTML = cases.map(function (c) {
      if (c.id === cur) found = true;
      return '<option value="' + esc(c.id) + '">' + esc(caseTitle(c)) + (c.id === act ? ' (active)' : '') + '</option>';
    }).join('');
    sel.value = found ? cur : (cases.some(function (c) { return c.id === act; }) ? act : cases[0].id);
  }
  async function showCaseLayer(caseId) {
    var cases = allCases();
    if (!cases.length) { setStatus('od-geo-case-status', 'No cases yet. Create a case with geocoded findings first.', true); return { count: 0, caseId: null }; }
    var sel = $('od-geo-case-sel');
    var id = caseId || (sel && sel.value) || activeCaseId() || cases[0].id;
    var c = cases.filter(function (x) { return x.id === id; })[0] || cases[0];
    await ensureMap();
    removeCaseLayers();
    var pts = collectCasePoints(c);
    lastCaseId = c.id; lastCaseTitle = caseTitle(c); casePoints = pts;
    var map = getMap(), LF = getLeaflet();
    if (!map || !LF) { setStatus('od-geo-case-status', 'The shared map is not available.', true); return { count: pts.length, caseId: c.id, rendered: 0 }; }
    renderCasePoints(pts, map, LF, c);
    var total = ((c.findings) || []).length;
    if (pts.length) setStatus('od-geo-case-status', 'Case layer: ' + pts.length + ' geocoded finding' + (pts.length === 1 ? '' : 's') + ' from ' + caseTitle(c) + ' (' + total + ' findings scanned).');
    else setStatus('od-geo-case-status', 'No geocoded findings in ' + caseTitle(c) + ' (' + total + ' findings scanned). Add coordinates (e.g. 55.6761, 12.5683) to a finding.', true);
    window._odGeoCaseLayer = { caseId: c.id, caseTitle: caseTitle(c), count: pts.length, scanned: total, points: pts };
    return window._odGeoCaseLayer;
  }
  function hideCaseLayer() {
    removeCaseLayers();
    casePoints = [];
    setStatus('od-geo-case-status', 'Case layer hidden.');
    return true;
  }
  function caseGeoJSON() {
    return {
      type: 'FeatureCollection',
      name: 'hugin-case-layer-' + (lastCaseId || 'none'),
      features: casePoints.map(function (p) {
        return { type: 'Feature', geometry: { type: 'Point', coordinates: [p.lon, p.lat] }, properties: { title: p.title, source: p.source, confidence: p.confidence, status: p.status, caseId: lastCaseId, caseTitle: lastCaseTitle } };
      })
    };
  }
  function exportCaseLayer() {
    var fc = caseGeoJSON();
    window._odGeoLastCaseGeoJSON = fc;
    if (!casePoints.length) { setStatus('od-geo-case-status', 'No case layer points to export. Show a case layer first.', true); return fc; }
    try {
      var blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'hugin-case-layer-' + (lastCaseId || 'case') + '.geojson'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
    } catch (e) {}
    setStatus('od-geo-case-status', 'Exported ' + casePoints.length + ' case layer point' + (casePoints.length === 1 ? '' : 's') + ' as GeoJSON.');
    return fc;
  }

  window.odGeoRecordPoint = recordPoint;
  window.odGeoTimeline = function () { return readTimeline(); };
  window.odGeoRefreshRange = function () { refreshRange(true); return range.slice(); };
  window.odGeoPlayStart = startPlay;
  window.odGeoPlayToggle = togglePlay;
  window.odGeoPlayStep = function () { computeRange(); if (!range.length) return 0; return stepForward(); };
  window.odGeoPlayStop = function () { stopPlay(); updateStatus(); return true; };
  window.odGeoPlayReset = function () { stopPlay(); playIdx = 0; removePlayLayers(); computeRange(); updateStatus(); return true; };
  window.odGeoShowCaseLayer = showCaseLayer;
  window.odGeoHideCaseLayer = hideCaseLayer;
  window.odGeoCaseGeoJSON = caseGeoJSON;
  window.odGeoExportCaseLayer = exportCaseLayer;
  window.odGeoState = function () {
    return { timeline: readTimeline(), range: range.map(function (p) { return { id: p.id, label: p.label, at: p.at, lat: p.lat, lon: p.lon }; }), index: playIdx, playing: playing, playbackLayers: playLayers.length, casePoints: casePoints.slice(), caseLayers: caseLayers.length, caseId: lastCaseId, caseTitle: lastCaseTitle, lastCaseGeoJSON: window._odGeoLastCaseGeoJSON || null };
  };

  function wire() {
    wrapMapFns();
    var apply = $('od-geo-tl-apply'); if (apply) apply.addEventListener('click', function () { refreshRange(true); });
    var play = $('od-geo-tl-play'); if (play) play.addEventListener('click', function () { togglePlay(); });
    var step = $('od-geo-tl-step'); if (step) step.addEventListener('click', async function () { if (!range.length) refreshRange(true); if (!range.length) return; await ensureMap(); stepForward(); });
    var reset = $('od-geo-tl-reset'); if (reset) reset.addEventListener('click', function () { window.odGeoPlayReset(); });
    var sl = $('od-geo-tl-slider'); if (sl) sl.addEventListener('input', async function () { computeRange(); playIdx = Math.max(0, Math.min(range.length - 1, Number(sl.value) || 0)); await ensureMap(); drawPlayback(); });
    var list = $('od-geo-tl-list'); if (list) list.addEventListener('click', async function (ev) { var b = ev.target && ev.target.closest ? ev.target.closest('[data-geo-tl-idx]') : null; if (!b) return; await ensureMap(); playIdx = Number(b.getAttribute('data-geo-tl-idx')) || 0; drawPlayback(); });
    var from = $('od-geo-tl-from'), to = $('od-geo-tl-to');
    if (from) from.addEventListener('change', function () { refreshRange(true); });
    if (to) to.addEventListener('change', function () { refreshRange(true); });
    var show = $('od-geo-case-show'); if (show) show.addEventListener('click', function () { showCaseLayer(); });
    var hide = $('od-geo-case-hide'); if (hide) hide.addEventListener('click', hideCaseLayer);
    var exp = $('od-geo-case-export'); if (exp) exp.addEventListener('click', exportCaseLayer);
    var card = $('od-geo-extras-card'); if (card) card.addEventListener('toggle', function () { if (card.open) refreshCaseSelect(); });
    var tab = $('geo-tab');
    if (tab && typeof MutationObserver !== 'undefined') {
      try { new MutationObserver(function () { if (tab.classList.contains('active')) { refreshCaseSelect(); updateStatus(); } }).observe(tab, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    }
    refreshCaseSelect();
    computeRange();
    updateStatus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
