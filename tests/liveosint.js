#!/usr/bin/env node
/* v9.512: Geo live OSINT layers (USGS + NASA EONET + static conflict zones)
   and the OSIRIS launcher. Providers are stubbed, so this runs without network. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');

async function main() {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('live OSINT test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('live OSINT test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);

  const result = await page.evaluate(async () => {
    window.odBootOverlayOn = false;
    var boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    var ls = document.getElementById('languageSelect');
    if (ls) { ls.value = 'en'; try { switchLanguage('en', true); } catch (e) {} }
    document.querySelectorAll('details.card').forEach(function (d) { d.open = true; });
    var out = { ok: true, notes: [] };
    function fail(m) { out.ok = false; out.notes.push(m); }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

    var usgs = { features: [
      { properties: { mag: 5.4, place: 'Live A', time: Date.now(), url: 'https://usgs/a' }, geometry: { coordinates: [12, 55, 10] } },
      { properties: { mag: 3.1, place: 'Live B', time: Date.now(), url: 'https://usgs/b' }, geometry: { coordinates: [-70, 20, 5] } },
      { properties: { mag: 6.2, place: 'Live C', time: Date.now(), url: 'https://usgs/c' }, geometry: { coordinates: [140, -30, 20] } }
    ] };
    var wildfire = { events: [
      { id: 'wf1', title: 'Fire One', categories: [{ title: 'Wildfires' }], sources: [{ url: 'https://eonet/1' }], geometry: [{ date: new Date(Date.now() - 3600e3).toISOString(), type: 'Point', coordinates: [-120, 38] }] },
      { id: 'wf2', title: 'Fire Two', categories: [{ title: 'Wildfires' }], sources: [{ url: 'https://eonet/2' }], geometry: [{ date: new Date(Date.now() - 7200e3).toISOString(), type: 'Point', coordinates: [25, -10] }] }
    ] };
    var storm = { events: [{ id: 'st1', title: 'Storm One', categories: [{ title: 'Severe Storms' }], sources: [{ url: 'https://eonet/3' }], geometry: [{ date: new Date(Date.now() - 10800e3).toISOString(), type: 'Point', coordinates: [130, 20] }] }] };
    var volc = { events: [{ id: 'vo1', title: 'Volcano One', categories: [{ title: 'Volcanoes' }], sources: [{ url: 'https://eonet/4' }], geometry: [{ date: new Date(Date.now() - 14400e3).toISOString(), type: 'Point', coordinates: [15, 40] }] }] };
    var tfl = [
      { id: 'cam1', commonName: 'Cam One', lat: 51.5, lon: -0.12, additionalProperties: [{ key: 'imageUrl', value: 'https://img/1.jpg' }, { key: 'videoUrl', value: 'https://vid/1.mp4' }] },
      { id: 'cam2', commonName: 'Cam Two', lat: 51.51, lon: -0.1, additionalProperties: [{ key: 'imageUrl', value: 'https://img/2.jpg' }] },
      { id: 'cam3', commonName: 'Cam Three', lat: 51.49, lon: -0.14, additionalProperties: [] }
    ];
    var flights = { states: [
      ['abc123', 'TEST1  ', 'Denmark', 0, 0, 12.6, 55.7, 10000, false, 220, 90],
      ['def456', 'TEST2  ', 'Sweden', 0, 0, 12.7, 55.8, 9000, false, 210, 80]
    ] };
    var realFetch = window.fetch;
    window.fetch = function (u, o) {
      u = String(u);
      if (u.indexOf('earthquake.usgs.gov') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(usgs); } });
      if (u.indexOf('category=wildfires') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(wildfire); } });
      if (u.indexOf('category=severeStorms') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(storm); } });
      if (u.indexOf('category=volcanoes') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(volc); } });
      if (u.indexOf('api.tfl.gov.uk') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(tfl); } });
      try { if (decodeURIComponent(u).indexOf('opensky-network.org') >= 0) return Promise.resolve({ ok: true, status: 200, json: function () { return Promise.resolve(flights); } }); } catch (e) {}
      return realFetch.call(window, u, o);
    };

    var geoTab = document.querySelector('li[data-key="tab-geo"]'); if (geoTab) geoTab.click();
    await wait(800);
    var card = document.getElementById('od-live-card'); if (!card) { fail('live card missing'); return out; }
    card.open = true; await wait(400);
    if (!document.getElementById('od-osiris-url')) fail('OSIRIS URL field missing');
    if (document.getElementById('od-osiris-url').value !== 'https://osirisai.live') fail('OSIRIS default URL wrong');
    if (!document.querySelector('button[data-layer="quakes"]')) fail('layer toggles missing');

    document.getElementById('api-proxy-url').value = 'http://proxy.test/?u=';
    var px = document.getElementById('od-live-proxy'); if (px) { px.checked = true; px.dispatchEvent(new Event('change', { bubbles: true })); }
    async function click(k) { var b = document.querySelector('.od-live-btn[data-layer="' + k + '"]'); if (!b) { fail('missing ' + k); return; } b.click(); await wait(700); }
    await click('quakes'); await click('wildfires'); await click('weather'); await click('conflicts'); await click('flights'); await click('cctv');

    var c = function (k) { var e = document.getElementById('od-live-n-' + k); return e ? e.textContent : '?'; };
    if (c('quakes') !== '3') fail('quake count ' + c('quakes'));
    if (c('wildfires') !== '2') fail('wildfire count ' + c('wildfires'));
    if (c('weather') !== '2') fail('weather count ' + c('weather'));
    if (c('conflicts') !== '15') fail('conflict count ' + c('conflicts'));
    if (c('flights') !== '2') fail('flight count ' + c('flights'));
    if (c('cctv') !== '3') fail('cctv count ' + c('cctv'));
    if ((document.getElementById('od-live-count') || {}).textContent !== '27') fail('total count wrong');
    if (document.querySelectorAll('.od-live-btn.on').length !== 6) fail('active layer state wrong');
    if (!document.getElementById('od-live-time')) fail('time filter missing');
    if (!/Updated/.test((document.getElementById('od-live-status') || {}).textContent || '')) fail('status not updated');
    out.counts = { quakes: c('quakes'), wildfires: c('wildfires'), weather: c('weather'), conflicts: c('conflicts'), flights: c('flights'), cctv: c('cctv'), total: (document.getElementById('od-live-count') || {}).textContent };
    return out;
  });

  if (errors.length) { result.ok = false; result.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!result.ok) { console.error('fail  live OSINT ' + result.notes.join(' | ')); process.exit(1); }
  console.log('ok    live OSINT layers + OSIRIS launcher');
}

main().catch((e) => { console.error(e); process.exit(1); });
