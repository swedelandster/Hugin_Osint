#!/usr/bin/env node
/* v9.522: Leaflet bundled (no CDN) + Chart.js/Cytoscape lazy execution. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('v9522 test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('v9522 test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(async () => {
    const boot = document.getElementById('od-bootscreen'); if (boot) boot.remove();
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const out = { ok: true, notes: [] };
    const fail = (m) => { out.ok = false; out.notes.push(m); };
    if (typeof window.Chart !== 'undefined') fail('Chart.js executed at startup');
    if (typeof window.cytoscape !== 'undefined') fail('Cytoscape executed at startup');
    if (!window.L) fail('Leaflet is not bundled');
    document.querySelector('li[data-key="tab-geo"]').click(); await wait(300);
    try { await window.gtEnsureMap(); } catch (e) { fail('map init: ' + e.message); }
    await wait(400);
    if (!document.getElementById('gt-map').classList.contains('leaflet-container')) fail('bundled Leaflet did not initialise the map');
    if (performance.getEntriesByType('resource').some((x) => x.name.indexOf('unpkg') >= 0)) fail('unpkg CDN request still made');
    document.querySelector('li[data-key="tab-dash"]').click(); await wait(1200);
    if (typeof window.Chart !== 'function') fail('Chart.js not loaded on dashboard');
    if (!document.getElementById('dash-kpis').textContent.trim()) fail('dashboard did not render');
    document.querySelector('li[data-er-i18n="tab"]').click(); await wait(1600);
    if (typeof window.cytoscape !== 'function') fail('Cytoscape not loaded on graph tab');
    return out;
  });
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  v9522 ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    bundled Leaflet + lazy Chart.js/Cytoscape');
})().catch((e) => { console.error(e); process.exit(1); });
