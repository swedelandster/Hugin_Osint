/* v9.621: exactly one icon per block heading (no redundant leading symbol/odicon). */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
const DECOR = /^[✦✧★☆✚➕＋↔⇄⏱☑✪❖◆●▪⚡⌚⏰⏳]/;
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    one-icon headings: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  await page.goto('file://' + FILE);
  await page.waitForTimeout(5500);
  const targets = [
    ['er-map-tab', /Auto-extract entities/i],
    ['er-map-tab', /^Add entity$/i],
    ['er-map-tab', /Connect entities/i],
    ['bc-img-tab', /Batch analysis of multiple images/i],
    ['case-tab', /^Timeline$/i],
    ['case-tab', /^Merge cases$/i],
    ['case-tab', /Tasks, report & import/i],
  ];
  const bad = [];
  for (const [tab, re] of targets) {
    await page.evaluate((id) => { const el = document.querySelector(`[onclick*="odSwitchTab('${id}'"]`); if (el) el.click(); const root = document.getElementById(id) || document; root.querySelectorAll('details').forEach(d => d.open = true); }, tab);
    await page.waitForTimeout(900);
    const r = await page.evaluate((reSrc) => {
      const re = new RegExp(reSrc, 'i');
      const els = [...document.querySelectorAll('details.card > summary, .card > h3')];
      const el = els.find(e => re.test((e.textContent || '').replace(/\s+/g, ' ').trim()));
      if (!el) return { found: false };
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      return { found: true, txt, blk: el.querySelectorAll('svg.od-blk-ic').length, odicon: el.querySelectorAll('svg.odicon').length };
    }, re.source);
    if (!r.found) { bad.push([tab, re.source, 'not found']); continue; }
    if (r.blk !== 1 || r.odicon !== 0 || DECOR.test(r.txt)) bad.push([r.txt, r.blk, r.odicon]);
  }
  await browser.close();
  if (bad.length) { console.error('fail  double-icon headings: ' + JSON.stringify(bad)); process.exit(1); }
  console.log('ok    one icon per block heading (graph, images, case)');
})().catch((e) => { console.error(e); process.exit(1); });
