/* v9.721: Geo timeline playback + case layer, graph provenance/analytics and identity profile monitoring. */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'Hugin.html');
const html = fs.readFileSync(FILE, 'utf8');

assert.ok(html.indexOf('id="od-geo-extras-card"') >= 0 && html.indexOf('odGeoShowCaseLayer') >= 0, 'geo timeline/case layer card and module in build');
assert.ok(html.indexOf('id="od-gra-card"') >= 0 && html.indexOf('odGraphAnalytics') >= 0, 'graph provenance/analytics card and module in build');
assert.ok(html.indexOf('id="od-idmon-card"') >= 0 && html.indexOf('odProfileWatchCheckAll') >= 0, 'identity profile monitor card and module in build');

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    v9722: static checks (playwright unavailable)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => {
      try {
        if (window !== window.top) return;
        const now = new Date().toISOString();
        const cases = [
          {
            id: 'case_harbor', title: 'Harbor Case', status: 'open', priority: 'high', owner: 'Analyst', summary: 'Harbor monitoring.', tags: ['geo'],
            createdAt: '2026-05-01T08:00:00Z', updatedAt: '2026-05-02T12:00:00Z', notes: [], links: [], custody: [], snapshots: [], comments: [], tasks: [],
            findings: [
              { id: 'f1', title: 'Harbor sighting', description: 'Seen at 55.6761, 12.5683 on camera', source: 'Witness', confidence: 'high', status: 'verified', url: '', tags: [], relations: [], evidence: [], createdAt: '2026-05-01T10:00:00Z' },
              { id: 'f2', title: 'Warehouse', latitude: 55.6810, longitude: 12.5750, description: 'Warehouse near harbor', source: '', confidence: 'medium', status: 'unverified', url: '', tags: [], relations: [], evidence: [], createdAt: '2026-05-01T11:30:00Z' },
              { id: 'f3', title: 'No coords', description: 'No location here', source: 'Memo', confidence: 'low', status: 'unverified', url: '', tags: [], relations: [], evidence: [], createdAt: '2026-05-01T12:00:00Z' }
            ]
          },
          {
            id: 'case_other', title: 'Other Case', status: 'open', priority: 'normal', owner: 'Analyst', summary: '', tags: [],
            createdAt: now, updatedAt: now, notes: [], links: [], custody: [], snapshots: [], comments: [], tasks: [],
            findings: [
              { id: 'o1', title: 'Site visit', description: 'Site at lat: 56.1629 lon: 10.2039', source: '', confidence: 'medium', status: 'unverified', url: '', tags: [], relations: [], evidence: [], createdAt: now }
            ]
          }
        ];
        const graph = {
          version: 1,
          nodes: [
            { id: 'n1', name: 'Alice', type: 'person', notes: '', createdAt: '2026-01-01T00:00:00Z' },
            { id: 'n2', name: 'Bob', type: 'person', notes: '', createdAt: '2026-01-02T00:00:00Z' },
            { id: 'n3', name: 'acme.example', type: 'domain', notes: '', createdAt: '2026-01-03T00:00:00Z' },
            { id: 'n4', name: 'Evil Corp', type: 'org', notes: '', createdAt: '2026-01-04T00:00:00Z' },
            { id: 'n5', name: 'Bridge', type: 'person', notes: '', createdAt: '2026-01-05T00:00:00Z' },
            { id: 'n6', name: 'Isolated', type: 'other', notes: '', createdAt: '2026-01-06T00:00:00Z' }
          ],
          edges: [
            { id: 'e1', from: 'n1', to: 'n2', label: 'knows', createdAt: '2026-02-01T00:00:00Z' },
            { id: 'e2', from: 'n2', to: 'n3', label: 'owns', createdAt: '2026-02-02T00:00:00Z' },
            { id: 'e3', from: 'n3', to: 'n1', label: 'links', createdAt: '2026-02-03T00:00:00Z' },
            { id: 'e4', from: 'n2', to: 'n4', label: 'director', createdAt: '2026-02-04T00:00:00Z' },
            { id: 'e5', from: 'n4', to: 'n5', label: 'employs', createdAt: '2026-02-05T00:00:00Z' }
          ],
          updatedAt: now
        };
        localStorage.setItem('hugin_eula_v1', JSON.stringify({ version: '1.0', acceptedAt: now }));
        localStorage.setItem('hugin_case_management_v1', JSON.stringify({ version: 2, cases: cases }));
        localStorage.setItem('od-case-active', 'case_harbor');
        localStorage.setItem('hugin_invest_link_v1', JSON.stringify({ caseId: 'case_harbor' }));
        localStorage.setItem('hugin_entity_graph_v1', JSON.stringify(graph));
        ['hugin_geo_timeline_v1', 'hugin_profile_watch_v1', 'hugin_net_diff_v1', 'od_entity_map_snapshots_v1', 'hugin_playbooks_v1', 'hugin_custom_playbooks_v1'].forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    await page.goto('file://' + FILE);
    await page.waitForFunction(() => typeof window.odGeoRecordPoint === 'function' && typeof window.odGraphAnalytics === 'function' && typeof window.odProfileWatchCheck === 'function', null, { timeout: 20000 });
    await page.evaluate(() => { const b = document.getElementById('od-bootscreen'); if (b) b.remove(); });
    await page.waitForTimeout(650);

    /* ================= 1. Geo timeline playback ================= */
    const geoTl = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-geo"]').click(); await wait(220);
      const mkLayer = function (kind, data) {
        return { kind: kind, data: data || {}, map: null, removed: false, addTo: function (m) { this.map = m; m.layers.push(this); return this; }, bindPopup: function (h) { this.popup = h; return this; }, getLatLng: function () { return { lat: this.data.latlng ? this.data.latlng[0] : 0, lng: this.data.latlng ? this.data.latlng[1] : 0 }; }, remove: function () { this.removed = true; if (this.map) this.map.layers = this.map.layers.filter((x) => x !== this); } };
      };
      const fakeMap = { layers: [], addLayer: function (l) { this.layers.push(l); }, removeLayer: function (l) { this.layers = this.layers.filter((x) => x !== l); }, fitBounds: function (c, o) { this.bounds = c; this.boundsOpts = o; }, setView: function (c, z) { this.view = [c, z]; }, invalidateSize: function () {}, getZoom: function () { return 5; } };
      window.__geoMap = fakeMap;
      window.L = {
        polyline: function (c, o) { return mkLayer('polyline', { coords: c, opts: o }); },
        circleMarker: function (ll, o) { return mkLayer('marker', { latlng: ll, opts: o }); },
        marker: function (ll) { return mkLayer('leaflet-marker', { latlng: ll }); }
      };
      try { gtMap = fakeMap; } catch (e) { window.gtMap = fakeMap; }
      const card = $('od-geo-extras-card'); if (card) card.open = true;

      // automatic recording through shared map marker function
      gtAddMarker({ latitude: 55.7, longitude: 12.6, city: 'Copenhagen', country: 'Denmark' }, 'Auto point');
      await wait(80);
      const auto = window.odGeoState().timeline;
      const autoStatus = $('od-geo-tl-status').textContent;
      // clear map resets timeline
      gtClearMap(); await wait(80);
      const afterClear = window.odGeoTimeline().length;
      const clearStatus = $('od-geo-tl-status').textContent;

      function localInput(iso, plusMs) { const d = new Date(Date.parse(iso) + (plusMs || 0)); const p = (n) => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
      const a = window.odGeoRecordPoint({ lat: 55.6761, lon: 12.5683, label: 'Alpha', at: '2026-05-01T09:00:00Z', source: 'lookup' });
      const b = window.odGeoRecordPoint({ lat: 55.6810, lon: 12.5750, label: 'Bravo', at: '2026-05-01T10:00:00Z', source: 'lookup' });
      const c = window.odGeoRecordPoint({ lat: 56.1629, lon: 10.2039, label: 'Charlie', at: '2026-05-02T12:00:00Z', source: 'manual' });
      const d = window.odGeoRecordPoint({ lat: 57.0000, lon: 10.0000, label: 'Delta', at: '2026-05-03T12:00:00Z', source: 'manual' });
      const bad = window.odGeoRecordPoint({ lat: 200, lon: 12, label: 'Bad' });
      $('od-geo-tl-from').value = localInput('2026-05-01T09:00:00Z', -60000);
      $('od-geo-tl-to').value = localInput('2026-05-01T10:00:00Z', 60000);
      $('od-geo-tl-apply').click(); await wait(80);
      const ranged = window.odGeoState();
      const rangedStatus = $('od-geo-tl-status').textContent;
      const listText = $('od-geo-tl-list').textContent;

      // step to first point
      $('od-geo-tl-step').click(); await wait(120);
      const step1 = window.odGeoState();
      const map1 = fakeMap.layers.slice();
      const status1 = $('od-geo-tl-status').textContent;
      // step to second point
      $('od-geo-tl-step').click(); await wait(120);
      const step2 = window.odGeoState();
      const map2 = fakeMap.layers.slice();
      const status2 = $('od-geo-tl-status').textContent;
      const bounds2 = fakeMap.bounds;
      // play from reset
      $('od-geo-tl-reset').click(); await wait(80);
      const afterReset = window.odGeoState();
      const resetStatus = $('od-geo-tl-status').textContent;
      $('od-geo-tl-speed').value = '250';
      $('od-geo-tl-play').click(); await wait(120);
      const playingNow = window.odGeoState();
      const playLabel = $('od-geo-tl-play').textContent;
      await wait(650);
      const afterPlay = window.odGeoState();
      const playLabelAfter = $('od-geo-tl-play').textContent;
      const statusAfterPlay = $('od-geo-tl-status').textContent;
      // clear date range -> all points in range
      $('od-geo-tl-from').value = ''; $('od-geo-tl-to').value = '';
      $('od-geo-tl-apply').click(); await wait(80);
      const allRange = window.odGeoState();

      return {
        auto: auto, autoStatus: autoStatus, afterClear: afterClear, clearStatus: clearStatus, bad: bad,
        recorded: [a && a.label, b && b.label, c && c.label, d && d.label],
        ranged: { rangeCount: ranged.range.length, rangeLabels: ranged.range.map((p) => p.label), index: ranged.index, playing: ranged.playing },
        rangedStatus: rangedStatus, listText: listText,
        step1: { index: step1.index, layers: step1.playbackLayers, status: status1, markers: map1.filter((l) => l.kind === 'marker').length, polylines: map1.filter((l) => l.kind === 'polyline').length, bounds: fakeMap.bounds ? map1.length : 0 },
        step2: { index: step2.index, layers: step2.playbackLayers, status: status2, markers: map2.filter((l) => l.kind === 'marker').length, polylines: map2.filter((l) => l.kind === 'polyline').length, polyCoords: (map2.find((l) => l.kind === 'polyline') || { data: {} }).data.coords || [], current: (map2.find((l) => l.kind === 'marker' && l.data.latlng[0] === 55.681) || { popup: '' }).popup || '' },
        bounds2: bounds2,
        afterReset: { index: afterReset.index, layers: afterReset.playbackLayers }, resetStatus: resetStatus,
        playingNow: { playing: playingNow.playing, index: playingNow.index, layers: playingNow.playbackLayers, playLabel: playLabel },
        afterPlay: { playing: afterPlay.playing, index: afterPlay.index, layers: afterPlay.playbackLayers, playLabel: playLabelAfter, status: statusAfterPlay, markers: fakeMap.layers.filter((l) => l.kind === 'marker').length, polylines: fakeMap.layers.filter((l) => l.kind === 'polyline').length },
        allRange: { rangeCount: allRange.range.length, rangeLabels: allRange.range.map((p) => p.label) }
      };
    });
    assert.strictEqual(geoTl.auto.length, 1, 'gtAddMarker automatically records a timeline point');
    assert.ok(geoTl.auto[0].label.indexOf('Auto point') === 0 && /Copenhagen/.test(geoTl.auto[0].label) && Math.abs(geoTl.auto[0].lat - 55.7) < 1e-6, 'automatic timeline point keeps label/city/coords: ' + JSON.stringify(geoTl.auto[0]));
    assert.ok(/1 stored/.test(geoTl.autoStatus), 'timeline status reports stored point: ' + geoTl.autoStatus);
    assert.strictEqual(geoTl.afterClear, 0, 'gtClearMap clears timeline');
    assert.ok(/No timeline points yet/.test(geoTl.clearStatus), 'clear status: ' + geoTl.clearStatus);
    assert.strictEqual(geoTl.bad, null, 'invalid coordinates are rejected');
    assert.deepStrictEqual(geoTl.recorded, ['Alpha', 'Bravo', 'Charlie', 'Delta'], 'valid points recorded with labels');
    assert.deepStrictEqual(geoTl.ranged, { rangeCount: 2, rangeLabels: ['Alpha', 'Bravo'], index: 0, playing: false }, 'date range filters timeline points: ' + JSON.stringify(geoTl.ranged));
    assert.ok(/Timeline: 0\/2 shown/.test(geoTl.rangedStatus) && /4 stored/.test(geoTl.rangedStatus), 'ranged status before playback: ' + geoTl.rangedStatus);
    assert.ok(/Alpha/.test(geoTl.listText) && /Bravo/.test(geoTl.listText) && !/Charlie/.test(geoTl.listText), 'timeline list shows only range points');
    assert.deepStrictEqual({ index: geoTl.step1.index, layers: geoTl.step1.layers, markers: geoTl.step1.markers, polylines: geoTl.step1.polylines }, { index: 0, layers: 1, markers: 1, polylines: 0 }, 'first step shows only first marker: ' + JSON.stringify(geoTl.step1));
    assert.ok(/1\/2 shown/.test(geoTl.step1.status) && /Alpha/.test(geoTl.step1.status), 'first step status: ' + geoTl.step1.status);
    assert.deepStrictEqual({ index: geoTl.step2.index, layers: geoTl.step2.layers, markers: geoTl.step2.markers, polylines: geoTl.step2.polylines }, { index: 1, layers: 3, markers: 2, polylines: 1 }, 'second step shows two markers and a route line: ' + JSON.stringify(geoTl.step2));
    assert.deepStrictEqual(geoTl.step2.polyCoords.map((c) => c[0]), [55.6761, 55.681], 'playback polyline follows chronological coordinates: ' + JSON.stringify(geoTl.step2.polyCoords));
    assert.ok(/2\/2 shown/.test(geoTl.step2.status) && /Bravo/.test(geoTl.step2.status) && /Bravo/.test(geoTl.step2.current) && /2026-05-01 \d{2}:\d{2}:\d{2}/.test(geoTl.step2.current), 'second step status/popup: ' + geoTl.step2.status + ' | ' + geoTl.step2.current);
    assert.ok(Array.isArray(geoTl.bounds2) && geoTl.bounds2.length === 2, 'playback fits map bounds to range points');
    assert.deepStrictEqual({ index: geoTl.afterReset.index, layers: geoTl.afterReset.layers }, { index: 0, layers: 0 }, 'reset clears playback layers and rewinds');
    assert.ok(/0\/2 shown/.test(geoTl.resetStatus), 'reset status: ' + geoTl.resetStatus);
    assert.ok(geoTl.playingNow.playing === true && geoTl.playingNow.index === 0 && geoTl.playingNow.layers === 1 && geoTl.playingNow.playLabel === 'Pause', 'play starts from first point with Pause button: ' + JSON.stringify(geoTl.playingNow));
    assert.ok(geoTl.afterPlay.playing === false && geoTl.afterPlay.index === 1 && geoTl.afterPlay.layers === 3 && geoTl.afterPlay.playLabel === 'Play', 'play advances automatically and stops at the end: ' + JSON.stringify(geoTl.afterPlay));
    assert.ok(geoTl.afterPlay.markers === 2 && geoTl.afterPlay.polylines === 1 && /2\/2 shown/.test(geoTl.afterPlay.status), 'playback ends with all range points shown: ' + geoTl.afterPlay.status);
    assert.deepStrictEqual(geoTl.allRange, { rangeCount: 4, rangeLabels: ['Alpha', 'Bravo', 'Charlie', 'Delta'] }, 'clearing date inputs restores full range');
    console.log('ok    v9722: geo timeline records shared-map points, filters by date range, steps/plays markers and polyline');

    /* ================= 1b. Geo case layer ================= */
    const geoCase = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.odGeoPlayReset();
      const sel = $('od-geo-case-sel');
      const options = Array.from(sel.options).map((o) => ({ v: o.value, t: o.textContent }));
      sel.value = 'case_harbor';
      $('od-geo-case-show').click(); await wait(220);
      const st1 = window.odGeoState();
      const map = window.__geoMap;
      const mapMarkers1 = map.layers.filter((l) => l.kind === 'marker');
      const popups = mapMarkers1.map((m) => m.popup || '');
      const status1 = $('od-geo-case-status').textContent;
      const count1 = $('od-geo-tl-count').textContent;
      // hide
      $('od-geo-case-hide').click(); await wait(80);
      const stHide = window.odGeoState();
      const statusHide = $('od-geo-case-status').textContent;
      // show again and export
      $('od-geo-case-show').click(); await wait(180);
      $('od-geo-case-export').click(); await wait(80);
      const stShow = window.odGeoState();
      const geo = stShow.lastCaseGeoJSON;
      const statusExport = $('od-geo-case-status').textContent;
      // second case from lat:/lon: description
      sel.value = 'case_other';
      $('od-geo-case-show').click(); await wait(180);
      const stOther = window.odGeoState();
      const statusOther = $('od-geo-case-status').textContent;
      return {
        options: options, st1: { count: st1.casePoints.length, points: st1.casePoints.map((p) => ({ title: p.title, lat: p.lat, lon: p.lon, source: p.source, confidence: p.confidence })), caseLayers: st1.caseLayers, caseId: st1.caseId, caseTitle: st1.caseTitle },
        mapMarkers: mapMarkers1.length, popups: popups, status1: status1, count1: count1,
        stHide: { caseLayers: stHide.caseLayers, casePoints: stHide.casePoints.length }, statusHide: statusHide,
        geo: geo, statusExport: statusExport, stShowLayers: stShow.caseLayers,
        stOther: { count: stOther.casePoints.length, points: stOther.casePoints.map((p) => ({ title: p.title, lat: p.lat, lon: p.lon })), caseTitle: stOther.caseTitle }, statusOther: statusOther
      };
    });
    assert.ok(geoCase.options.some((o) => o.v === 'case_harbor' && /Harbor Case/.test(o.t)) && geoCase.options.some((o) => o.v === 'case_other'), 'case selector lists cases: ' + JSON.stringify(geoCase.options));
    assert.deepStrictEqual({ count: geoCase.st1.count, caseId: geoCase.st1.caseId, caseTitle: geoCase.st1.caseTitle, caseLayers: geoCase.st1.caseLayers, mapMarkers: geoCase.mapMarkers }, { count: 2, caseId: 'case_harbor', caseTitle: 'Harbor Case', caseLayers: 2, mapMarkers: 2 }, 'show case layer draws geocoded findings only: ' + JSON.stringify(geoCase.st1));
    const p1 = geoCase.st1.points.find((p) => p.title === 'Harbor sighting');
    const p2 = geoCase.st1.points.find((p) => p.title === 'Warehouse');
    assert.ok(p1 && Math.abs(p1.lat - 55.6761) < 1e-6 && Math.abs(p1.lon - 12.5683) < 1e-6 && p1.source === 'Witness' && p1.confidence === 'high', 'geocodes coordinates from finding description: ' + JSON.stringify(p1));
    assert.ok(p2 && Math.abs(p2.lat - 55.681) < 1e-6 && Math.abs(p2.lon - 12.575) < 1e-6 && p2.confidence === 'medium', 'uses direct finding latitude/longitude fields: ' + JSON.stringify(p2));
    assert.ok(geoCase.popups.some((x) => /Harbor sighting/.test(x) && /Harbor Case/.test(x) && /55\.67610/.test(x)) && geoCase.popups.some((x) => /Warehouse/.test(x)), 'case layer popups show title/coords/case: ' + JSON.stringify(geoCase.popups));
    assert.ok(/2 geocoded findings from Harbor Case \(3 findings scanned\)/.test(geoCase.status1) && geoCase.count1 === '4', 'case layer status and timeline badge: ' + geoCase.status1 + ' / ' + geoCase.count1);
    assert.ok(geoCase.stHide.caseLayers === 0 && geoCase.stHide.casePoints === 0 && /hidden/i.test(geoCase.statusHide), 'hide layer removes case markers');
    assert.strictEqual(geoCase.stShowLayers, 2, 'show again adds two case markers');
    assert.ok(geoCase.geo && geoCase.geo.type === 'FeatureCollection' && geoCase.geo.features.length === 2, 'GeoJSON export has two features');
    const feat = geoCase.geo.features.find((f) => f.properties.title === 'Harbor sighting');
    assert.ok(feat && feat.geometry.type === 'Point' && Math.abs(feat.geometry.coordinates[0] - 12.5683) < 1e-6 && Math.abs(feat.geometry.coordinates[1] - 55.6761) < 1e-6 && feat.properties.caseId === 'case_harbor' && feat.properties.caseTitle === 'Harbor Case' && feat.properties.confidence === 'high', 'GeoJSON feature geometry/properties: ' + JSON.stringify(feat));
    assert.ok(/Exported 2 case layer points as GeoJSON/.test(geoCase.statusExport), 'export status: ' + geoCase.statusExport);
    assert.ok(geoCase.stOther.count === 1 && geoCase.stOther.caseTitle === 'Other Case' && Math.abs(geoCase.stOther.points[0].lat - 56.1629) < 1e-6 && Math.abs(geoCase.stOther.points[0].lon - 10.2039) < 1e-6 && /1 geocoded finding from Other Case/.test(geoCase.statusOther), 'parses lat:/lon: descriptions and switches cases: ' + JSON.stringify(geoCase.stOther) + ' / ' + geoCase.statusOther);
    console.log('ok    v9722: active-case geocoded findings layer draws separate markers, popups and GeoJSON export');

    /* ================= 2. Graph provenance & analytics ================= */
    const gra = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-er-i18n="tab"]').click(); await wait(300);
      const card = $('od-gra-card'); if (card) card.open = true;
      $('od-gra-prov-refresh').click(); await wait(100);
      const before = window.odGraphProvenanceList().map((e) => ({ id: e.id, from: e.from, to: e.to, label: e.label, source: e.source, confidence: e.confidence }));
      // analytics before adding edge
      $('od-gra-analytics-run').click(); await wait(100);
      const a1 = window._odGraphAnalytics;
      const analyticsHtml1 = $('od-gra-analytics').textContent;
      const badges1 = $('od-gra-count').textContent;
      // add a new edge via the graph form
      $('er-from').value = 'n5'; $('er-to').value = 'n6'; $('er-relation').value = 'linked to';
      const form = $('er-edge-form');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await wait(220);
      const g2 = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}');
      const newEdge = (g2.edges || []).find((e) => e.label === 'linked to') || null;
      // refresh provenance UI and edit e1 through the form
      $('od-gra-prov-refresh').click(); await wait(100);
      const sel = $('od-gra-edge-sel');
      const edgeOptions = Array.from(sel.options).map((o) => ({ v: o.value, t: o.textContent }));
      sel.value = 'e1'; sel.dispatchEvent(new Event('change', { bubbles: true })); await wait(60);
      const loaded = { source: $('od-gra-prov-source').value, hash: $('od-gra-prov-hash').value, confidence: $('od-gra-prov-confidence').value, observed: $('od-gra-prov-observed').value };
      $('od-gra-prov-source').value = 'Registry filing';
      $('od-gra-prov-hash').value = 'abc123hash';
      $('od-gra-prov-confidence').value = 'high';
      $('od-gra-prov-observed').value = '2026-05-01';
      $('od-gra-prov-save').click(); await wait(180);
      const savedStatus = $('od-gra-prov-status').textContent;
      const list = window.odGraphProvenanceList();
      const e1 = list.find((e) => e.id === 'e1') || null;
      const stored = JSON.parse(localStorage.getItem('hugin_entity_graph_v1') || '{}');
      const storedE1 = (stored.edges || []).find((e) => e.id === 'e1') || null;
      const listText = $('od-gra-prov-list').textContent;
      // invalid empty source must not overwrite
      $('od-gra-prov-source').value = ''; $('od-gra-prov-save').click(); await wait(100);
      const invalidStatus = $('od-gra-prov-status').textContent;
      const e1AfterInvalid = window.odGraphProvenanceList().find((e) => e.id === 'e1');
      // direct API set on e2
      const directOk = window.odGraphProvenanceSet('e2', { source: 'Court record', evidenceHash: 'fff999', confidence: 'low', observedAt: '2026-06-01' });
      const directBad = window.odGraphProvenanceSet('e2', { source: '' });
      const e2 = window.odGraphProvenanceList().find((e) => e.id === 'e2');
      // analytics after adding edge and provenance
      const a2 = window.odGraphAnalytics();
      const analyticsHtml2 = $('od-gra-analytics').textContent;
      return {
        before: before, badges1: badges1,
        a1: { nodes: a1.nodes, edges: a1.edges, uniqueEdges: a1.uniqueEdges, density: a1.density, avgDegree: a1.avgDegree, communityCount: a1.communityCount, communities: a1.communities.map((c) => ({ id: c.id, members: c.members.map((m) => m.name) })), top3: a1.topConnected.slice(0, 3).map((r) => ({ name: r.name, degree: r.degree, centrality: r.centrality })), topBetween: a1.topBetweenness.slice(0, 2).map((r) => ({ name: r.name, betweenness: r.betweenness, normalized: r.normalized })), prov: a1.provenance },
        analyticsHtml1: analyticsHtml1.slice(0, 600),
        newEdge: newEdge ? { id: newEdge.id, provenance: newEdge.provenance, from: newEdge.from, to: newEdge.to } : null,
        edgeOptions: edgeOptions, loaded: loaded,
        savedStatus: savedStatus, e1: e1, storedE1: storedE1 ? { provenance: storedE1.provenance } : null, listText: listText,
        invalidStatus: invalidStatus, e1AfterInvalid: e1AfterInvalid ? { source: e1AfterInvalid.source, confidence: e1AfterInvalid.confidence } : null,
        directOk: directOk, directBad: directBad, e2: e2 ? { source: e2.source, evidenceHash: e2.evidenceHash, confidence: e2.confidence, observedAt: e2.observedAt } : null,
        a2: { edges: a2.edges, uniqueEdges: a2.uniqueEdges, density: a2.density, avgDegree: a2.avgDegree, communityCount: a2.communityCount, memberTotal: a2.communities.reduce((s, c) => s + c.members.length, 0), top: a2.topConnected.slice(0, 2).map((r) => ({ name: r.name, degree: r.degree })), topBetween: a2.topBetweenness.slice(0, 2).map((r) => ({ name: r.name, betweenness: r.betweenness })), prov: a2.provenance, hasStats: /With evidence hash/.test(analyticsHtml2) && /High 1 · Medium 1 · Low 1 · Unset 3 · Evidence hash 2 · Source 3/.test(analyticsHtml2) }
      };
    });
    assert.strictEqual(gra.before.length, 5, 'five existing graph edges listed');
    assert.ok(gra.before.every((e) => !e.source), 'existing edges without provenance start empty');
    assert.strictEqual(gra.badges1, '5', 'edge badge count');
    assert.deepStrictEqual({ nodes: gra.a1.nodes, edges: gra.a1.edges, uniqueEdges: gra.a1.uniqueEdges }, { nodes: 6, edges: 5, uniqueEdges: 5 }, 'analytics counts graph size');
    assert.ok(Math.abs(gra.a1.density - 1 / 3) < 1e-9 && Math.abs(gra.a1.avgDegree - 5 / 3) < 1e-9, 'density and average degree: ' + JSON.stringify({ d: gra.a1.density, avg: gra.a1.avgDegree }));
    assert.strictEqual(gra.a1.communityCount, 2, 'isolated node forms a second community: ' + JSON.stringify(gra.a1.communities));
    const commNames = [].concat(...gra.a1.communities.map((c) => c.members));
    assert.ok(commNames.length === 6 && commNames.indexOf('Isolated') >= 0 && commNames.indexOf('Bob') >= 0, 'all nodes assigned to communities');
    assert.deepStrictEqual(gra.a1.top3[0], { name: 'Bob', degree: 3, centrality: 0.6 }, 'top connected entity is Bob with degree 3 and centrality 0.6: ' + JSON.stringify(gra.a1.top3));
    assert.strictEqual(gra.a1.topBetween[0].name, 'Bob', 'Bob has highest betweenness');
    assert.ok(gra.a1.topBetween[0].betweenness > 0 && gra.a1.topBetween[0].normalized > 0, 'betweenness normalized value is positive: ' + JSON.stringify(gra.a1.topBetween[0]));
    assert.deepStrictEqual(gra.a1.prov, { high: 0, medium: 0, low: 0, none: 5, withHash: 0, withSource: 0 }, 'provenance coverage starts unset');
    assert.ok(/Most connected entities/.test(gra.analyticsHtml1) && /Communities \(2\)/.test(gra.analyticsHtml1) && /Isolated/.test(gra.analyticsHtml1) && /Degree/.test(gra.analyticsHtml1), 'analytics render tables and communities: ' + gra.analyticsHtml1);
    assert.ok(gra.newEdge && /^rel_/.test(gra.newEdge.id) && gra.newEdge.provenance && gra.newEdge.provenance.source === 'Manual entry' && gra.newEdge.provenance.confidence === 'medium' && gra.newEdge.provenance.evidenceHash === '' && gra.newEdge.provenance.observedAt, 'new graph edge gets default provenance: ' + JSON.stringify(gra.newEdge));
    assert.ok(gra.edgeOptions.length === 6 && /Alice —knows→ Bob/.test(gra.edgeOptions[0].t) && gra.edgeOptions[0].v === 'e1', 'provenance selector lists relation labels: ' + JSON.stringify(gra.edgeOptions));
    assert.deepStrictEqual(gra.loaded, { source: '', hash: '', confidence: 'medium', observed: '' }, 'unset edge loads empty form');
    assert.strictEqual(gra.e1.source, 'Registry filing'); assert.strictEqual(gra.e1.evidenceHash, 'abc123hash'); assert.strictEqual(gra.e1.confidence, 'high'); assert.strictEqual(gra.e1.observedAt, '2026-05-01');
    assert.ok(gra.e1.updatedAt && gra.storedE1 && gra.storedE1.provenance.source === 'Registry filing' && gra.storedE1.provenance.evidenceHash === 'abc123hash' && gra.storedE1.provenance.confidence === 'high' && gra.storedE1.provenance.observedAt === '2026-05-01' && gra.storedE1.provenance.updatedAt, 'provenance persisted on edge in localStorage: ' + JSON.stringify(gra.storedE1));
    assert.ok(/Saved provenance for "knows" · high confidence/.test(gra.savedStatus) && /abc123hash/.test(gra.savedStatus), 'save status mentions relation and hash: ' + gra.savedStatus);
    assert.ok(/Registry filing/.test(gra.listText) && /abc123hash/.test(gra.listText) && /Manual entry/.test(gra.listText) && /Evidence:/.test(gra.listText), 'provenance list shows source, hash and new edge: ' + gra.listText);
    assert.ok(/Enter a provenance source first/.test(gra.invalidStatus) && gra.e1AfterInvalid.source === 'Registry filing' && gra.e1AfterInvalid.confidence === 'high', 'empty source is rejected without overwriting');
    assert.strictEqual(gra.directOk, true); assert.strictEqual(gra.directBad, false);
    assert.deepStrictEqual(gra.e2, { source: 'Court record', evidenceHash: 'fff999', confidence: 'low', observedAt: '2026-06-01' }, 'direct provenance API stores fields');
    assert.deepStrictEqual({ edges: gra.a2.edges, uniqueEdges: gra.a2.uniqueEdges, memberTotal: gra.a2.memberTotal }, { edges: 6, uniqueEdges: 6, memberTotal: 6 }, 'analytics after adding edge');
    assert.ok(Math.abs(gra.a2.density - 0.4) < 1e-9 && Math.abs(gra.a2.avgDegree - 2) < 1e-9 && gra.a2.communityCount === 1, 'updated density/avg degree/community after new edge: ' + JSON.stringify({ d: gra.a2.density, avg: gra.a2.avgDegree, c: gra.a2.communityCount }));
    assert.strictEqual(gra.a2.top[0].name, 'Bob'); assert.strictEqual(gra.a2.topBetween[0].name, 'Bob');
    assert.ok(gra.a2.prov.high === 1 && gra.a2.prov.medium === 1 && gra.a2.prov.low === 1 && gra.a2.prov.none === 3 && gra.a2.prov.withHash === 2 && gra.a2.prov.withSource === 3, 'provenance coverage after saves: ' + JSON.stringify(gra.a2.prov));
    assert.ok(gra.a2.hasStats, 'analytics summary includes provenance coverage');
    console.log('ok    v9722: graph edge provenance persists and analytics computes degree, betweenness and communities');

    /* ================= 3. Identity profile monitor ================= */
    const idm = await page.evaluate(async () => {
      const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      document.querySelector('li[data-key="tab-bc-id"]').click(); await wait(250);
      const card = $('od-idmon-card'); if (card) card.open = true;
      window.__profileNotified = []; window.__profileWebhooks = []; window.__profileFetchCalls = [];
      window.__profileMode = 'ok';
      window.__profileHTML = '<!doctype html><html><head><title>Fallback Title</title><meta property="og:title" content="Mira Voss"><meta name="description" content="Harbor analyst"><meta property="og:image" content="https://cdn.example/old.png"></head><body>profile</body></html>';
      try {
        function FakeNotify(title, opts) { window.__profileNotified.push({ title: title, body: opts && opts.body }); }
        FakeNotify.permission = 'granted'; FakeNotify.requestPermission = async () => 'granted';
        Object.defineProperty(window, 'Notification', { value: FakeNotify, configurable: true, writable: true });
      } catch (e) {}
      const realFetch = window.fetch.bind(window);
      window.__realFetch = realFetch;
      window.fetch = async function (u, opts) {
        const url = String(u);
        if (url.indexOf('profiles.example') >= 0) {
          window.__profileFetchCalls.push({ url: url, opts: opts && { cache: opts.cache, credentials: opts.credentials } });
          if (url.indexOf('/broken') >= 0 && window.__profileMode === 'fail') throw new TypeError('offline profile');
          return { ok: true, status: 200, text: async () => window.__profileHTML };
        }
        if (url.indexOf('hooks.example/profile') >= 0) {
          window.__profileWebhooks.push({ url: url, method: opts && opts.method, body: JSON.parse((opts && opts.body) || '{}') });
          return { ok: true, status: 200, text: async () => 'ok' };
        }
        return realFetch(u, opts);
      };
      // add first profile by UI (first snapshot while URL is not yet set would be manual; set URL after? Use API to set with URL? UI add creates profile with URL then checkProfile? Wait our UI addProfile stores URL before check yes.)
      $('od-idmon-label').value = 'Mira Voss · X';
      $('od-idmon-url').value = 'https://profiles.example/u/mira';
      $('od-idmon-webhook').value = 'https://hooks.example/profile';
      $('od-idmon-add').click(); await wait(400);
      const st1 = window.odProfileWatchState();
      const p1 = st1.profiles[0] || {};
      const status1 = $('od-idmon-status').textContent;
      const list1 = $('od-idmon-list').textContent;
      const badge1 = $('od-idmon-count').textContent;
      // same check via Check now button
      const chk = document.querySelector('#od-idmon-list [data-idmon-check]'); if (chk) chk.click(); await wait(300);
      const st2 = window.odProfileWatchState();
      const status2 = $('od-idmon-status').textContent;
      const sameNotified = window.__profileNotified.length, sameWebhooks = window.__profileWebhooks.length;
      // changed page
      window.__profileHTML = '<html><head><meta property="og:title" content="Mira Voss-Reed"><meta name="description" content="Director at Northwind"><meta property="og:image" content="https://cdn.example/new.png"></head></html>';
      document.querySelector('#od-idmon-list [data-idmon-check]').click(); await wait(400);
      const st3 = window.odProfileWatchState();
      const p3 = st3.profiles[0] || {};
      const status3 = $('od-idmon-status').textContent;
      const list3 = $('od-idmon-list').textContent;
      // duplicate label rejected
      $('od-idmon-label').value = 'mira voss · x'; $('od-idmon-url').value = 'https://profiles.example/u/other'; $('od-idmon-webhook').value = '';
      $('od-idmon-add').click(); await wait(150);
      const dupStatus = $('od-idmon-status').textContent;
      const dupCount = window.odProfileWatchList().length;
      // manual-only profile
      $('od-idmon-label').value = 'Manual Profile'; $('od-idmon-url').value = ''; $('od-idmon-name').value = 'Old Name'; $('od-idmon-bio').value = 'Old bio'; $('od-idmon-image').value = 'https://cdn.example/a.png';
      $('od-idmon-add').click(); await wait(300);
      const stManual = window.odProfileWatchState();
      const manual = stManual.profiles.find((p) => p.label === 'Manual Profile') || {};
      // broken profile -> error
      $('od-idmon-label').value = 'Broken Profile'; $('od-idmon-url').value = 'https://profiles.example/broken'; $('od-idmon-name').value = ''; $('od-idmon-bio').value = ''; $('od-idmon-image').value = ''; $('od-idmon-webhook').value = '';
      window.__profileMode = 'fail';
      $('od-idmon-add').click(); await wait(300);
      const stErr = window.odProfileWatchState();
      const broken = stErr.profiles.find((p) => p.label === 'Broken Profile') || {};
      const errStatus = $('od-idmon-status').textContent;
      const listErr = $('od-idmon-list').textContent;
      // Check all after broken endpoint recovers
      window.__profileMode = 'ok';
      $('od-idmon-checkall').click(); await wait(700);
      const stAll = window.odProfileWatchState();
      const allStatus = $('od-idmon-status').textContent;
      const brokenAfter = stAll.profiles.find((p) => p.label === 'Broken Profile') || {};
      const profilesCount = stAll.profiles.length;
      // delete manual profile via UI
      const rowManual = Array.from(document.querySelectorAll('#od-idmon-list .od-idmon-item')).find((x) => /Manual Profile/.test(x.textContent));
      if (rowManual) rowManual.querySelector('[data-idmon-del]').click(); await wait(150);
      const afterDel = window.odProfileWatchList().map((p) => p.label);
      return {
        p1: { id: p1.id, label: p1.label, url: p1.url, notify: p1.notify, state: p1.state, changes: p1.changes, snapshots: (p1.snapshots || []).map((s) => ({ name: s.name, bio: s.bio, image: s.image, source: s.source, hash: s.hash })) },
        status1: status1, list1: list1.slice(0, 500), badge1: badge1,
        st2: { state: (st2.profiles[0] || {}).state, changes: (st2.profiles[0] || {}).changes, snaps: ((st2.profiles[0] || {}).snapshots || []).length, notified: sameNotified, webhooks: sameWebhooks }, status2: status2,
        p3: { state: p3.state, changes: p3.changes, error: p3.error, snaps: (p3.snapshots || []).map((s) => ({ name: s.name, bio: s.bio, image: s.image, hash: s.hash })) },
        status3: status3, list3: list3.slice(0, 700),
        webhooks: window.__profileWebhooks.slice(), notified: window.__profileNotified.slice(),
        dupStatus: dupStatus, dupCount: dupCount,
        manual: { state: manual.state, snaps: (manual.snapshots || []).map((s) => ({ name: s.name, bio: s.bio, image: s.image, source: s.source })) },
        broken: { state: broken.state, error: broken.error, snaps: (broken.snapshots || []).length }, errStatus: errStatus, listErr: listErr.slice(0, 500),
        brokenAfter: { state: brokenAfter.state, snaps: (brokenAfter.snapshots || []).length, error: brokenAfter.error }, allStatus: allStatus, profilesCount: profilesCount,
        afterDel: afterDel, fetchCalls: window.__profileFetchCalls.map((c) => c.url + '|' + (c.opts && c.opts.cache))
      };
    });
    assert.ok(/^pf_/.test(idm.p1.id) && idm.p1.label === 'Mira Voss · X' && idm.p1.url === 'https://profiles.example/u/mira' && idm.p1.notify === true && idm.p1.state === 'new' && idm.p1.changes.length === 0, 'profile saved as new with URL/notify: ' + JSON.stringify(idm.p1));
    assert.strictEqual(idm.p1.snapshots.length, 1);
    assert.ok(idm.p1.snapshots[0].name === 'Mira Voss' && idm.p1.snapshots[0].bio === 'Harbor analyst' && idm.p1.snapshots[0].image === 'https://cdn.example/old.png' && idm.p1.snapshots[0].source === 'fetch' && /^[0-9a-f]{16,}$/.test(idm.p1.snapshots[0].hash), 'first snapshot parses og metadata and stores hash: ' + JSON.stringify(idm.p1.snapshots[0]));
    assert.ok(/first snapshot stored as baseline/.test(idm.status1) && /Mira Voss/.test(idm.list1) && /Harbor analyst/.test(idm.list1) && /1 snapshot/.test(idm.list1) && idm.badge1 === '1', 'initial profile UI/status: ' + idm.status1);
    assert.deepStrictEqual(idm.st2, { state: 'same', changes: [], snaps: 2, notified: 0, webhooks: 0 }, 'unchanged check marks same without alerts: ' + JSON.stringify(idm.st2));
    assert.ok(/no changes since last snapshot/.test(idm.status2), 'same-check status: ' + idm.status2);
    assert.strictEqual(idm.p3.state, 'changed'); assert.strictEqual(idm.p3.error, ''); assert.strictEqual(idm.p3.snaps.length, 3);
    assert.strictEqual(idm.p3.snaps[0].name, 'Mira Voss-Reed'); assert.strictEqual(idm.p3.snaps[0].bio, 'Director at Northwind'); assert.strictEqual(idm.p3.snaps[0].image, 'https://cdn.example/new.png');
    assert.ok(idm.p3.changes.some((c) => /^Name changed: "Mira Voss" → "Mira Voss-Reed"/.test(c)) && idm.p3.changes.some((c) => /^Bio changed: "Harbor analyst" → "Director at Northwind"/.test(c)) && idm.p3.changes.some((c) => /^Image changed: "https:\/\/cdn\.example\/old\.png" → "https:\/\/cdn\.example\/new\.png"/.test(c)), 'changes list name/bio/image diffs: ' + JSON.stringify(idm.p3.changes));
    assert.ok(/3 change\(s\) detected/.test(idm.status3) && /Webhook sent/.test(idm.status3) && /Browser notification fired/.test(idm.status3), 'changed status mentions changes/webhook/notification: ' + idm.status3);
    assert.ok(/Mira Voss-Reed/.test(idm.list3) && /changed/.test(idm.list3) && /3 snapshots/.test(idm.list3) && /Image changed/.test(idm.list3), 'changed list shows new snapshot, badge and diffs');
    assert.strictEqual(idm.webhooks.length, 1); assert.strictEqual(idm.webhooks[0].method, 'POST'); assert.strictEqual(idm.webhooks[0].url, 'https://hooks.example/profile');
    assert.ok(idm.webhooks[0].body.profile.label === 'Mira Voss · X' && idm.webhooks[0].body.changes.length === 3 && idm.webhooks[0].body.snapshot.name === 'Mira Voss-Reed' && idm.webhooks[0].body.snapshot.image === 'https://cdn.example/new.png' && idm.webhooks[0].body.snapshot.hash, 'webhook JSON payload: ' + JSON.stringify(idm.webhooks[0].body));
    assert.strictEqual(idm.notified.length, 1); assert.ok(idm.notified[0].title === 'Profile changed: Mira Voss · X' && /Name changed/.test(idm.notified[0].body) && /Bio changed/.test(idm.notified[0].body), 'browser notification payload: ' + JSON.stringify(idm.notified));
    assert.ok(/already exists/.test(idm.dupStatus) && idm.dupCount === 1, 'duplicate label rejected: ' + idm.dupStatus);
    assert.strictEqual(idm.manual.state, 'new'); assert.deepStrictEqual(idm.manual.snaps, [{ name: 'Old Name', bio: 'Old bio', image: 'https://cdn.example/a.png', source: 'manual' }], 'manual-only profile stores snapshot without fetch: ' + JSON.stringify(idm.manual));
    assert.strictEqual(idm.broken.state, 'error'); assert.ok(/offline profile/.test(idm.broken.error) && idm.broken.snaps === 0, 'failed fetch marks error and keeps no bad snapshot: ' + JSON.stringify(idm.broken));
    assert.ok(/Check failed/.test(idm.errStatus) && /Error: offline profile/.test(idm.listErr), 'error status/list: ' + idm.errStatus);
    assert.ok(idm.brokenAfter.state === 'new' && idm.brokenAfter.snaps === 1 && !idm.brokenAfter.error, 'Check all recovers failed profile with baseline snapshot: ' + JSON.stringify(idm.brokenAfter));
    assert.ok(idm.profilesCount === 3 && /Checked 3 profiles: 0 changed, 0 errors/.test(idm.allStatus), 'Check all summary: ' + idm.allStatus);
    assert.deepStrictEqual(idm.afterDel.sort(), ['Broken Profile', 'Mira Voss · X'], 'delete removes manual profile');
    assert.ok(idm.fetchCalls.length >= 5 && idm.fetchCalls.every((c) => /^https:\/\/profiles\.example\//.test(c) && /no-store/.test(c)), 'fetch calls use profile URLs with no-store: ' + JSON.stringify(idm.fetchCalls));
    console.log('ok    v9722: identity profile monitor parses metadata, snapshots history and alerts on name/bio/image changes');

    assert.deepStrictEqual(errors, [], 'no page errors');
    console.log('ok    v9722: geo timeline/case layer, graph provenance/analytics and profile monitoring');
  } finally { await browser.close(); }
})().catch((e) => { console.error('fail  v9722: ' + (e && e.stack || e)); process.exit(1); });
