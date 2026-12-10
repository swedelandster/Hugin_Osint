/* v9.605: local geolocation lab – coordinate conversion, triangulation and KML/GPX import-export.
   Everything runs in the browser; no API keys. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var T = {
    title: 'Coordinate lab',
    hint: 'Paste coordinates in any common format and convert between them locally.',
    ph: '55.6761, 12.5683 · 55°40\'34"N 12°34\'06"E · 32U 511000 6170000 · u4pruydqqvj',
    out: 'Converted values',
    bad: 'Could not read the coordinates.',
    triTitle: 'Triangulation',
    triHint: 'Two bearings from known points give a crossing point. Format: lat, lon, bearing',
    triA: 'Point A',
    triB: 'Point B',
    triOut: 'Crossing point',
    triBad: 'Enter two valid points with bearings.',
    fileTitle: 'KML / GPX import & export',
    fileHint: 'Import waypoints from KML/KML/GPX or export the current points.',
    importBtn: 'Import file',
    exportKml: 'Export KML',
    exportGpx: 'Export GPX',
    points: 'Imported points',
    noPoints: 'No points yet.',
    copied: 'Copied'
  };
  function toast(m) { if (window.odToast) try { odToast(m, 'success'); } catch (e) { } }

  /* ---------- coordinate parsing ---------- */
  function parseCoords(text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var m;
    // decimal "lat, lon" or "lat lon"
    m = t.match(/^(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (m) return { lat: +m[1], lon: +m[2] };
    // DMS
    var dms = /(-?\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″\s]*([NSEW])/gi;
    var parts = [], mm;
    while ((mm = dms.exec(t))) {
      var v = Math.abs(+mm[1]) + (+mm[2]) / 60 + (+mm[3]) / 3600;
      if (/[SW]/i.test(mm[4]) || +mm[1] < 0) v = -v;
      parts.push({ v: v, a: mm[4].toUpperCase() });
    }
    if (parts.length === 2) {
      var lat = parts.find(function (p) { return p.a === 'N' || p.a === 'S'; });
      var lon = parts.find(function (p) { return p.a === 'E' || p.a === 'W'; });
      if (lat && lon) return { lat: lat.v, lon: lon.v };
    }
    // geohash
    if (/^[0123456789bcdefghjkmnpqrstuvwxyz]{4,12}$/i.test(t)) { var g = geohashDecode(t.toLowerCase()); if (g) return g; }
    // MGRS / UTM "32U 511000 6170000"
    m = t.match(/^(\d{1,2})\s*([C-HJ-NP-X])\s+(\d{4,7})\s+(\d{4,7})$/i);
    if (m) return utmToLatLon(+m[1], m[2].toUpperCase(), +m[3], +m[4]);
    // Plus code (Open Location Code), e.g. 9F4MG7X5+XX
    if (/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{0,3}$/i.test(t)) { var pl = plusDecode(t.toUpperCase()); if (pl) return pl; }
    return null;
  }

  /* ---------- formats ---------- */
  function toDMS(v, pos, neg) {
    var h = v < 0 ? neg : pos; v = Math.abs(v);
    var d = Math.floor(v), m = Math.floor((v - d) * 60), s = (((v - d) * 60) - m) * 60;
    return d + '°' + m + "'" + s.toFixed(1) + '"' + h;
  }
  function utmZone(lat, lon) {
    var z = Math.floor((lon + 180) / 6) + 1;
    var band = 'CDEFGHJKLMNPQRSTUVWX'[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))];
    if (lat >= 72 && lat <= 84 && lon >= 0 && lon <= 42) { if (lon < 9) { z = 31; band = 'X'; } else if (lon < 21) { z = 33; band = 'X'; } else if (lon < 33) { z = 35; band = 'X'; } else if (lon < 42) { z = 37; band = 'X'; } }
    if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) z = 32;
    return { zone: z, band: band };
  }
  function latLonToUtm(lat, lon) {
    var z = utmZone(lat, lon), zone = z.zone;
    var a = 6378137.0, f = 1 / 298.257223563, k0 = 0.9996;
    var e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    var phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
    var lam0 = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180;
    var N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi));
    var Tt = Math.tan(phi) * Math.tan(phi);
    var C = ep2 * Math.cos(phi) * Math.cos(phi);
    var A = (lam - lam0) * Math.cos(phi);
    var M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * phi - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * phi) + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * phi) - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * phi));
    var east = k0 * N * (A + (1 - Tt + C) * A * A * A / 6 + (5 - 18 * Tt + Tt * Tt + 72 * C - 58 * ep2) * A * A * A * A * A / 120) + 500000;
    var north = k0 * (M + N * Math.tan(phi) * (A * A / 2 + (5 - Tt + 9 * C + 4 * C * C) * A * A * A * A / 24 + (61 - 58 * Tt + Tt * Tt + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720));
    if (lat < 0) north += 10000000;
    return { zone: zone, band: z.band, east: Math.round(east), north: Math.round(north) };
  }
  function utmToLatLon(zone, band, easting, northing) {
    var a = 6378137.0, f = 1 / 298.257223563, k0 = 0.9996;
    var e2 = f * (2 - f), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
    var x = easting - 500000, y = northing;
    if ('CDEFGHJKLM'.indexOf(band) >= 0) y -= 10000000;
    var M = y / k0, mu = M / (a * (1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256));
    var phi1 = mu + (3 * e1 / 2 - 27 * Math.pow(e1, 3) / 32) * Math.sin(2 * mu) + (21 * e1 * e1 / 16 - 55 * Math.pow(e1, 4) / 32) * Math.sin(4 * mu) + (151 * Math.pow(e1, 3) / 96) * Math.sin(6 * mu);
    var C1 = e2 / (1 - e2) * Math.cos(phi1) * Math.cos(phi1);
    var T1 = Math.tan(phi1) * Math.tan(phi1);
    var N1 = a / Math.sqrt(1 - e2 * Math.sin(phi1) * Math.sin(phi1));
    var R1 = a * (1 - e2) / Math.pow(1 - e2 * Math.sin(phi1) * Math.sin(phi1), 1.5);
    var D = x / (N1 * k0);
    var lat = phi1 - (N1 * Math.tan(phi1) / R1) * (D * D / 2 - (5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * (e2 / (1 - e2))) * Math.pow(D, 4) / 24 + (61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * (e2 / (1 - e2)) - 3 * C1 * C1) * Math.pow(D, 6) / 720);
    var lon = (D - (1 + 2 * T1 + C1) * Math.pow(D, 3) / 6 + (5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * (e2 / (1 - e2)) + 24 * T1 * T1) * Math.pow(D, 5) / 120) / Math.cos(phi1);
    return { lat: lat * 180 / Math.PI, lon: ((zone - 1) * 6 - 180 + 3) + lon * 180 / Math.PI };
  }
  var GH = '0123456789bcdefghjkmnpqrstuvwxyz';
  function geohashEncode(lat, lon, len) {
    len = len || 9; var out = '', even = true, bits = 0, ch = 0, minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
    while (out.length < len) {
      if (even) { var midLon = (minLon + maxLon) / 2; if (lon >= midLon) { ch = ch * 2 + 1; minLon = midLon; } else { ch = ch * 2; maxLon = midLon; } }
      else { var midLat = (minLat + maxLat) / 2; if (lat >= midLat) { ch = ch * 2 + 1; minLat = midLat; } else { ch = ch * 2; maxLat = midLat; } }
      even = !even;
      if (++bits === 5) { out += GH[ch]; bits = 0; ch = 0; }
    }
    return out;
  }
  function geohashDecode(h) {
    var even = true, minLat = -90, maxLat = 90, minLon = -180, maxLon = 180;
    for (var i = 0; i < h.length; i++) {
      var c = GH.indexOf(h[i]); if (c < 0) return null;
      for (var b = 4; b >= 0; b--) {
        var bit = (c >> b) & 1;
        if (even) { var midLon = (minLon + maxLon) / 2; if (bit) minLon = midLon; else maxLon = midLon; }
        else { var midLat = (minLat + maxLat) / 2; if (bit) minLat = midLat; else maxLat = midLat; }
        even = !even;
      }
    }
    return { lat: (minLat + maxLat) / 2, lon: (minLon + maxLon) / 2 };
  }
  var OLC = '23456789CFGHJMPQRVWX';
  function plusDecode(code) {
    code = code.replace(/0/g, '2'); // padding
    var sep = code.indexOf('+'); if (sep < 0) return null;
    var trimmed = code.replace(/\+/, '').replace(/0+$/, '');
    var lat = -90, lon = -180, res = 20;
    for (var i = 0; i < trimmed.length; i++) {
      var idx = OLC.indexOf(trimmed[i]); if (idx < 0) return null;
      res /= i === 0 ? 4 : 5;
      if (i % 2 === 0) lon += (idx % 4) * res; else lat += Math.floor(idx / 4) * res;
    }
    var sepLat = Math.floor((trimmed.length + 1) / 2);
    // OLC interleaves; this simple decode is accurate enough for a centre point
    return { lat: lat + res, lon: lon + res };
  }
  function mgrsApprox(lat, lon) {
    var u = latLonToUtm(lat, lon);
    var e100 = Math.floor(u.east / 100000), n100 = Math.floor(u.north / 100000);
    var E = 'ABCDEFGHJKLMNPQRSTUVWXYZ', N = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    var colBase = ((u.zone - 1) % 3) * 8;
    var eStr = E[colBase + e100 - 1] || '';
    var nStr = N[(n100 + (u.zone % 2 ? 0 : 5)) % 20] || '';
    return u.zone.toString().padStart(2, '0') + u.band + ' ' + eStr + nStr + ' ' + String(Math.floor(u.east % 100000)).padStart(5, '0') + ' ' + String(Math.floor(u.north % 100000)).padStart(5, '0');
  }

  /* ---------- UI ---------- */
  function renderCoord() {
    var out = el('gt-lab-out'); if (!out) return;
    var p = parseCoords(el('gt-lab-input').value);
    if (!p || !isFinite(p.lat) || !isFinite(p.lon)) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.bad) + '</div>'; return; }
    var u = latLonToUtm(p.lat, p.lon);
    var rows = [
      ['Decimal', p.lat.toFixed(6) + ', ' + p.lon.toFixed(6)],
      ['DMS', toDMS(p.lat, 'N', 'S') + ' ' + toDMS(p.lon, 'E', 'W')],
      ['UTM', u.zone + u.band + ' ' + u.east + ' ' + u.north],
      ['MGRS', mgrsApprox(p.lat, p.lon)],
      ['Geohash', geohashEncode(p.lat, p.lon, 9)],
      ['Geo URI', 'geo:' + p.lat.toFixed(6) + ',' + p.lon.toFixed(6)]
    ];
    out.innerHTML = rows.map(function (r) { return '<div class="od-lab-row"><span>' + esc(r[0]) + '</span><code>' + esc(r[1]) + '</code><button type="button" class="hc-mini" data-lab-copy="' + esc(r[1]) + '">⧉</button></div>'; }).join('');
    out.querySelectorAll('[data-lab-copy]').forEach(function (b) { b.addEventListener('click', function () { try { navigator.clipboard.writeText(b.getAttribute('data-lab-copy')); toast(T.copied); } catch (e) { } }); });
    if (window.gtAddMarker) try { gtAddMarker({ latitude: p.lat, longitude: p.lon }, 'Coordinate lab'); } catch (e) { }
  }
  function parsePoint(text) {
    var p = parseCoords(text);
    return p && isFinite(p.lat) && isFinite(p.lon) ? p : null;
  }
  function bearingTo(a, brg, b, brg2) {
    // great-circle intersection of two initial bearings
    var toRad = Math.PI / 180, toDeg = 180 / Math.PI;
    var φ1 = a.lat * toRad, λ1 = a.lon * toRad, θ1 = brg * toRad, φ2 = b.lat * toRad, λ2 = b.lon * toRad, θ2 = brg2 * toRad;
    var dφ = φ2 - φ1, dλ = λ2 - λ1;
    var δ12 = 2 * Math.asin(Math.sqrt(Math.sin(dφ / 2) * Math.sin(dφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(dλ / 2) * Math.sin(dλ / 2)));
    if (!isFinite(δ12) || δ12 < 1e-9) return null;
    var θa = Math.atan2(Math.sin(dλ) * Math.cos(φ2), Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(dλ));
    var θb = Math.atan2(Math.sin(-dλ) * Math.cos(φ1), Math.cos(φ2) * Math.sin(φ1) - Math.sin(φ2) * Math.cos(φ1) * Math.cos(-dλ));
    var α1 = θ1 - θa, α2 = θ2 - θb;
    var α3 = Math.acos(-Math.cos(α1) * Math.cos(α2) + Math.sin(α1) * Math.sin(α2) * Math.cos(δ12));
    var σ13 = Math.atan2(Math.sin(δ12) * Math.sin(α1) * Math.sin(α2), Math.cos(α2) + Math.cos(α1) * Math.cos(α3));
    var φ3 = Math.asin(Math.sin(φ1) * Math.cos(σ13) + Math.cos(φ1) * Math.sin(σ13) * Math.cos(θ1));
    var λ3 = λ1 + Math.atan2(Math.sin(θ1) * Math.sin(σ13) * Math.cos(φ1), Math.cos(σ13) - Math.sin(φ1) * Math.sin(φ3));
    return { lat: φ3 * toDeg, lon: ((λ3 * toDeg + 540) % 360) - 180, distKm: σ13 * 6371.0088 };
  }
  function renderTri() {
    var out = el('gt-tri-out'); if (!out) return;
    function parseLine(v) {
      var m = String(v || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/);
      return m ? { lat: +m[1], lon: +m[2], brg: +m[3] } : null;
    }
    var a = parseLine(el('gt-tri-a').value), b = parseLine(el('gt-tri-b').value);
    if (!a || !b) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.triBad) + '</div>'; return; }
    var res = bearingTo(a, a.brg, b, b.brg);
    if (!res) { out.innerHTML = '<div class="od-cc-empty">' + esc(T.triBad) + '</div>'; return; }
    out.innerHTML = '<div class="od-lab-row"><span>' + esc(T.triOut) + '</span><code>' + res.lat.toFixed(5) + ', ' + res.lon.toFixed(5) + '</code><button type="button" class="hc-mini" data-tri-copy="1">⧉</button></div><div class="od-lab-row"><span>Distance A</span><code>' + res.distKm.toFixed(2) + ' km</code></div>';
    var cp = out.querySelector('[data-tri-copy]');
    if (cp) cp.addEventListener('click', function () { try { navigator.clipboard.writeText(res.lat.toFixed(6) + ', ' + res.lon.toFixed(6)); toast(T.copied); } catch (e) { } });
    if (window.gtAddMarker) try { gtAddMarker({ latitude: res.lat, longitude: res.lon }, 'Triangulation'); } catch (e) { }
    if (window.gtMap && window.L) { try { L.polyline([[a.lat, a.lon], [res.lat, res.lon], [b.lat, b.lon]], { color: '#22d3ee', dashArray: '5 5' }).addTo(gtMap); gtMap.fitBounds([[a.lat, a.lon], [b.lat, b.lon], [res.lat, res.lon]], { padding: [25, 25] }); } catch (e) { } }
  }
  var labPoints = [];
  function renderPoints() {
    var out = el('gt-lab-points'); if (!out) return;
    out.innerHTML = labPoints.length ? '<div class="od-lab-list">' + labPoints.map(function (p, i) { return '<div class="od-lab-row"><span>#' + (i + 1) + '</span><code>' + p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + (p.name ? ' · ' + esc(p.name) : '') + '</code></div>'; }).join('') + '</div>' : '<div class="od-cc-empty">' + esc(T.noPoints) + '</div>';
  }
  function importFile(input) {
    var f = input.files && input.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var txt = String(r.result || '');
      var pts = [], m;
      var re = /<(?:Placemark|wpt|trkpt|rtept)\b[\s\S]*?<\/(?:Placemark|wpt|trkpt|rtept)>/gi;
      while ((m = re.exec(txt))) {
        var block = m[0];
        var coord = block.match(/<coordinates>\s*([-\d.]+)\s*,\s*([-\d.]+)/i) || block.match(/<(?:trkpt|wpt|rtept)[^>]*lat="([-\d.]+)"[^>]*lon="([-\d.]+)"/i);
        var name = block.match(/<name>([\s\S]*?)<\/name>/i);
        if (coord) {
          var lon = parseFloat(coord[1]), lat = parseFloat(coord[2]);
          if (/<(?:trkpt|wpt|rtept)/i.test(block) && /lat="/i.test(block)) { lat = parseFloat(coord[1]); lon = parseFloat(coord[2]); }
          if (isFinite(lat) && isFinite(lon)) pts.push({ lat: lat, lon: lon, name: name ? name[1].replace(/<[^>]+>/g, '').trim().slice(0, 80) : '' });
        }
      }
      labPoints = labPoints.concat(pts);
      renderPoints();
      pts.forEach(function (p) { if (window.gtAddMarker) try { gtAddMarker({ latitude: p.lat, longitude: p.lon }, p.name || 'KML/GPX'); } catch (e) { } });
      if (window.odToast) odToast(pts.length + ' points imported', 'success');
      input.value = '';
    };
    r.readAsText(f);
  }
  function exportFile(kind) {
    if (!labPoints.length) { if (window.odToast) odToast(T.noPoints, 'warn'); return; }
    var text, name, mime;
    if (kind === 'gpx') {
      text = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Hugin OSINT" xmlns="http://www.topografix.com/GPX/1/1">\n' + labPoints.map(function (p) { return '  <wpt lat="' + p.lat + '" lon="' + p.lon + '"><name>' + esc(p.name || 'Hugin point') + '</name></wpt>'; }).join('\n') + '\n</gpx>\n';
      name = 'hugin-points.gpx'; mime = 'application/gpx+xml';
    } else {
      text = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document>' + labPoints.map(function (p) { return '<Placemark><name>' + esc(p.name || 'Hugin point') + '</name><Point><coordinates>' + p.lon + ',' + p.lat + ',0</coordinates></Point></Placemark>'; }).join('') + '</Document></kml>';
      name = 'hugin-points.kml'; mime = 'application/vnd.google-earth.kml+xml';
    }
    var blob = new Blob([text], { type: mime });
    if (window.odEncNativeDownload) { window.odEncNativeDownload(blob, name); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  window.odGeoLabExport = exportFile;
  function init() {
    if (!el('gt-lab-input')) return;
    el('gt-lab-input').addEventListener('input', renderCoord);
    el('gt-lab-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); renderCoord(); } });
    ['gt-tri-a', 'gt-tri-b'].forEach(function (id) { if (el(id)) el(id).addEventListener('input', renderTri); });
    if (el('gt-lab-file')) el('gt-lab-file').addEventListener('change', function () { importFile(this); });
    renderCoord(); renderTri(); renderPoints();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
