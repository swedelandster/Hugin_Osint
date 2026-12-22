#!/usr/bin/env node
/* Palette and #tool= deep-link coverage: every card in the app is reachable both ways. */
'use strict';
const path = require('path');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('ok    palette/deep-link coverage: skipped (playwright not installed)'); return; }
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(3500);
  const res = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('.tab-content .card[id]')].map((e) => e.id);
    const items = (window.odPalCollectAll ? window.odPalCollectAll() : []);
    const inPal = (id) => items.some((it) => it.toolId === id || (it.el && it.el.closest && it.el.closest('#' + CSS.escape(id))));
    const noPal = ids.filter((id) => !inPal(id));
    const noLink = [];
    ids.forEach((id) => {
      let ok = false;
      try { ok = !!window.odOpenTool(id, {}); } catch (e) { ok = false; }
      if (!ok) noLink.push(id);
    });
    return { total: ids.length, paletteItems: items.length, noPal: noPal, noLink: noLink };
  });
  await browser.close();
  if (errs.length) { console.error('fail  palette/deep-link coverage: page errors: ' + errs.join(' | ')); process.exit(1); }
  if (res.noLink.length) { console.error('fail  cards without a working #tool= deep link (' + res.noLink.length + '): ' + res.noLink.slice(0, 12).join(', ')); process.exit(1); }
  if (res.noPal.length) { console.error('fail  cards not reachable from the palette (' + res.noPal.length + '): ' + res.noPal.slice(0, 12).join(', ')); process.exit(1); }
  console.log('ok    palette and deep-link coverage (' + res.total + ' cards, ' + res.paletteItems + ' palette items)');
})().catch((e) => { console.error('fail  palette/deep-link coverage: ' + (e && e.stack || e)); process.exit(1); });
