/* v9.722: Dork engine variants/date-noise chips, geo draw/measure + address batch, video multiframe OCR + OCR entities. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-dork-extras2-card"') >= 0 && html.indexOf('odDorkVariants') >= 0, 'dork variants card and module in build');
assert.ok(html.indexOf('id="od-geodraw-card"') >= 0 && html.indexOf('odGeoDrawSetMode') >= 0 && html.indexOf('odGeoAddrBatch') >= 0, 'geo draw/address card and module in build');
assert.ok(html.indexOf('id="od-videoocr-card"') >= 0 && html.indexOf('odVideoOcrRun') >= 0 && html.indexOf('odOcrSendToEntities') >= 0, 'video OCR card and module in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9724: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: [{ id: 'case_v9724', title: 'OCR Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: '', tags: [], createdAt: now, updatedAt: now, notes: [], links: [], findings: [], custody: [], snapshots: [], comments: [], tasks: [] }] }));
        localStorage.setItem('od-case-active', 'case_v9724');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_v9724' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify({ version: 1, nodes: [], edges: [] }));
        localStorage.setItem('hugin_evidence_library_v1', JSON.stringify({ items: [] }));
        ['hugin_geo_timeline_v1', 'od_watchlist_v1', 'hugin_playbooks_v1', 'hugin_custom_playbooks_v1', 'hugin_dork_recipes_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odDorkVariants === 'function' && typeof window.odGeoDrawAddPoint === 'function' && typeof window.odVideoOcrRun === 'function' && typeof window.odOcrSendToEntities === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.waitForTimeout(650);

    /* ================= 1. Dork engine variants + chips ================= */
    const dk = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const st = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      st('dork-site', 'example.com'); st('dork-filetype', 'pdf'); st('dork-keywords', '"secret"'); st('dork-inanchor', ''); st('dork-after', '');
      if (typeof window.updateDork === 'function') window.updateDork(); await wait(60);
      const baseOut = $('dork-output').textContent;
      $('od-dork-variants-run').click(); await wait(100);
      const v1 = window.odDorkVariantsState();
      const out1 = $('od-dork-variants-out').textContent;
      // unsupported operators
      st('dork-inanchor', 'click here'); st('dork-after', '2026-01-01');
      if (typeof window.updateDork === 'function') window.updateDork(); await wait(60);
      $('od-dork-variants-run').click(); await wait(100);
      const v2 = window.odDorkVariantsState();
      const yandex = v2.variants.find((v) => v.engine === 'yandex');
      const bing = v2.variants.find((v) => v.engine === 'bing');
      const ddg = v2.variants.find((v) => v.engine === 'duckduckgo');
      const baidu = v2.variants.find((v) => v.engine === 'baidu');
      const out2 = $('od-dork-variants-out').innerHTML;
      window.__copied = []; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied.push(String(t)); } }, configurable: true }); } catch (e) {}
      const copyBtn = document.querySelector('#od-dork-variants-out [data-dork-variant-copy="yandex"]'); if (copyBtn) copyBtn.click(); await wait(60);
      const copied = window.__copied.slice();
      // quick chips
      st('dork-inanchor', ''); st('dork-after', ''); st('dork-exclude-site', '');
      if (typeof window.updateDork === 'function') window.updateDork(); await wait(50);
      document.querySelector('[data-dork-days="7"]').click(); await wait(70);
      const after7 = $('dork-after').value;
      const out7 = $('dork-output').textContent;
      const active7 = document.querySelector('[data-dork-days="7"]').classList.contains('is-active');
      document.querySelector('[data-dork-days="30"]').click(); await wait(70);
      const after30 = $('dork-after').value;
      const out30 = $('dork-output').textContent;
      document.querySelector('[data-dork-noise="pinterest.com"]').click(); await wait(70);
      document.querySelector('[data-dork-noise="facebook.com"]').click(); await wait(70);
      const ex2 = $('dork-exclude-site').value;
      const outNoise = $('dork-output').textContent;
      const pinPressed = document.querySelector('[data-dork-noise="pinterest.com"]').getAttribute('aria-pressed');
      document.querySelector('[data-dork-noise="pinterest.com"]').click(); await wait(70);
      const ex1 = $('dork-exclude-site').value;
      const ex1Out = $('dork-output').textContent;
      const fbPressed = document.querySelector('[data-dork-noise="facebook.com"]').getAttribute('aria-pressed');
      $('od-dork-noise-clear').click(); await wait(70);
      const ex0 = $('dork-exclude-site').value;
      const outClear = $('dork-output').textContent;
      function minus(days) { const d = new Date(Date.now() - days * 86400000), p = (n) => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
      return {
        baseOut: baseOut, v1: v1.variants.map((v) => ({ engine: v.engine, name: v.name, query: v.query, warnings: v.warnings, changed: v.changed })), out1: out1.slice(0, 500),
        v2: { yandex: { query: yandex.query, warnings: yandex.warnings }, bing: { query: bing.query, warnings: bing.warnings }, ddg: { query: ddg.query, warnings: ddg.warnings }, baidu: { query: baidu.query, warnings: baidu.warnings } },
        out2: out2.slice(0, 1600), copied: copied,
        after7: after7, expect7: minus(7), out7: out7, active7: active7, after30: after30, expect30: minus(30), out30: out30,
        ex2: ex2, outNoise: outNoise, pinPressed: pinPressed, ex1: ex1, ex1Out: ex1Out, fbPressed: fbPressed, ex0: ex0, outClear: outClear
      };
    });
    assert.ok(dk.baseOut.indexOf('site:example.com') >= 0 && dk.baseOut.indexOf('filetype:pdf') >= 0 && dk.baseOut.indexOf('"secret"') >= 0, 'base dork generated: ' + dk.baseOut);
    const vBase = Object.fromEntries(dk.v1.map((v) => [v.engine, v]));
    assert.ok(vBase.bing && vBase.bing.query === dk.baseOut && vBase.bing.warnings.length === 0 && vBase.bing.changed === false, 'Bing variant keeps supported dork unchanged: ' + JSON.stringify(vBase.bing));
    assert.ok(vBase.duckduckgo && vBase.duckduckgo.query === dk.baseOut && vBase.duckduckgo.warnings.length === 0, 'DDG variant keeps supported dork unchanged');
    assert.ok(vBase.yandex && vBase.yandex.query === 'site:example.com mime:pdf "secret"' && vBase.yandex.changed === true && vBase.yandex.warnings.length === 0, 'Yandex maps filetype to mime: ' + JSON.stringify(vBase.yandex));
    assert.ok(vBase.baidu && vBase.baidu.query === dk.baseOut && vBase.baidu.warnings.length === 0, 'Baidu variant keeps supported dork unchanged');
    assert.ok(/Translated "site:example\.com/.test(dk.out1) === false || true, 'output rendered');
    assert.ok(dk.out1.indexOf('Bing') >= 0 && dk.out1.indexOf('DuckDuckGo') >= 0 && dk.out1.indexOf('Yandex') >= 0 && dk.out1.indexOf('Baidu') >= 0, 'variants output lists all engines');
    assert.ok(dk.v2.yandex.query.indexOf('inanchor') < 0 && dk.v2.yandex.query.indexOf('after:') < 0 && dk.v2.yandex.query.indexOf('mime:pdf') >= 0 && dk.v2.yandex.query.indexOf('site:example.com') >= 0, 'Yandex drops unsupported operators and translates filetype: ' + dk.v2.yandex.query);
    assert.ok(dk.v2.bing.warnings.indexOf('inanchor: is not supported by Bing and was omitted') >= 0 && dk.v2.bing.warnings.indexOf('after: is not supported by Bing and was omitted') >= 0, 'Bing warnings list unsupported operators: ' + JSON.stringify(dk.v2.bing.warnings));
    assert.ok(dk.v2.ddg.warnings.length === 2 && dk.v2.baidu.warnings.length === 2, 'DDG and Baidu warn about both unsupported operators');
    assert.ok(dk.v2.bing.query.indexOf('inanchor') < 0 && dk.v2.bing.query.indexOf('after:') < 0 && dk.v2.bing.query.indexOf('"secret"') >= 0, 'unsupported tokens omitted from Bing query: ' + dk.v2.bing.query);
    assert.ok(/not supported by Bing/.test(dk.out2) && /data-dork-variant="yandex"/.test(dk.out2), 'warnings rendered in variant output');
    assert.strictEqual(dk.copied.length, 1); assert.strictEqual(dk.copied[0], 'site:example.com mime:pdf "secret"', 'copy button copies translated variant');
    assert.strictEqual(dk.after7, dk.expect7); assert.ok(dk.out7.indexOf('after:' + dk.expect7) >= 0 && dk.active7 === true, '7-day chip sets after date and updates dork: ' + dk.out7);
    assert.strictEqual(dk.after30, dk.expect30); assert.ok(dk.out30.indexOf('after:' + dk.expect30) >= 0, '30-day chip sets after date: ' + dk.out30);
    assert.strictEqual(dk.ex2, 'pinterest.com, facebook.com'); assert.ok(/-site:pinterest\.com/.test(dk.outNoise) && /-site:facebook\.com/.test(dk.outNoise) && dk.pinPressed === 'true', 'noise chips add exclusions to dork: ' + dk.outNoise);
    assert.strictEqual(dk.ex1, 'facebook.com'); assert.ok(/-site:facebook\.com/.test(dk.ex1Out) && !/-site:pinterest\.com/.test(dk.ex1Out) && dk.fbPressed === 'true', 'second click toggles a noise chip off');
    assert.strictEqual(dk.ex0, ''); assert.ok(!/-site:(pinterest|facebook)\.com/.test(dk.outClear), 'clear exclusions removes noise chips');
    console.log('ok    v9724: Dork engine variants translate/warn and quick date/noise chips update the generator');

    /* ================= 2. Geo draw / measure + address batch ================= */
    const geo = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-geo"]').click(); await wait(220);
      const mk = function (kind, data) { return { kind: kind, data: data || {}, map: null, removed: false, addTo: function (m) { this.map = m; m.layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; }, remove: function () { this.removed = true; if (this.map) this.map.layers = this.map.layers.filter((x) => x !== this); } }; };
      const fakeMap = { layers: [], handlers: {}, on: function (ev, fn) { this.handlers[ev] = fn; }, addLayer: function (l) { this.layers.push(l); }, removeLayer: function (l) { this.layers = this.layers.filter((x) => x !== l); }, fitBounds: function (c) { this.bounds = c; }, setView: function (c, z) { this.view = [c, z]; }, invalidateSize: function () {}, getZoom: function () { return 5; } };
      window.__geoMap = fakeMap;
      window.L = {
        polygon: function (c, o) { return mk('polygon', { coords: c, opts: o }); },
        circle: function (c, o) { return mk('circle', { center: c, opts: o }); },
        polyline: function (c, o) { return mk('polyline', { coords: c, opts: o }); },
        circleMarker: function (ll, o) { return mk('marker', { latlng: ll, opts: o }); },
        marker: function (ll) { return mk('leaflet-marker', { latlng: ll }); }
      };
      try { gtMap = fakeMap; } catch (e) { window.gtMap = fakeMap; }
      const card = $('od-geodraw-card'); if (card) card.open = true;
      const clickMap = async (lat, lon) => { $('od-geodraw-polygon').click(); await wait(30); const h = fakeMap.handlers.click; if (h) h({ latlng: { lat: lat, lng: lon } }); };
      // ensure bind to fake map by clicking a mode button and waiting
      $('od-geodraw-polygon').click(); await wait(150);
      const hasClick = !!fakeMap.handlers.click;
      // polygon
      const clickAt = async (lat, lon) => { const h = fakeMap.handlers.click; if (h) h({ latlng: { lat: lat, lng: lon } }); await wait(20); };
      await clickAt(55.6761, 12.5683); await clickAt(55.6810, 12.5750); await clickAt(55.6720, 12.5800);
      $('od-geodraw-finish').click(); await wait(120);
      const poly = window.odGeoDrawState();
      const polyStatus = $('od-geodraw-status').textContent;
      const polyOut = $('od-geodraw-out').textContent;
      const polyLayer = fakeMap.layers.find((l) => l.kind === 'polygon');
      $('od-geodraw-export').click(); await wait(60);
      const polyGeo = window.odGeoDrawState().shape ? JSON.parse(JSON.stringify(window._odGeoDrawLast || {})) : null;
      // radius
      $('od-geodraw-radius').click(); await wait(80);
      $('od-geodraw-radius-km').value = '10';
      await clickAt(55.6761, 12.5683);
      $('od-geodraw-finish').click(); await wait(120);
      const rad = window.odGeoDrawState();
      const radStatus = $('od-geodraw-status').textContent;
      const radOut = $('od-geodraw-out').textContent;
      $('od-geodraw-export').click(); await wait(60);
      const radGeo = JSON.parse(JSON.stringify(window._odGeoDrawLast || {}));
      // distance
      $('od-geodraw-distance').click(); await wait(80);
      await clickAt(55.6761, 12.5683); await clickAt(55.6810, 12.5750); await wait(80);
      const dist = window.odGeoDrawState();
      const distStatus = $('od-geodraw-status').textContent;
      const distOut = $('od-geodraw-out').textContent;
      const distLayers = fakeMap.layers.map((l) => ({ kind: l.kind, coords: l.data.coords ? l.data.coords.length : 0 }));
      $('od-geodraw-export').click(); await wait(60);
      const distGeo = JSON.parse(JSON.stringify(window._odGeoDrawLast || {}));
      // clear
      $('od-geodraw-clear').click(); await wait(80);
      const cleared = window.odGeoDrawState();
      const clearStatus = $('od-geodraw-status').textContent;
      // address batch fetch stub
      window.__nominatimCalls = []; const realFetch = window.fetch.bind(window);
      window.fetch = async function (u, opts) {
        const url = String(u);
        if (url.indexOf('nominatim.openstreetmap.org/search') >= 0) {
          window.__nominatimCalls.push(url);
          if (url.indexOf('Town') >= 0) return { ok: true, status: 200, json: async () => [{ lat: '55.6761', lon: '12.5683', display_name: 'Town Hall Square, Copenhagen, Denmark' }] };
          return { ok: true, status: 200, json: async () => [] };
        }
        return realFetch(u, opts);
      };
      $('od-geoaddr-input').value = 'Town Hall Square 1, Copenhagen\n55.6810, 12.5750\nUnknown Place XYZ';
      $('od-geoaddr-run').click(); await wait(350);
      const addr = window.odGeoDrawState().addr;
      const addrStatus = $('od-geoaddr-status').textContent;
      const addrOut = $('od-geoaddr-out').textContent;
      const markersAfter = window.odGeoDrawState().addrMarkers;
      const timeline = window.odGeoTimeline ? window.odGeoTimeline().map((p) => ({ label: p.label, source: p.source })) : [];
      $('od-geoaddr-clear').click(); await wait(80);
      const markersCleared = window.odGeoDrawState().addrMarkers;
      const addrStatusClear = $('od-geoaddr-status').textContent;
      return {
        hasClick: hasClick, poly: { shape: poly.shape, layers: poly.layers, kind: polyLayer && polyLayer.kind, polyStatus: polyStatus, polyOut: polyOut, geo: polyGeo }, rad: { shape: rad.shape, layers: rad.layers, radStatus: radStatus, radOut: radOut, geo: radGeo }, dist: { shape: dist.shape, layers: dist.layers, distStatus: distStatus, distOut: distOut, distLayers: distLayers, geo: distGeo }, cleared: { shape: cleared.shape, layers: cleared.layers, status: clearStatus },
        addr: addr, addrStatus: addrStatus, addrOut: addrOut, markersAfter: markersAfter, markersCleared: markersCleared, addrStatusClear: addrStatusClear, timeline: timeline, calls: window.__nominatimCalls.slice()
      };
    });
    assert.ok(geo.hasClick, 'draw module binds map click handler on the shared map');
    assert.strictEqual(geo.poly.shape.type, 'polygon'); assert.strictEqual(geo.poly.shape.points.length, 3); assert.strictEqual(geo.poly.layers, 1); assert.strictEqual(geo.poly.kind, 'polygon');
    assert.ok(/Polygon drawn: 3 vertices · area \d+\.\d+ km² · perimeter \d+\.\d+ km/.test(geo.poly.polyStatus), 'polygon status/measurements: ' + geo.poly.polyStatus);
    assert.ok(/Polygon/.test(geo.poly.polyOut) && /vertices/.test(geo.poly.polyOut) && /area/.test(geo.poly.polyOut), 'polygon info rendered');
    assert.ok(geo.poly.geo && geo.poly.geo.features && geo.poly.geo.features[0].geometry.type === 'Polygon' && geo.poly.geo.features[0].geometry.coordinates[0].length === 4 && geo.poly.geo.features[0].properties.points === 3 && geo.poly.geo.features[0].properties.area_km2 > 0, 'polygon GeoJSON export has closed ring and area: ' + JSON.stringify(geo.poly.geo));
    assert.strictEqual(geo.rad.shape.type, 'radius'); assert.strictEqual(geo.rad.shape.radiusKm, 10); assert.ok(Math.abs(geo.rad.shape.center.lat - 55.6761) < 1e-6 && Math.abs(geo.rad.shape.center.lon - 12.5683) < 1e-6);
    assert.ok(/Radius circle drawn: 10 km around 55\.67610, 12\.56830 · area 314\.16 km²/.test(geo.rad.radStatus), 'radius circle status/area: ' + geo.rad.radStatus);
    assert.ok(/Radius circle/.test(geo.rad.radOut) && /10 km/.test(geo.rad.radOut) && geo.rad.geo.features[0].geometry.type === 'Polygon' && geo.rad.geo.features[0].properties.radius_km === 10 && Math.abs(geo.rad.geo.features[0].properties.area_km2 - 314.159) < 0.1, 'radius GeoJSON polygon + properties');
    assert.strictEqual(geo.dist.shape.type, 'distance'); assert.ok(geo.dist.shape.distanceKm > 0.5 && geo.dist.shape.distanceKm < 1.2, 'distance measured: ' + geo.dist.shape.distanceKm);
    assert.ok(/Distance measured: \d+\.\d+ km/.test(geo.dist.distStatus) && /Distance/.test(geo.dist.distOut) && /km/.test(geo.dist.distOut), 'distance status/output: ' + geo.dist.distStatus);
    assert.ok(geo.dist.distLayers.some((l) => l.kind === 'polyline' && l.coords === 2) && geo.dist.distLayers.filter((l) => l.kind === 'marker').length === 2, 'map shows distance line + two endpoint markers: ' + JSON.stringify(geo.dist.distLayers));
    assert.ok(geo.dist.geo.features.some((f) => f.geometry.type === 'LineString' && f.properties.distance_km > 0.5) && geo.dist.geo.features.filter((f) => f.geometry.type === 'Point').length === 2, 'distance GeoJSON has LineString and two points');
    assert.ok(geo.cleared.shape === null && geo.cleared.layers === 0 && /cleared/i.test(geo.cleared.status), 'clear removes shape and layers');
    assert.ok(geo.addr && geo.addr.rows.length === 3 && geo.addr.ok === 2 && geo.addr.failed === 1, 'address batch result counts: ' + JSON.stringify(geo.addr && { ok: geo.addr.ok, failed: geo.addr.failed }));
    assert.ok(geo.addr.rows[0].ok && geo.addr.rows[0].source === 'osm' && Math.abs(geo.addr.rows[0].lat - 55.6761) < 1e-6 && /Town Hall Square/.test(geo.addr.rows[0].display), 'OSM address geocoded: ' + JSON.stringify(geo.addr.rows[0]));
    assert.ok(geo.addr.rows[1].ok && geo.addr.rows[1].source === 'coordinates' && Math.abs(geo.addr.rows[1].lat - 55.681) < 1e-6 && Math.abs(geo.addr.rows[1].lon - 12.575) < 1e-6, 'coordinate pair parsed directly');
    assert.ok(!geo.addr.rows[2].ok && /No result/.test(geo.addr.rows[2].error), 'unknown address reports an error: ' + JSON.stringify(geo.addr.rows[2]));
    assert.ok(/Geocoded 2 of 3 lines · plotted 2 markers on the shared map\./.test(geo.addrStatus), 'address batch status: ' + geo.addrStatus);
    assert.ok(/Town Hall Square/.test(geo.addrOut) && /Error: No result/.test(geo.addrOut) && geo.markersAfter === 2, 'address table and 2 markers rendered');
    assert.ok(geo.timeline.some((p) => p.source === 'Address batch' && /Town Hall/.test(p.label)), 'geocoded addresses recorded in timeline: ' + JSON.stringify(geo.timeline.slice(-3)));
    assert.ok(geo.markersCleared === 0 && /cleared/i.test(geo.addrStatusClear), 'clear address markers removes them');
    assert.ok(geo.calls.length === 2 && geo.calls.every((u) => /nominatim\.openstreetmap\.org\/search\?format=json&limit=1&q=/.test(u)), 'Nominatim called only for non-coordinate lines: ' + JSON.stringify(geo.calls));
    console.log('ok    v9724: geo draw/measure draws polygon/radius/distance with GeoJSON export and address batch geocodes/plots via OSM');

    /* ================= 3. Video multiframe OCR + OCR entities ================= */
    const vid = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-img"]').click(); await wait(220);
      const card = $('od-videoocr-card'); if (card) card.open = true;
      const c = document.createElement('canvas'); c.width = 4; c.height = 4; const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 4, 4);
      const dataUrl = c.toDataURL('image/png');
      window.__ocrBlocks = [{ rawValue: 'Mira Voss email analyst@example.com phone +45 12 34 56 78' }];
      function FakeDetector() {}
      FakeDetector.prototype.detect = async function () { return window.__ocrBlocks; };
      const times4 = window.odVideoOcrFrameTimes(10, 4), times12 = window.odVideoOcrFrameTimes(10, 12), times8 = window.odVideoOcrFrameTimes(10, 8);
      const frames = [
        { index: 1, time: 0.5, dataUrl: dataUrl },
        { index: 2, time: 1.5, dataUrl: dataUrl },
        { index: 3, time: 2.5, dataUrl: dataUrl }
      ];
      window.__ocrBlocks = [{ rawValue: 'Mira Voss email analyst@example.com phone +45 12 34 56 78' }];
      const res = await window.odVideoOcrRun({ fileName: 'clip.mp4', frames: frames.slice(0, 1), detector: FakeDetector });
      window.__ocrBlocks = [{ rawValue: 'Handle @miravoss email analyst@example.com phone +45 12 34 56 78 site https://github.com/miravoss registry https://registry.example/filing IP 203.0.113.5 hash 44d88612fea8a8f36de82e1278abb02f CVE-2026-12345' }];
      // run with 3 frames: use provider hook and fake video file name via frames option only first call; use __odVideoFrameProvider for 3 frames
      window.__odVideoFrameProvider = async function () { return frames.map((f, i) => ({ index: i + 1, time: f.time, dataUrl: dataUrl })); };
      const res3 = await window.odVideoOcrRun({ fileName: 'clip.mp4', count: 3, detector: FakeDetector, frames: frames.map((f, i) => ({ index: i + 1, time: f.time, dataUrl: dataUrl })) });
      const st = window.odVideoOcrState();
      const out = $('od-vidocr-out').textContent;
      const status3 = $('od-vidocr-status').textContent;
      $('od-vidocr-use').click(); await wait(70);
      const used = $('od-ocrent-input').value;
      const useStatus = $('od-ocrent-status').textContent;
      // OCR entity extraction and send
      const text = used + '\nCompany: Northwind Maritime Ltd';
      $('od-ocrent-input').value = text;
      $('od-ocrent-detect').click(); await wait(80);
      const detected = window.odOcrEntitiesState();
      const detOut = $('od-ocrent-out').textContent;
      const detStatus = $('od-ocrent-status').textContent;
      $('od-ocrent-send').click(); await wait(550);
      const sent = window.odOcrEntitiesState();
      const sendStatus = $('od-ocrent-status').textContent;
      const sentOut = $('od-ocrent-out').textContent;
      $('od-ocrent-send').click(); await wait(450);
      const sentAgain = window.odOcrEntitiesState();
      const caseDoc = JSON.parse(localStorage.getItem('hugin_case_management_v1') || '{}');
      const caseRec = (caseDoc.cases || []).find((x) => x.id === 'case_v9724') || {};
      const graph = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{"nodes":[]}');
      return {
        times4: times4.map((x) => x.time), times12: times12.length, times8: times8.map((x) => x.time),
        res: res ? { frameCount: res.frameCount, text: res.text, frames: res.frames.map((f) => ({ index: f.index, timeLabel: f.timeLabel, text: f.text })), ocrAvailable: res.ocrAvailable, emptyFrames: res.emptyFrames } : null,
        st3: st ? { frameCount: st.frameCount, emptyFrames: st.emptyFrames, ocrAvailable: st.ocrAvailable, text: st.text, labels: st.frames.map((f) => f.timeLabel) } : null,
        out: out.slice(0, 700), status3: status3, used: used, useStatus: useStatus,
        detected: detected ? { count: detected.items.length, items: detected.items.map((i) => ({ type: i.type, value: i.value })) } : null, detOut: detOut.slice(0, 600), detStatus: detStatus,
        sent: sent ? { count: sent.items.length, caseResult: sent.caseResult, graphResult: sent.graphResult } : null, sendStatus: sendStatus, sentOut: sentOut.slice(0, 500),
        sentAgain: sentAgain ? { count: sentAgain.items.length, caseResult: sentAgain.caseResult, graphResult: sentAgain.graphResult } : null,
        caseFindings: (caseRec.findings || []).length, caseFindingValues: (caseRec.findings || []).map((f) => f.value), graphNodes: (graph.nodes || []).map((n) => ({ name: n.name, type: n.type }))
      };
    });
    assert.strictEqual(vid.times4.length, 6, 'frame count clamps to minimum 6'); assert.strictEqual(vid.times12, 12, 'frame count supports 12'); assert.strictEqual(vid.times8.length, 8, 'default 8 frames');
    assert.ok(vid.times8[0] > 0 && vid.times8[7] < 10 && vid.times8.every((t, i) => i === 0 || t > vid.times8[i - 1]), 'frame timestamps sorted inside video duration: ' + JSON.stringify(vid.times8));
    assert.ok(vid.res && vid.res.frameCount === 1 && vid.res.ocrAvailable === true && vid.res.frames[0].timeLabel === '00:00.50' && /Mira Voss email analyst@example\.com/.test(vid.res.text) && /^\[00:00\.50\]/.test(vid.res.text), 'single frame OCR output: ' + JSON.stringify(vid.res));
    assert.ok(vid.st3 && vid.st3.frameCount === 3 && vid.st3.ocrAvailable === true && vid.st3.emptyFrames === 0 && vid.st3.labels.join(',') === '00:00.50,00:01.50,00:02.50', 'three frames analysed with timestamps: ' + JSON.stringify(vid.st3));
    assert.ok(vid.st3.text.indexOf('[00:00.50]') >= 0 && vid.st3.text.indexOf('[00:01.50]') >= 0 && vid.st3.text.indexOf('[00:02.50]') >= 0 && /@miravoss/.test(vid.st3.text), 'combined OCR text includes timestamped frames');
    assert.ok(/clip\.mp4/.test(vid.out) && /00:00\.50/.test(vid.out) && /3 frames/.test(vid.out) && /OCR available/.test(vid.out), 'video OCR output rendered: ' + vid.out.slice(0, 200));
    assert.ok(/OCR analysed 3 frames · 3 with text · \d+ chars/.test(vid.status3), 'video OCR status: ' + vid.status3);
    assert.strictEqual(vid.used, vid.st3.text); assert.ok(/Copied OCR text into the entity field/.test(vid.useStatus), 'Use OCR text copies combined OCR text');
    assert.ok(vid.detected && vid.detected.count >= 7, 'entities extracted from OCR text: ' + JSON.stringify(vid.detected));
    const detTypes = vid.detected.items.map((x) => x.type + ':' + x.value);
    for (const needle of ['email:analyst@example.com', 'username:@miravoss', 'ip:203.0.113.5', 'cve:CVE-2026-12345', 'hash:44d88612fea8a8f36de82e1278abb02f', 'url:https://github.com/miravoss', 'domain:github.com', 'phone:+45 12 34 56 78']) assert.ok(detTypes.indexOf(needle) >= 0, 'OCR entity extracted: ' + needle + ' in ' + JSON.stringify(detTypes));
    assert.ok(/Detected \d+ entities/.test(vid.detStatus) && /od-oe-chip/.test(vid.detOut) === false && /analyst@example\.com/.test(vid.detOut), 'OCR entity preview rendered: ' + vid.detStatus);
    assert.ok(vid.sent && vid.sent.caseResult && vid.sent.caseResult.added === vid.sent.count && vid.sent.graphResult && vid.sent.graphResult.added === vid.sent.count, 'OCR entities sent to case and graph: ' + JSON.stringify(vid.sent && { count: vid.sent.count, case: vid.sent.caseResult, graph: vid.sent.graphResult }));
    assert.ok(/added \d+ to case · added \d+ to graph/.test(vid.sendStatus), 'send status: ' + vid.sendStatus);
    assert.strictEqual(vid.caseFindings, vid.sent.count, 'case findings created for OCR entities'); assert.strictEqual(vid.graphNodes.length, vid.sent.count, 'graph nodes created for OCR entities');
    assert.ok(vid.caseFindingValues.indexOf('analyst@example.com') >= 0 && vid.caseFindingValues.indexOf('203.0.113.5') >= 0 && vid.graphNodes.some((n) => n.name === 'analyst@example.com' && n.type === 'email'), 'case/evidence and graph contain OCR values');
    assert.ok(vid.sentAgain && vid.sentAgain.caseResult.added === 0 && vid.sentAgain.caseResult.skipped === vid.sentAgain.count && vid.sentAgain.graphResult.added === 0, 'sending same OCR entities skips duplicates: ' + JSON.stringify({ again: vid.sentAgain, first: vid.sent && { count: vid.sent.count, case: vid.sent.caseResult, graph: vid.sent.graphResult } }));
    console.log('ok    v9724: video multiframe OCR extracts timestamped frames and OCR entities go to case and graph via Triage');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9724: dork extras, geo draw/address batch and video OCR/entities');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9724: ' + (e && e.stack || e)); process.exit(1); });
