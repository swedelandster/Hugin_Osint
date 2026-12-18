#!/usr/bin/env node
/* v9.518: preset health UI – verified date and dead-engine marks. */
'use strict';
const path = require('path');
const fs = require('fs');
const FILE = path.join(__dirname, '..', 'Hugin.html');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); }
  catch (e) { console.log('preset health test skipped (playwright not installed)'); return; }
  if (!fs.existsSync(FILE)) { console.error('Hugin.html missing – run npm run build'); process.exit(1); }
  let browser;
  try { browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] }); }
  catch (e) { console.log('preset health test skipped (chromium unavailable)'); return; }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + FILE);
  await page.waitForTimeout(2600);
  await page.addStyleTag({ content: '#od-bootscreen{display:none!important}' });
  const r = await page.evaluate(() => {
    window.odBootOverlayOn = false;
    var b = document.getElementById('od-bootscreen'); if (b) b.remove();
    var ls = document.getElementById('languageSelect'); ls.value = 'en'; switchLanguage('en', true);
    document.querySelectorAll('details.card').forEach(function (d) { d.open = true; });
    var out = { ok: true, notes: [] };
    function fail(m) { out.ok = false; out.notes.push(m); }
    var health = document.getElementById('od-preset-health');
    if (!health || !/verified/i.test(health.textContent)) fail('health summary missing: ' + (health && health.textContent));
    var sel = document.getElementById('dork-preset-category');
    var opt = Array.from(sel.options).find(function (o) { return o.value && (window.odPresetMetaFromOption(o).engine || '').toLowerCase() === 'google'; });
    if (!opt) { fail('no Google preset'); return out; }
    sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
    window.odPresetMetaUpdate('en');
    var meta = document.getElementById('od-preset-meta').textContent;
    if (!/Verified/i.test(meta)) fail('verified metadata missing: ' + meta);
    window.OD_ENGINE_HEALTH = { google: 'MISSING' };
    window.odPresetMetaUpdate('en');
    meta = document.getElementById('od-preset-meta').textContent;
    if (!/Dead engine/i.test(meta)) fail('dead engine metadata missing: ' + meta);
    document.getElementById('od-pf-search').value = 'swagger';
    window.odPresetFinderRender();
    var dead = document.querySelectorAll('.od-pf-item.dead').length;
    var dots = document.querySelectorAll('.od-pf-health').length;
    if (!dead || !dots) fail('dead preset rows not marked: ' + dead + '/' + dots);
    if (!/dead/i.test(health.textContent)) fail('health summary did not count dead presets: ' + health.textContent);
    out.dead = dead; out.dots = dots;
    return out;
  });
  if (errors.length) { r.ok = false; r.notes.push('page errors: ' + errors.join(' | ')); }
  await browser.close();
  if (!r.ok) { console.error('fail  preset health ' + r.notes.join(' | ')); process.exit(1); }
  console.log('ok    preset health: verified date + dead-engine marks');
})().catch((e) => { console.error(e); process.exit(1); });
