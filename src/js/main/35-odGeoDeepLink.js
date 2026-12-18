/* v9.623: geo: deep-links - open geo:lat,lon links and #geo= hashes on the Geo map. */
(function () {
  'use strict';
  function parseGeo(raw) {
    if (!raw) return null;
    var s = String(raw).trim();
    var zoom = null, label = '';
    if (/^geo:/i.test(s)) {
      s = s.replace(/^geo:/i, '');
      var parts = s.split(';');
      var coords = parts[0].split(',');
      for (var i = 1; i < parts.length; i++) {
        var kv = parts[i].split('=');
        if (/^z$/i.test((kv[0] || '').trim())) zoom = Number(kv[1]);
      }
      var lat = Number(coords[0]), lon = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      return { lat: lat, lon: lon, zoom: zoom, label: 'geo: link' };
    }
    s = s.replace(/^#?geo=/i, '');
    var seg = s.split(',');
    var la = Number(seg[0]), lo = Number(seg[1]);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    if (seg[2] != null && seg[2] !== '' && Number.isFinite(Number(seg[2]))) zoom = Number(seg[2]);
    if (seg[3]) label = decodeURIComponent(seg.slice(3).join(','));
    return { lat: la, lon: lo, zoom: zoom, label: label || 'geo: link' };
  }
  function openGeo(p) {
    if (!p) return;
    try {
      var li = document.querySelector('[onclick*="odSwitchTab(\'geo-tab\'"]');
      if (typeof window.odSwitchTab === 'function' && li) window.odSwitchTab('geo-tab', li);
    } catch (e) {}
    setTimeout(function () {
      if (typeof window.gtOpenPoint === 'function') window.gtOpenPoint(p.lat, p.lon, p.label, p.zoom);
    }, 350);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  function fromHash() {
    var m = location.hash.match(/^#geo=(.+)$/i);
    if (m) openGeo(parseGeo('geo=' + m[1]));
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="geo:"]') : null;
    if (!a) return;
    var p = parseGeo(a.getAttribute('href'));
    if (p) { e.preventDefault(); openGeo(p); }
  }, true);
  window.addEventListener('hashchange', fromHash);
  function build() {
    var tab = document.getElementById('geo-tab'); if (!tab || document.getElementById('od-geo-open-row')) return;
    var cardEl = tab.querySelector('.card'); if (!cardEl) return;
    var row = document.createElement('div'); row.className = 'od-geo-open'; row.id = 'od-geo-open-row';
    row.innerHTML = '<input type="text" id="od-geo-open-input" placeholder="geo:55.6761,12.5683 or 55.6761,12.5683,12" aria-label="Open geo link">' +
      '<button type="button" id="od-geo-open-btn">Open geo: link</button>';
    cardEl.appendChild(row);
    function go() { var p = parseGeo(document.getElementById('od-geo-open-input').value); if (p) openGeo(p); else if (window.odToast) odToast('Enter geo:lat,lon or lat,lon', 'warn'); }
    document.getElementById('od-geo-open-btn').addEventListener('click', go);
    document.getElementById('od-geo-open-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { build(); fromHash(); }); else { build(); fromHash(); }
  window.addEventListener('load', function () { build(); fromHash(); });
  window.odGeoParse = parseGeo;
  window.odGeoOpenLink = function (s) { openGeo(parseGeo(s)); };
})();
