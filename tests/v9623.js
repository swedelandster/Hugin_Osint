/* v9.623: screenshot archive, watchlist visual diff, geo: deep-links. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    deferred features: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const tab = async (id) => { await page.evaluate((x) => { const el = document.querySelector(`[onclick*="odSwitchTab('${x}'"]`); if (el) el.click(); const r = document.getElementById(x) || document; r.querySelectorAll('details').forEach(d => d.open = true); }, id); await page.waitForTimeout(800); };

  // 1. Screenshot archive
  await tab('bc-img-tab');
  const shot = await page.evaluate(async () => {
    const b64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQDJ/pLvAAAAAElFTkSuQmCC';
    const bin = atob(b64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const blob = new Blob([arr], { type: 'image/png' }); blob.name = 'test.png';
    await window.odShotAdd(blob, 'https://example.com', 'test shot');
    await new Promise(r => setTimeout(r, 400));
    const item = document.querySelector('#od-shot-gallery .od-shot-item');
    return { card: !!document.getElementById('od-shot-card'), item: !!item, count: document.getElementById('od-shot-count').textContent, hasCaseFn: typeof window.huginCaseAddShot === 'function' };
  });
  if (!shot.card || !shot.item || shot.count !== '1' || !shot.hasCaseFn) { console.error('fail  screenshot archive: ' + JSON.stringify(shot)); process.exit(1); }

  // 2. Watchlist visual diff (seed a changed watch with content)
  await tab('tools-tab');
  const wdiff = await page.evaluate(async () => {
    const w = { id: 'wtest', query: 'example', engine: 'google', interval: 0, nextAt: Date.now() + 999999, lastHash: 'bb', state: 'changed', lastRun: Date.now(), kind: 'txt', prevContent: 'line one\nline two\nline three', lastContent: 'line one\nline TWO changed\nline three\nline four' };
    localStorage.setItem('od_watchlist_v1', JSON.stringify([w]));
    if (window.odWatchRender) window.odWatchRender();
    await new Promise(r => setTimeout(r, 200));
    const btn = document.querySelector('[data-watch-diff="wtest"]');
    if (btn) btn.click();
    await new Promise(r => setTimeout(r, 200));
    const modal = document.querySelector('.od-wdiff-modal');
    return { btn: !!btn, modal: !!modal, adds: document.querySelectorAll('.od-wdiff-add').length, removals: document.querySelectorAll('.od-wdiff-del').length };
  });
  if (!wdiff.btn || !wdiff.modal || wdiff.adds < 1 || wdiff.removals < 1) { console.error('fail  watchlist diff: ' + JSON.stringify(wdiff)); process.exit(1); }
  await page.evaluate(() => { const m = document.querySelector('.od-wdiff-modal'); if (m) m.remove(); });

  // 3. geo: deep-links
  const geo = await page.evaluate(async () => {
    const p = window.odGeoParse('geo:55.6761,12.5683; z=12');
    window.odGeoOpenLink('geo:55.6761,12.5683');
    await new Promise(r => setTimeout(r, 1500));
    const active = document.getElementById('geo-tab').classList.contains('active');
    const marker = !!document.querySelector('#gt-map .leaflet-marker-icon');
    const row = !!document.getElementById('od-geo-open-row');
    return { parse: p && Math.abs(p.lat - 55.6761) < 1e-6 && p.zoom === 12, active, marker, row };
  });
  if (!geo.parse || !geo.active || !geo.marker || !geo.row) { console.error('fail  geo deep-link: ' + JSON.stringify(geo)); process.exit(1); }

  await browser.close();
  if (errs.length) { console.error('fail  runtime errors: ' + JSON.stringify(errs)); process.exit(1); }
  console.log('ok    screenshot archive + watchlist visual diff + geo deep-links');
})().catch((e) => { console.error(e); process.exit(1); });
