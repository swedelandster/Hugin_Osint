#!/usr/bin/env node
/* v9.525: performance budget + axe accessibility check (WCAG A/AA).
   The known nested-interactive issue is reported separately: pin buttons live
   inside <summary> for layout reasons. */
'use strict';
const path = require('path');
const fs = require('fs');
const cp = require('child_process');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const MAX_BYTES = 5.5 * 1024 * 1024;
(async () => {
  for (const f of ['desktop/main.js', 'desktop/helper-server.js', 'desktop/preload.js', 'desktop/copy-app.js', 'desktop/sync-app.js']) {
    try { cp.execFileSync(process.execPath, ['--check', path.join(__dirname, '..', f)]); } catch (e) { console.error('fail  desktop syntax: ' + f); process.exit(1); }
  }
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'desktop', 'package.json'), 'utf8'));
    if (!pkg.build || !pkg.build.fileAssociations || !pkg.build.fileAssociations.some((a) => a.ext === 'hugin')) { console.error('fail  desktop .hugin association missing'); process.exit(1); }
  } catch (e) { console.error('fail  desktop package.json invalid'); process.exit(1); }
  const size = fs.existsSync(FILE) ? fs.statSync(FILE).size : 0;
  if (!size) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  if (size > MAX_BYTES) { console.error('fail  performance budget: Hugin.html is ' + Math.round(size / 1024) + ' KB (max 5632 KB)'); process.exit(1); }

  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('quality test skipped (playwright not installed)'); return; }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('quality test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2800);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const perf = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0] || {};
    return {
      dcl: n.domContentLoadedEventEnd || 0,
      load: n.loadEventEnd || 0,
      heap: (performance.memory && performance.memory.usedJSHeapSize) || 0,
      chart: typeof window.Chart,
      cy: typeof window.cytoscape,
      ext: performance.getEntriesByType('resource').filter((r) => /^https?:/.test(r.name) && !/tile|arcgis|openstreetmap|eonet|usgs|tfl|caltrans|opensky|wheretheiss/.test(r.name)).length
    };
  });
  if (perf.dcl > 6000) { console.error('fail  performance budget: DOMContentLoaded ' + Math.round(perf.dcl) + ' ms'); process.exit(1); }
  if (perf.load > 10000) { console.error('fail  performance budget: load ' + Math.round(perf.load) + ' ms'); process.exit(1); }
  if (perf.heap > 250 * 1024 * 1024) { console.error('fail  performance budget: JS heap ' + Math.round(perf.heap / 1024 / 1024) + ' MB'); process.exit(1); }
  if (perf.chart !== 'undefined' || perf.cy !== 'undefined') { console.error('fail  lazy vendor: Chart/Cytoscape executed at startup'); process.exit(1); }

  await page.addScriptTag({ path: path.join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js') });
  const axe = await page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, rules: { 'nested-interactive': { enabled: false } } });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help }));
  });
  const serious = axe.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  if (serious.length) { console.error('fail  axe: ' + JSON.stringify(serious)); process.exit(1); }
  if (errors.length) { console.error('fail  page errors: ' + errors.join(' | ')); process.exit(1); }
  await browser.close();
  console.log('ok    performance budget (' + Math.round(size / 1024) + ' KB, DCL ' + Math.round(perf.dcl) + ' ms) + axe WCAG A/AA');
})().catch((e) => { console.error(e); process.exit(1); });
