/* v9.720: local before/after image comparison + batch EXIF GPS map for multiple images. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function status(id, msg, bad) { var el = $(id); if (el) { el.textContent = String(msg || ''); el.style.color = bad ? '#f87171' : 'var(--text-muted)'; } }
  function fmtBytes(n) { n = Number(n) || 0; if (n < 1024) return n + ' B'; if (n < 1048576) return (n / 1024).toFixed(1) + ' KB'; return (n / 1048576).toFixed(2) + ' MB'; }
  function fmtTime(ms) { try { return ms ? new Date(ms).toLocaleString() : ''; } catch (e) { return ''; } }
  function toast(m, k) { try { if (window.odToast) window.odToast(String(m), k || 'success'); } catch (e) {} }
  async function sha256Hex(buf) {
    try {
      if (window.crypto && crypto.subtle) {
        var d = await crypto.subtle.digest('SHA-256', buf);
        return Array.prototype.map.call(new Uint8Array(d), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      }
    } catch (e) {}
    return '';
  }
  function bitsToHex(bits) {
    var hex = '';
    for (var i = 0; i < bits.length; i += 4) {
      var n = 0; for (var j = 0; j < 4; j++) n = (n << 1) | (bits[i + j] || 0);
      hex += n.toString(16);
    }
    return hex;
  }
  function hammingHex(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    var d = 0;
    for (var i = 0; i < a.length; i++) {
      var x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
      while (x) { d += x & 1; x >>= 1; }
    }
    return d;
  }
  async function loadImageFile(file) {
    var buf = await file.arrayBuffer(), hash = await sha256Hex(buf);
    var bmp = null, url = '';
    try { bmp = await createImageBitmap(file); }
    catch (e) {
      url = URL.createObjectURL(file);
      bmp = await new Promise(function (res, rej) { var img = new Image(); img.onload = function () { res(img); }; img.onerror = function () { rej(new Error('Could not decode image ' + file.name)); }; img.src = url; });
    }
    var w = bmp.width || bmp.naturalWidth || 0, h = bmp.height || bmp.naturalHeight || 0;
    return { file: file, name: file.name, size: file.size, type: file.type || '', modified: file.lastModified || 0, width: w, height: h, hash: hash, bmp: bmp, url: url };
  }
  function grayGrid(img, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    var d = ctx.getImageData(0, 0, w, h).data, g = [];
    for (var i = 0; i < w * h; i++) { var p = i * 4; g.push(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]); }
    return g;
  }
  function aHash(img) {
    var g = grayGrid(img, 8, 8), avg = g.reduce(function (s, v) { return s + v; }, 0) / 64, bits = g.map(function (v) { return v >= avg ? 1 : 0; });
    return bitsToHex(bits);
  }
  function dHash(img) {
    var g = grayGrid(img, 9, 8), bits = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) bits.push(g[y * 9 + x] > g[y * 9 + x + 1] ? 1 : 0);
    return bitsToHex(bits);
  }
  function cmpImageCanvas(a, b) {
    if (a.width !== b.width || a.height !== b.height) return null;
    var scale = Math.min(1, 1600 / Math.max(a.width, a.height, 1));
    var w = Math.max(1, Math.round(a.width * scale)), h = Math.max(1, Math.round(a.height * scale));
    var ca = document.createElement('canvas'), cb = document.createElement('canvas');
    ca.width = cb.width = w; ca.height = cb.height = h;
    var xa = ca.getContext('2d', { willReadFrequently: true }), xb = cb.getContext('2d', { willReadFrequently: true });
    xa.drawImage(a.bmp, 0, 0, w, h); xb.drawImage(b.bmp, 0, 0, w, h);
    var da = xa.getImageData(0, 0, w, h), db = xb.getImageData(0, 0, w, h);
    var out = document.createElement('canvas'); out.width = w; out.height = h;
    var xo = out.getContext('2d'), oi = xo.createImageData(w, h);
    var changed = 0, sumDelta = 0, maxDelta = 0, total = w * h;
    for (var i = 0; i < total; i++) {
      var p = i * 4;
      var r1 = da.data[p], g1 = da.data[p + 1], b1 = da.data[p + 2], r2 = db.data[p], g2 = db.data[p + 1], b2 = db.data[p + 2];
      var dr = Math.abs(r1 - r2), dg = Math.abs(g1 - g2), dbl = Math.abs(b1 - b2);
      var md = Math.max(dr, dg, dbl);
      sumDelta += dr + dg + dbl;
      if (md > maxDelta) maxDelta = md;
      var gray = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
      if (md > 18) {
        changed++;
        var tint = Math.max(0, 150 - md);
        oi.data[p] = 255; oi.data[p + 1] = tint; oi.data[p + 2] = tint; oi.data[p + 3] = 255;
      } else {
        var gv = Math.round(40 + gray * 0.38);
        oi.data[p] = gv; oi.data[p + 1] = gv; oi.data[p + 2] = gv; oi.data[p + 3] = 255;
      }
    }
    xo.putImageData(oi, 0, 0);
    return { changedPixels: changed, totalPixels: total, changedPct: total ? (changed / total * 100) : 0, meanDeltaPct: total ? (sumDelta / (total * 3 * 255) * 100) : 0, maxDelta: maxDelta, width: w, height: h, canvas: out, scaled: scale < 1 };
  }
  function metaTable(a, b) {
    var rows = [['File name', a.name, b.name], ['Size', fmtBytes(a.size) + ' (' + a.size + ')', fmtBytes(b.size) + ' (' + b.size + ')'], ['MIME type', a.type, b.type], ['Dimensions', a.width + '×' + a.height, b.width + '×' + b.height], ['Last modified', fmtTime(a.modified), fmtTime(b.modified)], ['SHA-256', a.hash || '—', b.hash || '—']];
    return '<table class="od-imgcmp-table"><thead><tr><th>Property</th><th>Before</th><th>After</th><th>Changed</th></tr></thead><tbody>' + rows.map(function (r) {
      var diff = String(r[1]) !== String(r[2]);
      return '<tr' + (diff ? ' class="is-diff"' : '') + '><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + (diff ? 'Yes' : 'No') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  async function compareRun() {
    var ia = $('od-imgcmp-a'), ib = $('od-imgcmp-b'), btn = $('od-imgcmp-run'), dl = $('od-imgcmp-download');
    var fa = ia && ia.files && ia.files[0], fb = ib && ib.files && ib.files[0];
    if (!fa || !fb) { status('od-imgcmp-status', 'Choose both a before image and an after image.', true); return null; }
    status('od-imgcmp-status', 'Comparing images locally…'); if (btn) btn.disabled = true;
    try {
      var a = await loadImageFile(fa), b = await loadImageFile(fb);
      var ahA = aHash(a.bmp), ahB = aHash(b.bmp), dhA = dHash(a.bmp), dhB = dHash(b.bmp);
      var aSim = (64 - hammingHex(ahA, ahB)) / 64 * 100, dSim = (64 - hammingHex(dhA, dhB)) / 64 * 100;
      var px = cmpImageCanvas(a, b);
      var shaMatch = !!a.hash && a.hash === b.hash;
      var metrics = [
        ['SHA-256', shaMatch ? 'Match' : 'Different', shaMatch ? 'is-ok' : 'is-bad'],
        ['dHash similarity', dSim.toFixed(1) + '%', dSim >= 95 ? 'is-ok' : dSim >= 75 ? 'is-warn' : 'is-bad'],
        ['aHash similarity', aSim.toFixed(1) + '%', aSim >= 95 ? 'is-ok' : aSim >= 75 ? 'is-warn' : 'is-bad'],
        ['Pixel change', px ? px.changedPct.toFixed(2) + '%' : 'n/a', px ? (px.changedPct === 0 ? 'is-ok' : px.changedPct > 10 ? 'is-bad' : 'is-warn') : ''],
        ['Changed pixels', px ? String(px.changedPixels) : 'n/a', '']
      ];
      $('od-imgcmp-metrics').innerHTML = metrics.map(function (m) { return '<div class="od-imgcmp-metric ' + m[2] + '"><span class="od-imgcmp-mlabel">' + esc(m[0]) + '</span><strong>' + esc(m[1]) + '</strong></div>'; }).join('');
      var canvas = $('od-imgcmp-canvas');
      if (px) { canvas.width = px.width; canvas.height = px.height; canvas.getContext('2d').drawImage(px.canvas, 0, 0); canvas.hidden = false; if (dl) dl.disabled = false; }
      else { canvas.hidden = true; if (dl) dl.disabled = true; }
      var note = px ? '' : '<p class="od-imgcmp-note">Pixel comparison skipped: the images have different dimensions (' + a.width + '×' + a.height + ' vs ' + b.width + '×' + b.height + '). Perceptual hashes and metadata were still compared.</p>';
      var summary = shaMatch ? 'Identical file bytes (SHA-256 match).' : (px ? px.changedPct.toFixed(2) + '% of pixels changed · mean channel delta ' + px.meanDeltaPct.toFixed(2) + '%' : 'Different dimensions — pixel diff skipped.');
      $('od-imgcmp-meta').innerHTML = note + metaTable(a, b) + '<div class="od-small-muted">dHash ' + esc(dhA) + ' → ' + esc(dhB) + ' · aHash ' + esc(ahA) + ' → ' + esc(ahB) + '</div>';
      status('od-imgcmp-status', summary);
      window._odImgCompareLast = { a: { name: a.name, size: a.size, type: a.type, width: a.width, height: a.height, hash: a.hash, dHash: dhA, aHash: ahA }, b: { name: b.name, size: b.size, type: b.type, width: b.width, height: b.height, hash: b.hash, dHash: dhB, aHash: ahB }, shaMatch: shaMatch, dHashSim: dSim, aHashSim: aSim, pixels: px ? { changedPixels: px.changedPixels, totalPixels: px.totalPixels, changedPct: px.changedPct, meanDeltaPct: px.meanDeltaPct, width: px.width, height: px.height, scaled: px.scaled } : null, canvas: px ? px.canvas : null };
      try { if (window.odOverviewRefresh) window.odOverviewRefresh(); } catch (e) {}
      return window._odImgCompareLast;
    } catch (e) {
      status('od-imgcmp-status', 'Error: ' + String((e && e.message) || e), true); return null;
    } finally { if (btn) btn.disabled = false; }
  }
  function downloadDiff() {
    var last = window._odImgCompareLast, cv = $('od-imgcmp-canvas'); if (!last || !last.pixels || !cv || cv.hidden) return false;
    try {
      cv.toBlob(function (blob) {
        if (!blob) return;
        var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = 'hugin-image-diff.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) {} }, 1500);
      }, 'image/png');
      return true;
    } catch (e) { return false; }
  }
  window.odImageCompare = compareRun;
  window.odImageCompareState = function () { return window._odImgCompareLast || null; };
  function loadImageElement(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error('Could not decode image')); };
      img.src = src;
    });
  }
  async function imageHashes(src) {
    var name = '', size = 0, type = '', hash = '', width = 0, height = 0, bmp = null, objUrl = '';
    if (src && typeof src.arrayBuffer === 'function') {
      var file = src;
      if (typeof src.name !== 'string' || !src.name) { try { file = new File([src], 'image', { type: src.type || 'image/png' }); } catch (e) { file = src; } }
      var im = await loadImageFile(file);
      name = src.name || ''; size = src.size || 0; type = src.type || ''; hash = im.hash || ''; width = im.width; height = im.height; bmp = im.bmp;
      if (im.url) { try { URL.revokeObjectURL(im.url); } catch (e) {} }
    } else if (src && typeof src === 'string') {
      objUrl = /^data:/i.test(src) ? '' : URL.createObjectURL(src);
      try { bmp = await loadImageElement(objUrl || src); } finally { if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) {} } }
      width = bmp.naturalWidth || bmp.width || 0; height = bmp.naturalHeight || bmp.height || 0;
    } else if (src && (src.tagName === 'IMG' || src.tagName === 'CANVAS' || src.width || src.naturalWidth)) {
      bmp = src; width = src.naturalWidth || src.width || 0; height = src.naturalHeight || src.height || 0;
    } else {
      throw new Error('Unsupported image source');
    }
    return { name: name, size: size, type: type, hash: hash, width: width, height: height, dHash: dHash(bmp), aHash: aHash(bmp) };
  }
  window.odImageHashes = imageHashes;
  window.odImageSimilarity = function (a, b) {
    if (!a || !b) return { dHashSim: 0, aHashSim: 0, score: 0 };
    var ds = (64 - hammingHex(a.dHash, b.dHash)) / 64 * 100, as = (64 - hammingHex(a.aHash, b.aHash)) / 64 * 100;
    return { dHashSim: ds, aHashSim: as, score: ds * 0.6 + as * 0.4 };
  };

  /* ================= Batch image GPS / map ================= */
  var gpsMap = null, gpsLayers = [];
  function parseExifTime(dt) {
    var m = String(dt || '').match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
    if (!m) return 0;
    return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  }
  function parseGpsCoords(s) {
    var m = String(s || '').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (!m) return null;
    var lat = Number(m[1]), lon = Number(m[2]);
    if (!isFinite(lat) || !isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon };
  }
  function haversine(a, b) {
    var R = 6371, rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function clearGpsLayers() {
    if (!gpsMap || !window.L) { gpsLayers = []; return; }
    gpsLayers.forEach(function (l) { try { gpsMap.removeLayer(l); } catch (e) {} }); gpsLayers = [];
  }
  function renderGpsMap(geotagged) {
    var host = $('od-imggps-map'); if (!host) return;
    if (!geotagged.length) { host.hidden = true; return; }
    host.hidden = false;
    if (!window.L || typeof window.L.map !== 'function') {
      host.innerHTML = '<p class="small-muted" style="padding:10px;">Leaflet is unavailable, so coordinates are listed in the table below.</p>';
      return;
    }
    if (!gpsMap) {
      gpsMap = window.L.map(host, { scrollWheelZoom: false });
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(gpsMap);
    }
    clearGpsLayers();
    var coords = geotagged.map(function (g) { return [g.lat, g.lon]; });
    if (coords.length > 1) {
      var line = window.L.polyline(coords, { color: '#22d3ee', weight: 3, opacity: 0.9 }).addTo(gpsMap); gpsLayers.push(line);
    }
    geotagged.forEach(function (g, i) {
      var when = g.timeLabel ? (' · ' + g.timeLabel) : '';
      var marker = window.L.circleMarker([g.lat, g.lon], { radius: 6, color: '#0e7490', fillColor: '#22d3ee', fillOpacity: 0.9, weight: 2 }).addTo(gpsMap);
      marker.bindPopup('<strong>' + (i + 1) + '. ' + esc(g.name) + '</strong><br>' + g.lat.toFixed(5) + ', ' + g.lon.toFixed(5) + esc(when));
      gpsLayers.push(marker);
    });
    try {
      if (coords.length > 1) gpsMap.fitBounds(coords, { padding: [24, 24], maxZoom: 15 });
      else gpsMap.setView(coords[0], 13);
    } catch (e) {}
    setTimeout(function () { try { gpsMap.invalidateSize(); } catch (e) {} }, 160);
  }
  async function gpsRun() {
    var inp = $('od-imggps-input'), btn = $('od-imggps-run'), send = $('od-imggps-send');
    var files = inp && inp.files ? Array.prototype.slice.call(inp.files) : [];
    if (!files.length) { status('od-imggps-status', 'Choose one or more images first.', true); return null; }
    status('od-imggps-status', 'Reading EXIF from ' + files.length + ' image' + (files.length === 1 ? '' : 's') + ' locally…'); if (btn) btn.disabled = true;
    try {
      var rows = [];
      for (var i = 0; i < files.length; i++) {
        var f = files[i], buf = await f.arrayBuffer(); var u8 = new Uint8Array(buf);
        var ex = (typeof window.aiExifParse === 'function') ? window.aiExifParse(u8) : null;
        var gps = ex && ex.gps ? parseGpsCoords(ex.gps) : null;
        var tms = ex && ex.dt ? parseExifTime(ex.dt) : 0;
        rows.push({ name: f.name, size: f.size, exif: ex || null, gps: gps, lat: gps ? gps.lat : null, lon: gps ? gps.lon : null, timeMs: tms, timeLabel: ex && ex.dt ? String(ex.dt).replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3') : '', camera: ex ? [ex.make, ex.model].filter(Boolean).join(' ') : '', hasGps: !!gps });
      }
      rows.sort(function (a, b) { if (a.timeMs && b.timeMs && a.timeMs !== b.timeMs) return a.timeMs - b.timeMs; if (a.timeMs && !b.timeMs) return -1; if (!a.timeMs && b.timeMs) return 1; return a.name.localeCompare(b.name); });
      var geotagged = rows.filter(function (r) { return r.hasGps; });
      var dist = 0; for (var k = 1; k < geotagged.length; k++) dist += haversine(geotagged[k - 1], geotagged[k]);
      var table = '<table class="od-imggps-table-el"><thead><tr><th>#</th><th>File</th><th>Time</th><th>GPS</th><th>Camera</th><th>Size</th></tr></thead><tbody>' + rows.map(function (r, idx) {
        var g = r.hasGps ? ('<span class="od-gps-ok">' + r.lat.toFixed(5) + ', ' + r.lon.toFixed(5) + '</span>') : '<span class="od-gps-none">—</span>';
        return '<tr' + (r.hasGps ? ' class="has-gps"' : '') + '><td>' + (idx + 1) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.timeLabel || '—') + '</td><td>' + g + '</td><td>' + esc(r.camera || '—') + '</td><td>' + esc(fmtBytes(r.size)) + '</td></tr>';
      }).join('') + '</tbody></table>';
      $('od-imggps-table').innerHTML = table;
      renderGpsMap(geotagged);
      if (send) send.disabled = !geotagged.length;
      var summary = geotagged.length ? (geotagged.length + ' of ' + rows.length + ' image' + (rows.length === 1 ? '' : 's') + ' geotagged · route ' + dist.toFixed(2) + ' km' + (geotagged.length > 1 ? ' · ' + geotagged[0].timeLabel + ' → ' + geotagged[geotagged.length - 1].timeLabel : '')) : ('No GPS EXIF coordinates found in ' + rows.length + ' image' + (rows.length === 1 ? '' : 's') + '.');
      status('od-imggps-status', summary + (geotagged.length ? ' · sorted by EXIF time' : ''));
      window._odImgGpsLast = { files: rows, geotagged: geotagged, count: rows.length, gpsCount: geotagged.length, distanceKm: dist };
      return window._odImgGpsLast;
    } catch (e) {
      status('od-imggps-status', 'Error reading images: ' + String((e && e.message) || e), true); return null;
    } finally { if (btn) btn.disabled = false; }
  }
  window.odImageGpsRun = gpsRun;
  window.odImageGpsState = function () { return window._odImgGpsLast || null; };
  window.odImageGpsSend = function () {
    var last = window._odImgGpsLast; if (!last || !last.geotagged.length) return false;
    var lines = ['Image GPS batch: ' + last.geotagged.length + ' geotagged image(s) · route ' + last.distanceKm.toFixed(2) + ' km', ''];
    last.geotagged.forEach(function (g, i) {
      lines.push((i + 1) + '. ' + g.name + (g.timeLabel ? ' · ' + g.timeLabel : '') + ' · ' + g.lat.toFixed(6) + ', ' + g.lon.toFixed(6) + (g.camera ? ' · ' + g.camera : ''));
      lines.push('   https://www.openstreetmap.org/?mlat=' + g.lat + '&mlon=' + g.lon + '#map=15/' + g.lat + '/' + g.lon);
    });
    var detail = lines.join('\n');
    var ok = false; try { ok = window.huginCaseCapture ? window.huginCaseCapture('Image GPS batch', last.geotagged.length + ' geotagged image' + (last.geotagged.length === 1 ? '' : 's'), detail, '', true) : false; } catch (e) { ok = false; }
    if (ok) { status('od-imggps-status', 'Saved GPS route (' + last.geotagged.length + ' point' + (last.geotagged.length === 1 ? '' : 's') + ') to the active case and evidence library.'); toast('GPS route saved to case', 'success'); try { if (window.odOverviewRefresh) window.odOverviewRefresh(); if (window.odCaseInboxRefresh) window.odCaseInboxRefresh(); } catch (e) {} }
    else status('od-imggps-status', 'Could not save GPS route to a case.', true);
    return ok;
  };
  function wire() {
    var cmp = $('od-imgcmp-run'); if (cmp) cmp.addEventListener('click', compareRun);
    var dl = $('od-imgcmp-download'); if (dl) dl.addEventListener('click', downloadDiff);
    var run = $('od-imggps-run'); if (run) run.addEventListener('click', gpsRun);
    var send = $('od-imggps-send'); if (send) send.addEventListener('click', window.odImageGpsSend);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
